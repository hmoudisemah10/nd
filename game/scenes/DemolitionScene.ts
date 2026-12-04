"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

export class DemolitionScene extends BaseMiniGame {
  private trolley!: Phaser.GameObjects.Rectangle;
  private prevTrolleyX = 340;
  private trolleyVx = 0;
  private ball!: Phaser.GameObjects.Container;
  private ballVx = 0;
  private ballVy = 0;
  private ballAngle = 0;
  private ballAngVel = 0;
  private readonly ropeLen = 250;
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
    this.prevTrolleyX = 340;
    this.doubleDamageUntil = 0;
    this.invertUntil = 0;
    this.effectElapsed = 0;
    this.activeEffectOrb = undefined;
    this.invulnerableUntil = 0;
    this.hitCooldownMap.clear();

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isGlass = annee === 2026;

    // Crane arm (Voxel yellow 2009 / Sleek dark 2026)
    if (isGlass) {
      const crane = this.add.graphics().setDepth(3);
      crane.lineStyle(12, 0x1a2224, 1);
      crane.lineBetween(72, 476, 72, 54);
      crane.lineBetween(72, 54, 720, 54);
      crane.fillStyle(0x1a2224, 1);
      crane.fillCircle(720, 54, 6);
      crane.fillCircle(72, 54, 6);
    } else {
      // Yellow bordered Voxel crane (PDF p.4)
      this.add.rectangle(102, 280, 22, 396, 0xf2b705).setStrokeStyle(3, 0x2b1d0e).setDepth(3);
      this.add.rectangle(445, 76, 700, 22, 0xf2b705).setStrokeStyle(3, 0x2b1d0e).setDepth(3);
    }

    this.trolley = this.add
      .rectangle(340, isGlass ? 54 : 84, isGlass ? 26 : 44, isGlass ? 14 : 20, isGlass ? 0x1a2224 : 0x334155)
      .setDepth(6);

    this.chainGraphics = this.add.graphics().setDepth(4);

    // Wrecking ball (Shaded dark cube for 2009 Voxels, glossy teal glass sphere for 2026 Liquid Glass)
    this.ball = this.add.container(340, (isGlass ? 54 : 84) + this.ropeLen).setDepth(7);
    if (isGlass) {
      this.ball.add(this.add.circle(0, 0, 26, 0x3aa89a, 1).setStrokeStyle(2, 0xffffff, 0.85));
      this.ball.add(this.add.ellipse(-8, -9, 18, 11, 0xffffff, 0.45));
    } else {
      this.ball.add(this.add.rectangle(0, 0, 48, 48, 0x374151).setStrokeStyle(4, 0x111827));
      this.ball.add(this.add.rectangle(-4, -4, 34, 34, 0x4b5563, 0.6));
    }

    // Targets & surrounding buildings
    if (isGlass) {
      const glassHeights = [195, 160, 178, 150, 170];
      const spacing = Math.min(118, 560 / Math.max(1, innovations.length));
      const startX = 365;
      innovations.forEach((inn, idx) => {
        const h = glassHeights[idx % glassHeights.length];
        const bx = startX + idx * spacing;
        const by = 476 - h / 2;
        const target = new InnovationTarget({
          scene: this,
          x: bx,
          y: by,
          innovation: inn,
          maxHits: difficulty.targetHits,
          theme,
          width: 98,
          height: h,
          onHit: (t, rem) => this.handleTargetHit(t, rem),
          onBreak: (t) => this.handleTargetBroken(t),
        });
        this.registerTarget(target);
      });
    } else {
      // 2009 Voxel stacked 3x3 grid tower with filler gray cubes (PDF p.4)
      const cubeW = 84;
      const cubeH = 74;
      const towerStartX = 560;
      const baseY = 442;
      const fillerCoords = [
        [0, 0], [0, 2], [1, 1], [2, 0], [2, 2],
      ];
      for (const [r, c] of fillerCoords) {
        const fx = towerStartX + c * cubeW;
        const fy = baseY - r * cubeH;
        this.add.rectangle(fx, fy, cubeW - 2, cubeH - 2, 0x9ca3af).setStrokeStyle(4, 0x4b5563);
      }

      const targetSlots = [
        [1, 0], [2, 1], [1, 2], [0, 1], [3, 1],
      ];
      innovations.forEach((inn, idx) => {
        const [r, c] = targetSlots[idx % targetSlots.length];
        const bx = towerStartX + c * cubeW;
        const by = baseY - r * cubeH;
        const target = new InnovationTarget({
          scene: this,
          x: bx,
          y: by,
          innovation: inn,
          maxHits: difficulty.targetHits,
          theme,
          width: cubeW - 2,
          height: cubeH - 2,
          onHit: (t, rem) => this.handleTargetHit(t, rem),
          onBreak: (t) => this.handleTargetBroken(t),
        });
        this.registerTarget(target);
      });
    }

