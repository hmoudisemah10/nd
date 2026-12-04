"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

export class FuseeScene extends BaseMiniGame {
  private rocket!: Phaser.GameObjects.Container;
  private vx = 0;
  private vy = 0;
  private fuel = 100;
  private statusText!: Phaser.GameObjects.Text;
  private speedBadge?: Phaser.GameObjects.Text;
  private landingPad!: Phaser.GameObjects.Rectangle;
  private padStripe?: Phaser.GameObjects.Rectangle;
  private towerArmLeft?: Phaser.GameObjects.Rectangle;
  private towerArmRight?: Phaser.GameObjects.Rectangle;
  private trailDots: Phaser.GameObjects.Arc[] = [];
  private trailElapsed = 0;
  private telemetryElapsed = 0;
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
    this.trailElapsed = 0;
    this.telemetryElapsed = 0;
    this.trailDots = [];
    this.fuelPickup = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isTower = annee === 2024;

    if (!isTower) {
      // 2015: Flat barge with orange top line + velocity badge (PDF p.10)
      this.landingPad = this.add.rectangle(480, 466, 172, 22, 0x334155, 1).setDepth(5);
      this.padStripe = this.add.rectangle(480, 456, 172, 5, 0xf39c12, 1).setDepth(6);
      this.speedBadge = this.add
        .text(720, 405, "Vitesse 0,0 m/s · OK", {
          fontFamily: theme.canvasFont,
          fontSize: "13px",
          color: "#0E1A2B",
          backgroundColor: "#2ECC71",
          padding: { x: 12, y: 6 },
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(10);
    } else {
      // 2024: Striped steel Starship catch tower + 2 mechanical arms (PDF p.19)
      const towerX = 480;
      this.add.rectangle(towerX, 305, 50, 345, 0x64748b, 1).setDepth(2);
      const stripeGfx = this.add.graphics().setDepth(3);
      stripeGfx.lineStyle(4, 0x334155, 0.85);
      for (let sy = 150; sy < 470; sy += 22) {
        stripeGfx.lineBetween(towerX - 24, sy, towerX + 24, sy + 16);
      }
      this.landingPad = this.add.rectangle(towerX, 474, 150, 14, 0x22c55e, 0.25).setDepth(4);
      this.towerArmLeft = this.add
        .rectangle(towerX - 54, 215, 76, 16, 0x94a3b8, 1)
        .setAngle(12)
        .setDepth(4);
      this.towerArmRight = this.add
        .rectangle(towerX + 54, 215, 76, 16, 0x94a3b8, 1)
        .setAngle(10)
        .setDepth(4);
    }

    this.statusText = this.add
      .text(24, 510, "↑/Z/W Poussée • ←/→ Rotation • Posez-vous après les cibles", {
        fontFamily: theme.canvasFont,
        fontSize: "11px",
        color: "#CBD5E1",
      })
      .setDepth(15);

    // Targets in sky
    const targetSlots = isTower
      ? [
          [165, 125],
          [750, 145],
          [225, 295],
          [735, 315],
          [175, 420],
          [755, 420],
        ]
      : [
          [165, 130],
          [385, 200],
          [760, 150],
          [270, 310],
          [680, 310],
        ];

    innovations.forEach((inn, idx) => {
      const [tx, ty] = targetSlots[idx % targetSlots.length];
      const target = new InnovationTarget({
        scene: this,
        x: tx,
        y: ty,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: isTower ? 185 : 96,
        height: isTower ? 50 : 96,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.handleTargetBroken(t);
          if (this.brokenCount >= innovations.length) {
            this.statusText
              .setText("Cibles cassées ! Posez le booster verticalement !")
              .setColor("#4ADE80");
          }
        },
      });
      this.registerTarget(target);
    });

    // Rocket (Flat white 2015 / Stainless silver booster 2024)
    this.rocket = this.add.container(480, 95).setDepth(12);
    this.flame = this.add
      .triangle(0, 32, 0, 22, 9, -4, -9, -4, isTower ? 0xff7a1a : 0xf39c12, 0.98)
      .setVisible(false);
    if (isTower) {
      const booster = this.add.rectangle(0, 0, 24, 56, 0xcbd5e1, 1);
      const spec = this.add.rectangle(-5, 0, 7, 52, 0xf8fafc, 0.7);
      this.rocket.add([this.flame, booster, spec]);
    } else {
      const cone = this.add.triangle(0, -24, 0, -16, 15, 6, -15, 6, 0xffffff, 1);
      const body = this.add.rectangle(0, 4, 30, 42, 0xffffff, 1);
      const porthole = this.add.circle(0, 2, 6, 0x3498db, 1);
      this.rocket.add([this.flame, cone, body, porthole]);
    }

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
    this.rocket.setPosition(this.landingPad.x, this.landingPad.y - 30).setAngle(0);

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
    const pickup = this.add
      .container(Phaser.Math.Between(140, 820), Phaser.Math.Between(150, 360))
      .setDepth(10);
    const bg = this.add.circle(0, 0, 18, 0x2ecc71, 0.95).setStrokeStyle(2, 0xffffff, 1);
    pickup.add(bg);
    renderLucideToPhaserTexture(
      this,
      "ui:fuel",
      { color: "#FFFFFF", strokeWidth: 2.2, size: 18 },
      (key) => {
        if (!pickup.active || !this.textures.exists(key)) return;
        pickup.add(this.add.image(0, 0, key));
      }
    );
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
      if (this.padStripe) this.padStripe.x = this.landingPad.x;
    }

