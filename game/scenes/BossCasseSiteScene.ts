"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

type ArcadeColliderArg = Parameters<Phaser.Types.Physics.Arcade.ArcadePhysicsCallback>[0];

interface DomBrick {
  element: HTMLElement;
  bodyRect: Phaser.GameObjects.Rectangle;
  hits: number;
  broken: boolean;
}

interface BossDrop {
  container: Phaser.GameObjects.Container;
  kind: "4g" | "wifi" | "ia" | "cloud" | "bug-glitch";
  vy: number;
}

export class BossCasseSiteScene extends BaseMiniGame {
  private paddle!: Phaser.GameObjects.Rectangle;
  private ball!: Phaser.GameObjects.Arc;
  private ballAttached = true;
  private aiCore!: Phaser.GameObjects.Arc;
  private phaseLabel!: Phaser.GameObjects.Text;
  private domBricks: DomBrick[] = [];
  private targetGroup!: Phaser.Physics.Arcade.StaticGroup;
  private domGroup!: Phaser.Physics.Arcade.StaticGroup;
  private glitchProjectiles: Phaser.GameObjects.Arc[] = [];
  private drops: BossDrop[] = [];
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  private phaseIndex = 0;
  private phaseElapsed = 0;
  private attackElapsed = 0;
  private dropElapsed = 0;
  private invulnerableUntil = 0;
  private laserBeam?: Phaser.GameObjects.Rectangle;
  private laserTimer = 0;

  // Bonus / malus timers
  private doubleDamageUntil = 0;
  private piercingUntil = 0;
  private homingUntil = 0;
  private widePaddleUntil = 0;
  private glitchInvertUntil = 0;

