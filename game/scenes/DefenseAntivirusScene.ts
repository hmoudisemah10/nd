"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface Point {
  x: number;
  y: number;
}

interface Tower {
  x: number;
  y: number;
  col: number;
  row: number;
  cooldown: number;
  range: number;
}

interface VirusEntity {
  isBoss: boolean;
  sprite: Phaser.GameObjects.Container;
  target?: InnovationTarget;
  hp: number;
  speed: number;
  waypointIndex: number;
}

interface Projectile {
  dot: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  lifeMs: number;
}

const PATH_POINTS: Point[] = [
  { x: 40, y: 265 },
  { x: 200, y: 265 },
  { x: 200, y: 125 },
  { x: 480, y: 125 },
  { x: 480, y: 405 },
  { x: 760, y: 405 },
  { x: 760, y: 265 },
  { x: 900, y: 265 },
];

export class DefenseAntivirusScene extends BaseMiniGame {
  private budget = 150;
  private freeTowers = 0;
  private confinementUntil = 0;
  private statusBanner!: Phaser.GameObjects.Text;
  private slotMarkers = new Map<string, Phaser.GameObjects.Container>();
  private towers: Tower[] = [];
  private occupiedCells = new Set<string>();
  private pathCells = new Set<string>();
  private entities: VirusEntity[] = [];
  private projectiles: Projectile[] = [];
  private nextBossIdx = 0;
  private spawnElapsed = 0;
  private malusElapsed = 0;
  private cloudElapsed = 0;
  private cloudOrb?: Phaser.GameObjects.Container;

  private readonly cellW = 80;
  private readonly cellH = 70;
  private readonly topOffset = 55;