    // Forbidden building: ÉCOLE (2009 right) or HÔPITAL (2026 bottom-left)
    const fbX = isGlass ? 195 : 868;
    const fbY = isGlass ? 422 : 426;
    const fbContainer = this.add.container(fbX, fbY).setDepth(5);
    const fbRect = this.add
      .rectangle(0, 0, 96, 108, 0xfef3c7, 0.98)
      .setStrokeStyle(isGlass ? 2 : 4, isGlass ? 0xf59e0b : 0x78350f, 1);
    const fbText = this.add
      .text(0, 0, isGlass ? "HÔPITAL\nne pas toucher" : "ÉCOLE\nne pas toucher", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#78350F",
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
      this.trolley.x = Phaser.Math.Clamp(tx, 140, 740);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.toggleReleaseBall();
    });
  }

  private toggleReleaseBall(): void {
    if (!this.ballReleased) {
      const tangSpeed = this.ballAngVel * this.ropeLen;
      this.ballVx = tangSpeed * Math.cos(this.ballAngle) + this.trolleyVx * 0.45;
      this.ballVy = -tangSpeed * Math.sin(this.ballAngle) + 60;
      this.ballReleased = true;
      sound.playClick();
    } else if (this.ball.y < 520) {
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
    const orb = this.add.container(Phaser.Math.Between(220, 700), 145).setDepth(14);
    const bg = this.add
      .circle(0, 0, 20, is2009 ? 0x2f6b28 : 0xef4444, 0.95)
      .setStrokeStyle(2, 0xffffff, 1);
    orb.add(bg);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      is2009 ? "ui:signal" : "ui:zap",
      { color: "#FFFFFF", strokeWidth: 2.2, size: 20 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (is2009) {
        this.doubleDamageUntil = this.time.now + 8000;
        EventBus.emit("bonus:activated", {
          id: "4g",
          label: "Bonus 4G : boule lourde",
          durationMs: 8000,
        });
        sound.playSuccess();
      } else {
        this.invertUntil = this.time.now + 4000;
        EventBus.emit("malus:activated", {
          id: "bug-glitch",
          label: "Bug : commandes inversées",
          durationMs: 4000,
        });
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
    const isGlass = this.levelData.annee === 2026;

    if (this.cursors?.left.isDown) {
      this.trolley.x = Phaser.Math.Clamp(this.trolley.x - 450 * dt * dirSign, 140, 740);
    } else if (this.cursors?.right.isDown) {
      this.trolley.x = Phaser.Math.Clamp(this.trolley.x + 450 * dt * dirSign, 140, 740);
    }

    const rawTrolleyVx = dt > 0 ? (this.trolley.x - this.prevTrolleyX) / dt : 0;
    this.trolleyVx = Phaser.Math.Linear(this.trolleyVx, rawTrolleyVx, 0.35);
    this.prevTrolleyX = this.trolley.x;

    if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.toggleReleaseBall();
    }

    if (!this.ballReleased) {
      const restore =
        -9.5 * Math.sin(this.ballAngle) - this.trolleyVx * 0.0045 * Math.cos(this.ballAngle);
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

    const dmg = now < this.doubleDamageUntil ? 2 : 1;
    for (const target of this.targets) {
      if (target.broken || !target.active) continue;
      if (Phaser.Math.Distance.Between(this.ball.x, this.ball.y, target.x, target.y) <= 58) {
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

    if (
      now >= this.invulnerableUntil &&
      Math.abs(this.ball.x - this.forbiddenBuilding.x) <= 54 &&
      Math.abs(this.ball.y - this.forbiddenBuilding.y) <= 68
    ) {
      this.invulnerableUntil = now + 1200;
      this.loseLife();
    }

    this.chainGraphics.clear();
    if (!this.ballReleased) {
      if (isGlass) {
        this.chainGraphics.lineStyle(2, 0x1a2224, 0.9);
        this.chainGraphics.lineBetween(this.trolley.x, this.trolley.y + 6, this.ball.x, this.ball.y);
      } else {
        // Voxel round chain links along cable (PDF p.4)
        this.chainGraphics.lineStyle(2.5, 0x374151, 0.95);
        const steps = 11;
        for (let s = 1; s < steps; s += 1) {
          const lx = Phaser.Math.Linear(this.trolley.x, this.ball.x, s / steps);
          const ly = Phaser.Math.Linear(this.trolley.y + 10, this.ball.y - 18, s / steps);
          this.chainGraphics.strokeCircle(lx, ly, 5);
        }
      }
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
