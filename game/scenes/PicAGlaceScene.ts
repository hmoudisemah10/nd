"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface Snowflake {
  dot: Phaser.GameObjects.Arc;
  speed: number;
}

export class PicAGlaceScene extends BaseMiniGame {
  private selectedTarget: InnovationTarget | null = null;
  private cursorBar!: Phaser.GameObjects.Rectangle;
  private cursorDir = 1;
  private cursorSpeed = 380;
  private trackLeft = 90;
  private trackWidth = 780;
  private yellowHalf = 95;
  private greenHalf = 38;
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

    const { innovations, theme, difficulty } = this.levelData;
    const width = 960;
    const height = 540;

    // Subtle white ice particles
    for (let i = 0; i < 18; i += 1) {
      const dot = this.add.circle(
        Phaser.Math.Between(10, width - 10),
        Phaser.Math.Between(10, height - 10),
        Phaser.Math.Between(2, 3),
        0xffffff,
        0.55
      );
      this.snowflakes.push({ dot, speed: Phaser.Math.Between(20, 48) });
    }

    // Elevated Material Design ice target cards in a clean row (PDF page 9)
    const count = innovations.length;
    const spacing = Math.min(182, 880 / Math.max(1, count));
    const cardW = Math.min(164, spacing - 16);
    const cardH = 170;
    const startX = width / 2 - ((count - 1) * spacing) / 2;