    if (this.cursors?.left.isDown || this.keyA?.isDown || this.keyQ?.isDown) {
      this.rocket.angle -= 180 * dt;
    } else if (this.cursors?.right.isDown || this.keyD?.isDown) {
      this.rocket.angle += 180 * dt;
    }

    const thrusting = Boolean(
      (this.cursors?.up.isDown || this.keyW?.isDown || this.keyZ?.isDown) && this.fuel > 0
    );
    if (this.flame) {
      this.flame.setVisible(thrusting);
    }
    if (thrusting) {
      const rad = Phaser.Math.DegToRad(this.rocket.angle - 90);
      this.vx += Math.cos(rad) * 320 * dt;
      this.vy += Math.sin(rad) * 320 * dt;
      this.fuel = Math.max(0, this.fuel - 18 * dt);
    }

    this.vy += 125 * dt;
    this.rocket.x += this.vx * dt;
    this.rocket.y += this.vy * dt;

    // Dotted orange trajectory trail behind rocket
    this.trailElapsed += delta;
    if (this.trailElapsed >= 90) {
      this.trailElapsed = 0;
      const dot = this.add.circle(this.rocket.x, this.rocket.y + 18, 2.5, 0xf39c12, 0.85).setDepth(4);
      this.trailDots.push(dot);
      if (this.trailDots.length > 18) {
        const old = this.trailDots.shift();
        old?.destroy();
      }
    }

    // Telemetry updates for HUD
    this.telemetryElapsed += delta;
    if (this.telemetryElapsed >= 100) {
      this.telemetryElapsed = 0;
      const speedVal = Math.abs(this.vy) * 0.035;
      EventBus.emit("fusee:telemetry", {
        fuelPct: this.fuel,
        verticalSpeed: -this.vy * 0.035,
        angleDeg: this.rocket.angle,
      });
      if (this.speedBadge) {
        const safe = Math.abs(this.vy) < 190;
        this.speedBadge
          .setText(`Vitesse ${speedVal.toFixed(1).replace(".", ",")} m/s · ${safe ? "OK" : "TROP VITE"}`)
          .setBackgroundColor(safe ? "#2ECC71" : "#E74C3C")
          .setColor(safe ? "#0E1A2B" : "#FFFFFF");
      }
    }

    if (this.time.now >= this.hitCooldownUntil) {
      for (const t of this.targets) {
        if (t.broken || !t.active) continue;
        if (Phaser.Math.Distance.Between(this.rocket.x, this.rocket.y, t.x, t.y) <= 52) {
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
      EventBus.emit("bonus:activated", {
        id: "carburant",
        label: "Carburant +",
        durationMs: 3000,
      });
      sound.playSuccess();
      this.fuelPickup.destroy();
      this.fuelPickup = undefined;
    }

    this.fuelElapsed += delta;
    if (this.fuelElapsed >= 9500) {
      this.fuelElapsed = 0;
      this.spawnFuelPickup();
    }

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
