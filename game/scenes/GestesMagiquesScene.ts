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
const SYMBOL_COLOR: Record<GestureSymbol, string> = {
  cercle: "#38BDF8",
  triangle: "#FACC15",
  zigzag: "#FB7185",
  v: "#4ADE80",
  carre: "#C084FC",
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

    const { innovations, theme, difficulty } = this.levelData;

    const spacing = Math.min(180, 840 / Math.max(1, innovations.length));
    const startX = 480 - ((innovations.length - 1) * spacing) / 2;

    innovations.forEach((inn, idx) => {
      const sym = SYMBOLS[idx % SYMBOLS.length];
      const target = new InnovationTarget({
        scene: this,
        x: startX + idx * spacing,
        y: 135 + (idx % 2) * 38,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: 155,
        height: 132,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.panels = this.panels.filter((p) => p.target !== t);
          this.handleTargetBroken(t);
        },
      });
      target.setAngle(idx % 2 === 0 ? -1.8 : 1.8);

      const badge = this.add
        .text(0, 36, SYMBOL_ICON[sym], {
          fontFamily: theme.canvasFont,
          fontSize: "24px",
          color: SYMBOL_COLOR[sym],
          fontStyle: "bold",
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
      .text(32, 496, "Dessine le symbole de la fenêtre pour la briser", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#FFFFFF",
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        padding: { x: 14, y: 7 },
      })
      .setOrigin(0, 0.5)
      .setDepth(15);

    // 5 clickable spatial glass symbol buttons bottom-right
    SYMBOLS.forEach((sym, idx) => {
      const bx = 560 + idx * 78;
      const by = 496;
      const btnBg = this.add
        .rectangle(bx, by, 66, 36, 0xffffff, 0.25)
        .setStrokeStyle(1.5, 0xffffff, 0.65)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);
      this.add
        .text(bx, by, `${idx + 1} ${SYMBOL_ICON[sym]}`, {
          fontFamily: theme.canvasFont,
          fontSize: "14px",
          color: "#FFFFFF",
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
      if (p.y >= 468 && p.x >= 500) return;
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
        this.feedbackText.setText("Geste non reconnu — réessayez ou cliquez 1–5");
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
    // Thick white rounded spatial gesture stroke + handle circle (PDF p.18)
    this.strokeGraphics.lineStyle(6, 0xffffff, 0.96);
    this.strokeGraphics.beginPath();
    this.strokeGraphics.moveTo(this.strokePoints[0].x, this.strokePoints[0].y);
    for (let i = 1; i < this.strokePoints.length; i += 1) {
      this.strokeGraphics.lineTo(this.strokePoints[i].x, this.strokePoints[i].y);
    }
    this.strokeGraphics.strokePath();
    const last = this.strokePoints[this.strokePoints.length - 1];
    this.strokeGraphics.fillStyle(0xffffff, 1);
    this.strokeGraphics.fillCircle(last.x, last.y, 7);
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
          panel.badge.setText(SYMBOL_ICON[nextSym]).setColor(SYMBOL_COLOR[nextSym]);
          panel.target.y = Math.max(115, panel.target.y - 26);
        }
      }
    }

    if (hitCount > 0) {
      this.feedbackText.setText(
        `Geste ${SYMBOL_ICON[sym]} reconnu — ${hitCount} cible(s) touchée(s)`
      );
      sound.playSuccess();
    } else {
      this.feedbackText.setText(
        `Aucune fenêtre active avec ${SYMBOL_ICON[sym]}`
      );
    }
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    for (const panel of this.panels) {
      if (panel.target.broken || !panel.target.active) continue;
      panel.target.y += panel.vy * dt;
      if (panel.target.y >= 450) {
        panel.target.y = 135;
        this.loseLife();
      }
    }
  }
}