  constructor() {
    super({ key: "DefenseAntivirusScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.budget = 150;
    this.freeTowers = 0;
    this.confinementUntil = 0;
    this.slotMarkers.clear();
    this.towers = [];
    this.occupiedCells.clear();
    this.pathCells.clear();
    this.entities = [];
    this.projectiles = [];
    this.nextBossIdx = 0;
    this.spawnElapsed = 1200;
    this.malusElapsed = 0;
    this.cloudElapsed = 0;
    this.cloudOrb = undefined;

    const { theme } = this.levelData;

    this.markPathCells();
    this.drawNeomorphBoard();
    this.drawEmptyTowerSlots();

    this.statusBanner = this.add
      .text(480, 512, "Tour 40 · Clique sur une case libre (+) pour poser un vaccin", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#44506A",
        fontStyle: "bold",
        backgroundColor: "#E4E9F0",
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Raised neomorphic Hospital tile at exit (PDF p.15)
    const hosp = this.add.container(900, 265).setDepth(6);
    const hGfx = this.add.graphics();
    hGfx.fillStyle(0xffffff, 0.9);
    hGfx.fillRoundedRect(-36, -36, 68, 68, 16);
    hGfx.fillStyle(0xc2c8d1, 0.95);
    hGfx.fillRoundedRect(-30, -30, 68, 68, 16);
    hGfx.fillStyle(0xe4e9f0, 1);
    hGfx.fillRoundedRect(-34, -34, 68, 68, 16);
    const hTxt = this.add
      .text(0, 18, "Hôpital", {
        fontFamily: theme.canvasFont,
        fontSize: "10px",
        color: "#44506A",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    hosp.add([hGfx, hTxt]);
    renderLucideToPhaserTexture(
      this,
      "ui:hospital",
      { color: "#44506A", strokeWidth: 2, size: 26 },
      (key) => {
        if (!hosp.active || !this.textures.exists(key)) return;
        hosp.add(this.add.image(0, -6, key));
      }
    );

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.tryPlaceTower(pointer.x, pointer.y);
    });

    this.emitDefenseState();
    this.spawnNextBoss();
  }

  private emitDefenseState(): void {
    EventBus.emit("defense:state", {
      budget: this.budget,
      freeTowers: this.freeTowers,
      confinementActive: this.time.now < this.confinementUntil,
    });
  }

  private drawNeomorphBoard(): void {
    const g = this.add.graphics();
    // Recessed inset board
    g.fillStyle(0xcbd3de, 0.7);
    g.fillRoundedRect(24, 24, 912, 466, 26);
    g.fillStyle(0xe4e9f0, 1);
    g.fillRoundedRect(28, 28, 904, 458, 24);

    // Light-gray corridor path
    g.lineStyle(40, 0xd4dbe5, 1);
    g.beginPath();
    g.moveTo(PATH_POINTS[0].x, PATH_POINTS[0].y);
    for (let i = 1; i < PATH_POINTS.length; i += 1) {
      g.lineTo(PATH_POINTS[i].x, PATH_POINTS[i].y);
    }
    g.strokePath();

    // Dashed white centerline along path
    g.lineStyle(2.5, 0xffffff, 0.9);
    for (let i = 0; i < PATH_POINTS.length - 1; i += 1) {
      const a = PATH_POINTS[i];
      const b = PATH_POINTS[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const step = 16;
      for (let d = 0; d < len; d += step * 2) {
        const t1 = d / len;
        const t2 = Math.min(1, (d + step) / len);
        g.lineBetween(
          Phaser.Math.Linear(a.x, b.x, t1),
          Phaser.Math.Linear(a.y, b.y, t1),
          Phaser.Math.Linear(a.x, b.x, t2),
          Phaser.Math.Linear(a.y, b.y, t2)
        );
      }
    }
  }

  private drawEmptyTowerSlots(): void {
    const sampleSlots = [
      "3:1",
      "3:4",
      "6:1",
      "6:4",
      "1:1",
      "7:1",
      "4:3",
    ];
    for (const key of sampleSlots) {
      if (this.pathCells.has(key)) continue;
      const [cStr, rStr] = key.split(":");
      const col = Number(cStr);
      const row = Number(rStr);
      const cx = col * this.cellW + this.cellW / 2;
      const cy = this.topOffset + row * this.cellH + this.cellH / 2;

      const slot = this.add.container(cx, cy);
      const gfx = this.add.graphics();
      gfx.fillStyle(0xc8d0da, 0.9);
      gfx.fillRoundedRect(-23, -23, 46, 46, 12);
      gfx.fillStyle(0xf2f5f9, 0.9);
      gfx.fillRoundedRect(-20, -20, 44, 44, 12);
      gfx.fillStyle(0xe4e9f0, 1);
      gfx.fillRoundedRect(-21, -21, 42, 42, 11);
      const plus = this.add
        .text(0, 0, "+", {
          fontFamily: this.levelData.theme.canvasFont,
          fontSize: "20px",
          color: "#64748B",
        })
        .setOrigin(0.5);
      slot.add([gfx, plus]);
      this.slotMarkers.set(key, slot);
    }
  }

  private markPathCells(): void {
    for (let i = 0; i < PATH_POINTS.length - 1; i += 1) {
      const a = PATH_POINTS[i];
      const b = PATH_POINTS[i + 1];
      const steps = 16;
      for (let s = 0; s <= steps; s += 1) {
        const px = Phaser.Math.Linear(a.x, b.x, s / steps);
        const py = Phaser.Math.Linear(a.y, b.y, s / steps);
        const col = Math.floor(px / this.cellW);
        const row = Math.floor((py - this.topOffset) / this.cellH);
        this.pathCells.add(`${col}:${row}`);
      }
    }
  }

  private tryPlaceTower(px: number, py: number): void {
    if (this.time.now < this.confinementUntil) {
      sound.playFail();
      this.statusBanner
        .setText("Confinement actif ! Pose de tour suspendue.")
        .setColor("#B91C1C");
      return;
    }

    const col = Math.floor(px / this.cellW);
    const row = Math.floor((py - this.topOffset) / this.cellH);
    if (col < 0 || col >= 11 || row < 0 || row >= 6) return;

    const key = `${col}:${row}`;
    if (this.pathCells.has(key) || this.occupiedCells.has(key)) return;

    const cost = this.freeTowers > 0 ? 0 : 50;
    if (this.budget < cost) {
      sound.playFail();
      this.statusBanner
        .setText("Budget insuffisant (50 requis).")
        .setColor("#B45309");
      return;
    }

    if (this.freeTowers > 0) {
      this.freeTowers -= 1;
    } else {
      this.budget -= cost;
    }
    this.emitDefenseState();

    const oldSlot = this.slotMarkers.get(key);
    if (oldSlot) {
      oldSlot.destroy();
      this.slotMarkers.delete(key);
    }

    const cx = col * this.cellW + this.cellW / 2;
    const cy = this.topOffset + row * this.cellH + this.cellH / 2;
    this.occupiedCells.add(key);

    // Raised neomorphic vaccine tower tile (PDF p.15)
    const tile = this.add.container(cx, cy).setDepth(5);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.95);
    g.fillRoundedRect(-26, -26, 48, 48, 12);
    g.fillStyle(0xc2c8d1, 0.95);
    g.fillRoundedRect(-20, -20, 48, 48, 12);
    g.fillStyle(0xe4e9f0, 1);
    g.fillRoundedRect(-24, -24, 48, 48, 12);
    tile.add(g);

    renderLucideToPhaserTexture(
      this,
      "ui:syringe",
      { color: "#4FA58A", strokeWidth: 2.2, size: 22 },
      (tex) => {
        if (!tile.active || !this.textures.exists(tex)) return;
        tile.add(this.add.image(0, 0, tex));
      }
    );

    this.towers.push({
      x: cx,
      y: cy,
      col,
      row,
      cooldown: 0,
      range: 195,
    });
    this.statusBanner
      .setText("Tour-vaccin déployée ! Protection active.")
      .setColor("#0F766E");
    sound.playClick();
  }

  private spawnSecondaryVirus(): void {
    const container = this.add.container(PATH_POINTS[0].x, PATH_POINTS[0].y).setDepth(6);
    const shadow = this.add.circle(2, 3, 15, 0x94a3b8, 0.35);
    const circle = this.add.circle(0, 0, 15, 0xe98a8a, 1);
    container.add([shadow, circle]);

    this.entities.push({
      isBoss: false,
      sprite: container,
      hp: 2 + Math.round(this.levelData.difficulty.t * 2),
      speed: 68 * this.levelData.difficulty.speedMultiplier,
      waypointIndex: 1,
    });
  }

  private spawnNextBoss(): void {
    if (this.nextBossIdx >= this.levelData.innovations.length) return;
    const innovation = this.levelData.innovations[this.nextBossIdx];
    this.nextBossIdx += 1;

    const target = new InnovationTarget({
      scene: this,
      x: PATH_POINTS[0].x,
      y: PATH_POINTS[0].y,
      innovation,
      maxHits: this.levelData.difficulty.targetHits,
      theme: this.levelData.theme,
      width: 96,
      height: 76,
      onHit: (t, rem) => this.handleTargetHit(t, rem),
      onBreak: (t) => {
        this.entities = this.entities.filter((e) => e.target !== t);
        this.budget += 40;
        this.emitDefenseState();
        this.handleTargetBroken(t);
        this.spawnNextBoss();
      },
    }).skin("lab");
    target.setScale(0.84).setDepth(8);
    this.registerTarget(target);

    this.entities.push({
      isBoss: true,
      sprite: target,
      target,
      hp: 999,
      speed: 38 * this.levelData.difficulty.speedMultiplier,
      waypointIndex: 1,
    });
  }

  private spawnCloudBonus(): void {
    if (this.cloudOrb || this.isPopupOpen || this.isExternalPaused) return;

    const orb = this.add.container(80, 475).setDepth(15);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(-2, -2, 22);
    g.fillStyle(0xc2c8d1, 0.9);
    g.fillCircle(3, 3, 22);
    g.fillStyle(0xe4e9f0, 1);
    g.fillCircle(0, 0, 22);
    orb.add(g);
    orb.setSize(44, 44).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      "ui:cloud",
      { color: "#0284C7", strokeWidth: 2.2, size: 22 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.budget += 75;
      this.freeTowers += 1;
      this.emitDefenseState();
      EventBus.emit("bonus:activated", {
        id: "cloud",
        label: "Cloud gratuit (+75)",
        durationMs: 6000,
      });
      this.statusBanner
        .setText("Cloud gratuit ! +75 crédits et prochaine tour offerte !")
        .setColor("#0F766E");
      sound.playSuccess();
      orb.destroy();
      this.cloudOrb = undefined;
    });

    this.cloudOrb = orb;
    this.tweens.add({
      targets: orb,
      x: 840,
      duration: 7000,
      onComplete: () => {
        if (orb.active) orb.destroy();
        if (this.cloudOrb === orb) this.cloudOrb = undefined;
      },
    });
  }

  private triggerConfinementMalus(): void {
    this.confinementUntil = this.time.now + 5000;
    this.emitDefenseState();
    EventBus.emit("malus:activated", {
      id: "confinement",
      label: "Confinement 5 s",
      durationMs: 5000,
    });
    this.statusBanner
      .setText("Confinement 5 s : pose de nouvelles tours suspendue !")
      .setColor("#B91C1C");
    sound.playFail();
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    this.spawnElapsed += delta;
    if (this.spawnElapsed >= 2900) {
      this.spawnElapsed = 0;
      this.spawnSecondaryVirus();
      const activeBoss = this.entities.some((e) => e.isBoss);
      if (!activeBoss && this.nextBossIdx < this.levelData.innovations.length) {
        this.spawnNextBoss();
      }
    }

    this.cloudElapsed += delta;
    if (this.cloudElapsed >= 10000) {
      this.cloudElapsed = 0;
      this.spawnCloudBonus();
    }

    this.malusElapsed += delta;
    if (this.malusElapsed >= 14000) {
      this.malusElapsed = 0;
      if (Math.random() < this.levelData.difficulty.malusProbPer10s + 0.25) {
        this.triggerConfinementMalus();
      }
    }

    for (let i = this.entities.length - 1; i >= 0; i -= 1) {
      const entity = this.entities[i];
      if (!entity.sprite.active || entity.target?.broken) {
        this.entities.splice(i, 1);
        continue;
      }

      const wp = PATH_POINTS[entity.waypointIndex];
      const dx = wp.x - entity.sprite.x;
      const dy = wp.y - entity.sprite.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= entity.speed * dt + 2) {
        entity.sprite.x = wp.x;
        entity.sprite.y = wp.y;
        entity.waypointIndex += 1;

        if (entity.waypointIndex >= PATH_POINTS.length) {
          this.loseLife();
          if (entity.isBoss) {
            entity.sprite.x = PATH_POINTS[0].x;
            entity.sprite.y = PATH_POINTS[0].y;
            entity.waypointIndex = 1;
          } else {
            entity.sprite.destroy();
            this.entities.splice(i, 1);
          }
        }
      } else {
        entity.sprite.x += (dx / dist) * entity.speed * dt;
        entity.sprite.y += (dy / dist) * entity.speed * dt;
      }
    }

    for (const tower of this.towers) {
      tower.cooldown = Math.max(0, tower.cooldown - delta);
      if (tower.cooldown > 0 || this.entities.length === 0) continue;

      let best: VirusEntity | null = null;
      let bestDist = tower.range;
      for (const ent of this.entities) {
        if (!ent.sprite.active) continue;
        const d = Phaser.Math.Distance.Between(tower.x, tower.y, ent.sprite.x, ent.sprite.y);
        if (d <= bestDist) {
          bestDist = d;
          best = ent;
        }
      }

      if (best) {
        tower.cooldown = 620;
        const angle = Phaser.Math.Angle.Between(tower.x, tower.y, best.sprite.x, best.sprite.y);
        const dot = this.add.circle(tower.x, tower.y, 5, 0x4fa58a, 1).setDepth(7);
        this.projectiles.push({
          dot,
          vx: Math.cos(angle) * 420,
          vy: Math.sin(angle) * 420,
          lifeMs: 1100,
        });
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.lifeMs -= delta;
      p.dot.x += p.vx * dt;
      p.dot.y += p.vy * dt;

      let hit = false;
      for (let j = this.entities.length - 1; j >= 0; j -= 1) {
        const ent = this.entities[j];
        if (!ent.sprite.active) continue;
        const hitRadius = ent.isBoss ? 36 : 18;
        if (Phaser.Math.Distance.Between(p.dot.x, p.dot.y, ent.sprite.x, ent.sprite.y) <= hitRadius) {
          hit = true;
          if (ent.isBoss && ent.target) {
            ent.target.takeHit(1);
          } else {
            ent.hp -= 1;
            sound.playImpact("lab");
            if (ent.hp <= 0) {
              this.budget += 25;
              this.emitDefenseState();
              EventBus.emit("score:add", { points: 15 });
              ent.sprite.destroy();
              this.entities.splice(j, 1);
            }
          }
          break;
        }
      }

      if (hit || p.lifeMs <= 0) {
        p.dot.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }
}
