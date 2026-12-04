"use client";

import * as Phaser from "phaser";
import type { Innovation, InnovationType } from "@/types/innovation";
import type { YearTheme } from "@/game/core/themes";
import { sound } from "@/game/core/sound";

export type TargetSkin =
  | "default"
  | "pixel"
  | "glossy"
  | "voxel"
  | "flat"
  | "ice"
  | "lab"
  | "glass"
  | "holo";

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
  private readonly haloGraphics: Phaser.GameObjects.Graphics;
  private readonly bodyGraphics: Phaser.GameObjects.Graphics;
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
    this.currentSkin = config.theme.targetSkin ?? "default";

    this.haloGraphics = config.scene.add.graphics();
    this.bodyGraphics = config.scene.add.graphics();
    this.cracks = config.scene.add.graphics();

    this.iconText = config.scene.add
      .text(0, -6, this.icone, {
        fontSize: "28px",
      })
      .setOrigin(0.5);

    this.healthBg = config.scene.add
      .rectangle(0, this.boxHeight / 2 - 10, 54, 5, 0x020617, 0.85)
      .setOrigin(0.5);

    this.healthFill = config.scene.add
      .rectangle(-27, this.boxHeight / 2 - 10, 54, 5, 0x22c55e, 1)
      .setOrigin(0, 0.5);

    this.add([
      this.haloGraphics,
      this.bodyGraphics,
      this.cracks,
      this.iconText,
      this.healthBg,
      this.healthFill,
    ]);

    this.setSize(this.boxWidth, this.boxHeight);
    this.setInteractive({ useHandCursor: true });
    this.skin(this.currentSkin);

    config.scene.add.existing(this);
  }

  skin(variant: TargetSkin): this {
    this.currentSkin = variant;
    this.updateVisualState();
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
    this.broken = true;
    sound.playBreak(this.theme.sfx);
    this.onBreakCb?.(this);
    this.destroy();
  }

  private getStateColor(ratio: number): number {
    if (ratio >= 0.75) return 0xef4444;
    if (ratio >= 0.5) return 0xf97316;
    if (ratio >= 0.25) return 0xfacc15;
    if (this.currentSkin === "ice") return 0x0284c7;
    if (this.currentSkin === "lab") return 0x0f766e;
    if (this.currentSkin === "glass") return this.theme.primaryHex;
    if (this.currentSkin === "holo") return 0x0e7490;
    if (this.currentSkin === "flat") return this.theme.primaryHex;
    return this.innovationType === "positive" ? 0x16a34a : 0xe11d48;
  }

  private updateVisualState(): void {
    const ratio = this.hits / this.maxHits;
    const fill = this.getStateColor(ratio);
    const w = this.boxWidth;
    const h = this.boxHeight;
    const hw = w / 2;
    const hh = h / 2;
    const haloColor = this.innovationType === "positive" ? 0x10b981 : 0xf43f5e;

    this.haloGraphics.clear();
    this.bodyGraphics.clear();

    const skin = this.currentSkin;
    if (skin === "pixel" || skin === "voxel") {
      // Stepped 8-bit beveled pixel silhouette
      this.haloGraphics.lineStyle(2, haloColor, 0.55);
      this.haloGraphics.strokeRect(-hw - 4, -hh - 4, w + 8, h + 8);
      this.bodyGraphics.fillStyle(fill, 0.94);
      this.bodyGraphics.fillRect(-hw + 4, -hh, w - 8, h);
      this.bodyGraphics.fillRect(-hw, -hh + 4, w, h - 8);
      this.bodyGraphics.lineStyle(3, this.theme.accentHex, 1);
      this.bodyGraphics.strokeRect(-hw, -hh, w, h);
      this.bodyGraphics.fillStyle(0xffffff, 0.2);
      this.bodyGraphics.fillRect(-hw + 4, -hh + 4, w - 8, 5);
    } else if (skin === "ice") {
      // Faceted diamond-cut crystal silhouette
      const pts = [
        new Phaser.Math.Vector2(-hw + 14, -hh),
        new Phaser.Math.Vector2(hw - 14, -hh),
        new Phaser.Math.Vector2(hw, -hh + 14),
        new Phaser.Math.Vector2(hw, hh - 14),
        new Phaser.Math.Vector2(hw - 14, hh),
        new Phaser.Math.Vector2(-hw + 14, hh),
        new Phaser.Math.Vector2(-hw, hh - 14),
        new Phaser.Math.Vector2(-hw, -hh + 14),
      ];
      this.haloGraphics.lineStyle(2, 0x7dd3fc, 0.45);
      this.haloGraphics.strokeCircle(0, 0, hw + 5);
      this.bodyGraphics.fillStyle(fill, 0.88);
      this.bodyGraphics.fillPoints(pts, true);
      this.bodyGraphics.lineStyle(2.5, 0xe0f2fe, 0.95);
      this.bodyGraphics.strokePoints(pts, true);
      this.bodyGraphics.lineStyle(1.5, 0xffffff, 0.45);
      this.bodyGraphics.lineBetween(-hw + 12, -hh + 8, -4, hh - 8);
    } else if (skin === "lab") {
      // Clinical hexagonal bio-pod with corner scanner ticks
      const hex = [
        new Phaser.Math.Vector2(-hw + 12, -hh),
        new Phaser.Math.Vector2(hw - 12, -hh),
        new Phaser.Math.Vector2(hw, 0),
        new Phaser.Math.Vector2(hw - 12, hh),
        new Phaser.Math.Vector2(-hw + 12, hh),
        new Phaser.Math.Vector2(-hw, 0),
      ];
      this.haloGraphics.lineStyle(1.5, haloColor, 0.6);
      this.haloGraphics.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 12);
      this.bodyGraphics.fillStyle(fill, 0.92);
      this.bodyGraphics.fillPoints(hex, true);
      this.bodyGraphics.lineStyle(2.5, 0x38bdf8, 0.95);
      this.bodyGraphics.strokePoints(hex, true);
    } else if (skin === "glass") {
      // Spatial frosted rounded glass pod + specular rim
      this.haloGraphics.fillStyle(this.theme.primaryHex, 0.14);
      this.haloGraphics.fillRoundedRect(-hw - 5, -hh - 5, w + 10, h + 10, 20);
      this.haloGraphics.lineStyle(1.5, haloColor, 0.55);
      this.haloGraphics.strokeRoundedRect(-hw - 5, -hh - 5, w + 10, h + 10, 20);
      this.bodyGraphics.fillStyle(fill, 0.72);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 16);
      this.bodyGraphics.fillStyle(0xffffff, 0.22);
      this.bodyGraphics.fillRoundedRect(-hw + 6, -hh + 4, w - 12, 16, 8);
      this.bodyGraphics.lineStyle(2, 0xffffff, 0.88);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 16);
    } else if (skin === "holo") {
      // Cyber octagon shield + corner brackets
      const oct = [
        new Phaser.Math.Vector2(-hw + 12, -hh),
        new Phaser.Math.Vector2(hw - 12, -hh),
        new Phaser.Math.Vector2(hw, -hh + 12),
        new Phaser.Math.Vector2(hw, hh - 12),
        new Phaser.Math.Vector2(hw - 12, hh),
        new Phaser.Math.Vector2(-hw + 12, hh),
        new Phaser.Math.Vector2(-hw, hh - 12),
        new Phaser.Math.Vector2(-hw, -hh + 12),
      ];
      this.haloGraphics.lineStyle(2, 0xec4899, 0.75);
      this.haloGraphics.strokePoints(
        oct.map((p) => new Phaser.Math.Vector2(p.x * 1.09, p.y * 1.09)),
        true
      );
      this.bodyGraphics.fillStyle(fill, 0.8);
      this.bodyGraphics.fillPoints(oct, true);
      this.bodyGraphics.lineStyle(2, 0x22d3ee, 1);
      this.bodyGraphics.strokePoints(oct, true);
      this.bodyGraphics.fillStyle(0x22d3ee, 0.18);
      this.bodyGraphics.fillRect(-hw + 14, -hh + 5, w - 28, 10);
    } else if (skin === "glossy") {
      // Aqua glossy capsule card with highlight
      this.haloGraphics.lineStyle(2, haloColor, 0.5);
      this.haloGraphics.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 18);
      this.bodyGraphics.fillStyle(fill, 0.94);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 15);
      this.bodyGraphics.fillStyle(0xffffff, 0.28);
      this.bodyGraphics.fillRoundedRect(-hw + 5, -hh + 4, w - 10, 18, 10);
      this.bodyGraphics.lineStyle(2, 0xf8fafc, 0.85);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 15);
    } else {
      // Flat / default chamfered card with clean stroke
      this.haloGraphics.lineStyle(2, haloColor, 0.5);
      this.haloGraphics.strokeRoundedRect(-hw - 4, -hh - 4, w + 8, h + 8, 12);
      this.bodyGraphics.fillStyle(fill, 0.92);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 10);
      this.bodyGraphics.fillStyle(this.theme.accentHex, 0.85);
      this.bodyGraphics.fillRect(-hw, -hh + 10, 5, h - 20);
      this.bodyGraphics.lineStyle(2, 0xffffff, 0.75);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 10);
    }

    const hpRatio = Math.max(0, 1 - ratio);
    this.healthFill.width = 54 * hpRatio;
    this.healthFill.setFillStyle(fill === 0x0f766e || fill === 0x0284c7 ? 0x38bdf8 : fill, 1);

    this.drawCracks(ratio);
  }

  private drawCracks(ratio: number): void {
    this.cracks.clear();
    if (ratio <= 0) return;

    this.cracks.lineStyle(2.2, 0x020617, 0.9);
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
    const ox = this.x;
    this.scene.tweens.add({
      targets: this,
      x: ox + 5,
      duration: 45,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        if (this.active) this.x = ox;
      },
    });
  }

  private breakTarget(): void {
    if (this.broken) return;
    this.broken = true;
    sound.playBreak(this.theme.sfx);

    this.scene.tweens.add({
      targets: this,
      scaleX: 1.25,
      scaleY: 1.25,
      alpha: 0,
      duration: 240,
      onComplete: () => {
        this.onBreakCb?.(this);
        this.destroy();
      },
    });
  }
}
