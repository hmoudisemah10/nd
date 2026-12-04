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
  private paddle!: Phaser.GameObjects.Container;
  private paddleWidth = 156;
  private ball!: Phaser.GameObjects.Rectangle;
  private ballAttached = true;
  private ballVx = 0;
  private ballVy = 0;
  private readonly ballRadius = 9;
  private hitCooldownMap = new Map<object, number>();
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private insertCoinLabel?: Phaser.GameObjects.Text;
  private secondaryBricks: Phaser.GameObjects.Rectangle[] = [];
  private movingTargets: MovingTarget[] = [];
  private targetHalfW = 72;
  private targetHalfH = 52;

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

    // Cyan paddle with white top edge (PDF p.1)
    this.paddle = this.add.container(width / 2, 496).setDepth(10);
    const paddleBody = this.add.rectangle(0, 2, this.paddleWidth, 14, 0x00d8ff);
    const paddleTop = this.add.rectangle(0, -6, this.paddleWidth, 4, 0xffffff);
    this.paddle.add([paddleBody, paddleTop]);

    // Square white arcade ball (PDF p.1)
    this.ball = this.add
      .rectangle(width / 2, 474, 16, 16, 0xffffff)
      .setDepth(10);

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
      this.paddle.x = Phaser.Math.Clamp(pointer.x, this.paddleWidth / 2 + 6, width - this.paddleWidth / 2 - 6);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (this.ballAttached) {
        this.launchBall();
      }
    });

    if (annee === 2006) {
      this.insertCoinLabel = this.add
        .text(28, 514, "INSERT COIN · ESPACE POUR LANCER", {
          fontFamily: theme.canvasFont,
          fontSize: "10px",
          color: "#FFE600",
        })
        .setDepth(20);
    }
  }

  private buildBrickLayout(
    innovations: typeof this.levelData.innovations,
    targetHits: number,
    targetsMove: boolean,
    moveSpeed: number
  ): void {
    const { theme } = this.levelData;
    const secondaryColors = [0x2b6cff, 0xffe600, 0xff7a00, 0x00d8ff];

    // Top 2 solid colored brick rows matching PDF page 1
    const brickCols = 8;
    const brickW = 104;
    const brickGap = 112;
    const brickStartX = 480 - ((brickCols - 1) * brickGap) / 2;
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < brickCols; col += 1) {
        const x = brickStartX + col * brickGap;
        const y = 44 + row * 34;
        const color =
          row === 1
            ? 0x00d8ff
            : col < 2 || col >= 6
            ? 0x2b6cff
            : col < 4
            ? 0xffe600
            : secondaryColors[2];
        const brick = this.add.rectangle(x, y, brickW, 24, color, 1);
        this.secondaryBricks.push(brick);
      }
    }

    // 5 main targets in a crisp single arcade row (or 2 rows if >5)
    const count = innovations.length;
    const cols = Math.min(5, count);
    const cellW = Math.min(170, 860 / Math.max(1, cols));
    const cardW = Math.min(148, cellW - 18);
    const cardH = 104;
    this.targetHalfW = cardW / 2;
    this.targetHalfH = cardH / 2;

    innovations.forEach((inn, idx) => {
      const row = Math.floor(idx / 5);
      const col = idx % 5;
      const rowCount = row === Math.floor((count - 1) / 5) ? ((count - 1) % 5) + 1 : 5;
      const startX = 480 - ((rowCount - 1) * cellW) / 2;
      const x = startX + col * cellW;
      const y = 178 + row * 124;

      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: targetHits,
        theme,
        width: cardW,
        height: cardH,
        onHit: (t, rem) => {
          this.spawnPixelDebris(t.x, t.y, t.innovationType === "negative" ? 0xff3df2 : 0x39ff14);
          this.handleTargetHit(t, rem);
        },
        onBreak: (t) => {
          this.spawnPixelDebris(t.x, t.y, 0xffe600);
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
  }

  private launchBall(): void {
    this.ballAttached = false;
    const speed = 365 * this.levelData.difficulty.speedMultiplier;
    const angle = Phaser.Math.DegToRad(-90 + Phaser.Math.Between(-24, 24));
    this.ballVx = Math.cos(angle) * speed;
    this.ballVy = Math.sin(angle) * speed;
    sound.playClick();

    if (this.insertCoinLabel && this.insertCoinLabel.active) {
      this.insertCoinLabel.setAlpha(0.55);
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
      this.paddle.x = Phaser.Math.Clamp(
        this.paddle.x - 560 * dt,
        this.paddleWidth / 2 + 6,
        960 - this.paddleWidth / 2 - 6
      );
    } else if (this.cursors?.right.isDown) {
      this.paddle.x = Phaser.Math.Clamp(
        this.paddle.x + 560 * dt,
        this.paddleWidth / 2 + 6,
        960 - this.paddleWidth / 2 - 6
      );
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
      this.ball.y = this.paddle.y - 20;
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

      if (
        this.ballVy > 0 &&
        this.collideCircleRect(
          this.ball.x,
          this.ball.y,
          this.ballRadius,
          this.paddle.x,
          this.paddle.y,
          this.paddleWidth / 2,
          10
        )
      ) {
        const diff = Phaser.Math.Clamp((this.ball.x - this.paddle.x) / (this.paddleWidth / 2), -0.9, 0.9);
        const speed = Math.max(350, Math.hypot(this.ballVx, this.ballVy));
        const angle = Phaser.Math.DegToRad(-90 + diff * 55);
        this.ballVx = Math.cos(angle) * speed;
        this.ballVy = Math.sin(angle) * speed;
        this.ball.y = this.paddle.y - 20;
        sound.playClick();
      }

      for (const target of this.targets) {
        if (target.broken || !target.active) continue;
        const axis = this.collideCircleRect(
          this.ball.x,
          this.ball.y,
          this.ballRadius,
          target.x,
          target.y,
          this.targetHalfW,
          this.targetHalfH
        );
        if (axis && now >= (this.hitCooldownMap.get(target) ?? 0)) {
          this.hitCooldownMap.set(target, now + 90);
          if (axis === "x") this.ballVx *= -1;
          else this.ballVy *= -1;
          target.takeHit(1);
          break;
        }
      }

      for (let i = this.secondaryBricks.length - 1; i >= 0; i -= 1) {
        const brick = this.secondaryBricks[i];
        if (!brick.active) continue;
        const axis = this.collideCircleRect(this.ball.x, this.ball.y, this.ballRadius, brick.x, brick.y, 52, 12);
        if (axis) {
          if (axis === "x") this.ballVx *= -1;
          else this.ballVy *= -1;
          this.spawnPixelDebris(brick.x, brick.y, 0x00d8ff);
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
      this.ball.y = this.paddle.y - 20;
      this.loseLife();
    }
  }
}
