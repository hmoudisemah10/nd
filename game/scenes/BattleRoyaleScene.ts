"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface BotEnemy {
  sprite: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
  cooldown: number;
}

interface Bullet {
  dot: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  lifeMs: number;
}

export class BattleRoyaleScene extends BaseMiniGame {
  private player!: Phaser.GameObjects.Arc;
  private hp = 100;
  private hpBar!: Phaser.GameObjects.Rectangle;
  private zoneRadius = 460;
  private zoneGraphics!: Phaser.GameObjects.Graphics;
  private aimGraphics!: Phaser.GameObjects.Graphics;
  private pointerX = 640;
  private pointerY = 200;
  private bullets: Bullet[] = [];
  private bots: BotEnemy[] = [];
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyZ?: Phaser.Input.Keyboard.Key;
  private keyQ?: Phaser.Input.Keyboard.Key;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private doubleDamageUntil = 0;
  private fastZoneUntil = 0;
  private effectElapsed = 0;
  private goldOrb?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: "BattleRoyaleScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.hp = 100;
    this.zoneRadius = 460;
    this.bullets = [];
    this.bots = [];
    this.doubleDamageUntil = 0;
    this.fastZoneUntil = 0;
    this.effectElapsed = 0;
    this.goldOrb = undefined;

    const { innovations, theme, difficulty } = this.levelData;

    // Clean cartoon green HP bar top-left
    this.add.rectangle(100, 32, 152, 12, 0x111827).setStrokeStyle(2, 0xffffff, 0.9).setDepth(15);
    this.hpBar = this.add.rectangle(26, 32, 148, 8, 0x4ade80).setOrigin(0, 0.5).setDepth(16);

    this.zoneGraphics = this.add.graphics().setDepth(4);
    this.aimGraphics = this.add.graphics().setDepth(8);

