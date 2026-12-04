"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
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
  private budgetText!: Phaser.GameObjects.Text;
  private statusBanner!: Phaser.GameObjects.Text;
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

    const { annee, theme } = this.levelData;

    this.drawLabGrid();
    this.markPathCells();

    this.budgetText = this.add
      .text(20, 12, `Budget : ${this.budget} 💉 (50/tour) • Clic case = vaccin`, {
        fontFamily: theme.canvasFont,
        fontSize: "13px",
        color: "#e0f2fe",
        fontStyle: "bold",
        backgroundColor: "rgba(2, 6, 23, 0.78)",
        padding: { x: 10, y: 4 },
      })
      .setDepth(20);

    this.add
      .text(940, 12, `${annee} • ${theme.eraLabel}`, {
        fontFamily: theme.canvasFont,
        fontSize: "13px",
        color: theme.primary,
        fontStyle: "bold",
        backgroundColor: "rgba(2, 6, 23, 0.78)",
        padding: { x: 10, y: 4 },
      })
      .setOrigin(1, 0)
      .setDepth(20);

    this.statusBanner = this.add
      .text(480, 515, "Protégez l'hôpital 🏥 à droite ! Cassez les caisses-innovations des boss.", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#a7f3d0",
        fontStyle: "bold",
        backgroundColor: "rgba(2, 6, 23, 0.78)",
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    // Hospital goal
    this.add
      .rectangle(900, 265, 64, 64, 0x1e3a8a, 0.9)
      .setStrokeStyle(2, 0x38bdf8, 1);
    this.add.text(900, 265, "🏥", { fontSize: "30px" }).setOrigin(0.5);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.tryPlaceTower(pointer.x, pointer.y);
    });

    // Spawn first boss immediately so player sees target right away
    this.spawnNextBoss();
  }

  private drawLabGrid(): void {
    const g = this.add.graphics();
    g.lineStyle(1, 0x3b82f6, 0.16);
    for (let col = 0; col <= 12; col += 1) {
      const x = col * this.cellW;
      g.lineBetween(x, this.topOffset, x, this.topOffset + 6 * this.cellH);
    }
    for (let row = 0; row <= 6; row += 1) {
      const y = this.topOffset + row * this.cellH;
      g.lineBetween(0, y, 960, y);
    }

    // Draw corridor path
    g.lineStyle(34, 0x1e293b, 0.9);
    g.beginPath();
    g.moveTo(PATH_POINTS[0].x, PATH_POINTS[0].y);
    for (let i = 1; i < PATH_POINTS.length; i += 1) {
      g.lineTo(PATH_POINTS[i].x, PATH_POINTS[i].y);
    }
    g.strokePath();

    g.lineStyle(2, 0x38bdf8, 0.45);
    g.beginPath();
    g.moveTo(PATH_POINTS[0].x, PATH_POINTS[0].y);
    for (let i = 1; i < PATH_POINTS.length; i += 1) {
      g.lineTo(PATH_POINTS[i].x, PATH_POINTS[i].y);
    }
    g.strokePath();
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
        .setText("🔒 CONFINEMENT actif ! Impossible de poser une tour.")
        .setColor(this.levelData.theme.tone === "light" ? "#dc2626" : "#fca5a5");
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
        .setText("Budget insuffisant (50 crédits requis).")
        .setColor(this.levelData.theme.tone === "light" ? "#b45309" : "#fde047");
      return;
    }

    if (this.freeTowers > 0) {
      this.freeTowers -= 1;
    } else {
      this.budget -= cost;
    }
    this.updateBudgetText();

    const cx = col * this.cellW + this.cellW / 2;
    const cy = this.topOffset + row * this.cellH + this.cellH / 2;
    this.occupiedCells.add(key);

    this.add
      .circle(cx, cy, 22, 0x2563eb, 0.9)
      .setStrokeStyle(2, 0x93c5fd, 1);
    this.add.text(cx, cy, "💉", { fontSize: "20px" }).setOrigin(0.5);

    this.towers.push({
      x: cx,
      y: cy,
      col,
      row,
      cooldown: 0,
      range: 195,
    });
    sound.playClick();
  }

  private updateBudgetText(): void {
    const freeNote = this.freeTowers > 0 ? ` (${this.freeTowers} gratuite)` : "";
    this.budgetText.setText(
      `Budget : ${this.budget} 💉 (50/tour${freeNote}) • Clic case = vaccin`
    );
  }

  private spawnSecondaryVirus(): void {
    const container = this.add.container(PATH_POINTS[0].x, PATH_POINTS[0].y);
    const circle = this.add
      .circle(0, 0, 15, 0x16a34a, 0.92)
      .setStrokeStyle(2, 0x86efac, 1);
    const ico = this.add.text(0, 0, "🦠", { fontSize: "18px" }).setOrigin(0.5);
    container.add([circle, ico]);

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
      onHit: (t, rem) => this.handleTargetHit(t, rem),
      onBreak: (t) => {
        this.entities = this.entities.filter((e) => e.target !== t);
        this.budget += 40;
        this.updateBudgetText();
        this.handleTargetBroken(t);
        this.spawnNextBoss();
      },
    }).skin("lab");
    target.setScale(0.76);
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

    const orb = this.add.container(80, 480);
    const bg = this.add
      .circle(0, 0, 22, 0x0ea5e9, 0.95)
      .setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, "☁️", { fontSize: "22px" }).setOrigin(0.5);
    orb.add([bg, ico]);
    orb.setSize(44, 44).setInteractive({ useHandCursor: true });

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.isPopupOpen || this.isExternalPaused) return;
      this.budget += 75;
      this.freeTowers += 1;
      this.updateBudgetText();
      EventBus.emit("bonus:activated", {
        id: "cloud",
        label: "☁️ Cloud (+75 & 1 tour gratuite)",
        durationMs: 6000,
      });
      this.statusBanner
        .setText("☁️ Bonus Cloud ! +75 crédits et prochaine tour gratuite !")
        .setColor(this.levelData.theme.tone === "light" ? "#047857" : "#6ee7b7");
      sound.playSuccess();
      orb.destroy();
      this.cloudOrb = undefined;
    });

    this.cloudOrb = orb;
    this.tweens.add({
      targets: orb,
      x: 860,
      duration: 7000,
      onComplete: () => {
        if (orb.active) orb.destroy();
        if (this.cloudOrb === orb) this.cloudOrb = undefined;
      },
    });
  }

  private triggerConfinementMalus(): void {
    this.confinementUntil = this.time.now + 5000;
    EventBus.emit("malus:activated", {
      id: "confinement",
      label: "🔒 Confinement (5s)",
      durationMs: 5000,
    });
    this.statusBanner
      .setText("🔒 Confinement 5 s : pose de nouvelles tours suspendue !")
      .setColor(this.levelData.theme.tone === "light" ? "#dc2626" : "#fda4af");
    sound.playFail();
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;

    // Periodic spawns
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

    // Move viruses and bosses along path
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

    // Tower targeting & firing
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
        const dot = this.add.circle(tower.x, tower.y, 5, 0x38bdf8, 1);
        this.projectiles.push({
          dot,
          vx: Math.cos(angle) * 420,
          vy: Math.sin(angle) * 420,
          lifeMs: 1100,
        });
      }
    }

    // Move projectiles & detect hits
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
              this.updateBudgetText();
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
