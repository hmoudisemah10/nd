"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface MovingTarget {
  target: InnovationTarget;
  vx: number;
}

export class CasseBriquesScene extends BaseMiniGame {
  private paddle!: Phaser.GameObjects.Rectangle;
  private ball!: Phaser.GameObjects.Arc;
  private ballAttached = true;
  private ballVx = 0;
  private ballVy = 0;
  private readonly ballRadius = 9;
  private hitCooldownMap = new Map<object, number>();
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private tutorialBanner?: Phaser.GameObjects.Container;
  private secondaryBricks: Phaser.GameObjects.Rectangle[] = [];
  private movingTargets: MovingTarget[] = [];

  constructor() {
    super({ key: "CasseBriquesScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.movingTargets = [];
    this.secondaryBricks = [];
    this.hitCooldownMap.clear();
    this.ballAttached = true;
    this.ballVx = 0;
    this.ballVy = 0;

    const { annee, theme, difficulty, innovations } = this.levelData;
    const width = 960;

    this.addSceneHeader(`${annee} • ${theme.eraLabel} (${theme.ambiance})`);

    this.paddle = this.add
      .rectangle(width / 2, 496, 144, 16, theme.primaryHex)
      .setStrokeStyle(2, 0xffffff, 0.9);

    this.ball = this.add
      .circle(width / 2, 476, this.ballRadius, theme.accentHex)
      .setStrokeStyle(2, 0xffffff, 0.95);

    this.buildBrickLayout(
      innovations,
      difficulty.targetHits,
      difficulty.targetsMove,
      difficulty.targetMoveSpeed
    );

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.paddle.x = Phaser.Math.Clamp(pointer.x, 76, width - 76);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (this.ballAttached) {
        this.launchBall();
      }
    });

    if (annee === 2006) {
      this.tutorialBanner = this.add.container(width / 2, 372);
      const box = this.add
        .rectangle(0, 0, 640, 64, 0x052e16, 0.92)
        .setStrokeStyle(2, 0x22c55e, 0.9);
      const txt = this.add
        .text(
          0,
          0,
          "Souris ou ← → pour bouger la raquette\nClic ou Espace pour lancer la balle",
          {
            fontFamily: theme.canvasFont,
            fontSize: "11px",
            color: "#bbf7d0",
            align: "center",
            lineSpacing: 6,
          }
        )
        .setOrigin(0.5);
      this.tutorialBanner.add([box, txt]);
    }
  }