  constructor() {
    super({ key: "BossCasseSiteScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.cameras.main.setBackgroundColor("rgba(0,0,0,0)");

    this.domBricks = [];
    this.glitchProjectiles = [];
    this.drops = [];
    this.ballAttached = true;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.attackElapsed = 0;
    this.dropElapsed = 0;
    this.invulnerableUntil = 0;
    this.doubleDamageUntil = 0;
    this.piercingUntil = 0;
    this.homingUntil = 0;
    this.widePaddleUntil = 0;
    this.glitchInvertUntil = 0;

    const width = 960;
    const height = 540;

    this.physics.world.setBounds(0, 0, width, height);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.phaseLabel = this.add
      .text(width / 2, 16, "⚡ BOSS 2027 : CŒUR DE L'IA • Cassez les 6 fragments & le site !", {
        fontSize: "14px",
        color: "#22d3ee",
        backgroundColor: "rgba(9, 4, 24, 0.85)",
        padding: { x: 10, y: 4 },
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0)
      .setDepth(20);

    // Center AI Core
    this.aiCore = this.add
      .circle(width / 2, 210, 34, 0xec4899, 0.35)
      .setStrokeStyle(3, 0x22d3ee, 0.95);
    this.add.text(width / 2, 210, "🧠", { fontSize: "30px" }).setOrigin(0.5);
    this.tweens.add({
      targets: this.aiCore,
      scale: 1.12,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    this.paddle = this.add
      .rectangle(width / 2, 502, 148, 16, 0x22d3ee)
      .setStrokeStyle(2, 0xffffff, 0.95)
      .setDepth(10);
    this.physics.add.existing(this.paddle, false);
    const paddleBody = this.paddle.body as Phaser.Physics.Arcade.Body;
    paddleBody.setImmovable(true).setAllowGravity(false).setCollideWorldBounds(true);

    this.ball = this.add
      .circle(width / 2, 482, 9, 0xf472b6)
      .setStrokeStyle(2, 0xffffff, 1)
      .setDepth(10);
    this.physics.add.existing(this.ball, false);
    const ballBody = this.ball.body as Phaser.Physics.Arcade.Body;
    ballBody
      .setCircle(9)
      .setCollideWorldBounds(true)
      .setBounce(1, 1)
      .setAllowGravity(false);

    this.targetGroup = this.physics.add.staticGroup();
    this.domGroup = this.physics.add.staticGroup();

    this.spawnCoreFragments();
    this.bindBreakableDomElements();

    this.physics.add.collider(this.ball, this.paddle, this.onBallHitPaddle, undefined, this);
    this.physics.add.collider(this.ball, this.targetGroup, this.onBallHitFragment, undefined, this);
    this.physics.add.overlap(this.ball, this.domGroup, this.onBallHitDomBrick, undefined, this);

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      const inverted = this.time.now < this.glitchInvertUntil;
      const targetX = inverted ? width - pointer.x : pointer.x;
      this.paddle.x = Phaser.Math.Clamp(targetX, 76, width - 76);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      if (this.ballAttached) {
        this.launchBall();
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const b of this.domBricks) {
        b.element.classList.remove("dom-cracked", "dom-broken");
      }
    });
  }

  private spawnCoreFragments(): void {
    const { innovations, theme, difficulty } = this.levelData;
    const count = innovations.length;
    const cx = 480;
    const cy = 210;
    const rx = 185;
    const ry = 105;

    innovations.forEach((inn, idx) => {
      const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
      const x = cx + Math.cos(angle) * rx;
      const y = cy + Math.sin(angle) * ry;

      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      }).skin("holo");
      target.setScale(0.84);

      this.physics.add.existing(target, true);
      this.targetGroup.add(target);
      this.registerTarget(target);
    });
  }

  private bindBreakableDomElements(): void {
    if (typeof document === "undefined") return;
    const canvas = this.game.canvas;
    const stage = canvas.closest("[data-boss-stage='true']");
    if (!stage) return;

    const canvasRect = canvas.getBoundingClientRect();
    if (canvasRect.width <= 0 || canvasRect.height <= 0) return;

    const scaleX = 960 / canvasRect.width;
    const scaleY = 540 / canvasRect.height;

    const elements = stage.querySelectorAll<HTMLElement>('[data-breakable="true"]');
    elements.forEach((el) => {
      el.classList.remove("dom-cracked", "dom-broken");
      const r = el.getBoundingClientRect();
      const x = (r.left - canvasRect.left + r.width / 2) * scaleX;
      const y = (r.top - canvasRect.top + r.height / 2) * scaleY;
      const w = Math.max(24, r.width * scaleX);
      const h = Math.max(18, r.height * scaleY);

      if (y > 460 || y < 0 || x < 0 || x > 960) return;

      const bodyRect = this.add.rectangle(x, y, w, h, 0x06b6d4, 0);
      this.physics.add.existing(bodyRect, true);
      this.domGroup.add(bodyRect);

      this.domBricks.push({
        element: el,
        bodyRect,
        hits: 0,
        broken: false,
      });
    });
  }

  private launchBall(): void {
    this.ballAttached = false;
    const speed = 370 * this.levelData.difficulty.speedMultiplier;
    const angle = Phaser.Math.DegToRad(-90 + Phaser.Math.Between(-22, 22));
    const body = this.ball.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    sound.playClick();
  }

  private onBallHitPaddle(
    ballObj: ArcadeColliderArg,
    paddleObj: ArcadeColliderArg
  ): void {
    const ball = ballObj as Phaser.GameObjects.Arc;
    const paddle = paddleObj as Phaser.GameObjects.Rectangle;
    const body = ball.body as Phaser.Physics.Arcade.Body;
    const diff = Phaser.Math.Clamp((ball.x - paddle.x) / (paddle.width / 2), -0.9, 0.9);
    const speed = Math.max(360, body.velocity.length());
    const angle = Phaser.Math.DegToRad(-90 + diff * 55);
    body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    sound.playClick();
  }

  private onBallHitFragment(
    _ballObj: ArcadeColliderArg,
    targetObj: ArcadeColliderArg
  ): void {
    const target = targetObj as InnovationTarget;
    if (!target || target.broken) return;
    const damage = this.time.now < this.doubleDamageUntil ? 2 : 1;
    target.takeHit(damage);
  }

  private onBallHitDomBrick(
    ballObj: ArcadeColliderArg,
    rectObj: ArcadeColliderArg
  ): void {
    const brick = this.domBricks.find((b) => b.bodyRect === rectObj && !b.broken);
    if (!brick) return;

    const ball = ballObj as Phaser.GameObjects.Arc;
    const body = ball.body as Phaser.Physics.Arcade.Body;

    // Bounce unless piercing wifi bonus is active
    if (this.time.now >= this.piercingUntil) {
      body.setVelocityY(-body.velocity.y);
    }

    brick.hits += 1;
    if (brick.hits === 1) {
      brick.element.classList.add("dom-cracked");
      sound.playImpact("holo");
    } else {
      brick.broken = true;
      brick.element.classList.remove("dom-cracked");
      brick.element.classList.add("dom-broken");
      brick.bodyRect.destroy();
      sound.playBreak("holo");
      EventBus.emit("score:add", { points: 15 });
    }
  }

  private spawnRandomDrop(): void {
    const kinds: BossDrop["kind"][] = ["4g", "wifi", "ia", "cloud", "bug-glitch"];
    const kind = kinds[Phaser.Math.Between(0, kinds.length - 1)];
    const icons: Record<BossDrop["kind"], string> = {
      "4g": "📶",
      wifi: "📡",
      ia: "🤖",
      cloud: "☁️",
      "bug-glitch": "👾",
    };

    const x = Phaser.Math.Between(90, 870);
    const container = this.add.container(x, 70);
    const color = kind === "bug-glitch" ? 0xef4444 : 0x06b6d4;
    const bg = this.add.circle(0, 0, 18, color, 0.92).setStrokeStyle(2, 0xffffff, 0.9);
    const ico = this.add.text(0, 0, icons[kind], { fontSize: "18px" }).setOrigin(0.5);
    container.add([bg, ico]);

    this.drops.push({ container, kind, vy: 115 });
  }

  private applyDropEffect(kind: BossDrop["kind"]): void {
    const now = this.time.now;
    if (kind === "4g") {
      this.doubleDamageUntil = now + 8000;
      EventBus.emit("bonus:activated", { id: "4g", label: "📶 4G (x2 dégâts)", durationMs: 8000 });
      sound.playSuccess();
    } else if (kind === "wifi") {
      this.piercingUntil = now + 6000;
      EventBus.emit("bonus:activated", { id: "wifi", label: "📡 Wi-Fi perçant", durationMs: 6000 });
      sound.playSuccess();
    } else if (kind === "ia") {
      this.homingUntil = now + 5000;
      EventBus.emit("bonus:activated", { id: "ia", label: "🤖 IA visée auto", durationMs: 5000 });
      sound.playSuccess();
    } else if (kind === "cloud") {
      this.widePaddleUntil = now + 8000;
      EventBus.emit("bonus:activated", { id: "cloud", label: "☁️ Cloud (raquette XL)", durationMs: 8000 });
      sound.playSuccess();
    } else {
      this.glitchInvertUntil = now + 4000;
      EventBus.emit("malus:activated", { id: "bug-glitch", label: "👾 Bug Glitch (inversé)", durationMs: 4000 });
      sound.playFail();
    }
  }

  private triggerBossAttack(): void {
    if (this.phaseIndex === 0) {
      // Glitch rain
      const orb = this.add.circle(Phaser.Math.Between(60, 900), 50, 8, 0xf43f5e, 0.95);
      this.glitchProjectiles.push(orb);
    } else if (this.phaseIndex === 1 && !this.laserBeam) {
      // Sweeping telegraphed laser
      const targetX = Phaser.Math.Clamp(this.paddle.x + Phaser.Math.Between(-80, 80), 80, 880);
      this.laserBeam = this.add.rectangle(targetX, 270, 14, 540, 0xfacc15, 0.35);
      this.laserTimer = 1100;
    }
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;
    const now = this.time.now;

    // Paddle width bonus
    const desiredWidth = now < this.widePaddleUntil ? 210 : 148;
    if (this.paddle.width !== desiredWidth) {
      this.paddle.setSize(desiredWidth, 16);
      this.paddle.displayWidth = desiredWidth;
      (this.paddle.body as Phaser.Physics.Arcade.Body).setSize(desiredWidth, 16);
    }

    const inverted = now < this.glitchInvertUntil;
    const dirSign = inverted ? -1 : 1;
    if (this.cursors?.left.isDown) {
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x - 560 * dt * dirSign, 76, 960 - 76);
    } else if (this.cursors?.right.isDown) {
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x + 560 * dt * dirSign, 76, 960 - 76);
    }

