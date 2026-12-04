"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface DriftingTarget {
  target: InnovationTarget;
  vx: number;
  vy: number;
}

export class ViseurScene extends BaseMiniGame {
  private scopeX = 480;
  private scopeY = 270;
  private scopeRadius = 110;
  private maskGraphics!: Phaser.GameObjects.Graphics;
  private reticleGraphics!: Phaser.GameObjects.Graphics;
  private movingTargets: DriftingTarget[] = [];
  private consecutiveMisses = 0;
  private missText!: Phaser.GameObjects.Text;
  private cooldownUntil = 0;
  private revealUntil = 0;
  private bonusElapsed = 0;
  private bonusOrb?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: "ViseurScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.movingTargets = [];
    this.consecutiveMisses = 0;
    this.cooldownUntil = 0;
    this.revealUntil = 0;
    this.bonusElapsed = 0;
    this.bonusOrb = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isJwst = annee === 2021;

    this.maskGraphics = this.add.graphics().setDepth(4);
    this.reticleGraphics = this.add.graphics().setDepth(14);

    innovations.forEach((inn, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 190 + col * 290 + (row % 2) * 55;
      const y = 145 + row * 215;
      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: isJwst ? 104 : 112,
        height: isJwst ? 96 : 118,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
      if (!isJwst) {
        target.setAngle(idx % 2 === 0 ? -5 : 4);
      }
      target.setDepth(8).setDimmed(true);
      this.registerTarget(target);

      const angle = (idx * 1.4) % (Math.PI * 2);
      const speed = difficulty.targetsMove ? difficulty.targetMoveSpeed * 0.45 : 16;
      this.movingTargets.push({
        target,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      });
    });

