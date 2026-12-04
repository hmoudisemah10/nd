"use client";

import * as Phaser from "phaser";
import type { Innovation, InnovationType } from "@/types/innovation";
import type { YearTheme } from "@/game/core/themes";
import { sound } from "@/game/core/sound";

export type TargetSkin = "default" | "pixel" | "ice" | "lab" | "holo";

export interface InnovationTargetConfig {
  scene: Phaser.Scene;
  x: number;
  y: number;
  innovation: Innovation;
  maxHits: number;
  theme: YearTheme;
  onHit?: (target: InnovationTarget, remaining: number) => void;
  onBreak?: (target: InnovationTarget) => void;
}

export class InnovationTarget extends Phaser.GameObjects.Container {
  public readonly innovationId: string;
  public readonly innovationName: string;
  public readonly maxHits: number;
  public hits = 0;
  public readonly icone: string;
  public readonly innovationType: InnovationType;
  public broken = false;

  private readonly theme: YearTheme;
  private readonly boxWidth = 86;
  private readonly boxHeight = 76;
  private readonly halo: Phaser.GameObjects.Rectangle;
  private readonly bodyRect: Phaser.GameObjects.Rectangle;
  private readonly cracks: Phaser.GameObjects.Graphics;
  private readonly iconText: Phaser.GameObjects.Text;
  private readonly healthBg: Phaser.GameObjects.Rectangle;
  private readonly healthFill: Phaser.GameObjects.Rectangle;
  private readonly onHitCb?: (target: InnovationTarget, remaining: number) => void;
  private readonly onBreakCb?: (target: InnovationTarget) => void;
  private currentSkin: TargetSkin = "default";

  constructor(config: InnovationTargetConfig) {
    super(config.scene, config.x, config.y);

    this.innovationId = config.innovation.id;
    this.innovationName = config.innovation.nom;
    this.maxHits = Math.max(1, config.maxHits);
    this.icone = config.innovation.icone;
    this.innovationType = config.innovation.type;
    this.theme = config.theme;
    this.onHitCb = config.onHit;
    this.onBreakCb = config.onBreak;

    const haloColor = this.innovationType === "positive" ? 0x10b981 : 0xf43f5e;
    this.halo = config.scene.add
      .rectangle(0, 0, this.boxWidth + 8, this.boxHeight + 8)
      .setStrokeStyle(2, haloColor, 0.45)
      .setFillStyle(haloColor, 0.08);

    this.bodyRect = config.scene.add
      .rectangle(0, 0, this.boxWidth, this.boxHeight, 0x22c55e, 0.92)
      .setStrokeStyle(2, this.theme.primaryHex, 0.95);

    this.cracks = config.scene.add.graphics();

    this.iconText = config.scene.add
      .text(0, -6, this.icone, {
        fontSize: "30px",
      })
      .setOrigin(0.5);

    this.healthBg = config.scene.add
      .rectangle(0, this.boxHeight / 2 - 9, 58, 5, 0x0f172a, 0.85)
      .setOrigin(0.5);

    this.healthFill = config.scene.add
      .rectangle(-29, this.boxHeight / 2 - 9, 58, 5, 0x22c55e, 1)
      .setOrigin(0, 0.5);

    this.add([
      this.halo,
      this.bodyRect,
      this.cracks,
      this.iconText,
      this.healthBg,
      this.healthFill,
    ]);

    this.setSize(this.boxWidth, this.boxHeight);
    this.setInteractive({ useHandCursor: true });
    this.updateVisualState();

    config.scene.add.existing(this);
  }

  skin(variant: TargetSkin): this {
    this.currentSkin = variant;
    if (variant === "ice") {
      this.bodyRect.setStrokeStyle(2, 0xe0f2fe, 1);
    } else if (variant === "holo") {
      this.bodyRect.setStrokeStyle(2, 0x22d3ee, 1);
    } else if (variant === "pixel") {
      this.bodyRect.setStrokeStyle(3, 0xa3e635, 1);
    } else if (variant === "lab") {
      this.bodyRect.setStrokeStyle(2, 0x93c5fd, 1);
    }
    return this;
  }

  takeHit(damage = 1): boolean {
    if (this.broken) return true;

    this.hits = Math.min(this.maxHits, this.hits + Math.max(1, damage));
    const remaining = Math.max(0, this.maxHits - this.hits);

    if (this.hits >= this.maxHits) {
      this.breakTarget();
      return true;
    }

    sound.playImpact(this.theme.sfx);
    this.updateVisualState();
    this.playShake();
    this.onHitCb?.(this, remaining);
    return false;
  }

  instantBreak(): void {
    if (this.broken) return;
    this.hits = this.maxHits;
    this.breakTarget();
  }

  private updateVisualState(): void {
    const ratio = this.hits / this.maxHits;
    let color = 0x22c55e; // green
    if (ratio >= 0.75) {
      color = 0xef4444; // red
    } else if (ratio >= 0.5) {
      color = 0xf97316; // orange
    } else if (ratio >= 0.25) {
      color = 0xfacc15; // yellow
    }

    if (this.currentSkin === "ice" && ratio === 0) {
      color = 0x38bdf8;
    }

    this.bodyRect.setFillStyle(color, 0.9);
    const hpRatio = Math.max(0, 1 - ratio);
    this.healthFill.width = 58 * hpRatio;
    this.healthFill.setFillStyle(color, 1);

    this.drawCracks(ratio);
  }

  private drawCracks(ratio: number): void {
    this.cracks.clear();
    if (ratio <= 0) return;

    this.cracks.lineStyle(2, 0x0f172a, 0.85);
    const steps = Math.ceil(ratio * 4);

    if (steps >= 1) {
      this.cracks.beginPath();
      this.cracks.moveTo(-26, -24);
      this.cracks.lineTo(-10, -8);
      this.cracks.lineTo(-16, 4);
      this.cracks.strokePath();
    }
    if (steps >= 2) {
      this.cracks.beginPath();
      this.cracks.moveTo(26, -20);
      this.cracks.lineTo(12, -2);
      this.cracks.lineTo(20, 12);
      this.cracks.strokePath();
    }
    if (steps >= 3) {
      this.cracks.beginPath();
      this.cracks.moveTo(-18, 22);
      this.cracks.lineTo(0, 6);
      this.cracks.lineTo(14, 22);
      this.cracks.strokePath();
    }
    if (steps >= 4) {
      this.cracks.beginPath();
      this.cracks.moveTo(0, -28);
      this.cracks.lineTo(-4, 0);
      this.cracks.lineTo(6, 18);
      this.cracks.strokePath();
    }
  }

  private playShake(): void {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !this.scene?.tweens) return;

    const originX = this.x;
    this.scene.tweens.add({
      targets: this,
      x: originX + 5,
      duration: 38,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        if (this.active) {
          this.x = originX;
        }
      },
    });
  }

  private breakTarget(): void {
    this.broken = true;
    sound.playBreak(this.theme.sfx);
    this.spawnExplosion();
    this.onBreakCb?.(this);
    this.destroy();
  }

  private spawnExplosion(): void {
    if (!this.scene) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const count = reduced ? 4 : 12;
    const colors = this.theme.particles;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const dist = 30 + Math.random() * 45;
      const color = colors[i % colors.length];
      const dot = this.scene.add.circle(this.x, this.y, 4 + Math.random() * 3, color, 1);
      this.scene.tweens.add({
        targets: dot,
        x: this.x + Math.cos(angle) * dist,
        y: this.y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 360,
        ease: "Cubic.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }
}
