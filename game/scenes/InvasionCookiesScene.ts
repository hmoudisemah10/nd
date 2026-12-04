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
  private checklistItems: Array<{ id: string; text: Phaser.GameObjects.Text }> = [];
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
    this.checklistItems = [];
    this.activeMother = null;
    this.nextWaveIdx = 0;
    this.fireCooldown = 0;
    this.enemyDir = 1;
    this.enemyFireElapsed = 0;
    this.bannerElapsed = 0;
    this.rgpdBanner = undefined;

    const { theme, difficulty, innovations } = this.levelData;

    // Left checklist of broken / upcoming innovations (PDF p.13)
    innovations.slice(0, 4).forEach((inn, idx) => {
      const y = 310 + idx * 34;
      const box = this.add.rectangle(135, y, 225, 28, 0x162b6e, 0.85).setDepth(5);
      void box;
      const txt = this.add
        .text(35, y, `${inn.nom.slice(0, 18)} · à venir`, {
          fontFamily: theme.canvasFont,
          fontSize: "11px",
          color: "#93C5FD",
        })
        .setOrigin(0, 0.5)
        .setDepth(6);
      this.checklistItems.push({ id: inn.id, text: txt });
    });

    // Cyan triangular player ship (PDF p.13)
    this.ship = this.add.container(480, 430).setDepth(10);
    const body = this.add.triangle(0, 0, 0, -22, 22, 18, -22, 18, 0x56ccf2);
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
      for (let col = 0; col < 7; col += 1) {
        const x = 165 + col * 105;
        const y = 155 + row * 62;
        const c = this.add.container(x, y).setDepth(7);
        // Shaded vector cookie #C98A4B (PDF p.13)
        c.add(this.add.circle(0, 2, 22, 0x8f5d2c, 1));
        c.add(this.add.circle(0, -1, 20, 0xc98a4b, 1));
        c.add(this.add.circle(-7, -5, 2.5, 0x6d4119, 0.7));
        c.add(this.add.circle(6, 3, 2.5, 0x6d4119, 0.7));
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
      x: 480,
      y: 64,
      innovation: inn,
      maxHits: this.levelData.difficulty.targetHits,
      theme: this.levelData.theme,
      width: 220,
      height: 62,
      customLabel: `Vaisseau · ${inn.nom.slice(0, 14)}`,
      onHit: (t, rem) => this.handleTargetHit(t, rem),
      onBreak: (t) => {
        if (this.activeMother === t) this.activeMother = null;
        const chk = this.checklistItems.find((item) => item.id === t.innovationId);
        if (chk) {
          chk.text.setText(`${inn.nom.slice(0, 18)} · cassée`).setColor("#86EFAC");
        }
        this.handleTargetBroken(t);
        this.spawnNextMothership();
      },
    });
    target.setDepth(9);
    this.registerTarget(target);
    this.activeMother = target;
    this.motherVx =
      (this.nextWaveIdx % 2 === 0 ? -1 : 1) * 145 * this.levelData.difficulty.speedMultiplier;
  }

  private tryFire(): void {
    if (this.fireCooldown > 0) return;
    this.fireCooldown = 230;
    const b = this.add.rectangle(this.ship.x, this.ship.y - 24, 5, 16, 0x56ccf2).setDepth(8);
    this.bullets.push(b);
    sound.playClick();
  }

  private showRgpdBanner(): void {
    if (this.rgpdBanner || this.isPopupOpen || this.isExternalPaused) return;
    EventBus.emit("malus:activated", {
      id: "banniere-cookies",
      label: "Bannière RGPD à refuser",
      durationMs: 5000,
    });
    sound.playFail();

    // Full-width white bottom cookie banner (PDF p.13)
    const modal = this.add.container(480, 492).setDepth(30);
    const backdrop = this.add.rectangle(0, 0, 960, 96, 0xffffff, 1);
    const desc = this.add
      .text(
        -445,
        0,
        "Malus · Ce jeu utilise des cookies. Nous et nos 847 partenaires aimerions suivre chacun de vos tirs.",
        {
          fontFamily: this.levelData.theme.canvasFont,
          fontSize: "13px",
          color: "#111827",
          fontStyle: "bold",
          wordWrap: { width: 520 },
        }
      )
      .setOrigin(0, 0.5);

    const refuseBtn = this.add
      .rectangle(210, 0, 90, 34, 0xffffff, 1)
      .setInteractive({ useHandCursor: true });
    const refuseTxt = this.add
      .text(210, 0, "Refuser", {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "13px",
        color: "#4B5563",
      })
      .setOrigin(0.5);

    const acceptBtn = this.add
      .rectangle(365, 0, 180, 52, 0x168a3c, 1)
      .setInteractive({ useHandCursor: true });
    const acceptTxt = this.add
      .text(365, 0, "TOUT ACCEPTER", {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "14px",
        color: "#FFFFFF",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    modal.add([backdrop, desc, refuseBtn, refuseTxt, acceptBtn, acceptTxt]);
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
      if (this.activeMother.x < 130 || this.activeMother.x > 830) {
        this.motherVx *= -1;
        this.activeMother.x = Phaser.Math.Clamp(this.activeMother.x, 130, 830);
      }
    }

    let hitEdge = false;
    for (const c of this.cookies) {
      c.sprite.x += Math.abs(c.vx) * this.enemyDir * dt;
      if (c.sprite.x < 50 || c.sprite.x > 910) hitEdge = true;
    }
    if (hitEdge) {
      this.enemyDir *= -1;
      for (const c of this.cookies) {
        c.sprite.y += 18;
        if (c.sprite.y >= 400) {
          this.spawnCookieFormation(this.levelData.difficulty.speedMultiplier);
          this.loseLife();
          break;
        }
      }
    }
    if (this.cookies.length === 0) {
      this.spawnCookieFormation(this.levelData.difficulty.speedMultiplier);
    }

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
        Math.abs(b.x - this.activeMother.x) <= 112 &&
        Math.abs(b.y - this.activeMother.y) <= 34
      ) {
        b.destroy();
        this.bullets.splice(i, 1);
        this.activeMother.takeHit(1);
        continue;
      }

      let hitCookie = false;
      for (let j = this.cookies.length - 1; j >= 0; j -= 1) {
        const c = this.cookies[j];
        if (Phaser.Math.Distance.Between(b.x, b.y, c.sprite.x, c.sprite.y) <= 24) {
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
      if (Phaser.Math.Distance.Between(eb.x, eb.y, this.ship.x, this.ship.y) <= 22) {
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
