"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

export class DemolitionScene extends BaseMiniGame {
  private trolley!: Phaser.GameObjects.Rectangle;
  private prevTrolleyX = 220;
  private trolleyVx = 0;
  private ball!: Phaser.GameObjects.Arc;
  private ballVx = 0;
  private ballVy = 0;
  private ballAngle = 0;
  private ballAngVel = 0;
  private readonly ropeLen = 290;
  private ballReleased = false;
  private chainGraphics!: Phaser.GameObjects.Graphics;
  private forbiddenBuilding!: Phaser.GameObjects.Container;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private doubleDamageUntil = 0;
  private invertUntil = 0;
  private effectElapsed = 0;
  private activeEffectOrb?: Phaser.GameObjects.Container;
  private invulnerableUntil = 0;
  private hitCooldownMap = new Map<InnovationTarget, number>();

  constructor() {
    super({ key: "DemolitionScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.ballReleased = false;
    this.ballVx = 0;
    this.ballVy = 0;
    this.ballAngle = 0;
    this.ballAngVel = 0;
    this.trolleyVx = 0;
    this.prevTrolleyX = 220;
    this.doubleDamageUntil = 0;
    this.invertUntil = 0;
    this.effectElapsed = 0;
    this.activeEffectOrb = undefined;
    this.invulnerableUntil = 0;
    this.hitCooldownMap.clear();

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isGlass = annee === 2026;

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "Souris / ← → : grue • Clic / Espace : lâcher ou rattraper la boule • Évitez 🏫"
    );

    // Crane rail & trolley
    this.add.rectangle(480, 68, 860, 6, 0x64748b);
    this.trolley = this.add
      .rectangle(220, 68, 66, 22, theme.primaryHex)
      .setStrokeStyle(2, 0xffffff, 0.85)
      .setDepth(6);

    this.chainGraphics = this.add.graphics().setDepth(4);
    this.ball = this.add
      .circle(220, 68 + this.ropeLen, 22, isGlass ? 0x5eead4 : 0x94a3b8)
      .setStrokeStyle(3, 0xffffff, 0.92)
      .setDepth(7);

    // Buildings with InnovationTargets
    const spacing = Math.min(125, 580 / Math.max(1, innovations.length));
    const startX = 230;

    innovations.forEach((inn, idx) => {
      const bx = startX + idx * spacing;
      const by = idx % 2 === 0 ? 405 : 315;
      const target = new InnovationTarget({
        scene: this,
        x: bx,
        y: by,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
      target.setScale(0.8);
      this.registerTarget(target);

      const blockColor = isGlass ? 0x2dd4bf : 0x78716c;
      this.add
        .rectangle(bx, by - 54, 68, 12, blockColor, isGlass ? 0.35 : 0.75)
        .setStrokeStyle(1.5, 0xffffff, 0.4);
    });

    // Forbidden building moved cleanly to far right
    const fbContainer = this.add.container(890, 445);
    const fbRect = this.add
      .rectangle(0, 0, 82, 110, 0x7f1d1d, 0.85)
      .setStrokeStyle(2, 0xf87171, 1);
    const fbText = this.add
      .text(0, 0, "🏫\nINTERDIT", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#fecaca",
        align: "center",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    fbContainer.add([fbRect, fbText]);
    this.forbiddenBuilding = fbContainer;

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      const inverted = this.time.now < this.invertUntil;
      const tx = inverted ? 960 - p.x : p.x;
      this.trolley.x = Phaser.Math.Clamp(tx, 90, 870);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.toggleReleaseBall();
    });
  }

  private toggleReleaseBall(): void {
    if (!this.ballReleased) {
      // Compute tangential velocity from pendulum motion + trolley velocity
      const tangSpeed = this.ballAngVel * this.ropeLen;
      this.ballVx = tangSpeed * Math.cos(this.ballAngle) + this.trolleyVx * 0.45;
      this.ballVy = -tangSpeed * Math.sin(this.ballAngle) + 60;
      this.ballReleased = true;
      sound.playClick();
    } else if (this.ball.y < 520) {
      // Snap back to crane pendulum
      const dx = this.ball.x - this.trolley.x;
      const dy = Math.max(40, this.ball.y - this.trolley.y);
      this.ballAngle = Phaser.Math.Clamp(Math.atan2(dx, dy), -1.1, 1.1);
      this.ballAngVel = 0;
      this.ballReleased = false;
      sound.playClick();
    }
  }

  private spawnYearEffect(): void {
    if (this.activeEffectOrb || this.isPopupOpen || this.isExternalPaused) return;
    const is2009 = this.levelData.annee === 2009;
    const orb = this.add.container(Phaser.Math.Between(180, 740), 130);
    const bg = this.add.circle(0, 0, 20, is2009 ? 0x22c55e : 0xef4444, 0.92).setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, is2009 ? "📶" : "👾", { fontSize: "20px" }).setOrigin(0.5);
    orb.add([bg, ico]);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (is2009) {
        this.doubleDamageUntil = this.time.now + 8000;
        EventBus.emit("bonus:activated", { id: "4g", label: "📶 4G (x2 dégâts 8s)", durationMs: 8000 });
        sound.playSuccess();
      } else {
        this.invertUntil = this.time.now + 4000;
        EventBus.emit("malus:activated", { id: "bug-glitch", label: "👾 Bug Glitch (inversé 4s)", durationMs: 4000 });
        sound.playFail();
      }
      orb.destroy();
      this.activeEffectOrb = undefined;
    });

