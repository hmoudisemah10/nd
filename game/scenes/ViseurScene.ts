"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface DriftingTarget {
  target: InnovationTarget;
  vx: number;
  vy: number;
}

export class ViseurScene extends BaseMiniGame {
  private scopeX = 480;
  private scopeY = 270;
  private scopeRadius = 96;
  private maskGraphics!: Phaser.GameObjects.Graphics;
  private reticleGraphics!: Phaser.GameObjects.Graphics;
  private movingTargets: DriftingTarget[] = [];
  private consecutiveMisses = 0;
  private missText!: Phaser.GameObjects.Text;
  private cooldownUntil = 0;
  private revealUntil = 0;
  private bonusElapsed = 0;
  private bonusOrb?: Phaser.GameObjects.Container;
  private polaroidCount = 0;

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
    this.polaroidCount = 0;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isJwst = annee === 2021;

    if (isJwst) {
      for (let i = 0; i < 45; i += 1) {
        this.add
          .circle(
            Phaser.Math.Between(10, 950),
            Phaser.Math.Between(10, 530),
            Phaser.Math.Between(1, 2),
            0xfef08a,
            0.55
          )
          .setDepth(1);
      }
    }

    // Dark ambient vignette rendered BELOW targets so illuminated targets stay crisp!
    this.maskGraphics = this.add.graphics().setDepth(4);
    this.reticleGraphics = this.add.graphics().setDepth(14);

    innovations.forEach((inn, idx) => {
      const x = Phaser.Math.Between(130, 830);
      const y = Phaser.Math.Between(110, 440);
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
      target.setDepth(8).setAlpha(0.18);
      this.registerTarget(target);

      const angle = (idx * 1.4) % (Math.PI * 2);
      const speed = difficulty.targetsMove ? difficulty.targetMoveSpeed * 0.45 : 18;
      this.movingTargets.push({
        target,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      });
    });

    this.addSceneHeader(
      `${annee} • ${isJwst ? "Télescope James Webb" : "Appareil Photo Polaroid"}`,
      "Balayez avec le viseur lumineux et cliquez sur les cibles !"
    );

    this.missText = this.add
      .text(940, 14, "Tirs ratés : 0 / 3", {
        fontFamily: theme.canvasFont,
        fontSize: "13px",
        color: "#fca5a5",
        backgroundColor: "rgba(2, 6, 23, 0.78)",
        padding: { x: 8, y: 4 },
        fontStyle: "bold",
      })
      .setOrigin(1, 0)
      .setDepth(20);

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
    // Shutter ring flash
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
      if (Phaser.Math.Distance.Between(x, y, t.x, t.y) <= 58) {
        hitAny = true;
        t.takeHit(1);
        break;
      }
    }

    if (hitAny) {
      this.consecutiveMisses = 0;
      this.missText.setText("Tirs ratés : 0 / 3");
      if (this.levelData.annee === 2010 && this.polaroidCount < 5) {
        this.polaroidCount += 1;
        this.add
          .rectangle(46 + this.polaroidCount * 22, 488, 30, 38, 0xfef3c7, 0.92)
          .setStrokeStyle(2, 0xf59e0b, 0.8)
          .setAngle(Phaser.Math.Between(-12, 12))
          .setDepth(15);
      }
    } else {
      this.consecutiveMisses += 1;
      this.missText.setText(`Tirs ratés : ${this.consecutiveMisses} / 3`);
      sound.playFail();
      if (this.consecutiveMisses >= 3) {
        this.consecutiveMisses = 0;
        this.missText.setText("Tirs ratés : 0 / 3");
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
    const bg = this.add.circle(0, 0, 22, isFlash ? 0xfacc15 : 0xef4444, 0.95).setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, isFlash ? "⚡" : "🔴", { fontSize: "20px" }).setOrigin(0.5);
    orb.add([bg, ico]);
    orb.setSize(44, 44).setInteractive({ useHandCursor: true });

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      const dur = isFlash ? 2200 : 3200;
      this.revealUntil = this.time.now + dur;
      EventBus.emit("bonus:activated", {
        id: isFlash ? "flash" : "infrarouge",
        label: isFlash ? "⚡ Flash (2s)" : "🔴 Infrarouge (3s)",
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

    for (const entry of this.movingTargets) {
      const t = entry.target;
      if (t.broken || !t.active) continue;
      t.x += entry.vx * dt;
      t.y += entry.vy * dt;
      if (t.x < 90 || t.x > 870) {
        entry.vx *= -1;
        t.x = Phaser.Math.Clamp(t.x, 90, 870);
      }
      if (t.y < 95 || t.y > 460) {
        entry.vy *= -1;
        t.y = Phaser.Math.Clamp(t.y, 95, 460);
      }
      const inScope =
        Phaser.Math.Distance.Between(t.x, t.y, this.scopeX, this.scopeY) <= this.scopeRadius + 32;
      t.setAlpha(revealed || inScope ? 1 : 0.14);
    }

    this.maskGraphics.clear();
    if (!revealed) {
      this.maskGraphics.fillStyle(0x020617, 0.55);
      this.maskGraphics.fillRect(0, 0, 960, 540);
      this.maskGraphics.fillStyle(this.levelData.theme.primaryHex, 0.14);
      this.maskGraphics.fillCircle(this.scopeX, this.scopeY, this.scopeRadius);
    }

    this.reticleGraphics.clear();
    const ringColor = this.levelData.annee === 2021 ? 0xfacc15 : 0xfbbf24;
    this.reticleGraphics.lineStyle(2.5, ringColor, 0.95);
    this.reticleGraphics.strokeCircle(this.scopeX, this.scopeY, this.scopeRadius);
    this.reticleGraphics.lineBetween(this.scopeX - 18, this.scopeY, this.scopeX + 18, this.scopeY);
    this.reticleGraphics.lineBetween(this.scopeX, this.scopeY - 18, this.scopeX, this.scopeY + 18);

    this.bonusElapsed += delta;
    if (this.bonusElapsed >= 9000) {
      this.bonusElapsed = 0;
      this.spawnRevealBonus();
    }
  }
}
