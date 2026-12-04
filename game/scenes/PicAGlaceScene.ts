"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface Snowflake {
  dot: Phaser.GameObjects.Arc;
  speed: number;
}

export class PicAGlaceScene extends BaseMiniGame {
  private selectedTarget: InnovationTarget | null = null;
  private selectionRing!: Phaser.GameObjects.Rectangle;
  private cursorBar!: Phaser.GameObjects.Rectangle;
  private cursorDir = 1;
  private cursorSpeed = 380;
  private trackLeft = 220;
  private trackWidth = 520;
  private yellowHalf = 85;
  private greenHalf = 34;
  private consecutiveMisses = 0;
  private missDots: Phaser.GameObjects.Arc[] = [];
  private snowflakes: Snowflake[] = [];
  private bonusTimer?: Phaser.Time.TimerEvent;
  private activeBonusItem?: Phaser.GameObjects.Container;
  private feedbackText?: Phaser.GameObjects.Text;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: "PicAGlaceScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.consecutiveMisses = 0;
    this.missDots = [];
    this.snowflakes = [];
    this.selectedTarget = null;
    this.activeBonusItem = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const width = 960;
    const height = 540;

    // Falling snow particles
    for (let i = 0; i < 24; i += 1) {
      const dot = this.add.circle(
        Phaser.Math.Between(10, width - 10),
        Phaser.Math.Between(10, height - 10),
        Phaser.Math.Between(2, 4),
        0xffffff,
        0.8
      );
      this.snowflakes.push({ dot, speed: Phaser.Math.Between(25, 65) });
    }

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "Cliquez un glaçon pour le viser, puis Espace ou Clic dans la zone VERTE / JAUNE !"
    );

    this.selectionRing = this.add
      .rectangle(0, 0, 102, 92)
      .setStrokeStyle(3, 0x22d3ee, 1)
      .setFillStyle(0x22d3ee, 0.1)
      .setVisible(false);

    // Spawn ice blocks
    const count = innovations.length;
    const spacing = Math.min(165, 780 / Math.max(1, count));
    const startX = width / 2 - ((count - 1) * spacing) / 2;

    innovations.forEach((inn, idx) => {
      const x = startX + idx * spacing;
      const y = idx % 2 === 0 ? 185 : 235;
      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.handleTargetBroken(t);
          this.selectNextTarget();
        },
      }).skin("ice");

      const lbl = this.add
        .text(0, 52, inn.nom, {
          fontFamily: theme.canvasFont,
          fontSize: "10px",
          color: "#e0f2fe",
          backgroundColor: "rgba(7, 28, 46, 0.85)",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      target.add(lbl);

      target.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        if (this.selectedTarget === target) {
          this.performStrike();
        } else {
          this.selectTarget(target);
        }
      });

      this.registerTarget(target);
    });

    this.selectNextTarget();

    // Difficulty scaling for timing gauge
    this.cursorSpeed = (360 + difficulty.t * 220) * difficulty.speedMultiplier;
    this.yellowHalf = Math.max(48, Math.round(92 - difficulty.t * 28));
    this.greenHalf = Math.max(20, Math.round(36 - difficulty.t * 12));

    // Miss indicator (3 consecutive misses = -1 life)
    this.add
      .text(width / 2 - 90, 392, "Ratés d'affilée :", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#cbd5e1",
      })
      .setOrigin(0.5);

    for (let i = 0; i < 3; i += 1) {
      const dot = this.add
        .circle(width / 2 + 12 + i * 24, 392, 7, 0x334155, 1)
        .setStrokeStyle(1.5, 0x94a3b8, 0.8);
      this.missDots.push(dot);
    }

    // Timing gauge
    const center = this.trackLeft + this.trackWidth / 2;
    const trackY = 438;
    this.add
      .rectangle(center, trackY, this.trackWidth, 28, 0x7f1d1d, 0.9)
      .setStrokeStyle(2, 0xe0f2fe, 0.8);
    this.add.rectangle(center, trackY, this.yellowHalf * 2, 26, 0xfacc15, 0.85);
    this.add.rectangle(center, trackY, this.greenHalf * 2, 26, 0x22c55e, 0.95);

    this.cursorBar = this.add
      .rectangle(this.trackLeft + 10, trackY, 10, 38, 0xffffff, 1)
      .setStrokeStyle(1.5, 0x0f172a, 1);

    // Strike button
    const strikeBtn = this.add
      .rectangle(width / 2, 496, 280, 42, 0x0284c7, 0.95)
      .setStrokeStyle(2, 0xbae6fd, 0.95)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(width / 2, 496, "⛏️ FRAPPER [Espace / Clic]", {
        fontSize: "15px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    strikeBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (!this.isPopupOpen && !this.isExternalPaused) {
        this.performStrike();
      }
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (_p: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (currentlyOver.length === 0) {
        this.performStrike();
      }
    });

    this.feedbackText = this.add
      .text(width / 2, 345, "", {
        fontFamily: theme.canvasFont,
        fontSize: "17px",
        color: "#e0f2fe",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    // Spawn "Seau de glace" bonus periodically
    this.bonusTimer = this.time.addEvent({
      delay: 11000,
      loop: true,
      callback: () => this.spawnIceBucketBonus(),
    });
  }

  private selectTarget(target: InnovationTarget): void {
    if (target.broken || !target.active) return;
    this.selectedTarget = target;
    this.selectionRing.setPosition(target.x, target.y).setVisible(true);
    sound.playClick();
  }

  private selectNextTarget(): void {
    const next = this.targets.find((t) => !t.broken && t.active) ?? null;
    this.selectedTarget = next;
    if (next) {
      this.selectionRing.setPosition(next.x, next.y).setVisible(true);
    } else {
      this.selectionRing.setVisible(false);
    }
  }

  private performStrike(): void {
    if (!this.selectedTarget || this.selectedTarget.broken || !this.selectedTarget.active) {
      this.selectNextTarget();
      if (!this.selectedTarget) return;
    }

    const center = this.trackLeft + this.trackWidth / 2;
    const dist = Math.abs(this.cursorBar.x - center);

    if (dist <= this.greenHalf) {
      this.consecutiveMisses = 0;
      this.updateMissDots();
      this.showFeedback("PARFAIT ! x2 coups", "#4ade80");
      this.selectedTarget.takeHit(2);
    } else if (dist <= this.yellowHalf) {
      this.consecutiveMisses = 0;
      this.updateMissDots();
      this.showFeedback("BIEN ! +1 coup", "#fde047");
      this.selectedTarget.takeHit(1);
    } else {
      this.consecutiveMisses += 1;
      this.updateMissDots();
      sound.playFail();
      this.showFeedback(`RATÉ (${this.consecutiveMisses}/3)`, "#fda4af");
      if (this.consecutiveMisses >= 3) {
        this.consecutiveMisses = 0;
        this.updateMissDots();
        this.loseLife();
      }
    }
  }

  private updateMissDots(): void {
    this.missDots.forEach((dot, idx) => {
      dot.setFillStyle(idx < this.consecutiveMisses ? 0xef4444 : 0x334155, 1);
    });
  }

  private showFeedback(msg: string, color: string): void {
    if (!this.feedbackText) return;
    this.feedbackText.setText(msg).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.feedbackText);
    this.tweens.add({
      targets: this.feedbackText,
      alpha: 0,
      duration: 900,
    });
  }

  private spawnIceBucketBonus(): void {
    if (this.activeBonusItem || this.isPopupOpen || this.isExternalPaused) return;

    const bucket = this.add.container(40, 320);
    const bg = this.add
      .circle(0, 0, 24, 0x0284c7, 0.92)
      .setStrokeStyle(2, 0xe0f2fe, 1);
    const ico = this.add.text(0, 0, "🪣", { fontSize: "24px" }).setOrigin(0.5);
    bucket.add([bg, ico]);
    bucket.setSize(48, 48).setInteractive({ useHandCursor: true });

    bucket.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      EventBus.emit("bonus:activated", {
        id: "seau-glace",
        label: "🪣 Seau de glace",
        durationMs: 4000,
      });
      sound.playSuccess();
      this.showFeedback("BONUS SEAU DE GLACE ! Cibles fragilisées", "#38bdf8");
      for (const target of this.targets) {
        if (!target.broken && target.active && target.maxHits - target.hits > 1) {
          target.takeHit(1);
        }
      }
      bucket.destroy();
      this.activeBonusItem = undefined;
    });

    this.activeBonusItem = bucket;
    this.tweens.add({
      targets: bucket,
      x: 920,
      duration: 6500,
      onComplete: () => {
        if (bucket.active) {
          bucket.destroy();
        }
        if (this.activeBonusItem === bucket) {
          this.activeBonusItem = undefined;
        }
      },
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    // Move timing cursor
    this.cursorBar.x += this.cursorDir * this.cursorSpeed * dt;
    const rightLimit = this.trackLeft + this.trackWidth - 6;
    const leftLimit = this.trackLeft + 6;
    if (this.cursorBar.x >= rightLimit) {
      this.cursorBar.x = rightLimit;
      this.cursorDir = -1;
    } else if (this.cursorBar.x <= leftLimit) {
      this.cursorBar.x = leftLimit;
      this.cursorDir = 1;
    }

    if (
      (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
      (this.enterKey && Phaser.Input.Keyboard.JustDown(this.enterKey))
    ) {
      this.performStrike();
    }

    // Snowflakes
    for (const flake of this.snowflakes) {
      flake.dot.y += flake.speed * dt;
      if (flake.dot.y > 545) {
        flake.dot.y = -5;
        flake.dot.x = Phaser.Math.Between(10, 950);
      }
    }

    if (this.selectedTarget && this.selectedTarget.active && !this.selectedTarget.broken) {
      this.selectionRing.setPosition(this.selectedTarget.x, this.selectedTarget.y);
    }
  }
}
