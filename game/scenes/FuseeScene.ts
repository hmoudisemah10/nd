"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

export class FuseeScene extends BaseMiniGame {
  private rocket!: Phaser.GameObjects.Container;
  private vx = 0;
  private vy = 0;
  private fuel = 100;
  private fuelBar!: Phaser.GameObjects.Rectangle;
  private statusText!: Phaser.GameObjects.Text;
  private landingPad!: Phaser.GameObjects.Rectangle;
  private towerArmLeft?: Phaser.GameObjects.Rectangle;
  private towerArmRight?: Phaser.GameObjects.Rectangle;
  private landed = false;
  private hitCooldownUntil = 0;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyZ?: Phaser.Input.Keyboard.Key;
  private keyQ?: Phaser.Input.Keyboard.Key;
  private flame?: Phaser.GameObjects.Triangle;
  private fuelElapsed = 0;
  private fuelPickup?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: "FuseeScene" });
  }

  protected override shouldDelayAllBroken(): boolean {
    return !this.landed;
  }

  protected override onDemoBreakNextWhenAllBroken(): void {
    if (this.landed) return;
    this.completeLanding();
  }

  create(): void {
    this.setupCommonLifecycle();
    this.vx = 0;
    this.vy = 0;
    this.fuel = 100;
    this.landed = false;
    this.hitCooldownUntil = 0;
    this.fuelElapsed = 0;
    this.fuelPickup = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isTower = annee === 2024;

    // Backdrop
    if (!isTower) {
      this.add.rectangle(480, 520, 960, 40, 0x0c4a6e, 0.9);
    }

    this.addSceneHeader(
      `${annee} • ${isTower ? "Booster & Tour" : "Fusée sur Barge"}`,
      "↑ / Z / W Poussée • ← → / Q D Rotation • Cassez les cibles puis posez-vous !"
    );

    this.statusText = this.add
      .text(480, 68, "Phase 1 : percutez toutes les cibles dans le ciel", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#cbd5e1",
        backgroundColor: "rgba(2, 6, 23, 0.72)",
        padding: { x: 8, y: 2 },
      })
      .setOrigin(0.5, 0)
      .setDepth(15);

    // Fuel gauge
    this.add.text(20, 46, "Carburant", {
      fontFamily: theme.canvasFont,
      fontSize: "11px",
      color: "#fde047",
    });
    this.add.rectangle(86, 62, 132, 10, 0x1e293b).setStrokeStyle(1, 0x94a3b8);
    this.fuelBar = this.add.rectangle(21, 62, 130, 8, 0xf97316).setOrigin(0, 0.5);

    // Landing zone
    this.landingPad = this.add
      .rectangle(480, 500, 150, 18, 0x22c55e, 0.9)
      .setStrokeStyle(2, 0xffffff, 0.9);

    if (isTower) {
      this.add.rectangle(400, 455, 16, 110, 0x94a3b8);
      this.towerArmLeft = this.add.rectangle(422, 412, 46, 10, 0xf97316);
      this.towerArmRight = this.add.rectangle(538, 412, 46, 10, 0xf97316);
    }

    // Sky InnovationTargets
    const spacing = Math.min(165, 760 / Math.max(1, innovations.length));
    const startX = 480 - ((innovations.length - 1) * spacing) / 2;
    innovations.forEach((inn, idx) => {
      const target = new InnovationTarget({
        scene: this,
        x: startX + idx * spacing,
        y: idx % 2 === 0 ? 155 : 265,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.handleTargetBroken(t);
          if (this.brokenCount >= innovations.length) {
            this.statusText
              .setText("🎯 Cibles cassées ! Posez la fusée doucement sur la zone VERTE !")
              .setColor("#4ade80");
          }
        },
      });
      target.setScale(0.8);
      this.registerTarget(target);
    });

    // Rocket
    this.rocket = this.add.container(480, 95);
    this.flame = this.add.triangle(0, 26, 0, 16, 8, -4, -8, -4, 0xf97316, 0.95).setVisible(false);
    const hull = this.add.triangle(0, 0, 0, -22, 14, 18, -14, 18, 0xe2e8f0).setStrokeStyle(2, theme.primaryHex, 1);
    const nose = this.add.text(0, -2, "🚀", { fontSize: "20px" }).setOrigin(0.5);
    this.rocket.add([this.flame, hull, nose]);

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keyW = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyZ = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyQ = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
  }

  private completeLanding(): void {
    this.landed = true;
    this.vx = 0;
    this.vy = 0;
    this.rocket.setPosition(this.landingPad.x, this.landingPad.y - 24).setAngle(0);

    if (this.towerArmLeft && this.towerArmRight) {
      this.tweens.add({
        targets: [this.towerArmLeft, this.towerArmRight],
        x: this.landingPad.x,
        duration: 450,
      });
    }

    sound.playSuccess();
    EventBus.emit("level:allBroken", {});
  }

  private respawnRocket(): void {
    this.rocket.setPosition(480, 95).setAngle(0);
    this.vx = 0;
    this.vy = 0;
    this.fuel = 100;
  }

  private spawnFuelPickup(): void {
    if (this.fuelPickup || this.isPopupOpen || this.isExternalPaused) return;
    const pickup = this.add.container(Phaser.Math.Between(140, 820), Phaser.Math.Between(150, 360));
    const bg = this.add.circle(0, 0, 18, 0x16a34a, 0.92).setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, "⛽", { fontSize: "18px" }).setOrigin(0.5);
    pickup.add([bg, ico]);
    this.fuelPickup = pickup;
    this.time.delayedCall(7500, () => {
      if (pickup.active) pickup.destroy();
      if (this.fuelPickup === pickup) this.fuelPickup = undefined;
    });
  }

  update(time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused || this.landed) return;
    const dt = delta / 1000;

    if (this.levelData.annee === 2015) {
      this.landingPad.x = 480 + Math.sin(time * 0.0012) * 140;
    }

    if (this.cursors?.left.isDown || this.keyA?.isDown || this.keyQ?.isDown) {
      this.rocket.angle -= 180 * dt;
    } else if (this.cursors?.right.isDown || this.keyD?.isDown) {
      this.rocket.angle += 180 * dt;
    }

    const thrusting = Boolean((this.cursors?.up.isDown || this.keyW?.isDown || this.keyZ?.isDown) && this.fuel > 0);
    if (this.flame) {
      this.flame.setVisible(thrusting);
    }
    if (thrusting) {
      const rad = Phaser.Math.DegToRad(this.rocket.angle - 90);
      this.vx += Math.cos(rad) * 320 * dt;
      this.vy += Math.sin(rad) * 320 * dt;
      this.fuel = Math.max(0, this.fuel - 18 * dt);
    }

    this.vy += 125 * dt; // Gravity
    this.rocket.x += this.vx * dt;
    this.rocket.y += this.vy * dt;
    this.fuelBar.width = (this.fuel / 100) * 130;

    // Sky target collisions
    if (this.time.now >= this.hitCooldownUntil) {
      for (const t of this.targets) {
        if (t.broken || !t.active) continue;
        if (Phaser.Math.Distance.Between(this.rocket.x, this.rocket.y, t.x, t.y) <= 50) {
          this.hitCooldownUntil = this.time.now + 260;
          t.takeHit(1);
          this.vy = -Math.max(85, Math.abs(this.vy) * 0.7);
          break;
        }
      }
    }

    if (
      this.fuelPickup &&
      Phaser.Math.Distance.Between(this.rocket.x, this.rocket.y, this.fuelPickup.x, this.fuelPickup.y) <= 34
    ) {
      this.fuel = 100;
      EventBus.emit("bonus:activated", { id: "carburant", label: "⛽ Carburant plein", durationMs: 3000 });
      sound.playSuccess();
      this.fuelPickup.destroy();
      this.fuelPickup = undefined;
    }

    this.fuelElapsed += delta;
    if (this.fuelElapsed >= 9500) {
      this.fuelElapsed = 0;
      this.spawnFuelPickup();
    }

    // Check landing pad
    const onPadX = Math.abs(this.rocket.x - this.landingPad.x) <= 75;
    const onPadY = this.rocket.y >= this.landingPad.y - 26;
    if (onPadX && onPadY) {
      const allTargetsBroken = this.brokenCount >= this.levelData.innovations.length;
      if (allTargetsBroken && Math.abs(this.vy) < 190 && Math.abs(this.rocket.angle) < 35) {
        this.completeLanding();
        return;
      }
      if (Math.abs(this.vy) >= 190 || Math.abs(this.rocket.angle) >= 35) {
        this.respawnRocket();
        this.loseLife();
        return;
      }
      this.vy = -40;
    } else if (
      this.rocket.y > 540 ||
      this.rocket.x < -15 ||
      this.rocket.x > 975 ||
      (this.fuel <= 0 && this.rocket.y > 495)
    ) {
      this.respawnRocket();
      this.loseLife();
    }
  }
}