    if (this.ballAttached) {
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - 20;
      if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.launchBall();
      }
    } else {
      // IA homing assist when bonus active
      if (now < this.homingUntil) {
        const nextTarget = this.targets.find((t) => !t.broken && t.active);
        if (nextTarget) {
          const body = this.ball.body as Phaser.Physics.Arcade.Body;
          const desiredAngle = Phaser.Math.Angle.Between(this.ball.x, this.ball.y, nextTarget.x, nextTarget.y);
          const speed = Math.max(360, body.velocity.length());
          body.setVelocity(
            Phaser.Math.Linear(body.velocity.x, Math.cos(desiredAngle) * speed, 0.04),
            Phaser.Math.Linear(body.velocity.y, Math.sin(desiredAngle) * speed, 0.04)
          );
        }
      }

      if (this.ball.y > 548) {
        this.ballAttached = true;
        (this.ball.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        this.ball.x = this.paddle.x;
        this.ball.y = this.paddle.y - 20;
        this.loseLife();
      }
    }

    // Rotate boss phases every 30s
    this.phaseElapsed += delta;
    if (this.phaseElapsed >= 30000) {
      this.phaseElapsed = 0;
      this.phaseIndex = (this.phaseIndex + 1) % 3;
      const titles = [
        "⚡ PHASE 1 : PLUIE DE GLITCH",
        "🔦 PHASE 2 : LASER DE L'IA",
        "💠 PHASE 3 : SURCHARGE RÉSEAU",
      ];
      this.phaseLabel.setText(titles[this.phaseIndex]);
    }

    this.attackElapsed += delta;
    if (this.attackElapsed >= 1650) {
      this.attackElapsed = 0;
      this.triggerBossAttack();
    }

    this.dropElapsed += delta;
    if (this.dropElapsed >= 6500) {
      this.dropElapsed = 0;
      this.spawnRandomDrop();
    }

    // Glitch projectiles
    for (let i = this.glitchProjectiles.length - 1; i >= 0; i -= 1) {
      const orb = this.glitchProjectiles[i];
      orb.y += 220 * dt;
      if (
        now >= this.invulnerableUntil &&
        Math.abs(orb.x - this.paddle.x) <= this.paddle.width / 2 + 6 &&
        Math.abs(orb.y - this.paddle.y) <= 16
      ) {
        this.invulnerableUntil = now + 1500;
        orb.destroy();
        this.glitchProjectiles.splice(i, 1);
        this.loseLife();
        continue;
      }
      if (orb.y > 550) {
        orb.destroy();
        this.glitchProjectiles.splice(i, 1);
      }
    }

    // Telegraphed laser
    if (this.laserBeam) {
      this.laserTimer -= delta;
      if (this.laserTimer <= 0 && this.laserTimer > -450) {
        this.laserBeam.setFillStyle(0xef4444, 0.8);
        if (
          now >= this.invulnerableUntil &&
          Math.abs(this.laserBeam.x - this.paddle.x) <= this.paddle.width / 2
        ) {
          this.invulnerableUntil = now + 1500;
          this.loseLife();
        }
      } else if (this.laserTimer <= -450) {
        this.laserBeam.destroy();
        this.laserBeam = undefined;
      }
    }

    // Bonus / malus drops
    for (let i = this.drops.length - 1; i >= 0; i -= 1) {
      const d = this.drops[i];
      d.container.y += d.vy * dt;
      if (
        Math.abs(d.container.x - this.paddle.x) <= this.paddle.width / 2 + 14 &&
        Math.abs(d.container.y - this.paddle.y) <= 22
      ) {
        this.applyDropEffect(d.kind);
        d.container.destroy();
        this.drops.splice(i, 1);
        continue;
      }
      if (d.container.y > 550) {
        d.container.destroy();
        this.drops.splice(i, 1);
      }
    }
  }
}
