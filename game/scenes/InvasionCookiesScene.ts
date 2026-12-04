"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

interface CookieEnemy {
  sprite: Phaser.GameObjects.Container;
  vx: number;
}

export class InvasionCookiesScene extends BaseMiniGame {
  private ship!: Phaser.GameObjects.Container;
  private bullets: Phaser.GameObjects.Rectangle[] = [];
  private enemyBullets: Phaser.GameObjects.Arc[] = [];
  private cookies: CookieEnemy[] = [];
  private activeMother: InnovationTarget | null = null;
  private motherVx = 135;
  private nextWaveIdx = 0;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private fireCooldown = 0;
  private enemyDir = 1;
  private enemyFireElapsed = 0;
  private bannerElapsed = 0;
  private rgpdBanner?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: "InvasionCookiesScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.bullets = [];
    this.enemyBullets = [];
    this.cookies = [];
    this.activeMother = null;
    this.nextWaveIdx = 0;
    this.fireCooldown = 0;
    this.enemyDir = 1;
    this.enemyFireElapsed = 0;
    this.bannerElapsed = 0;
    this.rgpdBanner = undefined;

    const { annee, theme, difficulty } = this.levelData;

    // EU stars circle decoration
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      this.add.text(480 + Math.cos(a) * 140, 260 + Math.sin(a) * 140, "⭐", { fontSize: "14px" }).setAlpha(0.25).setOrigin(0.5);
    }

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "← → ou Souris + Espace/Clic pour tirer • Refusez la bannière RGPD !"
    );

    this.ship = this.add.container(480, 495);
    const body = this.add.triangle(0, 0, 0, -18, 18, 14, -18, 14, 0x3b82f6).setStrokeStyle(2, 0xfacc15, 1);
    this.ship.add(body);

    this.spawnCookieFormation(difficulty.speedMultiplier);
    this.spawnNextMothership();

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused || this.rgpdBanner) return;
      this.ship.x = Phaser.Math.Clamp(p.x, 40, 920);
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused || this.rgpdBanner) return;
      this.tryFire();
    });
  }

  private spawnCookieFormation(speedMult: number): void {
    for (const c of this.cookies) {
      if (c.sprite.active) c.sprite.destroy();
    }
    this.cookies = [];

    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        const x = 180 + col * 115;
        const y = 165 + row * 56;
        const c = this.add.container(x, y);
        const ico = this.add.text(0, 0, "🍪", { fontSize: "24px" }).setOrigin(0.5);
        c.add(ico);
        this.cookies.push({ sprite: c, vx: 70 * speedMult });
      }
    }
  }

  private spawnNextMothership(): void {
    if (this.nextWaveIdx >= this.levelData.innovations.length) return;
    const inn = this.levelData.innovations[this.nextWaveIdx];
    this.nextWaveIdx += 1;

    const target = new InnovationTarget({
      scene: this,
      x: 120,
      y: 88,
      innovation: inn,
      maxHits: this.levelData.difficulty.targetHits,
      theme: this.levelData.theme,
      onHit: (t, rem) => this.handleTargetHit(t, rem),
      onBreak: (t) => {
        if (this.activeMother === t) this.activeMother = null;
        this.handleTargetBroken(t);
        this.spawnNextMothership();
      },
    });
    target.setScale(0.84);
    this.registerTarget(target);
    this.activeMother = target;
    this.motherVx = (this.nextWaveIdx % 2 === 0 ? -1 : 1) * 145 * this.levelData.difficulty.speedMultiplier;
  }

  private tryFire(): void {
    if (this.fireCooldown > 0) return;
    this.fireCooldown = 230;
    const b = this.add.rectangle(this.ship.x, this.ship.y - 20, 5, 14, 0xfacc15);
    this.bullets.push(b);
    sound.playClick();
  }

  private showRgpdBanner(): void {
    if (this.rgpdBanner || this.isPopupOpen || this.isExternalPaused) return;
    EventBus.emit("malus:activated", {
      id: "banniere-cookies",
      label: "🍪 Bannière RGPD à refuser",
      durationMs: 5000,
    });
    sound.playFail();

    const modal = this.add.container(480, 270).setDepth(30);
    const backdrop = this.add.rectangle(0, 0, 560, 220, 0x0f172a, 0.96).setStrokeStyle(3, 0x3b82f6, 1);
    const title = this.add
      .text(0, -68, "🇪🇺 GESTION DES COOKIES", { fontSize: "18px", color: "#facc15", fontStyle: "bold" })
      .setOrigin(0.5);
    const desc = this.add
      .text(0, -25, "Acceptez-vous nos 4 287 partenaires publicitaires ?", { fontSize: "13px", color: "#e2e8f0" })
      .setOrigin(0.5);

    const acceptBtn = this.add
      .rectangle(-75, 45, 220, 48, 0x22c55e, 1)
      .setInteractive({ useHandCursor: true });
    const acceptTxt = this.add
      .text(-75, 45, "TOUT ACCEPTER", { fontSize: "15px", color: "#052e16", fontStyle: "bold" })
      .setOrigin(0.5);

    const refuseBtn = this.add
      .rectangle(155, 58, 120, 28, 0x334155, 1)
      .setStrokeStyle(1, 0x94a3b8, 0.8)
      .setInteractive({ useHandCursor: true });
    const refuseTxt = this.add
      .text(155, 58, "Refuser", { fontSize: "11px", color: "#cbd5e1" })
      .setOrigin(0.5);

    modal.add([backdrop, title, desc, acceptBtn, acceptTxt, refuseBtn, refuseTxt]);
    this.rgpdBanner = modal;

    acceptBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.remainingSeconds !== null) {
        this.remainingSeconds = Math.max(1, this.remainingSeconds - 3);
        EventBus.emit("timer:tick", { remaining: this.remainingSeconds });
      }
      sound.playFail();
      modal.destroy();
      this.rgpdBanner = undefined;
    });

    refuseBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
      sound.playSuccess();
      modal.destroy();
      this.rgpdBanner = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);

    if (!this.rgpdBanner) {
      if (this.cursors?.left.isDown) {
        this.ship.x = Phaser.Math.Clamp(this.ship.x - 460 * dt, 40, 920);
      } else if (this.cursors?.right.isDown) {
        this.ship.x = Phaser.Math.Clamp(this.ship.x + 460 * dt, 40, 920);
      }
      if (this.spaceKey?.isDown) {
        this.tryFire();
      }
    }

    if (this.activeMother && this.activeMother.active && !this.activeMother.broken) {
      this.activeMother.x += this.motherVx * dt;
      if (this.activeMother.x < 90 || this.activeMother.x > 870) {
        this.motherVx *= -1;
        this.activeMother.x = Phaser.Math.Clamp(this.activeMother.x, 90, 870);
      }
    }

    // Move cookies laterally
    let hitEdge = false;
    for (const c of this.cookies) {
      c.sprite.x += Math.abs(c.vx) * this.enemyDir * dt;
      if (c.sprite.x < 50 || c.sprite.x > 910) {
        hitEdge = true;
      }
    }
    if (hitEdge) {
      this.enemyDir *= -1;
      for (const c of this.cookies) {
        c.sprite.y += 18;
        if (c.sprite.y >= 460) {
          this.spawnCookieFormation(this.levelData.difficulty.speedMultiplier);
          this.loseLife();
          break;
        }
      }
    }
    if (this.cookies.length === 0) {
      this.spawnCookieFormation(this.levelData.difficulty.speedMultiplier);
    }

    // Player bullets
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      b.y -= 540 * dt;
      if (b.y < -20) {
        b.destroy();
        this.bullets.splice(i, 1);
        continue;
      }

      if (
        this.activeMother &&
        !this.activeMother.broken &&
        Phaser.Math.Distance.Between(b.x, b.y, this.activeMother.x, this.activeMother.y) <= 44
      ) {
        b.destroy();
        this.bullets.splice(i, 1);
        this.activeMother.takeHit(1);
        continue;
      }

      let hitCookie = false;
      for (let j = this.cookies.length - 1; j >= 0; j -= 1) {
        const c = this.cookies[j];
        if (Phaser.Math.Distance.Between(b.x, b.y, c.sprite.x, c.sprite.y) <= 22) {
          hitCookie = true;
          c.sprite.destroy();
          this.cookies.splice(j, 1);
          EventBus.emit("score:add", { points: 10 });
          sound.playImpact("retro");
          break;
        }
      }
      if (hitCookie) {
        b.destroy();
        this.bullets.splice(i, 1);
      }
    }

    // Enemy fire
    this.enemyFireElapsed += delta;
    if (this.enemyFireElapsed >= 1450 && this.cookies.length > 0) {
      this.enemyFireElapsed = 0;
      const shooter = this.cookies[Phaser.Math.Between(0, this.cookies.length - 1)];
      const eb = this.add.circle(shooter.sprite.x, shooter.sprite.y + 14, 5, 0xf87171);
      this.enemyBullets.push(eb);
    }

    for (let i = this.enemyBullets.length - 1; i >= 0; i -= 1) {
      const eb = this.enemyBullets[i];
      eb.y += 240 * dt;
      if (Phaser.Math.Distance.Between(eb.x, eb.y, this.ship.x, this.ship.y) <= 20) {
        eb.destroy();
        this.enemyBullets.splice(i, 1);
        this.loseLife();
        continue;
      }
      if (eb.y > 555) {
        eb.destroy();
        this.enemyBullets.splice(i, 1);
      }
    }

    this.bannerElapsed += delta;
    if (this.bannerElapsed >= 13000) {
      this.bannerElapsed = 0;
      this.showRgpdBanner();
    }
  }
}
