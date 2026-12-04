"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface FallingBubble {
  id: string;
  isInnovation: boolean;
  isHallucination: boolean;
  target?: InnovationTarget;
  container: Phaser.GameObjects.Container;
  wordDisplay: string;
  wordClean: string;
  typedCount: number;
  textObj: Phaser.GameObjects.Text;
  vy: number;
}

const SECONDARY_WORDS = ["chat", "prompt", "ia", "code", "token", "modele", "flux", "web"];
const HALLUCINATION_WORDS = ["err0r", "bug99", "faux"];

function normalizeWord(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function pickKeyword(nom: string): { display: string; clean: string } {
  const parts = nom.split(/\s+/).filter((w) => normalizeWord(w).length >= 3);
  const chosen = parts[parts.length - 1] ?? nom;
  const clean = normalizeWord(chosen).slice(0, 10) || "info";
  return { display: clean, clean };
}

export class FrappeClavierScene extends BaseMiniGame {
  private bubbles: FallingBubble[] = [];
  private lockedBubble: FallingBubble | null = null;
  private spawnElapsed = 0;
  private halluElapsed = 0;
  private typedBanner!: Phaser.GameObjects.Text;
  private keyListener?: (e: KeyboardEvent) => void;

  constructor() {
    super({ key: "FrappeClavierScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.bubbles = [];
    this.lockedBubble = null;
    this.spawnElapsed = 0;
    this.halluElapsed = 0;

    const { annee, innovations, theme, difficulty } = this.levelData;

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "Tapez les mots des bulles (sans accents) • Backspace : annuler • Évitez le rouge"
    );

    // Target rack at top
    const spacing = Math.min(145, 820 / Math.max(1, innovations.length));
    const startX = 480 - ((innovations.length - 1) * spacing) / 2;
    innovations.forEach((inn, idx) => {
      const target = new InnovationTarget({
        scene: this,
        x: startX + idx * spacing,
        y: 86,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.bubbles = this.bubbles.filter((b) => {
            if (b.target === t) {
              b.container.destroy();
              if (this.lockedBubble === b) this.lockedBubble = null;
              return false;
            }
            return true;
          });
          this.handleTargetBroken(t);
        },
      });
      target.setScale(0.76);
      this.registerTarget(target);
      if (idx < 2) {
        this.spawnBubbleForTarget(target);
      }
    });

    // Bottom danger line
    this.add.rectangle(480, 504, 920, 4, 0x14b8a6, 0.7);
    this.typedBanner = this.add
      .text(480, 522, "Mot verrouillé : (tapez la 1re lettre)", {
        fontSize: "13px",
        color: "#5eead4",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.keyListener = (e: KeyboardEvent) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (e.key === "Backspace") {
        this.lockedBubble = null;
        this.typedBanner.setText("Mot verrouillé : (tapez la 1re lettre)");
        return;
      }
      if (e.key.length !== 1) return;
      const ch = normalizeWord(e.key);
      if (!ch) return;
      this.handleTypedChar(ch);
    };
    window.addEventListener("keydown", this.keyListener);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.keyListener) {
        window.removeEventListener("keydown", this.keyListener);
        this.keyListener = undefined;
      }
    });
  }

  private spawnBubbleForTarget(target: InnovationTarget): void {
    if (target.broken || !target.active) return;
    const { display, clean } = pickKeyword(target.innovationName);
    this.createBubble({
      id: `${target.innovationId}-${Date.now()}`,
      isInnovation: true,
      isHallucination: false,
      target,
      wordDisplay: display,
      wordClean: clean,
      x: Phaser.Math.Clamp(target.x + Phaser.Math.Between(-45, 45), 95, 865),
      y: 145,
      vy: (26 + this.levelData.difficulty.t * 22) * this.levelData.difficulty.speedMultiplier,
    });
  }

  private spawnSecondaryBubble(isHallucination: boolean): void {
    const word = isHallucination
      ? HALLUCINATION_WORDS[Phaser.Math.Between(0, HALLUCINATION_WORDS.length - 1)]
      : SECONDARY_WORDS[Phaser.Math.Between(0, SECONDARY_WORDS.length - 1)];

    this.createBubble({
      id: `sec-${Date.now()}-${Math.random()}`,
      isInnovation: false,
      isHallucination,
      wordDisplay: word,
      wordClean: word,
      x: Phaser.Math.Between(110, 850),
      y: 145,
      vy: 34 * this.levelData.difficulty.speedMultiplier,
    });
  }

  private createBubble(cfg: {
    id: string;
    isInnovation: boolean;
    isHallucination: boolean;
    target?: InnovationTarget;
    wordDisplay: string;
    wordClean: string;
    x: number;
    y: number;
    vy: number;
  }): void {
    const container = this.add.container(cfg.x, cfg.y);
    const fill = cfg.isHallucination ? 0x7f1d1d : cfg.isInnovation ? 0x0f766e : 0x1e293b;
    const stroke = cfg.isHallucination ? 0xf87171 : cfg.isInnovation ? 0x2dd4bf : 0x64748b;
    const bg = this.add
      .rectangle(0, 0, Math.max(96, cfg.wordDisplay.length * 14 + 24), 34, fill, 0.92)
      .setStrokeStyle(2, stroke, 1)
      .setInteractive({ useHandCursor: true });
    const textObj = this.add
      .text(0, 0, cfg.wordDisplay, {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "14px",
        color: "#f8fafc",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    container.add([bg, textObj]);

    const bubble: FallingBubble = {
      id: cfg.id,
      isInnovation: cfg.isInnovation,
      isHallucination: cfg.isHallucination,
      target: cfg.target,
      container,
      wordDisplay: cfg.wordDisplay,
      wordClean: cfg.wordClean,
      typedCount: 0,
      textObj,
      vy: cfg.vy,
    };

    bg.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.lockedBubble = bubble;
      const donePart = bubble.wordDisplay.slice(0, bubble.typedCount).toUpperCase();
      const restPart = bubble.wordDisplay.slice(bubble.typedCount);
      this.typedBanner.setText(`Mot verrouillé : ${donePart}${restPart}`);
      sound.playClick();
    });

    this.bubbles.push(bubble);
  }

  private handleTypedChar(ch: string): void {
    if (!this.lockedBubble || !this.lockedBubble.container.active) {
      const candidate = this.bubbles.find((b) => b.wordClean.startsWith(ch));
      if (!candidate) return;
      this.lockedBubble = candidate;
    }

    const b = this.lockedBubble;
    const expected = b.wordClean[b.typedCount];
    if (ch !== expected) return;

    b.typedCount += 1;
    sound.playClick();
    const donePart = b.wordDisplay.slice(0, b.typedCount).toUpperCase();
    const restPart = b.wordDisplay.slice(b.typedCount);
    b.textObj.setText(`[${donePart}]${restPart}`);
    this.typedBanner.setText(`Mot verrouillé : ${donePart}${restPart}`);

    if (b.typedCount >= b.wordClean.length) {
      this.completeBubble(b);
    }
  }

  private completeBubble(b: FallingBubble): void {
    b.container.destroy();
    this.bubbles = this.bubbles.filter((item) => item !== b);
    this.lockedBubble = null;
    this.typedBanner.setText("Mot verrouillé : (tapez la 1re lettre)");

    if (b.isHallucination) {
      EventBus.emit("malus:activated", {
        id: "hallucination",
        label: "🌀 Hallucination (−3s)",
        durationMs: 3000,
      });
      if (this.remainingSeconds !== null) {
        this.remainingSeconds = Math.max(1, this.remainingSeconds - 3);
        EventBus.emit("timer:tick", { remaining: this.remainingSeconds });
      }
      sound.playFail();
      return;
    }

    if (b.isInnovation && b.target && !b.target.broken) {
      const broke = b.target.takeHit(1);
      if (!broke) {
        this.spawnBubbleForTarget(b.target);
      }
    } else {
      EventBus.emit("score:add", { points: 15 });
      sound.playSuccess();
    }
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
      const b = this.bubbles[i];
      b.container.y += b.vy * dt;

      if (b.container.y >= 496) {
        b.container.destroy();
        this.bubbles.splice(i, 1);
        if (this.lockedBubble === b) {
          this.lockedBubble = null;
        }
        if (b.isInnovation && b.target && !b.target.broken) {
          this.loseLife();
          this.spawnBubbleForTarget(b.target);
        } else if (!b.isHallucination) {
          this.loseLife();
        }
      }
    }

    // Keep up to 2 staggered active innovation bubbles at once so the player can read & type comfortably
    const activeInnBubbles = this.bubbles.filter((b) => b.isInnovation).length;
    if (activeInnBubbles < 2) {
      for (const t of this.targets) {
        if (t.broken || !t.active) continue;
        if (!this.bubbles.some((b) => b.target === t)) {
          this.spawnBubbleForTarget(t);
          break;
        }
      }
    }

    this.spawnElapsed += delta;
    if (this.spawnElapsed >= 4500) {
      this.spawnElapsed = 0;
      this.spawnSecondaryBubble(false);
    }

    this.halluElapsed += delta;
    if (this.halluElapsed >= 10500) {
      this.halluElapsed = 0;
      this.spawnSecondaryBubble(true);
    }
  }
}
