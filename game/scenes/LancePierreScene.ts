"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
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
  private readonly anchorY = 365;
  private projectile!: Phaser.GameObjects.Container;
  private projVx = 0;
  private projVy = 0;
  private projectileFired = false;
  private isDragging = false;
  private dragPoint = { x: 145, y: 365 };
  private aimGraphics!: Phaser.GameObjects.Graphics;
  private shotsLeft = 5;
  private shotsText!: Phaser.GameObjects.Text;
  private tickerText?: Phaser.GameObjects.Text;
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
    const isWeb20 = annee === 2008;

    if (isWeb20) {
      // Tilted glossy pink NEW! badge (PDF p.3)
      const badge = this.add.container(675, 86).setAngle(-12).setDepth(6);
      badge.add(this.add.circle(0, 0, 44, 0xff2a6d, 1));
      badge.add(
        this.add
          .text(0, 0, "NEW !", {
            fontFamily: theme.canvasFont,
            fontSize: "17px",
            color: "#FFFFFF",
            fontStyle: "bold",
          })
          .setOrigin(0.5)
      );

      // Gray shelf + soft reflection under targets (PDF p.3)
      this.add.rectangle(715, 456, 360, 14, 0x94a3b8, 1);
      this.add.rectangle(715, 476, 320, 20, 0xcbd5e1, 0.35);

      // Wooden Y-slingshot (PDF p.3)
      const sling = this.add.graphics().setDepth(4);
      sling.lineStyle(12, 0x8b5a2b, 1);
      sling.lineBetween(this.anchorX, 458, this.anchorX, 396);
      sling.lineBetween(this.anchorX, 396, this.anchorX - 24, 354);
      sling.lineBetween(this.anchorX, 396, this.anchorX + 24, 354);

      // Red scrolling ticker bar at bottom (PDF p.3)
      this.add.rectangle(480, 518, 960, 44, 0xc4121a, 1).setDepth(20);
      this.tickerText = this.add
        .text(
          960,
          518,
          "▼ KRACH BOURSIER     ▼ BANQUES EN DIFFICULTÉ     ▼ MARCHÉS EN CHUTE     ▼ CASSEZ LES COFFRES",
          {
            fontFamily: theme.canvasFont,
            fontSize: "13px",
            color: "#FFFFFF",
            fontStyle: "bold",
          }
        )
        .setOrigin(0, 0.5)
        .setDepth(21);
    } else {
      // 2016 GPS capsule indicator
      this.add
        .text(850, 502, "Bonus IA : visée auto", {
          fontFamily: theme.canvasFont,
          fontSize: "12px",
          color: "#FFFFFF",
          backgroundColor: "#1E293B",
          padding: { x: 14, y: 7 },
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(15);
    }

    this.shotsText = this.add
      .text(24, 24, `Tirs : ${this.shotsLeft} / 5`, {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: isWeb20 ? "#1E293B" : "#FFFFFF",
        backgroundColor: isWeb20 ? "#FFFFFF" : "#1E88E5",
        padding: { x: 12, y: 5 },
        fontStyle: "bold",
      })
      .setDepth(15);

    this.aimGraphics = this.add.graphics().setDepth(12);

    innovations.forEach((inn, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = isWeb20 ? 595 + col * 116 : 210 + col * 270;
      const y = isWeb20 ? 392 - row * 106 : 165 + row * 165;

      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: isWeb20 ? 104 : 78,
        height: isWeb20 ? 94 : 84,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
      this.registerTarget(target);

      if (annee === 2016) {
        this.movingTargets.push({
          target,
          vx: (idx % 2 === 0 ? 1 : -1) * difficulty.targetMoveSpeed * 0.4,
        });
      }
    });

    this.buildSecondaryStructure();
    this.spawnProjectileOnSlingshot();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused || this.projectileFired || !this.projectile) return;
      if (p.x < 480 || Phaser.Math.Distance.Between(p.x, p.y, this.anchorX, this.anchorY) <= 180) {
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

    if (this.levelData.annee !== 2008) return;
    for (let i = 0; i < 4; i += 1) {
      const x = 532 + i * 116;
      const rect = this.add.rectangle(x, 422, 10, 56, 0x94a3b8, 0.65);
      this.pillars.push({ rect, broken: false });
    }
  }

  private spawnProjectileOnSlingshot(): void {
    if (this.projectile && this.projectile.active) {
      this.projectile.destroy();
    }
    const is2008 = this.levelData.annee === 2008;
    const container = this.add.container(
      is2008 ? this.anchorX : 480,
      is2008 ? this.anchorY : 458
    ).setDepth(11);

    if (is2008) {
      container.add(this.add.circle(0, 0, 14, 0xf59e0b).setStrokeStyle(2, 0x78350f));
      container.add(this.add.circle(-4, -4, 5, 0xfef08a, 0.9));
    } else {
      // 2016 White/Blue capsule with dark border (PDF p.11)
      container.add(this.add.circle(0, 0, 17, 0xffffff).setStrokeStyle(3, 0x1e293b));
      const half = this.add.graphics();
      half.fillStyle(0x1e88e5, 1);
      half.slice(0, 0, 15, Phaser.Math.DegToRad(180), Phaser.Math.DegToRad(360), false);
      half.fillPath();
      half.lineStyle(2, 0x1e293b, 1);
      half.lineBetween(-15, 0, 15, 0);
      container.add(half);
    }

    this.projectile = container;
    this.projVx = 0;
    this.projVy = 0;
    this.projectileFired = false;
    this.shotIdleTimer = 0;
    this.dragPoint = { x: container.x, y: container.y };
    this.aimGraphics.clear();
  }

  private computeLaunchVelocity(): { vx: number; vy: number } {
    const startX = this.levelData.annee === 2008 ? this.anchorX : 480;
    const startY = this.levelData.annee === 2008 ? this.anchorY : 458;
    const dx = startX - this.dragPoint.x;
    const dy = startY - this.dragPoint.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) return { vx: 0, vy: 0 };
    const powerScale = this.time.now < this.krachUntil ? 6.4 : 9.4;
    return { vx: dx * powerScale, vy: dy * powerScale };
  }

  private updateDrag(px: number, py: number): void {
    const startX = this.levelData.annee === 2008 ? this.anchorX : 480;
    const startY = this.levelData.annee === 2008 ? this.anchorY : 458;
    const dx = px - startX;
    const dy = py - startY;
    const dist = Math.min(115, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    this.dragPoint = {
      x: startX + Math.cos(angle) * dist,
      y: startY + Math.sin(angle) * dist,
    };
    this.projectile.setPosition(this.dragPoint.x, this.dragPoint.y);

    this.aimGraphics.clear();
    if (this.levelData.annee === 2008) {
      this.aimGraphics.lineStyle(3, 0x78350f, 0.9);
      this.aimGraphics.lineBetween(startX - 20, startY - 8, this.dragPoint.x, this.dragPoint.y);
      this.aimGraphics.lineBetween(startX + 20, startY - 8, this.dragPoint.x, this.dragPoint.y);
    }

    const { vx, vy } = this.computeLaunchVelocity();
    const dotColor = this.levelData.annee === 2008 ? 0xff6a00 : 0xffffff;
    for (let s = 1; s <= 16; s += 1) {
      const t = s * 0.065;
      const tx = this.dragPoint.x + vx * t;
      const ty = this.dragPoint.y + vy * t + 0.5 * this.gravity * t * t;
      if (ty > 495) break;
      this.aimGraphics.fillStyle(dotColor, Math.max(0.25, 0.95 - s * 0.04));
      this.aimGraphics.fillCircle(tx, ty, 3.5);
    }
  }

  private releaseShot(): void {
    this.aimGraphics.clear();
    let { vx, vy } = this.computeLaunchVelocity();
    if (vx === 0 && vy === 0) {
      const startX = this.levelData.annee === 2008 ? this.anchorX : 480;
      const startY = this.levelData.annee === 2008 ? this.anchorY : 458;
      this.projectile.setPosition(startX, startY);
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
    this.shotsText.setText(`Tirs : ${this.shotsLeft} / 5`);
    sound.playClick();
  }

  private spawnYearEffectOrb(): void {
    if (this.activeBonusOrb || this.isPopupOpen || this.isExternalPaused) return;
    const is2008 = this.levelData.annee === 2008;
    const orb = this.add.container(360, 120).setDepth(14);
    const bg = this.add.circle(0, 0, 20, is2008 ? 0xc4121a : 0x1e88e5, 0.95).setStrokeStyle(2, 0xffffff, 1);
    orb.add(bg);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      is2008 ? "ui:zap" : "ui:bot",
      { color: "#FFFFFF", strokeWidth: 2, size: 20 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (is2008) {
        this.krachUntil = this.time.now + 6000;
        EventBus.emit("malus:activated", { id: "krach", label: "Krach (tir faible 6s)", durationMs: 6000 });
        sound.playFail();
      } else {
        this.iaUntil = this.time.now + 5000;
        EventBus.emit("bonus:activated", { id: "ia", label: "Bonus IA : visée auto", durationMs: 5000 });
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

    if (this.tickerText && this.tickerText.active) {
      this.tickerText.x -= 65 * dt;
      if (this.tickerText.x < -this.tickerText.width) {
        this.tickerText.x = 960;
      }
    }

    for (const entry of this.movingTargets) {
      if (entry.target.broken || !entry.target.active) continue;
      const nextX = entry.target.x + entry.vx * dt;
      if (nextX < 140 || nextX > 850) {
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

        if (this.projectile.y >= 484 && this.projVy > 0) {
          this.projectile.y = 484;
          this.projVy = -Math.abs(this.projVy) * 0.55;
          this.projVx *= 0.82;
        }

        for (const p of this.pillars) {
          if (p.broken || !p.rect.active) continue;
          if (
            Math.abs(this.projectile.x - p.rect.x) <= 20 &&
            Math.abs(this.projectile.y - p.rect.y) <= 36
          ) {
            p.broken = true;
            p.rect.destroy();
            this.projVx *= 0.72;
            sound.playImpact(this.levelData.theme.sfx);
            EventBus.emit("score:add", { points: 5 });
          }
        }

        for (const t of this.targets) {
          if (t.broken || !t.active) continue;
          if (Phaser.Math.Distance.Between(this.projectile.x, this.projectile.y, t.x, t.y) <= 52) {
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
        (this.shotIdleTimer >= 1100 && speed < 45 && this.projectile.y >= 476) ||
        this.projectile.x > 980 ||
        this.projectile.x < -30
      ) {
        if (this.shotsLeft > 0) {
          this.spawnProjectileOnSlingshot();
        } else {
          this.shotsLeft = 5;
          this.shotsText.setText(`Tirs : ${this.shotsLeft} / 5`);
          this.buildSecondaryStructure();
          this.spawnProjectileOnSlingshot();
          this.loseLife();
        }
      }
    }
  }
}
