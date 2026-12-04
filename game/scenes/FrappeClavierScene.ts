"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface FallingBubble {
  id: string;
  isInnovation: boolean;
  isHallucination: boolean;
  target?: InnovationTarget;
  container: Phaser.GameObjects.Container;
  bgRect: Phaser.GameObjects.Rectangle;
  wordDisplay: string;
  wordClean: string;
  typedCount: number;
  textObj: Phaser.GameObjects.Text;
  vy: number;
}

const SECONDARY_WORDS = ["chat", "prompt", "ia", "code", "token", "modele", "flux", "web"];
const HALLUCINATION_WORDS = ["err0r", "chatgtp?", "bug99"];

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
  private promptTextObj!: Phaser.GameObjects.Text;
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

    const { innovations, theme, difficulty } = this.levelData;

    // Compact top rack of innovation targets
    const spacing = Math.min(150, 840 / Math.max(1, innovations.length));
    const startX = 480 - ((innovations.length - 1) * spacing) / 2;
    innovations.forEach((inn, idx) => {
      const target = new InnovationTarget({
        scene: this,
        x: startX + idx * spacing,
        y: 66,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: 132,
        height: 58,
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
      this.registerTarget(target);
      if (idx < 2) {
        this.spawnBubbleForTarget(target);
      }
    });

    // Bottom ChatGPT-style prompt input bar (PDF p.17)
    this.add
      .rectangle(480, 492, 880, 50, 0x343541, 1)
      .setStrokeStyle(1.5, 0x565869, 1)
      .setDepth(14);
    this.promptTextObj = this.add
      .text(64, 492, "|", {
        fontFamily: theme.canvasFont,
        fontSize: "16px",
        color: "#2DD4BF",
        fontStyle: "bold",
      })
      .setOrigin(0, 0.5)
      .setDepth(15);
    this.add
      .text(896, 492, "Entrée pour valider", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#8E8EA0",
      })
      .setOrigin(1, 0.5)
      .setDepth(15);

    this.keyListener = (e: KeyboardEvent) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (e.key === "Backspace") {
        this.lockedBubble = null;
        this.promptTextObj.setText("|");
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
    const activeCount = this.bubbles.length;
    const baseX = Phaser.Math.Clamp(target.x + (activeCount % 2 === 0 ? -30 : 60), 130, 830);
    this.createBubble({
      id: `${target.innovationId}-${Date.now()}`,
      isInnovation: true,
      isHallucination: false,
      target,
      wordDisplay: display,
      wordClean: clean,
      x: baseX,
      y: 126 + (activeCount % 2) * 52,
      vy: (26 + this.levelData.difficulty.t * 22) * this.levelData.difficulty.speedMultiplier,
    });
  }

  private spawnSecondaryBubble(isHallucination: boolean): void {
    const raw = isHallucination
      ? HALLUCINATION_WORDS[Phaser.Math.Between(0, HALLUCINATION_WORDS.length - 1)]
      : SECONDARY_WORDS[Phaser.Math.Between(0, SECONDARY_WORDS.length - 1)];
    const clean = normalizeWord(raw) || "bug";

    this.createBubble({
      id: `sec-${Date.now()}-${Math.random()}`,
      isInnovation: false,
      isHallucination,
      wordDisplay: raw,
      wordClean: clean,
      x: Phaser.Math.Between(120, 840),
      y: 126,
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
    const container = this.add.container(cfg.x, cfg.y).setDepth(8);
    const fill = cfg.isHallucination ? 0x3b181c : 0x343541;
    const stroke = cfg.isHallucination ? 0xf87171 : 0x4d4f5c;
    const w = Math.max(126, cfg.wordDisplay.length * 14 + 46);

    const bgRect = this.add
      .rectangle(0, 0, w, 40, fill, 0.96)
      .setStrokeStyle(2, stroke, 1)
      .setInteractive({ useHandCursor: true });

    const textObj = this.add
      .text(10, 0, cfg.wordDisplay, {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "15px",
        color: cfg.isHallucination ? "#FCA5A5" : "#ECECF1",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    container.add([bgRect, textObj]);

    if (cfg.target) {
      renderLucideToPhaserTexture(
        this,
        cfg.target.innovationId,
        { color: "#2DD4BF", strokeWidth: 2, size: 16 },
        (key) => {
          if (!container.active || !this.textures.exists(key)) return;
          container.add(this.add.image(-w / 2 + 18, 0, key));
        }
      );
    }

    const bubble: FallingBubble = {
      id: cfg.id,
      isInnovation: cfg.isInnovation,
      isHallucination: cfg.isHallucination,
      target: cfg.target,
      container,
      bgRect,
      wordDisplay: cfg.wordDisplay,
      wordClean: cfg.wordClean,
      typedCount: 0,
      textObj,
      vy: cfg.vy,
    };

    bgRect.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.lockBubble(bubble);
      sound.playClick();
    });

    this.bubbles.push(bubble);
  }

  private lockBubble(bubble: FallingBubble): void {
    if (this.lockedBubble && this.lockedBubble !== bubble && this.lockedBubble.container.active) {
      this.lockedBubble.bgRect.setFillStyle(
        this.lockedBubble.isHallucination ? 0x3b181c : 0x343541,
        0.96
      );
      this.lockedBubble.textObj.setColor(
        this.lockedBubble.isHallucination ? "#FCA5A5" : "#ECECF1"
      );
    }
    this.lockedBubble = bubble;
    if (!bubble.isHallucination) {
      bubble.bgRect.setFillStyle(0x2dd4bf, 1).setStrokeStyle(2, 0x5eead4, 1);
      bubble.textObj.setColor("#0F172A");
    }
    this.promptTextObj.setText(`${bubble.wordDisplay.slice(0, bubble.typedCount)}|`);
  }

  private handleTypedChar(ch: string): void {
    if (!this.lockedBubble || !this.lockedBubble.container.active) {
      const candidate = this.bubbles.find((b) => b.wordClean.startsWith(ch));
      if (!candidate) return;
      this.lockBubble(candidate);
    }

    const b = this.lockedBubble;
    if (!b) return;
    const expected = b.wordClean[b.typedCount];
    if (ch !== expected) return;

    b.typedCount += 1;
    sound.playClick();
    const donePart = b.wordDisplay.slice(0, b.typedCount);
    const restPart = b.wordDisplay.slice(b.typedCount);
    b.textObj.setText(`[${donePart}]${restPart}`);
    this.promptTextObj.setText(`${donePart}|`);

    if (b.typedCount >= b.wordClean.length) {
      this.completeBubble(b);
    }
  }

  private completeBubble(b: FallingBubble): void {
    b.container.destroy();
    this.bubbles = this.bubbles.filter((item) => item !== b);
    this.lockedBubble = null;
    this.promptTextObj.setText("|");

    if (b.isHallucination) {
      EventBus.emit("malus:activated", {
        id: "hallucination",
        label: "Malus : hallucination (-3s)",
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

      if (b.container.y >= 445) {
        b.container.destroy();
        this.bubbles.splice(i, 1);
        if (this.lockedBubble === b) {
          this.lockedBubble = null;
          this.promptTextObj.setText("|");
        }
        if (b.isInnovation && b.target && !b.target.broken) {
          this.loseLife();
          this.spawnBubbleForTarget(b.target);
        } else if (!b.isHallucination) {
          this.loseLife();
        }
      }
    }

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