    // Bold cartoon targets placed in the island arena (PDF p.12)
    innovations.forEach((inn, idx) => {
      const ang = (Math.PI * 2 * idx) / innovations.length - Math.PI / 4;
      const x = 480 + Math.cos(ang) * 235;
      const y = 270 + Math.sin(ang) * 145;
      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: 82,
        height: 82,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      });
      target.setDepth(7);
      this.registerTarget(target);
    });

    // Secondary patrolling bots with Lucide icon
    for (let i = 0; i < 3; i += 1) {
      const c = this.add.container(220 + i * 240, 140 + (i % 2) * 230).setDepth(6);
      const bg = this.add.rectangle(0, 0, 34, 34, 0x1f2937).setStrokeStyle(3, 0xef4444, 1);
      c.add(bg);
      renderLucideToPhaserTexture(
        this,
        "ui:bot",
        { color: "#FCA5A5", strokeWidth: 2, size: 18 },
        (key) => {
          if (!c.active || !this.textures.exists(key)) return;
          c.add(this.add.image(0, 0, key));
        }
      );
      this.bots.push({
        sprite: c,
        vx: (i % 2 === 0 ? 1 : -1) * 70,
        vy: 50,
        cooldown: 1600,
      });
    }

    // Yellow player circle with bold black cartoon outline (PDF p.12)
    this.player = this.add
      .circle(480, 270, 18, 0xffd400)
      .setStrokeStyle(3.5, 0x111827, 1)
      .setDepth(10);

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keyW = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyZ = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyQ = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.Q);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, p.x, p.y);
      const dot = this.add.circle(this.player.x, this.player.y, 6, 0xffd400).setStrokeStyle(1.5, 0x111827);
      this.bullets.push({
        dot,
        vx: Math.cos(angle) * 500,
        vy: Math.sin(angle) * 500,
        fromPlayer: true,
        lifeMs: 1100,
      });
      sound.playClick();
    });
  }

  private takePlayerDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
    this.hpBar.width = (this.hp / 100) * 148;
    if (this.hp <= 0) {
      this.hp = 100;
      this.hpBar.width = 148;
      this.player.setPosition(480, 270);
      this.zoneRadius = Math.max(240, this.zoneRadius);
      this.loseLife();
    }
  }

  private spawnGoldOrb(): void {
    if (this.goldOrb || this.isPopupOpen || this.isExternalPaused) return;
    const orb = this.add
      .container(Phaser.Math.Between(260, 700), Phaser.Math.Between(140, 400))
      .setDepth(12);
    const bg = this.add.circle(0, 0, 20, 0xffd400, 1).setStrokeStyle(3, 0x111827, 1);
    orb.add(bg);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      "ui:coins",
      { color: "#111827", strokeWidth: 2.2, size: 20 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.doubleDamageUntil = this.time.now + 8000;
      EventBus.emit("bonus:activated", {
        id: "munitions-or",
        label: "Munitions d'or (x2)",
        durationMs: 8000,
      });
      sound.playSuccess();
      orb.destroy();
      this.goldOrb = undefined;
    });

    this.goldOrb = orb;
    this.time.delayedCall(6000, () => {
      if (orb.active) orb.destroy();
      if (this.goldOrb === orb) this.goldOrb = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    let mx = 0;
    let my = 0;
    if (this.cursors?.left.isDown || this.keyA?.isDown || this.keyQ?.isDown) mx -= 1;
    if (this.cursors?.right.isDown || this.keyD?.isDown) mx += 1;
    if (this.cursors?.up.isDown || this.keyW?.isDown || this.keyZ?.isDown) my -= 1;
    if (this.cursors?.down.isDown || this.keyS?.isDown) my += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      this.player.x = Phaser.Math.Clamp(this.player.x + (mx / len) * 240 * dt, 35, 925);
      this.player.y = Phaser.Math.Clamp(this.player.y + (my / len) * 240 * dt, 70, 505);
    }

    // Purple storm circle + purple exterior halo (PDF p.12)
    const shrinkRate = this.time.now < this.fastZoneUntil ? 18 : 8;
    this.zoneRadius = Math.max(135, this.zoneRadius - shrinkRate * dt);
    this.zoneGraphics.clear();
    this.zoneGraphics.lineStyle(180, 0xb04dff, 0.22);
    this.zoneGraphics.strokeCircle(480, 270, this.zoneRadius + 90);
    this.zoneGraphics.lineStyle(5, 0xb04dff, 0.95);
    this.zoneGraphics.strokeCircle(480, 270, this.zoneRadius);

    // Yellow dashed aim line (PDF p.12)
    this.aimGraphics.clear();
    this.aimGraphics.lineStyle(3, 0xffd400, 0.85);
    const distAim = Math.min(180, Phaser.Math.Distance.Between(this.player.x, this.player.y, this.pointerX, this.pointerY));
    const angAim = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.pointerX, this.pointerY);
    for (let d = 24; d < distAim; d += 18) {
      const x1 = this.player.x + Math.cos(angAim) * d;
      const y1 = this.player.y + Math.sin(angAim) * d;
      const x2 = this.player.x + Math.cos(angAim) * Math.min(distAim, d + 10);
      const y2 = this.player.y + Math.sin(angAim) * Math.min(distAim, d + 10);
      this.aimGraphics.lineBetween(x1, y1, x2, y2);
    }

    const distFromCenter = Phaser.Math.Distance.Between(this.player.x, this.player.y, 480, 270);
    if (distFromCenter > this.zoneRadius) {
      this.takePlayerDamage(22 * dt);
    }

    for (const b of this.bots) {
      b.sprite.x += b.vx * dt;
      b.sprite.y += b.vy * dt;
      if (b.sprite.x < 70 || b.sprite.x > 890) b.vx *= -1;
      if (b.sprite.y < 85 || b.sprite.y > 490) b.vy *= -1;
      b.cooldown -= delta;
      if (b.cooldown <= 0) {
        b.cooldown = 2100;
        const ang = Phaser.Math.Angle.Between(b.sprite.x, b.sprite.y, this.player.x, this.player.y);
        const dot = this.add.circle(b.sprite.x, b.sprite.y, 5, 0xf43f5e);
        this.bullets.push({
          dot,
          vx: Math.cos(ang) * 210,
          vy: Math.sin(ang) * 210,
          fromPlayer: false,
          lifeMs: 2200,
        });
      }
    }

    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const bul = this.bullets[i];
      bul.lifeMs -= delta;
      bul.dot.x += bul.vx * dt;
      bul.dot.y += bul.vy * dt;

      let consumed = false;
      if (bul.fromPlayer) {
        for (const t of this.targets) {
          if (t.broken || !t.active) continue;
          if (Phaser.Math.Distance.Between(bul.dot.x, bul.dot.y, t.x, t.y) <= 44) {
            t.takeHit(this.time.now < this.doubleDamageUntil ? 2 : 1);
            consumed = true;
            break;
          }
        }
      } else if (Phaser.Math.Distance.Between(bul.dot.x, bul.dot.y, this.player.x, this.player.y) <= 18) {
        this.takePlayerDamage(34);
        consumed = true;
      }

      if (consumed || bul.lifeMs <= 0) {
        bul.dot.destroy();
        this.bullets.splice(i, 1);
      }
    }

    this.effectElapsed += delta;
    if (this.effectElapsed >= 10000) {
      this.effectElapsed = 0;
      if (Math.random() < 0.55) {
        this.spawnGoldOrb();
      } else {
        this.fastZoneUntil = this.time.now + 5000;
        EventBus.emit("malus:activated", {
          id: "zone",
          label: "Zone rapide x2 (5s)",
          durationMs: 5000,
        });
      }
    }
  }
}
