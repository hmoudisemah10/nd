"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

type ArcadeColliderArg = Parameters<Phaser.Types.Physics.Arcade.ArcadePhysicsCallback>[0];

interface MovingTarget {
  target: InnovationTarget;
  vx: number;
}

export class CasseBriquesScene extends BaseMiniGame {
  private paddle!: Phaser.GameObjects.Rectangle;
  private ball!: Phaser.GameObjects.Arc;
  private ballAttached = true;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private tutorialBanner?: Phaser.GameObjects.Container;
  private secondaryGroup!: Phaser.Physics.Arcade.StaticGroup;
  private targetGroup!: Phaser.Physics.Arcade.StaticGroup;
  private movingTargets: MovingTarget[] = [];

  constructor() {
    super({ key: "CasseBriquesScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.movingTargets = [];
    this.ballAttached = true;

    const { annee, theme, difficulty, innovations } = this.levelData;
    const width = 960;
    const height = 540;

    this.physics.world.setBounds(0, 0, width, height);
    this.physics.world.setBoundsCollision(true, true, true, false);

    // Subtle scanline / pixel grid backdrop
    const bgGrid = this.add.graphics();
    bgGrid.lineStyle(1, theme.primaryHex, 0.1);
    for (let x = 0; x <= width; x += 32) {
      bgGrid.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += 32) {
      bgGrid.lineBetween(0, y, width, y);
    }
    if (annee === 2006) {
      for (let y = 0; y < height; y += 6) {
        bgGrid.lineStyle(1, 0x000000, 0.22);
        bgGrid.lineBetween(0, y, width, y);
      }
    }

    this.add
      .text(20, 14, `${annee} • ${theme.ambiance}`, {
        fontSize: "15px",
        color: theme.primary,
        fontStyle: "bold",
      })
      .setDepth(5);

    this.paddle = this.add
      .rectangle(width / 2, 496, 136, 16, theme.primaryHex)
      .setStrokeStyle(2, 0xffffff, 0.85);
    this.physics.add.existing(this.paddle, false);
    const paddleBody = this.paddle.body as Phaser.Physics.Arcade.Body;
    paddleBody.setImmovable(true).setAllowGravity(false).setCollideWorldBounds(true);

    this.ball = this.add
      .circle(width / 2, 476, 9, theme.accentHex)
      .setStrokeStyle(2, 0xffffff, 0.9);
    this.physics.add.existing(this.ball, false);
    const ballBody = this.ball.body as Phaser.Physics.Arcade.Body;
    ballBody
      .setCircle(9)
      .setCollideWorldBounds(true)
      .setBounce(1, 1)
      .setAllowGravity(false);

    this.targetGroup = this.physics.add.staticGroup();
    this.secondaryGroup = this.physics.add.staticGroup();

    this.buildBrickLayout(innovations, difficulty.targetHits, difficulty.targetsMove, difficulty.targetMoveSpeed);

    this.physics.add.collider(this.ball, this.paddle, this.onBallHitPaddle, undefined, this);
    this.physics.add.collider(this.ball, this.targetGroup, this.onBallHitTarget, undefined, this);
    this.physics.add.collider(this.ball, this.secondaryGroup, this.onBallHitSecondary, undefined, this);

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.paddle.x = Phaser.Math.Clamp(pointer.x, 72, width - 72);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (this.ballAttached) {
        this.launchBall();
      }
    });

    if (annee === 2006) {
      this.tutorialBanner = this.add.container(width / 2, 365);
      const box = this.add
        .rectangle(0, 0, 620, 62, 0x052e16, 0.9)
        .setStrokeStyle(2, 0x22c55e, 0.9);
      const txt = this.add
        .text(
          0,
          0,
          "TUTORIEL 2006 : Souris ou ← → pour bouger la raquette\nClic ou Espace pour lancer la balle • Cassez les blocs avec icône !",
          {
            fontSize: "13px",
            color: "#bbf7d0",
            align: "center",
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
    const { annee, theme } = this.levelData;
    const cols = 7;
    const cellW = 112;
    const startX = 480 - ((cols - 1) * cellW) / 2;

    // Place innovation targets on alternating columns across rows 1 & 2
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
      }).skin(annee === 2006 ? "pixel" : "default");

      this.physics.add.existing(target, true);
      this.targetGroup.add(target);
      this.registerTarget(target);

      if (targetsMove) {
        this.movingTargets.push({
          target,
          vx: (idx % 2 === 0 ? 1 : -1) * moveSpeed * 0.45,
        });
      }
    });

