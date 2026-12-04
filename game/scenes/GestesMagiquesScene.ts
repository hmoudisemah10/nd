"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { recognizeGesture, type GesturePoint, type GestureSymbol } from "@/game/core/gesture";
import { sound } from "@/game/core/sound";

interface GesturePanel {
  target: InnovationTarget;
  symbol: GestureSymbol;
  badge: Phaser.GameObjects.Text;
  vy: number;
}

const SYMBOLS: GestureSymbol[] = ["cercle", "triangle", "zigzag", "v", "carre"];
const SYMBOL_ICON: Record<GestureSymbol, string> = {
  cercle: "◯",
  triangle: "△",
  zigzag: "⚡",
  v: "∨",
  carre: "□",
};

export class GestesMagiquesScene extends BaseMiniGame {
  private panels: GesturePanel[] = [];
  private strokePoints: GesturePoint[] = [];
  private isDrawing = false;
  private strokeGraphics!: Phaser.GameObjects.Graphics;
  private feedbackText!: Phaser.GameObjects.Text;
  private keyListener?: (e: KeyboardEvent) => void;

  constructor() {
    super({ key: "GestesMagiquesScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.panels = [];
    this.strokePoints = [];
    this.isDrawing = false;

    const { annee, innovations, theme, difficulty } = this.levelData;

    // Glassmorphism floating background shapes
    this.add.circle(210, 180, 140, 0x38bdf8, 0.08);
    this.add.circle(760, 320, 160, 0xc084fc, 0.08);

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "Dessinez le symbole (◯ △ ⚡ ∨ □), cliquez un bouton en bas ou tapez 1–5 !"
    );

    // Danger line
    this.add.rectangle(480, 488, 920, 4, 0xf43f5e, 0.75);

    const spacing = Math.min(165, 780 / Math.max(1, innovations.length));
    const startX = 480 - ((innovations.length - 1) * spacing) / 2;

    innovations.forEach((inn, idx) => {
      const sym = SYMBOLS[idx % SYMBOLS.length];
      const target = new InnovationTarget({
        scene: this,
        x: startX + idx * spacing,
        y: 120 + (idx % 2) * 35,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.panels = this.panels.filter((p) => p.target !== t);
          this.handleTargetBroken(t);
        },
      });
      target.setScale(0.84);

      const badge = this.add
        .text(0, -52, SYMBOL_ICON[sym], {
          fontSize: "24px",
          color: "#ffffff",
          backgroundColor: "rgba(30, 41, 59, 0.85)",
          padding: { x: 8, y: 2 },
        })
        .setOrigin(0.5);
      target.add(badge);

      this.registerTarget(target);
      this.panels.push({
        target,
        symbol: sym,
        badge,
        vy: (10 + difficulty.t * 10) * difficulty.speedMultiplier,
      });
    });

    this.strokeGraphics = this.add.graphics().setDepth(20);
    this.feedbackText = this.add
      .text(480, 472, "Tracez un geste, tapez 1–5 ou cliquez un symbole ci-dessous :", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#e2e8f0",
      })
      .setOrigin(0.5);

    // 5 clickable spatial glass buttons at bottom
    SYMBOLS.forEach((sym, idx) => {
      const bx = 260 + idx * 110;
      const by = 514;
      const btnBg = this.add
        .rectangle(bx, by, 92, 34, 0x1e1b4b, 0.9)
        .setStrokeStyle(1.5, theme.primaryHex, 0.8)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);
      this.add
        .text(bx, by, `[${idx + 1}] ${SYMBOL_ICON[sym]}`, {
          fontFamily: theme.canvasFont,
          fontSize: "14px",
          color: "#f8fafc",
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(16);
      btnBg.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        this.isDrawing = false;
        this.applySymbolStrike(sym);
      });
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (p.y >= 490) return; // Bottom symbol bar handles its own clicks
      this.isDrawing = true;
      this.strokePoints = [{ x: p.x, y: p.y }];
      this.strokeGraphics.clear();
    });

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!this.isDrawing) return;
      this.strokePoints.push({ x: p.x, y: p.y });
      this.drawStroke();
    });

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      const result = recognizeGesture(this.strokePoints);
      this.strokeGraphics.clear();
      if (result.name) {
        this.applySymbolStrike(result.name);
      } else {
        this.feedbackText.setText("Geste non reconnu — réessayez ou utilisez 1–5").setColor("#fda4af");
      }
    });

    this.keyListener = (e: KeyboardEvent) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 5) {
        this.applySymbolStrike(SYMBOLS[num - 1]);
      }
    };
    window.addEventListener("keydown", this.keyListener);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.keyListener) {
        window.removeEventListener("keydown", this.keyListener);
        this.keyListener = undefined;
      }
    });
  }

  private drawStroke(): void {
    this.strokeGraphics.clear();
    if (this.strokePoints.length < 2) return;
    this.strokeGraphics.lineStyle(4, 0x38bdf8, 0.95);
    this.strokeGraphics.beginPath();
    this.strokeGraphics.moveTo(this.strokePoints[0].x, this.strokePoints[0].y);
    for (let i = 1; i < this.strokePoints.length; i += 1) {
      this.strokeGraphics.lineTo(this.strokePoints[i].x, this.strokePoints[i].y);
    }
    this.strokeGraphics.strokePath();
  }

  private applySymbolStrike(sym: GestureSymbol): void {
    let hitCount = 0;
    for (const panel of [...this.panels]) {
      if (panel.target.broken || !panel.target.active) continue;
      if (panel.symbol === sym) {
        hitCount += 1;
        const broke = panel.target.takeHit(1);
        if (!broke) {
          const nextSym = SYMBOLS[(SYMBOLS.indexOf(panel.symbol) + 1) % SYMBOLS.length];
          panel.symbol = nextSym;
          panel.badge.setText(SYMBOL_ICON[nextSym]);
          panel.target.y = Math.max(115, panel.target.y - 26);
        }
      }
    }

    if (hitCount > 0) {
      this.feedbackText
        .setText(`✨ Geste ${SYMBOL_ICON[sym]} (${sym}) reconnu ! ${hitCount} cible(s) touchée(s)`)
        .setColor("#6ee7b7");
      sound.playSuccess();
    } else {
      this.feedbackText
        .setText(`Geste ${SYMBOL_ICON[sym]} (${sym}) — aucune cible avec ce symbole`)
        .setColor("#fde047");
    }
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    for (const panel of this.panels) {
      if (panel.target.broken || !panel.target.active) continue;
      panel.target.y += panel.vy * dt;
      if (panel.target.y >= 462) {
        panel.target.y = 130;
        this.loseLife();
      }
    }
  }
}