    if (isJwst) {
      this.missText = this.add
        .text(930, 504, "Ratés 0 / 3", {
          fontFamily: theme.canvasFont,
          fontSize: "12px",
          color: "#FFD27A",
          backgroundColor: "rgba(255,255,255,0.1)",
          padding: { x: 10, y: 5 },
        })
        .setOrigin(1, 0.5)
        .setDepth(20);
    } else {
      // Metallic round button + miss box on 2010 leather (PDF p.5)
      const trigBtn = this.add
        .rectangle(760, 488, 150, 42, 0xcbd5e1, 1)
        .setStrokeStyle(2, 0x64748b, 1)
        .setDepth(20);
      this.add
        .text(760, 488, "Déclencher", {
          fontFamily: theme.canvasFont,
          fontSize: "14px",
          color: "#1E293B",
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(21);
      void trigBtn;

      this.add
        .rectangle(885, 488, 78, 42, 0x26170d, 0.95)
        .setStrokeStyle(1.5, 0xffd27a, 0.7)
        .setDepth(20);
      this.missText = this.add
        .text(885, 488, "0 ratés", {
          fontFamily: theme.canvasFont,
          fontSize: "12px",
          color: "#F3E6CF",
        })
        .setOrigin(0.5)
        .setDepth(21);
    }

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      this.scopeX = p.x;
      this.scopeY = p.y;
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (this.time.now < this.cooldownUntil) return;
      this.cooldownUntil = this.time.now + 280;
      this.scopeX = p.x;
      this.scopeY = p.y;
      this.fireShot(p.x, p.y);
    });
  }

  private fireShot(x: number, y: number): void {
    const flash = this.add
      .circle(x, y, this.scopeRadius * 0.85, 0xffffff, 0.25)
      .setDepth(16);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.15,
      duration: 200,
      onComplete: () => flash.destroy(),
    });

    let hitAny = false;
    for (const entry of this.movingTargets) {
      const t = entry.target;
      if (t.broken || !t.active) continue;
      if (Phaser.Math.Distance.Between(x, y, t.x, t.y) <= 64) {
        hitAny = true;
        t.takeHit(1);
        break;
      }
    }

    if (hitAny) {
      this.consecutiveMisses = 0;
      this.missText.setText(this.levelData.annee === 2021 ? "Ratés 0 / 3" : "0 ratés");
    } else {
      this.consecutiveMisses += 1;
      this.missText.setText(
        this.levelData.annee === 2021
          ? `Ratés ${this.consecutiveMisses} / 3`
          : `${this.consecutiveMisses} ratés`
      );
      sound.playFail();
      if (this.consecutiveMisses >= 3) {
        this.consecutiveMisses = 0;
        this.missText.setText(this.levelData.annee === 2021 ? "Ratés 0 / 3" : "0 ratés");
        this.loseLife();
      }
    }
  }

  private spawnRevealBonus(): void {
    if (this.bonusOrb || this.isPopupOpen || this.isExternalPaused) return;
    const isFlash = this.levelData.annee === 2010;
    const orb = this.add
      .container(Phaser.Math.Between(140, 820), Phaser.Math.Between(120, 420))
      .setDepth(22);
    const bg = this.add
      .circle(0, 0, 22, isFlash ? 0xffd27a : 0xef4444, 0.95)
      .setStrokeStyle(2, 0xffffff, 1);
    orb.add(bg);
    orb.setSize(44, 44).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      isFlash ? "ui:zap" : "ui:radar",
      { color: isFlash ? "#1C1917" : "#FFFFFF", strokeWidth: 2.2, size: 22 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      const dur = isFlash ? 2200 : 3200;
      this.revealUntil = this.time.now + dur;
      EventBus.emit("bonus:activated", {
        id: isFlash ? "flash" : "infrarouge",
        label: isFlash ? "Flash prêt (2s)" : "Infrarouge actif",
        durationMs: dur,
      });
      sound.playSuccess();
      orb.destroy();
      this.bonusOrb = undefined;
    });

    this.bonusOrb = orb;
    this.time.delayedCall(5500, () => {
      if (orb.active) orb.destroy();
      if (this.bonusOrb === orb) this.bonusOrb = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    const revealed = this.time.now < this.revealUntil;
    const isJwst = this.levelData.annee === 2021;

    for (const entry of this.movingTargets) {
      const t = entry.target;
      if (t.broken || !t.active) continue;
      t.x += entry.vx * dt;
      t.y += entry.vy * dt;
      if (t.x < 105 || t.x > 855) {
        entry.vx *= -1;
        t.x = Phaser.Math.Clamp(t.x, 105, 855);
      }
      if (t.y < 95 || t.y > 445) {
        entry.vy *= -1;
        t.y = Phaser.Math.Clamp(t.y, 95, 445);
      }
      const inScope =
        Phaser.Math.Distance.Between(t.x, t.y, this.scopeX, this.scopeY) <= this.scopeRadius + 36;
      t.setDimmed(!(revealed || inScope));
    }

    this.maskGraphics.clear();
    if (!revealed && !isJwst) {
      this.maskGraphics.fillStyle(0x0c0805, 0.72);
      this.maskGraphics.fillRect(0, 0, 960, 540);
      this.maskGraphics.fillStyle(0x1f2419, 0.85);
      this.maskGraphics.fillCircle(this.scopeX, this.scopeY, this.scopeRadius);
    }

    this.reticleGraphics.clear();
    this.reticleGraphics.lineStyle(2.5, 0xffd27a, 0.96);
    if (isJwst) {
      // Hexagonal JWST Mirror reticle (PDF p.16)
      const pts: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < 6; i += 1) {
        const ang = (Math.PI / 3) * i - Math.PI / 2;
        pts.push(
          new Phaser.Math.Vector2(
            this.scopeX + Math.cos(ang) * this.scopeRadius,
            this.scopeY + Math.sin(ang) * this.scopeRadius
          )
        );
      }
      this.reticleGraphics.strokePoints(pts, true);
      const r = this.scopeRadius;
      this.reticleGraphics.lineBetween(this.scopeX - r - 18, this.scopeY, this.scopeX - r + 14, this.scopeY);
      this.reticleGraphics.lineBetween(this.scopeX + r - 14, this.scopeY, this.scopeX + r + 18, this.scopeY);
      this.reticleGraphics.lineBetween(this.scopeX, this.scopeY - r - 18, this.scopeX, this.scopeY - r + 14);
      this.reticleGraphics.lineBetween(this.scopeX, this.scopeY + r - 14, this.scopeX, this.scopeY + r + 18);
    } else {
      // Polaroid darkroom circular gold reticle (PDF p.5)
      const r = this.scopeRadius;
      this.reticleGraphics.strokeCircle(this.scopeX, this.scopeY, r);
      this.reticleGraphics.lineBetween(this.scopeX - r + 14, this.scopeY, this.scopeX - 36, this.scopeY);
      this.reticleGraphics.lineBetween(this.scopeX + 36, this.scopeY, this.scopeX + r - 14, this.scopeY);
      this.reticleGraphics.lineBetween(this.scopeX, this.scopeY - r + 14, this.scopeX, this.scopeY - 36);
      this.reticleGraphics.lineBetween(this.scopeX, this.scopeY + 36, this.scopeX, this.scopeY + r - 14);
      this.reticleGraphics.lineStyle(1.5, 0xffd27a, 0.75);
      this.reticleGraphics.strokeRect(this.scopeX - 24, this.scopeY - 24, 48, 48);
    }

    this.bonusElapsed += delta;
    if (this.bonusElapsed >= 9000) {
      this.bonusElapsed = 0;
      this.spawnRevealBonus();
    }
  }
}