    innovations.forEach((inn, idx) => {
      const x = startX + idx * spacing;
      const y = 148;
      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: cardW,
        height: cardH,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.handleTargetBroken(t);
          this.selectNextTarget();
        },
      }).skin("ice");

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
    this.yellowHalf = Math.max(52, Math.round(105 - difficulty.t * 28));
    this.greenHalf = Math.max(24, Math.round(42 - difficulty.t * 12));

    // Elevated white Material card for the timing bar (PDF p.9)
    const cardY = 335;
    const gCard = this.add.graphics();
    gCard.fillStyle(0x1a237e, 0.14);
    gCard.fillRoundedRect(46, cardY - 40, 870, 88, 10);
    gCard.fillStyle(0xffffff, 1);
    gCard.fillRoundedRect(44, cardY - 44, 870, 86, 10);

    this.add.text(90, cardY - 30, "Clique dans la zone verte", {
      fontFamily: theme.canvasFont,
      fontSize: "13px",
      color: "#475569",
    });
    this.add
      .text(870, cardY - 30, "Parfait = 2 coups · Correct = 1 coup", {
        fontFamily: theme.canvasFont,
        fontSize: "13px",
        color: "#475569",
      })
      .setOrigin(1, 0);

    // Timing track
    const center = this.trackLeft + this.trackWidth / 2;
    const trackY = cardY + 14;
    this.add.rectangle(center, trackY, this.trackWidth, 16, 0xe2e8f0, 1);
    this.add.rectangle(center, trackY, this.yellowHalf * 2, 16, 0xfff176, 1);
    this.add.rectangle(center, trackY, this.greenHalf * 2, 16, 0x4caf50, 1);

    this.cursorBar = this.add
      .rectangle(this.trackLeft + 10, trackY, 8, 30, 0x3f51b5, 1)
      .setStrokeStyle(1, 0x1a237e, 1);

    // Miss indicator
    this.add
      .text(90, 442, "Ratés :", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#334155",
        fontStyle: "bold",
      })
      .setOrigin(0, 0.5);

    for (let i = 0; i < 3; i += 1) {
      const dot = this.add
        .circle(152 + i * 22, 442, 7, 0xcbd5e1, 1)
        .setStrokeStyle(1.5, 0x64748b, 0.8);
      this.missDots.push(dot);
    }

    // Material Strike button
    const strikeBtn = this.add
      .rectangle(width / 2, 468, 260, 44, 0x3f51b5, 1)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(width / 2, 468, "FRAPPER [Espace / Clic]", {
        fontFamily: theme.canvasFont,
        fontSize: "14px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    strikeBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (!this.isPopupOpen && !this.isExternalPaused) {
        this.performStrike();
      }
    });

    // Pink FAB button at bottom-right (PDF p.9)
    const fabShadow = this.add.circle(892, 474, 30, 0x000000, 0.22);
    const fab = this.add
      .circle(890, 470, 30, 0xff4081, 1)
      .setInteractive({ useHandCursor: true });
    fabShadow.setDepth(5);
    fab.setDepth(6);
    renderLucideToPhaserTexture(
      this,
      "ui:bucket",
      { color: "#FFFFFF", strokeWidth: 2.2, size: 26 },
      (key) => {
        if (!this.sys || !this.textures.exists(key)) return;
        this.add.image(890, 470, key).setDepth(7);
      }
    );
    fab.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (!this.isPopupOpen && !this.isExternalPaused) {
        this.spawnIceBucketBonus();
      }
    });

    this.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      (_p: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        if (currentlyOver.length === 0) {
          this.performStrike();
        }
      }
    );

    this.feedbackText = this.add
      .text(width / 2, 272, "", {
        fontFamily: theme.canvasFont,
        fontSize: "16px",
        color: "#1A237E",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    this.bonusTimer = this.time.addEvent({
      delay: 11000,
      loop: true,
      callback: () => this.spawnIceBucketBonus(),
    });
  }

  private selectTarget(target: InnovationTarget): void {
    if (target.broken || !target.active) return;
    if (this.selectedTarget && this.selectedTarget.active) {
      this.selectedTarget.setTargetSelected(false);
    }
    this.selectedTarget = target;
    target.setTargetSelected(true);
    sound.playClick();
  }

  private selectNextTarget(): void {
    const next = this.targets.find((t) => !t.broken && t.active) ?? null;
    if (this.selectedTarget && this.selectedTarget.active) {
      this.selectedTarget.setTargetSelected(false);
    }
    this.selectedTarget = next;
    if (next) {
      next.setTargetSelected(true);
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
      this.showFeedback("PARFAIT ! x2 coups", "#1B5E20");
      this.selectedTarget.takeHit(2);
    } else if (dist <= this.yellowHalf) {
      this.consecutiveMisses = 0;
      this.updateMissDots();
      this.showFeedback("CORRECT ! +1 coup", "#B45309");
      this.selectedTarget.takeHit(1);
    } else {
      this.consecutiveMisses += 1;
      this.updateMissDots();
      sound.playFail();
      this.showFeedback(`RATÉ (${this.consecutiveMisses}/3)`, "#C62828");
      if (this.consecutiveMisses >= 3) {
        this.consecutiveMisses = 0;
        this.updateMissDots();
        this.loseLife();
      }
    }
  }

  private updateMissDots(): void {
    this.missDots.forEach((dot, idx) => {
      dot.setFillStyle(idx < this.consecutiveMisses ? 0xff4081 : 0xcbd5e1, 1);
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

    const bucket = this.add.container(40, 272).setDepth(15);
    const shadow = this.add.circle(2, 4, 24, 0x000000, 0.2);
    const bg = this.add.circle(0, 0, 24, 0xff4081, 1);
    bucket.add([shadow, bg]);
    bucket.setSize(48, 48).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      "ui:bucket",
      { color: "#FFFFFF", strokeWidth: 2.2, size: 22 },
      (key) => {
        if (!bucket.active || !this.textures.exists(key)) return;
        bucket.add(this.add.image(0, 0, key));
      }
    );

    bucket.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      EventBus.emit("bonus:activated", {
        id: "seau-glace",
        label: "Seau de glace",
        durationMs: 4000,
      });
      sound.playSuccess();
      this.showFeedback("BONUS SEAU DE GLACE !", "#3F51B5");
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
        if (bucket.active) bucket.destroy();
        if (this.activeBonusItem === bucket) this.activeBonusItem = undefined;
      },
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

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

    for (const flake of this.snowflakes) {
      flake.dot.y += flake.speed * dt;
      if (flake.dot.y > 545) {
        flake.dot.y = -5;
        flake.dot.x = Phaser.Math.Between(10, 950);
      }
    }
  }
}