  private buildBrickLayout(
    innovations: typeof this.levelData.innovations,
    targetHits: number,
    targetsMove: boolean,
    moveSpeed: number
  ): void {
    const { theme } = this.levelData;
    const cols = 7;
    const cellW = 112;
    const startX = 480 - ((cols - 1) * cellW) / 2;

    const targetSlots: Array<{ row: number; col: number }> = [];
    for (let i = 0; i < innovations.length; i += 1) {
      const row = Math.floor(i / 4);
      const posInRow = i % 4;
      const col = row === 0 ? posInRow * 2 : posInRow * 2 + 1;
      targetSlots.push({ row, col: Math.min(cols - 1, col) });
    }

    const usedSlots = new Set(targetSlots.map((s) => `${s.row}:${s.col}`));

    targetSlots.forEach((slot, idx) => {
      const x = startX + slot.col * cellW;
      const y = 96 + slot.row * 102;
      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: innovations[idx],
        maxHits: targetHits,
        theme,
        onHit: (t, rem) => {
          this.spawnPixelDebris(t.x, t.y, theme.primaryHex);
          this.handleTargetHit(t, rem);
        },
        onBreak: (t) => {
          this.spawnPixelDebris(t.x, t.y, theme.accentHex);
          this.handleTargetBroken(t);
        },
      });

      this.registerTarget(target);

      if (targetsMove) {
        this.movingTargets.push({
          target,
          vx: (idx % 2 === 0 ? 1 : -1) * moveSpeed * 0.45,
        });
      }
    });

    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if (usedSlots.has(`${row}:${col}`)) continue;
        const x = startX + col * cellW;
        const y = 96 + row * 102;
        const color = theme.particles[(row + col) % theme.particles.length];
        const brick = this.add
          .rectangle(x, y, 76, 30, color, 0.78)
          .setStrokeStyle(1.5, 0xffffff, 0.45);
        this.secondaryBricks.push(brick);
      }
    }
  }

  private launchBall(): void {
    this.ballAttached = false;
    const speed = 365 * this.levelData.difficulty.speedMultiplier;
    const angle = Phaser.Math.DegToRad(-90 + Phaser.Math.Between(-24, 24));
    this.ballVx = Math.cos(angle) * speed;
    this.ballVy = Math.sin(angle) * speed;
    sound.playClick();

    if (this.tutorialBanner && this.tutorialBanner.active) {
      this.tweens.add({
        targets: this.tutorialBanner,
        alpha: 0,
        duration: 400,
        onComplete: () => this.tutorialBanner?.destroy(),
      });
    }
  }

  private collideCircleRect(
    cx: number,
    cy: number,
    r: number,
    rx: number,
    ry: number,
    halfW: number,
    halfH: number
  ): "x" | "y" | null {
    const closestX = Phaser.Math.Clamp(cx, rx - halfW, rx + halfW);
    const closestY = Phaser.Math.Clamp(cy, ry - halfH, ry + halfH);
    const dx = cx - closestX;
    const dy = cy - closestY;
    if (dx * dx + dy * dy > r * r) return null;
    const overlapX = halfW + r - Math.abs(cx - rx);
    const overlapY = halfH + r - Math.abs(cy - ry);
    return overlapX < overlapY ? "x" : "y";
  }

  private spawnPixelDebris(x: number, y: number, color: number): void {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const count = reduced ? 2 : 6;
    for (let i = 0; i < count; i += 1) {
      const px = this.add.rectangle(
        x + Phaser.Math.Between(-20, 20),
        y + Phaser.Math.Between(-10, 10),
        6,
        6,
        color,
        1
      );
      this.tweens.add({
        targets: px,
        y: px.y + Phaser.Math.Between(35, 85),
        x: px.x + Phaser.Math.Between(-25, 25),
        alpha: 0,
        duration: 420,
        onComplete: () => px.destroy(),
      });
    }
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    const now = this.time.now;

    if (this.cursors?.left.isDown) {
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x - 560 * dt, 76, 960 - 76);
    } else if (this.cursors?.right.isDown) {
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x + 560 * dt, 76, 960 - 76);
    }

    for (const entry of this.movingTargets) {
      if (entry.target.broken || !entry.target.active) continue;
      entry.target.x += entry.vx * dt;
      if (entry.target.x < 70 || entry.target.x > 890) {
        entry.vx *= -1;
        entry.target.x = Phaser.Math.Clamp(entry.target.x, 70, 890);
      }
    }

    if (this.ballAttached) {
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - 18;
      if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.launchBall();
      }
      return;
    }

    const subSteps = 4;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s += 1) {
      this.ball.x += this.ballVx * subDt;
      this.ball.y += this.ballVy * subDt;

      // Wall collisions
      if (this.ball.x - this.ballRadius <= 0) {
        this.ball.x = this.ballRadius;
        this.ballVx = Math.abs(this.ballVx);
      } else if (this.ball.x + this.ballRadius >= 960) {
        this.ball.x = 960 - this.ballRadius;
        this.ballVx = -Math.abs(this.ballVx);
      }
      if (this.ball.y - this.ballRadius <= 0) {
        this.ball.y = this.ballRadius;
        this.ballVy = Math.abs(this.ballVy);
      }

      // Paddle bounce
      if (
        this.ballVy > 0 &&
        this.collideCircleRect(this.ball.x, this.ball.y, this.ballRadius, this.paddle.x, this.paddle.y, 72, 10)
      ) {
        const diff = Phaser.Math.Clamp((this.ball.x - this.paddle.x) / 72, -0.9, 0.9);
        const speed = Math.max(350, Math.hypot(this.ballVx, this.ballVy));
        const angle = Phaser.Math.DegToRad(-90 + diff * 55);
        this.ballVx = Math.cos(angle) * speed;
        this.ballVy = Math.sin(angle) * speed;
        this.ball.y = this.paddle.y - 18;
        sound.playClick();
      }

      // Target collisions
      for (const target of this.targets) {
        if (target.broken || !target.active) continue;
        const axis = this.collideCircleRect(this.ball.x, this.ball.y, this.ballRadius, target.x, target.y, 43, 38);
        if (axis && now >= (this.hitCooldownMap.get(target) ?? 0)) {
          this.hitCooldownMap.set(target, now + 90);
          if (axis === "x") {
            this.ballVx *= -1;
          } else {
            this.ballVy *= -1;
          }
          target.takeHit(1);
          break;
        }
      }

      // Secondary bricks
      for (let i = this.secondaryBricks.length - 1; i >= 0; i -= 1) {
        const brick = this.secondaryBricks[i];
        if (!brick.active) continue;
        const axis = this.collideCircleRect(this.ball.x, this.ball.y, this.ballRadius, brick.x, brick.y, 38, 15);
        if (axis) {
          if (axis === "x") this.ballVx *= -1;
          else this.ballVy *= -1;
          this.spawnPixelDebris(brick.x, brick.y, this.levelData.theme.accentHex);
          sound.playImpact(this.levelData.theme.sfx);
          EventBus.emit("score:add", { points: 5 });
          brick.destroy();
          this.secondaryBricks.splice(i, 1);
          break;
        }
      }
    }

    if (this.ball.y > 552) {
      this.ballAttached = true;
      this.ballVx = 0;
      this.ballVy = 0;
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - 18;
      this.loseLife();
    }
  }
}
