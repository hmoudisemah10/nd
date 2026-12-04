"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface Asteroid {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
}

export class GolfGravitationnelScene extends BaseMiniGame {
  private readonly launchX = 85;
  private readonly launchY = 470;
  private readonly holeX = 480;
  private readonly holeY = 270;
  private readonly holeRadius = 42;
  private asteroids: Asteroid[] = [];
  private isDragging = false;
  private dragStart = { x: 85, y: 470 };
  private dragPos = { x: 85, y: 470 };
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

    const { innovations, theme, difficulty } = this.levelData;

    // Glowing orange halo + tilted accretion ring + pure black center (PDF p.14)
    this.add.circle(this.holeX, this.holeY, 96, 0xff9f0a, 0.14);
    this.add.circle(this.holeX, this.holeY, 72, 0xff9f0a, 0.28);
    this.add.circle(this.holeX, this.holeY, 54, 0xff9f0a, 0.65);
    this.add.circle(this.holeX, this.holeY, this.holeRadius, 0x000000, 1);

    const ring = this.add.ellipse(this.holeX, this.holeY, 260, 44);
    ring.setStrokeStyle(3.5, 0xff9f0a, 0.88).setAngle(-11);

    // Gray launch asteroid orb at bottom-left
    this.add.circle(this.launchX, this.launchY, 15, 0x9ca3af, 1);
    this.previewGraphics = this.add.graphics().setDepth(12);

    // Rounded dark cards around black hole (PDF p.14)
    const positions = [
      { x: 225, y: 125 },
      { x: 705, y: 155 },
      { x: 830, y: 295 },
      { x: 235, y: 375 },
      { x: 675, y: 410 },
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
        width: 156,
        height: 82,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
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

    this.previewGraphics.lineStyle(2, 0xff9f0a, 0.85);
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
        this.previewGraphics.fillStyle(0xffffff, Math.max(0.2, 0.95 - f / 48));
        this.previewGraphics.fillCircle(x, y, 2.5);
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
      const sprite = this.add.circle(this.launchX, this.launchY, 10, 0xd1d5db);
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
    const orb = this.add.container(Phaser.Math.Between(220, 740), 65).setDepth(14);
    const bg = this.add.circle(0, 0, 20, 0xff9f0a, 0.95).setStrokeStyle(2, 0xffffff, 1);
    orb.add(bg);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      "ui:signal",
      { color: "#000000", strokeWidth: 2.2, size: 20 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.doubleShotActive = true;
      EventBus.emit("bonus:activated", {
        id: "5g",
        label: "5G · tir double",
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
        if (
          Math.abs(ast.sprite.x - target.x) <= 84 &&
          Math.abs(ast.sprite.y - target.y) <= 48
        ) {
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