    this.activeEffectOrb = orb;
    this.time.delayedCall(6000, () => {
      if (orb.active) orb.destroy();
      if (this.activeEffectOrb === orb) this.activeEffectOrb = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    const now = this.time.now;
    const dirSign = now < this.invertUntil ? -1 : 1;

    if (this.cursors?.left.isDown) {
      this.trolley.x = Phaser.Math.Clamp(this.trolley.x - 450 * dt * dirSign, 90, 870);
    } else if (this.cursors?.right.isDown) {
      this.trolley.x = Phaser.Math.Clamp(this.trolley.x + 450 * dt * dirSign, 90, 870);
    }

    const rawTrolleyVx = dt > 0 ? (this.trolley.x - this.prevTrolleyX) / dt : 0;
    this.trolleyVx = Phaser.Math.Linear(this.trolleyVx, rawTrolleyVx, 0.35);
    this.prevTrolleyX = this.trolley.x;

    if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.toggleReleaseBall();
    }

    if (!this.ballReleased) {
      // Pendulum oscillation coupled to trolley acceleration
      const restore = (-9.5 * Math.sin(this.ballAngle)) - (this.trolleyVx * 0.0045 * Math.cos(this.ballAngle));
      this.ballAngVel = (this.ballAngVel + restore * dt) * 0.992;
      this.ballAngle = Phaser.Math.Clamp(this.ballAngle + this.ballAngVel * dt, -1.25, 1.25);

      this.ball.x = this.trolley.x + Math.sin(this.ballAngle) * this.ropeLen;
      this.ball.y = this.trolley.y + Math.cos(this.ballAngle) * this.ropeLen;
    } else {
      this.ballVy += 680 * dt;
      this.ball.x += this.ballVx * dt;
      this.ball.y += this.ballVy * dt;

      if (this.ball.x < 24) {
        this.ball.x = 24;
        this.ballVx = Math.abs(this.ballVx) * 0.7;
      } else if (this.ball.x > 936) {
        this.ball.x = 936;
        this.ballVx = -Math.abs(this.ballVx) * 0.7;
      }
    }

    // Target collisions (both while swinging and released!)
    const dmg = now < this.doubleDamageUntil ? 2 : 1;
    for (const target of this.targets) {
      if (target.broken || !target.active) continue;
      if (Phaser.Math.Distance.Between(this.ball.x, this.ball.y, target.x, target.y) <= 54) {
        if (now >= (this.hitCooldownMap.get(target) ?? 0)) {
          this.hitCooldownMap.set(target, now + 260);
          if (this.ballReleased) {
            this.ballVx *= -0.65;
            this.ballVy = -Math.max(180, Math.abs(this.ballVy) * 0.65);
          } else {
            this.ballAngVel *= -0.75;
          }
          target.takeHit(dmg);
        }
      }
    }

    // Forbidden building check
    if (
      now >= this.invulnerableUntil &&
      Math.abs(this.ball.x - this.forbiddenBuilding.x) <= 54 &&
      Math.abs(this.ball.y - this.forbiddenBuilding.y) <= 68
    ) {
      this.invulnerableUntil = now + 1200;
      this.loseLife();
    }

    // Chain graphics
    this.chainGraphics.clear();
    if (!this.ballReleased) {
      this.chainGraphics.lineStyle(3, 0xe2e8f0, 0.85);
      this.chainGraphics.lineBetween(this.trolley.x, this.trolley.y + 8, this.ball.x, this.ball.y);
    }

    if (this.ball.y > 555) {
      this.ballReleased = false;
      this.ballAngle = 0;
      this.ballAngVel = 0;
      this.ball.setPosition(this.trolley.x, this.trolley.y + this.ropeLen);
      this.loseLife();
    }

    this.effectElapsed += delta;
    if (this.effectElapsed >= 10000) {
      this.effectElapsed = 0;
      if (Math.random() < this.levelData.difficulty.malusProbPer10s + 0.35) {
        this.spawnYearEffect();
      }
    }
  }
}
