"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface MovingTarget {
  target: InnovationTarget;
  vx: number;
}

interface PillarBlock {
  rect: Phaser.GameObjects.Rectangle;
  broken: boolean;
}

export class LancePierreScene extends BaseMiniGame {
  private readonly anchorX = 145;
  private readonly anchorY = 400;
  private projectile!: Phaser.GameObjects.Arc;
  private projVx = 0;
  private projVy = 0;
  private projectileFired = false;
  private isDragging = false;
  private dragPoint = { x: 145, y: 400 };
  private aimGraphics!: Phaser.GameObjects.Graphics;
  private shotsLeft = 5;
  private shotsText!: Phaser.GameObjects.Text;
  private pillars: PillarBlock[] = [];
  private movingTargets: MovingTarget[] = [];
  private hitCooldownMap = new Map<InnovationTarget, number>();
  private krachUntil = 0;
  private iaUntil = 0;
  private bonusElapsed = 0;
  private activeBonusOrb?: Phaser.GameObjects.Container;
  private shotIdleTimer = 0;
  private readonly gravity = 580;

  constructor() {
    super({ key: "LancePierreScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.shotsLeft = 5;
    this.projectileFired = false;
    this.isDragging = false;
    this.projVx = 0;
    this.projVy = 0;
    this.pillars = [];
    this.movingTargets = [];
    this.hitCooldownMap.clear();
    this.krachUntil = 0;
    this.iaUntil = 0;
    this.bonusElapsed = 0;
    this.activeBonusOrb = undefined;
    this.shotIdleTimer = 0;

    const { annee, innovations, theme, difficulty } = this.levelData;

    if (annee === 2008) {
      this.add.rectangle(480, 18, 960, 28, 0x7f1d1d, 0.85);
      this.add
        .text(480, 18, "📉 KRACH 2008 • DOW −777 • CASSEZ LES COFFRES-FORTS !", {
          fontFamily: theme.canvasFont,
          fontSize: "12px",
          color: "#fecaca",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
    } else {
      this.addSceneHeader(
        `${annee} • ${theme.eraLabel}`,
        "Tirez vers l'arrière à gauche puis relâchez pour viser les cibles !"
      );
    }

    // Ground
    this.add.rectangle(480, 526, 960, 28, theme.primaryHex, 0.28).setStrokeStyle(1.5, theme.primaryHex, 0.6);

    // Slingshot fork
    this.add.rectangle(this.anchorX, 460, 14, 110, 0x92400e).setStrokeStyle(1.5, 0xfbbf24, 0.5);
    this.add.circle(this.anchorX, this.anchorY, 8, theme.accentHex, 0.9);

    this.shotsText = this.add
      .text(20, 44, `Projectiles : ${this.shotsLeft} / 5`, {
        fontFamily: theme.canvasFont,
        fontSize: "13px",
        color: "#fde047",
        backgroundColor: "rgba(2, 6, 23, 0.78)",
        padding: { x: 8, y: 4 },
        fontStyle: "bold",
      })
      .setDepth(15);

    this.aimGraphics = this.add.graphics().setDepth(12);

    innovations.forEach((inn, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 570 + col * 130;
      const y = 418 - row * 128;

      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
      target.setScale(0.84);
      this.registerTarget(target);

      if (annee === 2016) {
        this.movingTargets.push({
          target,
          vx: (idx % 2 === 0 ? 1 : -1) * difficulty.targetMoveSpeed * 0.45,
        });
      }
    });

    this.buildSecondaryStructure();
    this.spawnProjectileOnSlingshot();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused || this.projectileFired || !this.projectile) return;
      if (p.x < 460 || Phaser.Math.Distance.Between(p.x, p.y, this.anchorX, this.anchorY) <= 160) {
        this.isDragging = true;
        this.updateDrag(p.x, p.y);
      }
    });

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      this.updateDrag(p.x, p.y);
    });

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.releaseShot();
    });
  }

  private buildSecondaryStructure(): void {
    for (const block of this.pillars) {
      if (block.rect.active) block.rect.destroy();
    }
    this.pillars = [];

    const color = this.levelData.annee === 2008 ? 0x64748b : 0x38bdf8;
    for (let i = 0; i < 4; i += 1) {
      const x = 510 + i * 130;
      const rect = this.add
        .rectangle(x, 466, 18, 92, color, 0.72)
        .setStrokeStyle(1.5, 0xffffff, 0.45);
      this.pillars.push({ rect, broken: false });
    }
  }

  private spawnProjectileOnSlingshot(): void {
    if (this.projectile && this.projectile.active) {
      this.projectile.destroy();
    }
    const color = this.levelData.annee === 2008 ? 0xfacc15 : 0xf43f5e;
    this.projectile = this.add
      .circle(this.anchorX, this.anchorY, 13, color)
      .setStrokeStyle(2.5, 0xffffff, 0.95)
      .setDepth(11);
    this.projVx = 0;
    this.projVy = 0;
    this.projectileFired = false;
    this.shotIdleTimer = 0;
    this.dragPoint = { x: this.anchorX, y: this.anchorY };
    this.aimGraphics.clear();
  }

  private computeLaunchVelocity(): { vx: number; vy: number } {
    const dx = this.anchorX - this.dragPoint.x;
    const dy = this.anchorY - this.dragPoint.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) return { vx: 0, vy: 0 };
    const powerScale = this.time.now < this.krachUntil ? 6.2 : 9.2;
    return { vx: dx * powerScale, vy: dy * powerScale };
  }

  private updateDrag(px: number, py: number): void {
    const dx = px - this.anchorX;
    const dy = py - this.anchorY;
    const dist = Math.min(115, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    this.dragPoint = {
      x: this.anchorX + Math.cos(angle) * dist,
      y: this.anchorY + Math.sin(angle) * dist,
    };
    this.projectile.setPosition(this.dragPoint.x, this.dragPoint.y);

    this.aimGraphics.clear();
    this.aimGraphics.lineStyle(3, 0xfde047, 0.9);
    this.aimGraphics.lineBetween(this.anchorX - 8, this.anchorY, this.dragPoint.x, this.dragPoint.y);
    this.aimGraphics.lineBetween(this.anchorX + 8, this.anchorY, this.dragPoint.x, this.dragPoint.y);

    const { vx, vy } = this.computeLaunchVelocity();
    for (let s = 1; s <= 16; s += 1) {
      const t = s * 0.065;
      const tx = this.dragPoint.x + vx * t;
      const ty = this.dragPoint.y + vy * t + 0.5 * this.gravity * t * t;
      if (ty > 515) break;
      this.aimGraphics.fillStyle(0xffffff, Math.max(0.15, 0.9 - s * 0.045));
      this.aimGraphics.fillCircle(tx, ty, 3);
    }
  }

  private releaseShot(): void {
    this.aimGraphics.clear();
    let { vx, vy } = this.computeLaunchVelocity();
    if (vx === 0 && vy === 0) {
      this.projectile.setPosition(this.anchorX, this.anchorY);
      return;
    }

    if (this.time.now < this.iaUntil) {
      const next = this.targets.find((t) => !t.broken && t.active);
      if (next) {
        const ang = Phaser.Math.Angle.Between(this.projectile.x, this.projectile.y, next.x, next.y - 60);
        const spd = Math.max(680, Math.hypot(vx, vy));
        vx = Math.cos(ang) * spd;
        vy = Math.sin(ang) * spd;
      }
    }

    this.projVx = vx;
    this.projVy = vy;
    this.projectileFired = true;
    this.shotsLeft -= 1;
    this.shotsText.setText(`Projectiles : ${this.shotsLeft} / 5`);
    sound.playClick();
  }

  private spawnYearEffectOrb(): void {
    if (this.activeBonusOrb || this.isPopupOpen || this.isExternalPaused) return;
    const is2008 = this.levelData.annee === 2008;
    const orb = this.add.container(360, 110);
    const bg = this.add.circle(0, 0, 20, is2008 ? 0xef4444 : 0x06b6d4, 0.9).setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, is2008 ? "📉" : "🤖", { fontSize: "20px" }).setOrigin(0.5);
    orb.add([bg, ico]);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (is2008) {
        this.krachUntil = this.time.now + 6000;
        EventBus.emit("malus:activated", { id: "krach", label: "📉 Krach (tir faible 6s)", durationMs: 6000 });
        sound.playFail();
      } else {
        this.iaUntil = this.time.now + 5000;
        EventBus.emit("bonus:activated", { id: "ia", label: "🤖 IA (visée auto 5s)", durationMs: 5000 });
        sound.playSuccess();
      }
      orb.destroy();
      this.activeBonusOrb = undefined;
    });

    this.activeBonusOrb = orb;
    this.time.delayedCall(6000, () => {
      if (orb.active) orb.destroy();
      if (this.activeBonusOrb === orb) this.activeBonusOrb = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    const now = this.time.now;

    for (const entry of this.movingTargets) {
      if (entry.target.broken || !entry.target.active) continue;
      const nextX = entry.target.x + entry.vx * dt;
      if (nextX < 520 || nextX > 890) {
        entry.vx *= -1;
      } else {
        entry.target.setPosition(nextX, entry.target.y);
      }
    }

    this.bonusElapsed += delta;
    if (this.bonusElapsed >= 9500) {
      this.bonusElapsed = 0;
      this.spawnYearEffectOrb();
    }

    if (this.projectileFired && this.projectile) {
      this.shotIdleTimer += delta;
      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let s = 0; s < subSteps; s += 1) {
        this.projVy += this.gravity * subDt;
        this.projectile.x += this.projVx * subDt;
        this.projectile.y += this.projVy * subDt;

        // Ground bounce
        if (this.projectile.y >= 500 && this.projVy > 0) {
          this.projectile.y = 500;
          this.projVy = -Math.abs(this.projVy) * 0.55;
          this.projVx *= 0.82;
        }

        // Check pillar collisions
        for (const p of this.pillars) {
          if (p.broken || !p.rect.active) continue;
          if (
            Math.abs(this.projectile.x - p.rect.x) <= 22 &&
            Math.abs(this.projectile.y - p.rect.y) <= 56
          ) {
            p.broken = true;
            p.rect.destroy();
            this.projVx *= 0.72;
            sound.playImpact(this.levelData.theme.sfx);
            EventBus.emit("score:add", { points: 5 });
          }
        }

        // Check InnovationTarget hits
        for (const t of this.targets) {
          if (t.broken || !t.active) continue;
          if (Phaser.Math.Distance.Between(this.projectile.x, this.projectile.y, t.x, t.y) <= 50) {
            if (now >= (this.hitCooldownMap.get(t) ?? 0)) {
              this.hitCooldownMap.set(t, now + 220);
              const speed = Math.hypot(this.projVx, this.projVy);
              const dmg = speed > 420 ? 2 : 1;
              this.projVx *= -0.55;
              this.projVy *= 0.7;
              t.takeHit(dmg);
              break;
            }
          }
        }
      }

      const speed = Math.hypot(this.projVx, this.projVy);
      if (
        this.shotIdleTimer >= 3400 ||
        (this.shotIdleTimer >= 1100 && speed < 45 && this.projectile.y >= 492) ||
        this.projectile.x > 980 ||
        this.projectile.x < -30
      ) {
        if (this.shotsLeft > 0) {
          this.spawnProjectileOnSlingshot();
        } else {
          this.shotsLeft = 5;
          this.shotsText.setText(`Projectiles : ${this.shotsLeft} / 5`);
          this.buildSecondaryStructure();
          this.spawnProjectileOnSlingshot();
          this.loseLife();
        }
      }
    }
  }
}
