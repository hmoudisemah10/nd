"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface Asteroid {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
}

export class GolfGravitationnelScene extends BaseMiniGame {
  private readonly launchX = 110;
  private readonly launchY = 270;
  private readonly holeX = 480;
  private readonly holeY = 270;
  private readonly holeRadius = 40;
  private asteroids: Asteroid[] = [];
  private isDragging = false;
  private dragStart = { x: 110, y: 270 };
  private dragPos = { x: 110, y: 270 };
  private previewGraphics!: Phaser.GameObjects.Graphics;
  private doubleShotActive = false;
  private bonusElapsed = 0;
  private bonusOrb?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: "GolfGravitationnelScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.asteroids = [];
    this.isDragging = false;
    this.doubleShotActive = false;
    this.bonusElapsed = 0;
    this.bonusOrb = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;

    for (let i = 0; i < 40; i += 1) {
      this.add.circle(
        Phaser.Math.Between(10, 950),
        Phaser.Math.Between(10, 530),
        Phaser.Math.Between(1, 2),
        0xffffff,
        0.5
      );
    }

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "Cliquez-glissez pour courber l'astéroïde autour du trou noir !"
    );

    // Accretion disk & black hole
    const disk = this.add.circle(this.holeX, this.holeY, 64, 0xf97316, 0.25).setStrokeStyle(3, 0xfb923c, 0.8);
    this.tweens.add({ targets: disk, scale: 1.08, duration: 1100, yoyo: true, repeat: -1 });
    this.add.circle(this.holeX, this.holeY, this.holeRadius, 0x020617, 1).setStrokeStyle(2, 0xf97316, 0.9);

    // Launch pad
    this.add.circle(this.launchX, this.launchY, 22, 0x38bdf8, 0.25).setStrokeStyle(2, 0x38bdf8, 0.9);
    this.previewGraphics = this.add.graphics().setDepth(12);

    // Targets arranged behind/around the black hole
    const positions = [
      { x: 640, y: 120 },
      { x: 780, y: 195 },
      { x: 820, y: 310 },
      { x: 680, y: 425 },
      { x: 480, y: 445 },
    ];
    innovations.forEach((inn, idx) => {
      const pos = positions[idx % positions.length];
      const target = new InnovationTarget({
        scene: this,
        x: pos.x,
        y: pos.y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
      target.setScale(0.84);
      this.registerTarget(target);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.isDragging = true;
      this.dragStart = { x: p.x, y: p.y };
      this.dragPos = { x: p.x, y: p.y };
      this.drawPreview();
    });

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      this.dragPos = { x: p.x, y: p.y };
      this.drawPreview();
    });

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.previewGraphics.clear();
      this.shootAsteroid();
    });
  }

  private computeLaunchVelocity(): { vx: number; vy: number } {
    const dx = this.dragStart.x - this.dragPos.x;
    const dy = this.dragStart.y - this.dragPos.y;
    const mag = Math.min(200, Math.hypot(dx, dy));
    if (mag < 12) return { vx: 0, vy: 0 };
    const ang = Math.atan2(dy, dx);
    const speed = mag * 3.0 * this.levelData.difficulty.speedMultiplier;
    return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed };
  }

  private drawPreview(): void {
    this.previewGraphics.clear();
    const { vx: ivx, vy: ivy } = this.computeLaunchVelocity();
    if (ivx === 0 && ivy === 0) return;

    this.previewGraphics.lineStyle(2.5, 0x38bdf8, 0.85);
    this.previewGraphics.lineBetween(this.dragStart.x, this.dragStart.y, this.dragPos.x, this.dragPos.y);

    let x = this.launchX;
    let y = this.launchY;
    let vx = ivx;
    let vy = ivy;
    const dt = 0.016;
    const gm = 2_400_000;

    for (let f = 0; f < 45; f += 1) {
      const dx = this.holeX - x;
      const dy = this.holeY - y;
      const d2 = Math.max(1800, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      const a = gm / d2;
      vx += (dx / d) * a * dt;
      vy += (dy / d) * a * dt;
      x += vx * dt;
      y += vy * dt;

      if (f % 2 === 0) {
        this.previewGraphics.fillStyle(0xfacc15, Math.max(0.15, 1 - f / 48));
        this.previewGraphics.fillCircle(x, y, 3);
      }
    }
  }

  private shootAsteroid(): void {
    const { vx, vy } = this.computeLaunchVelocity();
    if (vx === 0 && vy === 0) return;

    const spawnOne = (offsetAngle: number) => {
      const cos = Math.cos(offsetAngle);
      const sin = Math.sin(offsetAngle);
      const rvx = vx * cos - vy * sin;
      const rvy = vx * sin + vy * cos;
      const sprite = this.add.circle(this.launchX, this.launchY, 10, 0x93c5fd).setStrokeStyle(2, 0xffffff, 1);
      this.asteroids.push({ sprite, vx: rvx, vy: rvy });
    };

    spawnOne(0);
    if (this.doubleShotActive) {
      spawnOne(0.14);
      this.doubleShotActive = false;
    }
    sound.playClick();
  }

  private spawn5gBonus(): void {
    if (this.bonusOrb || this.isPopupOpen || this.isExternalPaused) return;
    const orb = this.add.container(Phaser.Math.Between(220, 740), 75);
    const bg = this.add.circle(0, 0, 20, 0x0ea5e9, 0.95).setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, "🚀", { fontSize: "20px" }).setOrigin(0.5);
    orb.add([bg, ico]);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.doubleShotActive = true;
      EventBus.emit("bonus:activated", {
        id: "5g",
        label: "🚀 5G (tir double)",
        durationMs: 6000,
      });
      sound.playSuccess();
      orb.destroy();
      this.bonusOrb = undefined;
    });

    this.bonusOrb = orb;
    this.time.delayedCall(6000, () => {
      if (orb.active) orb.destroy();
      if (this.bonusOrb === orb) this.bonusOrb = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    const gm = 2_400_000;

    for (let i = this.asteroids.length - 1; i >= 0; i -= 1) {
      const ast = this.asteroids[i];
      const dx = this.holeX - ast.sprite.x;
      const dy = this.holeY - ast.sprite.y;
      const d2 = Math.max(1800, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      const a = gm / d2;

      ast.vx += (dx / d) * a * dt;
      ast.vy += (dy / d) * a * dt;
      ast.sprite.x += ast.vx * dt;
      ast.sprite.y += ast.vy * dt;

      if (d <= this.holeRadius) {
        ast.sprite.destroy();
        this.asteroids.splice(i, 1);
        this.loseLife();
        continue;
      }

      if (
        ast.sprite.x < -40 ||
        ast.sprite.x > 1000 ||
        ast.sprite.y < -40 ||
        ast.sprite.y > 580
      ) {
        ast.sprite.destroy();
        this.asteroids.splice(i, 1);
        continue;
      }

      for (const target of this.targets) {
        if (target.broken || !target.active) continue;
        if (Phaser.Math.Distance.Between(ast.sprite.x, ast.sprite.y, target.x, target.y) <= 44) {
          target.takeHit(1);
          ast.vx *= -0.75;
          ast.vy *= -0.75;
          ast.sprite.x += ast.vx * 0.04;
          ast.sprite.y += ast.vy * 0.04;
          break;
        }
      }
    }

    this.bonusElapsed += delta;
    if (this.bonusElapsed >= 9500) {
      this.bonusElapsed = 0;
      this.spawn5gBonus();
    }
  }
}
