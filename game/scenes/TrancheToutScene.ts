"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface LaunchedTarget {
  target: InnovationTarget;
  vx: number;
  vy: number;
  slicedThisFlight: boolean;
}

interface BombEntity {
  container: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
}

export class TrancheToutScene extends BaseMiniGame {
  private activeFlights: LaunchedTarget[] = [];
  private bombs: BombEntity[] = [];
  private bladeTrail: Array<{ x: number; y: number; life: number }> = [];
  private trailGraphics!: Phaser.GameObjects.Graphics;
  private isSlicing = false;
  private lastPointer?: { x: number; y: number };
  private spawnElapsed = 0;
  private malusElapsed = 0;
  private callBlockedUntil = 0;
  private callOverlay?: Phaser.GameObjects.Container;
  private gravity = 520;

  constructor() {
    super({ key: "TrancheToutScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.activeFlights = [];
    this.bombs = [];
    this.bladeTrail = [];
    this.isSlicing = false;
    this.lastPointer = undefined;
    this.spawnElapsed = 0;
    this.malusElapsed = 0;
    this.callBlockedUntil = 0;
    this.callOverlay = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isFlat = annee >= 2013;
    this.gravity = 500 * difficulty.speedMultiplier;

    if (!isFlat) {
      // Bottom subtle Aqua hint matching PDF p.2
      this.add
        .text(44, 504, "Glisse la souris pour trancher — évite les bombes", {
          fontFamily: theme.canvasFont,
          fontSize: "13px",
          color: "#334155",
        })
        .setDepth(5);
    }

    innovations.forEach((inn) => {
      const target = new InnovationTarget({
        scene: this,
        x: -200,
        y: 620,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: isFlat ? 98 : 104,
        height: isFlat ? 94 : 104,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.spawnHalves(t.x, t.y, t.innovationType === "negative" ? 0xff2d55 : 0x4cc72a, isFlat);
          this.activeFlights = this.activeFlights.filter((f) => f.target !== t);
          this.handleTargetBroken(t);
        },
      });
      target.setVisible(false);
      this.registerTarget(target);
    });

    this.trailGraphics = this.add.graphics().setDepth(15);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.isSlicing = true;
      this.lastPointer = { x: p.x, y: p.y };
    });

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.isSlicing = false;
      this.lastPointer = undefined;
    });

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!this.isSlicing || this.isPopupOpen || this.isExternalPaused) return;
      if (this.time.now < this.callBlockedUntil) return;

      this.bladeTrail.push({ x: p.x, y: p.y, life: 180 });
      if (this.lastPointer) {
        this.checkSliceSegment(this.lastPointer.x, this.lastPointer.y, p.x, p.y);
      }
      this.lastPointer = { x: p.x, y: p.y };
    });

    this.launchNextBatch();
  }

  private launchNextBatch(): void {
    const activeSet = new Set(this.activeFlights.map((f) => f.target));
    const ready = this.targets.filter((t) => !t.broken && t.active && !activeSet.has(t));
    if (ready.length === 0) return;

    const batchSize = Math.min(2, ready.length);
    for (let i = 0; i < batchSize; i += 1) {
      const target = ready[i];
      const x = Phaser.Math.Between(180, 780);
      target.setPosition(x, 560).setVisible(true);
      const vx = (480 - x) * 0.45 + Phaser.Math.Between(-90, 90);
      const vy =
        -Phaser.Math.Between(560, 640) * Math.sqrt(this.levelData.difficulty.speedMultiplier);
      this.activeFlights.push({ target, vx, vy, slicedThisFlight: false });
    }

    if (Math.random() < 0.55) {
      this.spawnBomb();
    }
  }

  private spawnBomb(): void {
    const isFlat = this.levelData.annee >= 2013;
    const x = Phaser.Math.Between(160, 800);
    const container = this.add.container(x, 560);
    if (isFlat) {
      const bg = this.add.circle(0, 0, 28, 0x18181b, 1);
      const txt = this.add
        .text(0, 0, "bombe", {
          fontFamily: this.levelData.theme.canvasFont,
          fontSize: "12px",
          color: "#FFFFFF",
        })
        .setOrigin(0.5);
      container.add([bg, txt]);
    } else {
      const shadow = this.add.circle(2, 4, 30, 0x0f172a, 0.25);
      const bg = this.add.circle(0, 0, 30, 0x111827, 1).setStrokeStyle(1.5, 0x334155, 0.8);
      const gloss = this.add.ellipse(-7, -11, 24, 12, 0xffffff, 0.22);
      const txt = this.add
        .text(0, 2, "BOMBE", {
          fontFamily: this.levelData.theme.canvasFont,
          fontSize: "11px",
          color: "#FACC15",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      container.add([shadow, bg, gloss, txt]);
    }

    const vx = (480 - x) * 0.35 + Phaser.Math.Between(-70, 70);
    const vy = -Phaser.Math.Between(520, 610);
    this.bombs.push({ container, vx, vy });
  }

  private checkSliceSegment(x1: number, y1: number, x2: number, y2: number): void {
    if (Math.hypot(x2 - x1, y2 - y1) < 4) return;
    const line = new Phaser.Geom.Line(x1, y1, x2, y2);

    for (const flight of [...this.activeFlights]) {
      if (flight.slicedThisFlight || flight.target.broken) continue;
      const circle = new Phaser.Geom.Circle(flight.target.x, flight.target.y, 52);
      if (Phaser.Geom.Intersects.LineToCircle(line, circle)) {
        flight.slicedThisFlight = true;
        const broke = flight.target.takeHit(1);
        if (!broke) {
          flight.vy = Math.min(flight.vy, -240);
        }
      }
    }

    for (let i = this.bombs.length - 1; i >= 0; i -= 1) {
      const b = this.bombs[i];
      const circle = new Phaser.Geom.Circle(b.container.x, b.container.y, 30);
      if (Phaser.Geom.Intersects.LineToCircle(line, circle)) {
        b.container.destroy();
        this.bombs.splice(i, 1);
        this.loseLife();
      }
    }
  }

  private spawnHalves(x: number, y: number, color: number, isFlat: boolean): void {
    [-1, 1].forEach((dir) => {
      const half = isFlat
        ? this.add.rectangle(x + dir * 10, y, 28, 62, color, 0.92).setAngle(dir * 12)
        : this.add.circle(x + dir * 10, y, 26, color, 0.85);
      this.tweens.add({
        targets: half,
        x: x + dir * 68,
        y: y + 82,
        angle: dir * 48,
        alpha: 0,
        duration: 450,
        onComplete: () => half.destroy(),
      });
    });
  }

  private triggerIncomingCallMalus(): void {
    if (this.callOverlay) return;
    this.callBlockedUntil = this.time.now + 2000;
    EventBus.emit("malus:activated", {
      id: "appel-entrant",
      label: "Appel entrant (2s)",
      durationMs: 2000,
    });
    sound.playFail();

    const container = this.add.container(480, 270).setDepth(30);
    const bg = this.add
      .rectangle(0, 0, 340, 130, 0xffffff, 0.96)
      .setStrokeStyle(2, 0x2f7de0, 1);
    const txt = this.add
      .text(0, 14, "APPEL ENTRANT...\nLame bloquée 2 secondes !", {
        fontFamily: this.levelData.theme.canvasFont,
        fontSize: "14px",
        color: "#0F172A",
        align: "center",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    container.add([bg, txt]);
    renderLucideToPhaserTexture(
      this,
      "2023-clonage-vocal",
      { color: "#2F7DE0", strokeWidth: 2.2, size: 26 },
      (key) => {
        if (!container.active || !this.textures.exists(key)) return;
        container.add(this.add.image(0, -34, key));
      }
    );
    this.callOverlay = container;

    this.time.delayedCall(2000, () => {
      container.destroy();
      this.callOverlay = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;
    const isFlat = this.levelData.annee >= 2013;

    this.trailGraphics.clear();
    for (let i = this.bladeTrail.length - 1; i >= 0; i -= 1) {
      this.bladeTrail[i].life -= delta;
      if (this.bladeTrail[i].life <= 0) {
        this.bladeTrail.splice(i, 1);
      }
    }
    if (this.bladeTrail.length >= 2) {
      if (isFlat) {
        // Thin flat blue iOS 7 slice line
        this.trailGraphics.lineStyle(3, 0x007aff, 0.95);
        this.trailGraphics.beginPath();
        this.trailGraphics.moveTo(this.bladeTrail[0].x, this.bladeTrail[0].y);
        for (let i = 1; i < this.bladeTrail.length; i += 1) {
          this.trailGraphics.lineTo(this.bladeTrail[i].x, this.bladeTrail[i].y);
        }
        this.trailGraphics.strokePath();
      } else {
        // Thick white Aqua slice line with blue inner stroke
        this.trailGraphics.lineStyle(9, 0xffffff, 0.96);
        this.trailGraphics.beginPath();
        this.trailGraphics.moveTo(this.bladeTrail[0].x, this.bladeTrail[0].y);
        for (let i = 1; i < this.bladeTrail.length; i += 1) {
          this.trailGraphics.lineTo(this.bladeTrail[i].x, this.bladeTrail[i].y);
        }
        this.trailGraphics.strokePath();

        this.trailGraphics.lineStyle(3, 0x2f7de0, 0.95);
        this.trailGraphics.beginPath();
        this.trailGraphics.moveTo(this.bladeTrail[0].x, this.bladeTrail[0].y);
        for (let i = 1; i < this.bladeTrail.length; i += 1) {
          this.trailGraphics.lineTo(this.bladeTrail[i].x, this.bladeTrail[i].y);
        }
        this.trailGraphics.strokePath();
      }
    }

    for (let i = this.activeFlights.length - 1; i >= 0; i -= 1) {
      const f = this.activeFlights[i];
      if (f.target.broken || !f.target.active) {
        this.activeFlights.splice(i, 1);
        continue;
      }
      f.vy += this.gravity * dt;
      f.target.x += f.vx * dt;
      f.target.y += f.vy * dt;

      if (f.target.y > 590 && f.vy > 0) {
        const missed = !f.slicedThisFlight;
        f.target.setVisible(false).setPosition(-200, 620);
        this.activeFlights.splice(i, 1);
        if (missed) {
          this.loseLife();
        }
      }
    }

    for (let i = this.bombs.length - 1; i >= 0; i -= 1) {
      const b = this.bombs[i];
      b.vy += this.gravity * dt;
      b.container.x += b.vx * dt;
      b.container.y += b.vy * dt;
      if (b.container.y > 590 && b.vy > 0) {
        b.container.destroy();
        this.bombs.splice(i, 1);
      }
    }

    this.spawnElapsed += delta;
    if (this.activeFlights.length === 0 || this.spawnElapsed >= 2800) {
      this.spawnElapsed = 0;
      this.launchNextBatch();
    }

    if (this.levelData.annee === 2007) {
      this.malusElapsed += delta;
      if (this.malusElapsed >= 11000) {
        this.malusElapsed = 0;
        this.triggerIncomingCallMalus();
      }
    }
  }
}
