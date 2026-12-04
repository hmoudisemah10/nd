"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface DomBrick {
  element: HTMLElement;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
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
  private ballVx = 0;
  private ballVy = 0;
  private readonly ballRadius = 9;
  private paddleWidth = 156;
  private aiCore!: Phaser.GameObjects.Arc;
  private coreBarFill!: Phaser.GameObjects.Rectangle;
  private coreBarLabel!: Phaser.GameObjects.Text;
  private phaseLabel!: Phaser.GameObjects.Text;
  private domBricks: DomBrick[] = [];
  private hitCooldownMap = new Map<object, number>();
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
    this.hitCooldownMap.clear();
    this.glitchProjectiles = [];
    this.drops = [];
    this.ballAttached = true;
    this.ballVx = 0;
    this.ballVy = 0;
    this.paddleWidth = 156;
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

    this.phaseLabel = this.add
      .text(width / 2, 14, "PHASE 1 : PLUIE DE GLITCH", {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "11px",
        color: "#00F0FF",
        backgroundColor: "rgba(5, 3, 13, 0.85)",
        padding: { x: 12, y: 4 },
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0)
      .setDepth(20);

    // Outer cyan glowing orbit ring + glowing magenta AI Core orb (PDF p.22)
    const coreX = width / 2;
    const coreY = 205;
    this.add
      .circle(coreX, coreY, 138)
      .setStrokeStyle(2.5, 0x00f0ff, 0.9);
    this.add
      .circle(coreX, coreY, 44, 0xff2bd6, 0.25);
    this.aiCore = this.add
      .circle(coreX, coreY, 32, 0xff2bd6, 0.9)
      .setStrokeStyle(2, 0xffffff, 0.85);

    renderLucideToPhaserTexture(
      this,
      "ui:brain",
      { color: "#FFFFFF", strokeWidth: 2, size: 28 },
      (key) => {
        if (!this.sys || !this.textures.exists(key)) return;
        this.add.image(coreX, coreY, key).setDepth(5);
      }
    );

    this.tweens.add({
      targets: this.aiCore,
      scale: 1.1,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    // Core progress bar below AI orbit (PDF p.22)
    const barY = 368;
    const totalFragments = this.levelData.innovations.length;
    this.add
      .rectangle(coreX, barY, 240, 10, 0x0b081a, 0.95)
      .setStrokeStyle(1.5, 0x00f0ff, 0.8);
    this.coreBarFill = this.add
      .rectangle(coreX - 120, barY, 240, 8, 0x00f0ff, 0.95)
      .setOrigin(0, 0.5);
    this.coreBarLabel = this.add
      .text(coreX, barY + 18, `CŒUR DE L'IA · ${totalFragments} / ${totalFragments} FRAGMENTS`, {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "10px",
        color: "#E2E8F0",
        align: "center",
      })
      .setOrigin(0.5);

    // Neon cyan paddle + glowing white ball
    this.paddle = this.add
      .rectangle(width / 2, 502, this.paddleWidth, 14, 0x00f0ff)
      .setStrokeStyle(2, 0xffffff, 0.9)
      .setDepth(10);

    this.ball = this.add
      .circle(width / 2, 482, this.ballRadius, 0xffffff)
      .setStrokeStyle(2, 0x00f0ff, 0.95)
      .setDepth(10);

    this.spawnCoreFragments(coreX, coreY);
    this.bindBreakableDomElements();

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      const inverted = this.time.now < this.glitchInvertUntil;
      const targetX = inverted ? width - pointer.x : pointer.x;
      this.paddle.x = Phaser.Math.Clamp(targetX, this.paddleWidth / 2 + 4, width - this.paddleWidth / 2 - 4);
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

  private updateCoreBar(): void {
    const total = this.levelData.innovations.length;
    const remaining = Math.max(0, total - this.brokenCount);
    const ratio = remaining / Math.max(1, total);
    this.coreBarFill.width = Math.max(0, 240 * ratio);
    this.coreBarFill.setFillStyle(ratio <= 0.4 ? 0xff2bd6 : 0x00f0ff, 0.95);
    this.coreBarLabel.setText(`CŒUR DE L'IA · ${remaining} / ${total} FRAGMENTS`);
  }

  private spawnCoreFragments(cx: number, cy: number): void {
    const { innovations, theme, difficulty } = this.levelData;
    const count = innovations.length;
    const rx = 165;
    const ry = 120;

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
        width: 80,
        height: 68,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.handleTargetBroken(t);
          this.updateCoreBar();
        },
      });
      target.setScale(0.86);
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

      this.domBricks.push({
        element: el,
        x,
        y,
        halfW: w / 2,
        halfH: h / 2,
        hits: 0,
        broken: false,
      });
    });
  }

  private launchBall(): void {
    this.ballAttached = false;
    const speed = 385 * this.levelData.difficulty.speedMultiplier;
    const angle = Phaser.Math.DegToRad(-90 + Phaser.Math.Between(-22, 22));
    this.ballVx = Math.cos(angle) * speed;
    this.ballVy = Math.sin(angle) * speed;
    sound.playClick();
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

  private spawnRandomDrop(): void {
    const kinds: BossDrop["kind"][] = ["4g", "wifi", "ia", "cloud", "bug-glitch"];
    const kind = kinds[Phaser.Math.Between(0, kinds.length - 1)];
    const iconKeys: Record<BossDrop["kind"], string> = {
      "4g": "ui:signal",
      wifi: "ui:wifi",
      ia: "ui:bot",
      cloud: "ui:cloud",
      "bug-glitch": "ui:zap",
    };

    const x = Phaser.Math.Between(90, 870);
    const container = this.add.container(x, 70);
    const color = kind === "bug-glitch" ? 0xff2bd6 : 0x00f0ff;
    const bg = this.add.circle(0, 0, 18, 0x05030d, 0.92).setStrokeStyle(2, color, 1);
    container.add(bg);
    renderLucideToPhaserTexture(
      this,
      iconKeys[kind],
      { color: kind === "bug-glitch" ? "#FF2BD6" : "#00F0FF", strokeWidth: 2.2, size: 18 },
      (key) => {
        if (!container.active || !this.textures.exists(key)) return;
        container.add(this.add.image(0, 0, key));
      }
    );

    this.drops.push({ container, kind, vy: 115 });
  }

  private applyDropEffect(kind: BossDrop["kind"]): void {
    const now = this.time.now;
    if (kind === "4g") {
      this.doubleDamageUntil = now + 8000;
      EventBus.emit("bonus:activated", { id: "4g", label: "4G (x2 dégâts)", durationMs: 8000 });
      sound.playSuccess();
    } else if (kind === "wifi") {
      this.piercingUntil = now + 6000;
      EventBus.emit("bonus:activated", { id: "wifi", label: "Wi-Fi perçant", durationMs: 6000 });
      sound.playSuccess();
    } else if (kind === "ia") {
      this.homingUntil = now + 5000;
      EventBus.emit("bonus:activated", { id: "ia", label: "IA visée auto", durationMs: 5000 });
      sound.playSuccess();
    } else if (kind === "cloud") {
      this.widePaddleUntil = now + 8000;
      EventBus.emit("bonus:activated", { id: "cloud", label: "Cloud (raquette XL)", durationMs: 8000 });
      sound.playSuccess();
    } else {
      this.glitchInvertUntil = now + 4000;
      EventBus.emit("malus:activated", { id: "bug-glitch", label: "GLITCH : COMMANDES INVERSÉES", durationMs: 4000 });
      sound.playFail();
    }
  }

  private triggerBossAttack(): void {
    if (this.phaseIndex === 0) {
      const orb = this.add.circle(Phaser.Math.Between(60, 900), 50, 8, 0xff2bd6, 0.95);
      this.glitchProjectiles.push(orb);
    } else if (this.phaseIndex === 1 && !this.laserBeam) {
      const targetX = Phaser.Math.Clamp(this.paddle.x + Phaser.Math.Between(-80, 80), 80, 880);
      this.laserBeam = this.add.rectangle(targetX, 270, 14, 540, 0x00f0ff, 0.35);
      this.laserTimer = 1100;
    }
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    const now = this.time.now;

    const desiredWidth = now < this.widePaddleUntil ? 210 : 156;
    if (this.paddleWidth !== desiredWidth) {
      this.paddleWidth = desiredWidth;
      this.paddle.setSize(desiredWidth, 14);
      this.paddle.displayWidth = desiredWidth;
    }

    const inverted = now < this.glitchInvertUntil;
    const dirSign = inverted ? -1 : 1;
    if (this.cursors?.left.isDown) {
      this.paddle.x = Phaser.Math.Clamp(
        this.paddle.x - 560 * dt * dirSign,
        this.paddleWidth / 2 + 4,
        960 - this.paddleWidth / 2 - 4
      );
    } else if (this.cursors?.right.isDown) {
      this.paddle.x = Phaser.Math.Clamp(
        this.paddle.x + 560 * dt * dirSign,
        this.paddleWidth / 2 + 4,
        960 - this.paddleWidth / 2 - 4
      );
    }

    if (this.ballAttached) {
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - 20;
      if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.launchBall();
      }
    } else {
      if (now < this.homingUntil) {
        const nextTarget = this.targets.find((t) => !t.broken && t.active);
        if (nextTarget) {
          const desiredAngle = Phaser.Math.Angle.Between(this.ball.x, this.ball.y, nextTarget.x, nextTarget.y);
          const speed = Math.max(360, Math.hypot(this.ballVx, this.ballVy));
          this.ballVx = Phaser.Math.Linear(this.ballVx, Math.cos(desiredAngle) * speed, 0.04);
          this.ballVy = Phaser.Math.Linear(this.ballVy, Math.sin(desiredAngle) * speed, 0.04);
        }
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
          const speed = Math.max(370, Math.hypot(this.ballVx, this.ballVy));
          const angle = Phaser.Math.DegToRad(-90 + diff * 55);
          this.ballVx = Math.cos(angle) * speed;
          this.ballVy = Math.sin(angle) * speed;
          this.ball.y = this.paddle.y - 20;
          sound.playClick();
        }

        for (const target of this.targets) {
          if (target.broken || !target.active) continue;
          const axis = this.collideCircleRect(this.ball.x, this.ball.y, this.ballRadius, target.x, target.y, 35, 30);
          if (axis && now >= (this.hitCooldownMap.get(target) ?? 0)) {
            this.hitCooldownMap.set(target, now + 90);
            if (axis === "x") this.ballVx *= -1;
            else this.ballVy *= -1;
            const damage = now < this.doubleDamageUntil ? 2 : 1;
            target.takeHit(damage);
            break;
          }
        }

        for (const brick of this.domBricks) {
          if (brick.broken) continue;
          const axis = this.collideCircleRect(
            this.ball.x,
            this.ball.y,
            this.ballRadius,
            brick.x,
            brick.y,
            brick.halfW,
            brick.halfH
          );
          if (axis && now >= (this.hitCooldownMap.get(brick) ?? 0)) {
            this.hitCooldownMap.set(brick, now + 180);
            if (now >= this.piercingUntil) {
              if (axis === "x") this.ballVx *= -1;
              else this.ballVy *= -1;
            }
            brick.hits += 1;
            if (brick.hits === 1) {
              brick.element.classList.add("dom-cracked");
              sound.playImpact("holo");
            } else {
              brick.broken = true;
              brick.element.classList.remove("dom-cracked");
              brick.element.classList.add("dom-broken");
              sound.playBreak("holo");
              EventBus.emit("score:add", { points: 15 });
            }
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

    this.phaseElapsed += delta;
    if (this.phaseElapsed >= 30000) {
      this.phaseElapsed = 0;
      this.phaseIndex = (this.phaseIndex + 1) % 3;
      const titles = [
        "PHASE 1 : PLUIE DE GLITCH",
        "PHASE 2 : LASER DE L'IA",
        "PHASE 3 : SURCHARGE RÉSEAU",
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

    for (let i = this.glitchProjectiles.length - 1; i >= 0; i -= 1) {
      const orb = this.glitchProjectiles[i];
      orb.y += 220 * dt;
      if (
        now >= this.invulnerableUntil &&
        Math.abs(orb.x - this.paddle.x) <= this.paddleWidth / 2 + 6 &&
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

    if (this.laserBeam) {
      this.laserTimer -= delta;
      if (this.laserTimer <= 0 && this.laserTimer > -450) {
        this.laserBeam.setFillStyle(0xff2bd6, 0.8);
        if (
          now >= this.invulnerableUntil &&
          Math.abs(this.laserBeam.x - this.paddle.x) <= this.paddleWidth / 2
        ) {
          this.invulnerableUntil = now + 1500;
          this.loseLife();
        }
      } else if (this.laserTimer <= -450) {
        this.laserBeam.destroy();
        this.laserBeam = undefined;
      }
    }

    for (let i = this.drops.length - 1; i >= 0; i -= 1) {
      const d = this.drops[i];
      d.container.y += d.vy * dt;
      if (
        Math.abs(d.container.x - this.paddle.x) <= this.paddleWidth / 2 + 14 &&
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