    // Secondary 1-hit bricks filling surrounding slots (never emit innovation popups)
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if (usedSlots.has(`${row}:${col}`)) continue;
        const x = startX + col * cellW;
        const y = 96 + row * 102;
        const color = theme.particles[(row + col) % theme.particles.length];
        const brick = this.add
          .rectangle(x, y, 76, 30, color, 0.72)
          .setStrokeStyle(1.5, 0xffffff, 0.45);
        this.physics.add.existing(brick, true);
        this.secondaryGroup.add(brick);
      }
    }
  }

  private launchBall(): void {
    this.ballAttached = false;
    const speed = 340 * this.levelData.difficulty.speedMultiplier;
    const angle = Phaser.Math.DegToRad(-90 + Phaser.Math.Between(-24, 24));
    const body = this.ball.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    sound.playClick();

    if (this.tutorialBanner && this.tutorialBanner.active) {
      this.tweens.add({
        targets: this.tutorialBanner,
        alpha: 0,
        duration: 450,
        onComplete: () => this.tutorialBanner?.destroy(),
      });
    }
  }

  private onBallHitPaddle(
    ballObj: ArcadeColliderArg,
    paddleObj: ArcadeColliderArg
  ): void {
    const ball = ballObj as Phaser.GameObjects.Arc;
    const paddle = paddleObj as Phaser.GameObjects.Rectangle;
    const body = ball.body as Phaser.Physics.Arcade.Body;
    const diff = Phaser.Math.Clamp((ball.x - paddle.x) / (paddle.width / 2), -0.9, 0.9);
    const speed = Math.max(320, body.velocity.length());
    const angle = Phaser.Math.DegToRad(-90 + diff * 55);
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    sound.playClick();
  }

  private onBallHitTarget(
    _ballObj: ArcadeColliderArg,
    targetObj: ArcadeColliderArg
  ): void {
    const target = targetObj as InnovationTarget;
    if (!target || target.broken) return;
    target.takeHit(1);
  }

  private onBallHitSecondary(
    _ballObj: ArcadeColliderArg,
    brickObj: ArcadeColliderArg
  ): void {
    const brick = brickObj as Phaser.GameObjects.Rectangle;
    this.spawnPixelDebris(brick.x, brick.y, this.levelData.theme.accentHex);
    sound.playImpact(this.levelData.theme.sfx);
    this.emitSecondaryScore(5);
    brick.destroy();
  }

  private emitSecondaryScore(points: number): void {
    EventBus.emit("score:add", { points });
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
    const dt = delta / 1000;

    if (this.cursors?.left.isDown) {
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x - 560 * dt, 72, 960 - 72);
    } else if (this.cursors?.right.isDown) {
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x + 560 * dt, 72, 960 - 72);
    }

    if (this.ballAttached) {
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - 20;
      if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.launchBall();
      }
    } else if (this.ball.y > 548) {
      this.ballAttached = true;
      const body = this.ball.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - 20;
      this.loseLife();
    }

    // Gentle oscillation for moving targets (>= 2013 fallback)
    for (const entry of this.movingTargets) {
      if (entry.target.broken || !entry.target.active) continue;
      entry.target.x += entry.vx * dt;
      if (entry.target.x < 70 || entry.target.x > 890) {
        entry.vx *= -1;
        entry.target.x = Phaser.Math.Clamp(entry.target.x, 70, 890);
      }
      const staticBody = entry.target.body as Phaser.Physics.Arcade.StaticBody | undefined;
      staticBody?.updateFromGameObject();
    }
  }
}
