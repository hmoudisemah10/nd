"use client";

import * as Phaser from "phaser";
import type { Innovation, InnovationType } from "@/types/innovation";
import type { YearTheme } from "@/game/core/themes";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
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
  width?: number;
  height?: number;
  showLabel?: boolean;
  customLabel?: string;
  onHit?: (target: InnovationTarget, remaining: number) => void;
  onBreak?: (target: InnovationTarget) => void;
}

const AQUA_PALETTE = [0x2f7de0, 0x4cc72a, 0x9333ea, 0x06b6d4, 0xf59e0b];
const LONG_SHADOW_PALETTE = [0x2ecc71, 0x9b59b6, 0x3498db, 0x1abc9c];
const GPS_PIN_PALETTE = [0x1e88e5, 0x43a047, 0x8e24aa, 0xfb8c00];
const CARTOON_PALETTE = [0xff2e84, 0x6d28d9, 0x008b8b, 0x2563eb];
const FLAT_SHAPES_PALETTE = [0x5ac8fa, 0x4cd964, 0xff9500, 0x007aff];
const METRO_TILE_PALETTE = ["#2D89EF", "#00A300", "#D24726", "#603CBA"];

function shortenLabel(name: string, maxLen = 15): string {
  const cleaned = name.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trim()}…`;
}

function hashId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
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
  private readonly boxWidth: number;
  private readonly boxHeight: number;
  private readonly showLabel: boolean;
  private readonly shadowGraphics: Phaser.GameObjects.Graphics;
  private readonly haloGraphics: Phaser.GameObjects.Graphics;
  private readonly bodyGraphics: Phaser.GameObjects.Graphics;
  private readonly wearGraphics: Phaser.GameObjects.Graphics;
  private readonly iconText: Phaser.GameObjects.Text;
  private iconImage?: Phaser.GameObjects.Image;
  private readonly labelText?: Phaser.GameObjects.Text;
  private readonly onHitCb?: (target: InnovationTarget, remaining: number) => void;
  private readonly onBreakCb?: (target: InnovationTarget) => void;
  private currentSkin: TargetSkin = "default";
  private selected = false;
  private dimmed = false;
  private variantIdx: number;

  constructor(config: InnovationTargetConfig) {
    super(config.scene, config.x, config.y);

    this.innovationId = config.innovation.id;
    this.innovationName = config.innovation.nom;
    this.maxHits = Math.max(1, config.maxHits);
    this.icone = config.innovation.icone;
    this.innovationType = config.innovation.type;
    this.theme = config.theme;
    this.boxWidth = config.width ?? (config.theme.annee === 2006 ? 104 : 92);
    this.boxHeight = config.height ?? (config.theme.annee === 2006 ? 78 : 76);
    this.showLabel = config.showLabel ?? true;
    this.onHitCb = config.onHit;
    this.onBreakCb = config.onBreak;
    this.currentSkin = config.theme.targetSkin ?? "default";
    this.variantIdx = hashId(this.innovationId);

    this.shadowGraphics = config.scene.add.graphics();
    this.haloGraphics = config.scene.add.graphics();
    this.bodyGraphics = config.scene.add.graphics();
    this.wearGraphics = config.scene.add.graphics();

    const iconY = this.getIconOffsetY();
    this.iconText = config.scene.add
      .text(0, iconY, this.icone, { fontSize: "24px" })
      .setOrigin(0.5);

    this.add([
      this.shadowGraphics,
      this.haloGraphics,
      this.bodyGraphics,
      this.wearGraphics,
      this.iconText,
    ]);

    if (this.showLabel) {
      const labelCfg = this.getLabelStyle();
      const shortText = config.customLabel ?? shortenLabel(this.innovationName, labelCfg.maxChars);
      this.labelText = config.scene.add
        .text(0, labelCfg.y, shortText, {
          fontFamily: this.theme.canvasFont,
          fontSize: labelCfg.fontSize,
          color: labelCfg.color,
          fontStyle: labelCfg.fontStyle,
          align: "center",
          backgroundColor: labelCfg.bgColor,
          padding: labelCfg.padding,
          wordWrap: labelCfg.wrapWidth ? { width: labelCfg.wrapWidth } : undefined,
        })
        .setOrigin(0.5);
      this.add(this.labelText);
    }

    this.loadLucideIconTexture();
    this.setSize(this.boxWidth, this.boxHeight);
    this.setInteractive({ useHandCursor: true });
    this.skin(this.currentSkin);

    config.scene.add.existing(this);
  }

  private getIconColorHex(): string {
    const { annee, iconColor, iconNegativeColor } = this.theme;
    const isNeg = this.innovationType === "negative";
    if (annee === 2012) {
      if (isNeg) return "#F87171";
      return METRO_TILE_PALETTE[this.variantIdx % METRO_TILE_PALETTE.length];
    }
    if (annee === 2019) {
      if (isNeg) return "#FF453A";
      const colors = ["#30D158", "#FF9F0A", "#0A84FF", "#38BDF8"];
      return colors[this.variantIdx % colors.length];
    }
    if (annee === 2024) {
      return isNeg ? "#F87171" : "#38BDF8";
    }
    if (annee === 2010 || annee === 2007 || annee === 2013 || annee === 2015 || annee === 2016 || annee === 2017) {
      return "#FFFFFF";
    }
    return isNeg ? iconNegativeColor : iconColor;
  }

  private getIconOffsetY(): number {
    switch (this.theme.annee) {
      case 2006:
        return -15;
      case 2007:
      case 2013:
      case 2015:
        return -8;
      case 2016:
        return -12;
      case 2010:
      case 2014:
        return -14;
      case 2020:
      case 2026:
        return -12;
      case 2027:
        return -6;
      default:
        return -10;
    }
  }

  private getIconSize(): number {
    switch (this.theme.annee) {
      case 2006:
      case 2027:
        return 24;
      case 2014:
        return 30;
      case 2026:
        return 26;
      default:
        return 26;
    }
  }

  private getLabelStyle(): {
    y: number;
    fontSize: string;
    color: string;
    fontStyle: string;
    maxChars: number;
    bgColor?: string;
    padding?: { x: number; y: number };
    wrapWidth?: number;
  } {
    const annee = this.theme.annee;
    const isNeg = this.innovationType === "negative";
    if (annee === 2006) {
      return {
        y: 9,
        fontSize: "8px",
        color: isNeg ? "#FF3DF2" : "#39FF14",
        fontStyle: "normal",
        maxChars: 11,
      };
    }
    if (annee === 2007) {
      return {
        y: 16,
        fontSize: "11px",
        color: "#FFFFFF",
        fontStyle: "bold",
        maxChars: 14,
      };
    }
    if (annee === 2008 || annee === 2009 || annee === 2020 || annee === 2026) {
      return {
        y: 13,
        fontSize: "10px",
        color: isNeg && annee !== 2009 ? "#7F1D1D" : "#1E293B",
        fontStyle: "bold",
        maxChars: 15,
        wrapWidth: this.boxWidth - 10,
      };
    }
    if (annee === 2010) {
      return {
        y: 25,
        fontSize: "10px",
        color: "#1C1917",
        fontStyle: "bold",
        maxChars: 14,
      };
    }
    if (annee === 2011) {
      return {
        y: 12,
        fontSize: "11px",
        color: isNeg ? "#FECACA" : "#1E1B24",
        fontStyle: "bold",
        maxChars: 18,
      };
    }
    if (annee === 2012) {
      const metroColor = isNeg
        ? "#F87171"
        : METRO_TILE_PALETTE[this.variantIdx % METRO_TILE_PALETTE.length];
      return {
        y: 18,
        fontSize: "10px",
        color: metroColor,
        fontStyle: "bold",
        maxChars: 13,
      };
    }
    if (annee === 2013) {
      return {
        y: 15,
        fontSize: "10px",
        color: "#FFFFFF",
        fontStyle: "normal",
        maxChars: 14,
      };
    }
    if (annee === 2014) {
      return {
        y: 16,
        fontSize: "12px",
        color: isNeg ? "#B71C1C" : "#1A237E",
        fontStyle: "bold",
        maxChars: 18,
        wrapWidth: this.boxWidth - 16,
      };
    }
    if (annee === 2015 || annee === 2016 || annee === 2017) {
      return {
        y: this.boxHeight / 2 + 12,
        fontSize: "10px",
        color: annee === 2016 ? "#1E293B" : "#FFFFFF",
        fontStyle: "bold",
        maxChars: 16,
        bgColor: annee === 2016 ? "#FFFFFF" : annee === 2017 ? "#111827" : undefined,
        padding: annee === 2016 || annee === 2017 ? { x: 6, y: 2 } : undefined,
      };
    }
    if (annee === 2027) {
      return {
        y: 14,
        fontSize: "8px",
        color: isNeg ? "#FF2BD6" : "#00F0FF",
        fontStyle: "bold",
        maxChars: 12,
      };
    }
    return {
      y: 15,
      fontSize: "10px",
      color: isNeg ? "#FDA4AF" : "#F8FAFC",
      fontStyle: "bold",
      maxChars: 15,
    };
  }

  private loadLucideIconTexture(): void {
    const color = this.getIconColorHex();
    const size = this.getIconSize();
    const iconY = this.getIconOffsetY();

    renderLucideToPhaserTexture(
      this.scene,
      this.innovationId,
      {
        color,
        strokeWidth: this.theme.iconStrokeWidth,
        size,
        crispEdges: this.theme.crispIcons,
      },
      (textureKey) => {
        if (!this.active || !this.scene?.sys || !this.scene.textures.exists(textureKey)) return;
        this.iconText.setVisible(false);
        if (this.iconImage) {
          this.iconImage.setTexture(textureKey);
          return;
        }
        this.iconImage = this.scene.add.image(0, iconY, textureKey).setOrigin(0.5);
        this.add(this.iconImage);
      }
    );
  }

  skin(variant: TargetSkin): this {
    this.currentSkin = variant;
    this.updateVisualState();
    return this;
  }

  setTargetSelected(isSelected: boolean): this {
    if (this.selected !== isSelected) {
      this.selected = isSelected;
      this.updateVisualState();
    }
    return this;
  }

  setDimmed(isDimmed: boolean): this {
    if (this.dimmed !== isDimmed) {
      this.dimmed = isDimmed;
      this.setAlpha(isDimmed ? (this.theme.annee === 2010 ? 0.28 : 0.52) : 1);
    }
    return this;
  }

  setCustomLabel(text: string): this {
    this.labelText?.setText(text);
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

  private updateVisualState(): void {
    const ratio = this.hits / this.maxHits;
    const isNeg = this.innovationType === "negative";
    const annee = this.theme.annee;
    const w = this.boxWidth;
    const h = this.boxHeight;
    const hw = w / 2;
    const hh = h / 2;

    this.shadowGraphics.clear();
    this.haloGraphics.clear();
    this.bodyGraphics.clear();
    this.wearGraphics.clear();

    if (annee === 2006) {
      const borderColor = isNeg ? 0xff3df2 : 0x39ff14;
      this.bodyGraphics.fillStyle(0x070a08, 0.96);
      this.bodyGraphics.fillRect(-hw, -hh, w, h);
      this.bodyGraphics.lineStyle(4, borderColor, ratio > 0 ? 0.85 : 1);
      if (ratio > 0) {
        // Segmented dashed arcade crack border on damaged target
        for (let sx = -hw; sx < hw; sx += 14) {
          this.bodyGraphics.lineBetween(sx, -hh, Math.min(hw, sx + 8), -hh);
          this.bodyGraphics.lineBetween(sx, hh, Math.min(hw, sx + 8), hh);
        }
        for (let sy = -hh; sy < hh; sy += 14) {
          this.bodyGraphics.lineBetween(-hw, sy, -hw, Math.min(hh, sy + 8));
          this.bodyGraphics.lineBetween(hw, sy, hw, Math.min(hh, sy + 8));
        }
      } else {
        this.bodyGraphics.strokeRect(-hw, -hh, w, h);
      }
      this.drawSegmentsWear(borderColor, ratio, hh - 10, 3);
      return;
    }

    if (annee === 2007) {
      const orbColor = isNeg ? 0xef4444 : AQUA_PALETTE[this.variantIdx % AQUA_PALETTE.length];
      const r = Math.min(hw, hh);
      this.shadowGraphics.fillStyle(0x1e293b, 0.16);
      this.shadowGraphics.fillCircle(2, 5, r);
      this.bodyGraphics.fillStyle(orbColor, 0.94);
      this.bodyGraphics.fillCircle(0, 0, r);
      this.bodyGraphics.fillStyle(0xffffff, 0.35);
      this.bodyGraphics.fillEllipse(-r * 0.25, -r * 0.38, r * 0.9, r * 0.45);
      this.bodyGraphics.lineStyle(2, 0xffffff, 0.65);
      this.bodyGraphics.strokeCircle(0, 0, r);
      this.drawCrackLines(ratio, 0xffffff, 2);
      return;
    }

    if (annee === 2008) {
      const darken = Math.min(0.45, ratio * 0.45);
      const baseColor = isNeg ? 0xd99b9b : 0xb0c4de;
      const borderColor = isNeg ? 0x991b1b : 0x5c7694;
      this.shadowGraphics.fillStyle(0x000000, 0.12);
      this.shadowGraphics.fillRoundedRect(-hw + 3, -hh + 4, w, h, 10);
      this.bodyGraphics.fillStyle(baseColor, 1);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 10);
      if (darken > 0) {
        this.bodyGraphics.fillStyle(0x1e293b, darken);
        this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 10);
      }
      this.bodyGraphics.fillStyle(0xffffff, 0.38);
      this.bodyGraphics.fillRoundedRect(-hw + 4, -hh + 3, w - 8, h * 0.35, 8);
      this.bodyGraphics.lineStyle(2, borderColor, 0.95);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 10);
      this.drawCrackLines(ratio, 0x334155, 2);
      return;
    }

    if (annee === 2009) {
      const cubeColors = [0xf2b705, 0x5fa83a, 0xc28a56, 0x4b9cd3];
      const baseColor = isNeg ? 0xb91c1c : cubeColors[this.variantIdx % cubeColors.length];
      this.shadowGraphics.fillStyle(0x000000, 0.22);
      this.shadowGraphics.fillRect(-hw + 4, -hh + 4, w, h);
      this.bodyGraphics.fillStyle(baseColor, 1);
      this.bodyGraphics.fillRect(-hw, -hh, w, h);
      this.bodyGraphics.lineStyle(4, 0x2b1d0e, 1);
      this.bodyGraphics.strokeRect(-hw, -hh, w, h);
      this.bodyGraphics.lineStyle(2, 0x1f2937, 0.55);
      for (let x = -hw + 8; x < hw - 6; x += 12) {
        this.bodyGraphics.lineBetween(x, hh - 10, x + 6, hh - 10);
      }
      this.drawCrackLines(ratio, 0x111827, 2.5);
      return;
    }

    if (annee === 2010) {
      const photoColors = [0xd98a54, 0x2e4a70, 0x2b4d32, 0x4a3b5c];
      const photoColor = isNeg ? 0x6b2020 : photoColors[this.variantIdx % photoColors.length];
      this.shadowGraphics.fillStyle(0x000000, 0.35);
      this.shadowGraphics.fillRect(-hw + 4, -hh + 5, w, h);
      this.bodyGraphics.fillStyle(0xf3e6cf, 1);
      this.bodyGraphics.fillRect(-hw, -hh, w, h);
      this.bodyGraphics.fillStyle(photoColor, 1);
      this.bodyGraphics.fillRect(-hw + 6, -hh + 6, w - 12, h - 24);
      this.drawCrackLines(ratio, 0x451a03, 1.8);
      return;
    }

    if (annee === 2011) {
      const bg = isNeg ? 0x4c1d24 : 0xeae7f2;
      const border = this.selected ? 0x7b3fe4 : isNeg ? 0x991b1b : 0xc4b5fd;
      if (this.selected) {
        this.haloGraphics.lineStyle(4, 0x7b3fe4, 0.9);
        this.haloGraphics.strokeRoundedRect(-hw - 3, -hh - 3, w + 6, h + 6, 16);
      }
      this.bodyGraphics.fillStyle(bg, 1);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 14);
      this.bodyGraphics.fillTriangle(-hw + 14, hh - 2, -hw + 28, hh - 2, -hw + 8, hh + 9);
      this.bodyGraphics.lineStyle(2, border, 0.9);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 14);
      this.drawProgressBar(ratio, isNeg ? 0xf87171 : 0x7b3fe4, isNeg ? 0x7f1d1d : 0xd1d5db, hh - 10, w - 24);
      return;
    }

    if (annee === 2012) {
      const bg = isNeg ? 0x1d1d1d : 0xffffff;
      this.bodyGraphics.fillStyle(bg, 1);
      this.bodyGraphics.fillRect(-hw, -hh, w, h);
      const borderColor = ratio > 0 ? 0xef4444 : isNeg ? 0xef4444 : 0xe2e8f0;
      this.bodyGraphics.lineStyle(ratio > 0 ? 4 : 2, borderColor, 1);
      this.bodyGraphics.strokeRect(-hw, -hh, w, h);
      return;
    }

    if (annee === 2013) {
      const fill = isNeg ? 0xff2d55 : FLAT_SHAPES_PALETTE[this.variantIdx % FLAT_SHAPES_PALETTE.length];
      const shapeIdx = this.variantIdx % 3;
      this.bodyGraphics.fillStyle(fill, 1);
      if (shapeIdx === 0) {
        this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 16);
      } else if (shapeIdx === 1) {
        this.bodyGraphics.fillTriangle(0, -hh, hw, hh, -hw, hh);
      } else {
        this.bodyGraphics.fillCircle(0, 0, Math.min(hw, hh));
      }
      if (ratio > 0) {
        this.wearGraphics.lineStyle(3, 0x007aff, 0.9);
        this.wearGraphics.lineBetween(-hw * 0.7, hh * 0.6, hw * 0.7, -hh * 0.6);
      }
      return;
    }

    if (annee === 2014) {
      // Material Design elevated ice card
      const cardBg = isNeg ? 0xf8bbd0 : 0xb3e5fc;
      const trackBg = isNeg ? 0xef9a9a : 0x81d4fa;
      const barFill = ratio > 0 ? 0xff4081 : isNeg ? 0xc62828 : 0x0277bd;
      const shadowOffset = this.selected ? 7 : 4;

      this.shadowGraphics.fillStyle(0x1a237e, this.selected ? 0.26 : 0.16);
      this.shadowGraphics.fillRoundedRect(-hw + 2, -hh + shadowOffset, w, h, 8);

      this.bodyGraphics.fillStyle(cardBg, 1);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 8);

      if (this.selected) {
        this.bodyGraphics.lineStyle(3, 0xff4081, 1);
        this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 8);
      } else {
        this.bodyGraphics.lineStyle(1, isNeg ? 0xf48fb1 : 0x81d4fa, 0.9);
        this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 8);
      }

      this.drawProgressBar(ratio, barFill, trackBg, hh - 16, w - 34);
      this.drawCrackLines(ratio, 0xffffff, 2.4);
      return;
    }

    if (annee === 2015) {
      const c = isNeg ? 0xe74c3c : LONG_SHADOW_PALETTE[this.variantIdx % LONG_SHADOW_PALETTE.length];
      const r = Math.min(hw, hh) - 2;
      // Diagonal long shadow
      this.shadowGraphics.fillStyle(0x0d1624, 0.55);
      this.shadowGraphics.fillCircle(r * 0.45, r * 0.45, r);
      this.bodyGraphics.fillStyle(c, 1);
      this.bodyGraphics.fillCircle(0, 0, r);
      this.drawCrackLines(ratio, 0x1b2a41, 2);
      return;
    }

    if (annee === 2016) {
      const c = isNeg ? 0xe53935 : GPS_PIN_PALETTE[this.variantIdx % GPS_PIN_PALETTE.length];
      const r = 24;
      this.shadowGraphics.fillStyle(0x0f172a, 0.18);
      this.shadowGraphics.fillEllipse(0, 26, 22, 7);
      this.bodyGraphics.fillStyle(c, 1);
      this.bodyGraphics.fillCircle(0, -10, r);
      this.bodyGraphics.fillTriangle(-r * 0.85, -3, r * 0.85, -3, 0, 24);
      this.drawCrackLines(ratio, 0xffffff, 2);
      return;
    }

    if (annee === 2017) {
      const c = isNeg ? 0x1f2937 : CARTOON_PALETTE[this.variantIdx % CARTOON_PALETTE.length];
      const stroke = isNeg ? 0xef4444 : 0x111827;
      this.shadowGraphics.fillStyle(0x000000, 0.25);
      this.shadowGraphics.fillRoundedRect(-hw + 3, -hh + 4, w, h, 14);
      this.bodyGraphics.fillStyle(c, 1);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 14);
      this.bodyGraphics.lineStyle(4, stroke, 1);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 14);
      this.drawProgressBar(ratio, 0x4ade80, 0x111827, hh + 24, w - 16);
      return;
    }

    if (annee === 2018) {
      const bg = isNeg ? 0x7f1d1d : 0x003399;
      this.bodyGraphics.fillStyle(bg, 0.96);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 16);
      this.bodyGraphics.lineStyle(2.5, isNeg ? 0xf87171 : 0xffcc00, 1);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 16);
      this.drawProgressBar(ratio, 0xffcc00, 0x1e3a8a, hh + 8, w - 16);
      return;
    }

    if (annee === 2019) {
      this.bodyGraphics.fillStyle(0x1c1c1e, 0.96);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 12);
      this.bodyGraphics.lineStyle(1.5, isNeg ? 0xff453a : 0x38383a, 1);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 12);
      const barColor = isNeg
        ? 0xff453a
        : ([0x30d158, 0xff9f0a, 0x0a84ff][this.variantIdx % 3]);
      this.drawProgressBar(ratio, barColor, 0x2c2c2e, hh - 10, w - 20);
      return;
    }

    if (annee === 2020) {
      // Neomorphic raised crate: white top-left glow + #C2C8D1 bottom-right soft shadow
      this.shadowGraphics.fillStyle(0xffffff, 0.9);
      this.shadowGraphics.fillRoundedRect(-hw - 3, -hh - 3, w, h, 16);
      this.shadowGraphics.fillStyle(0xc2c8d1, 0.9);
      this.shadowGraphics.fillRoundedRect(-hw + 4, -hh + 4, w, h, 16);

      this.bodyGraphics.fillStyle(0xe4e9f0, 1);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 16);
      this.bodyGraphics.lineStyle(1.5, isNeg ? 0xe98a8a : 0xffffff, 0.9);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 16);
      this.drawProgressBar(ratio, isNeg ? 0xe98a8a : 0x4fa58a, 0xcbd5e1, hh + 8, w - 16);
      return;
    }

    if (annee === 2021) {
      this.bodyGraphics.fillStyle(isNeg ? 0xfb7185 : 0xffffff, isNeg ? 0.14 : 0.12);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 16);
      this.bodyGraphics.lineStyle(1.5, isNeg ? 0xfb7185 : 0xffffff, 0.35);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 16);
      this.drawProgressBar(ratio, 0xffd27a, 0x334155, hh - 9, w - 24);
      return;
    }

    if (annee === 2022) {
      const bg = this.selected ? 0x2dd4bf : isNeg ? 0x3b181c : 0x343541;
      const border = this.selected ? 0x5eead4 : isNeg ? 0xf87171 : 0x4d4f5c;
      this.bodyGraphics.fillStyle(bg, 0.96);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 14);
      this.bodyGraphics.lineStyle(2, border, 1);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 14);
      return;
    }

    if (annee === 2023) {
      this.shadowGraphics.fillStyle(0x000000, 0.16);
      this.shadowGraphics.fillRoundedRect(-hw + 3, -hh + 6, w, h, 24);
      this.bodyGraphics.fillStyle(isNeg ? 0xfb7185 : 0xffffff, isNeg ? 0.28 : 0.22);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 24);
      this.bodyGraphics.lineStyle(1.8, 0xffffff, 0.65);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 24);
      this.drawProgressBar(ratio, 0xffffff, 0x64748b, hh - 10, w - 28);
      return;
    }

    if (annee === 2024) {
      this.bodyGraphics.fillStyle(0x1e1e1e, 0.96);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 12);
      this.bodyGraphics.lineStyle(2, isNeg ? 0xef4444 : 0x2e2e2e, 1);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 12);
      this.drawProgressBar(ratio, isNeg ? 0xef4444 : 0xff7a1a, 0x2e2e2e, hh - 9, w - 20);
      return;
    }

    if (annee === 2025) {
      this.bodyGraphics.fillStyle(isNeg ? 0xfda4af : 0x7b5cff, isNeg ? 0.16 : 0.16);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 26);
      this.bodyGraphics.lineStyle(1.5, isNeg ? 0xfda4af : 0xc7b8ff, 0.45);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 26);
      this.drawProgressBar(ratio, isNeg ? 0xfda4af : 0x7ef0d4, 0x312e81, hh - 9, w - 28);
      return;
    }

    if (annee === 2026) {
      // Liquid glass vertical building card
      this.shadowGraphics.fillStyle(0x0a7a6a, 0.12);
      this.shadowGraphics.fillRoundedRect(-hw + 3, -hh + 6, w, h, 16);
      this.bodyGraphics.fillStyle(isNeg ? 0xfee2e2 : 0xffffff, isNeg ? 0.72 : 0.78);
      this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 16);
      this.bodyGraphics.fillStyle(0xffffff, 0.4);
      this.bodyGraphics.fillRoundedRect(-hw + 6, -hh + 5, w - 12, 14, 8);
      this.bodyGraphics.lineStyle(2, isNeg ? 0xfca5a5 : 0xffffff, 0.95);
      this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 16);
      this.drawCrackLines(ratio, 0x0a7a6a, 2.2);
      return;
    }

    if (annee === 2027) {
      const border = isNeg ? 0xff2bd6 : 0x00f0ff;
      this.haloGraphics.fillStyle(border, 0.12);
      this.haloGraphics.fillRect(-hw - 4, -hh - 4, w + 8, h + 8);
      this.bodyGraphics.fillStyle(0x09061a, 0.85);
      this.bodyGraphics.fillRect(-hw, -hh, w, h);
      this.bodyGraphics.lineStyle(2, border, 0.95);
      this.bodyGraphics.strokeRect(-hw, -hh, w, h);
      this.drawSegmentsWear(border, ratio, hh - 8, 3);
      return;
    }

    // Fallback default skin
    this.bodyGraphics.fillStyle(isNeg ? 0xe11d48 : this.theme.primaryHex, 0.9);
    this.bodyGraphics.fillRoundedRect(-hw, -hh, w, h, 12);
    this.bodyGraphics.lineStyle(2, 0xffffff, 0.8);
    this.bodyGraphics.strokeRoundedRect(-hw, -hh, w, h, 12);
    this.drawProgressBar(ratio, this.theme.accentHex, 0x0f172a, hh - 10, w - 24);
  }

  private drawSegmentsWear(color: number, damageRatio: number, y: number, count: number): void {
    const segW = 12;
    const gap = 5;
    const totalW = count * segW + (count - 1) * gap;
    const startX = -totalW / 2;
    const litCount = Math.max(0, Math.round((1 - damageRatio) * count));

    for (let i = 0; i < count; i += 1) {
      const sx = startX + i * (segW + gap);
      const isLit = i < litCount;
      this.wearGraphics.fillStyle(color, isLit ? 0.95 : 0.22);
      this.wearGraphics.fillRect(sx, y, segW, 4);
    }
  }

  private drawProgressBar(
    damageRatio: number,
    fillColor: number,
    trackColor: number,
    y: number,
    barWidth: number
  ): void {
    const hpRatio = Math.max(0, 1 - damageRatio);
    const x0 = -barWidth / 2;
    this.wearGraphics.fillStyle(trackColor, 0.85);
    this.wearGraphics.fillRoundedRect(x0, y, barWidth, 5, 2.5);
    if (hpRatio > 0) {
      this.wearGraphics.fillStyle(fillColor, 1);
      this.wearGraphics.fillRoundedRect(x0, y, Math.max(4, barWidth * hpRatio), 5, 2.5);
    }
  }

  private drawCrackLines(ratio: number, color: number, lineWidth: number): void {
    if (ratio <= 0) return;
    this.wearGraphics.lineStyle(lineWidth, color, 0.92);
    const steps = Math.ceil(ratio * 4);

    if (steps >= 1) {
      this.wearGraphics.beginPath();
      this.wearGraphics.moveTo(-24, -22);
      this.wearGraphics.lineTo(-8, -6);
      this.wearGraphics.lineTo(-14, 6);
      this.wearGraphics.strokePath();
    }
    if (steps >= 2) {
      this.wearGraphics.beginPath();
      this.wearGraphics.moveTo(24, -18);
      this.wearGraphics.lineTo(10, -2);
      this.wearGraphics.lineTo(18, 12);
      this.wearGraphics.strokePath();
    }
    if (steps >= 3) {
      this.wearGraphics.beginPath();
      this.wearGraphics.moveTo(-16, 20);
      this.wearGraphics.lineTo(0, 4);
      this.wearGraphics.lineTo(14, 20);
      this.wearGraphics.strokePath();
    }
    if (steps >= 4) {
      this.wearGraphics.beginPath();
      this.wearGraphics.moveTo(0, -24);
      this.wearGraphics.lineTo(-4, 0);
      this.wearGraphics.lineTo(6, 16);
      this.wearGraphics.strokePath();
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
      scaleX: 1.22,
      scaleY: 1.22,
      alpha: 0,
      duration: 240,
      onComplete: () => {
        this.onBreakCb?.(this);
        this.destroy();
      },
    });
  }
}
