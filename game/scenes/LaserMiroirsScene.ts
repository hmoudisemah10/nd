"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

type MirrorMode = "open" | "slash" | "backslash";

interface MirrorCell {
  col: number;
  row: number;
  mode: MirrorMode;
  line: Phaser.GameObjects.Text;
}

const CELL_SIZE = 78;
const GRID_LEFT = 110;
const GRID_TOP = 92;

export class LaserMiroirsScene extends BaseMiniGame {
  private mirrors: MirrorCell[] = [];
  private targetGridMap = new Map<string, InnovationTarget>();
  private forbiddenCoords = new Set(["3:0", "5:4"]);
  private laserGraphics!: Phaser.GameObjects.Graphics;
  private heatAccumulator = 0;
  private crystalHeatMs = 0;
  private hittingCrystal = false;
  private heatedTargets = new Set<InnovationTarget>();
  private wifiUntil = 0;
  private sandstormUntil = 0;
  private sandOverlay!: Phaser.GameObjects.Rectangle;
  private effectElapsed = 0;
  private wifiOrb?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: "LaserMiroirsScene" });
  }

  private gridToWorld(col: number, row: number): { x: number; y: number } {
    return {
      x: GRID_LEFT + col * CELL_SIZE + CELL_SIZE / 2,
      y: GRID_TOP + row * CELL_SIZE + CELL_SIZE / 2,
    };
  }

  create(): void {
    this.setupCommonLifecycle();
    this.mirrors = [];
    this.targetGridMap.clear();
    this.heatAccumulator = 0;
    this.crystalHeatMs = 0;
    this.hittingCrystal = false;
    this.heatedTargets.clear();
    this.wifiUntil = 0;
    this.sandstormUntil = 0;
    this.effectElapsed = 0;
    this.wifiOrb = undefined;

    const { annee, innovations, theme, difficulty } = this.levelData;

    this.addSceneHeader(
      `${annee} • Laser & Miroirs sur Mars`,
      "Cliquez sur les miroirs (— / \\) pour diriger le laser vers les cibles • Évitez 💎"
    );

    const g = this.add.graphics();
    g.lineStyle(1, 0xea580c, 0.24);
    for (let c = 0; c <= 9; c += 1) {
      g.lineBetween(GRID_LEFT + c * CELL_SIZE, GRID_TOP, GRID_LEFT + c * CELL_SIZE, GRID_TOP + 5 * CELL_SIZE);
    }
    for (let r = 0; r <= 5; r += 1) {
      g.lineBetween(GRID_LEFT, GRID_TOP + r * CELL_SIZE, GRID_LEFT + 9 * CELL_SIZE, GRID_TOP + r * CELL_SIZE);
    }

    const src = this.gridToWorld(0, 2);
    this.add.rectangle(src.x, src.y, 44, 34, 0x334155).setStrokeStyle(2, 0xef4444, 1);
    this.add.text(src.x, src.y, "🔦", { fontSize: "20px" }).setOrigin(0.5);

    const mirrorCoords = [
      { col: 2, row: 2 },
      { col: 4, row: 2 },
      { col: 6, row: 2 },
      { col: 8, row: 2 },
    ];
    for (const mc of mirrorCoords) {
      const pos = this.gridToWorld(mc.col, mc.row);
      const box = this.add
        .rectangle(pos.x, pos.y, 58, 58, 0x1e293b, 0.88)
        .setStrokeStyle(2, 0x38bdf8, 0.9)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(pos.x, pos.y, "—", {
          fontFamily: theme.canvasFont,
          fontSize: "26px",
          color: "#38bdf8",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      const cell: MirrorCell = { col: mc.col, row: mc.row, mode: "open", line: txt };
      this.mirrors.push(cell);

      box.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        const order: MirrorMode[] = ["open", "slash", "backslash"];
        const next = order[(order.indexOf(cell.mode) + 1) % order.length];
        cell.mode = next;
        txt.setText(next === "open" ? "—" : next === "slash" ? "/" : "\\");
        sound.playClick();
        this.recomputeLaser();
      });
    }

    for (const key of this.forbiddenCoords) {
      const [cStr, rStr] = key.split(":");
      const pos = this.gridToWorld(Number(cStr), Number(rStr));
      this.add.text(pos.x, pos.y, "💎", { fontSize: "30px" }).setOrigin(0.5);
    }

    const rockSlots = [
      { col: 2, row: 0 },
      { col: 2, row: 4 },
      { col: 4, row: 0 },
      { col: 6, row: 4 },
      { col: 8, row: 0 },
      { col: 8, row: 4 },
    ];

    innovations.forEach((inn, idx) => {
      const slot = rockSlots[idx % rockSlots.length];
      const pos = this.gridToWorld(slot.col, slot.row);
      const target = new InnovationTarget({
        scene: this,
        x: pos.x,
        y: pos.y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.targetGridMap.delete(`${slot.col}:${slot.row}`);
          this.handleTargetBroken(t);
          this.recomputeLaser();
        },
      });
      target.setScale(0.78);
      this.registerTarget(target);
      this.targetGridMap.set(`${slot.col}:${slot.row}`, target);
    });

    this.laserGraphics = this.add.graphics().setDepth(10);
    this.sandOverlay = this.add
      .rectangle(480, 270, 960, 540, 0x9a3412, 0)
      .setDepth(18);

    this.recomputeLaser();
  }

  private recomputeLaser(): void {
    this.laserGraphics.clear();
    this.heatedTargets.clear();
    this.hittingCrystal = false;

    let col = 0;
    let row = 2;
    let dx = 1;
    let dy = 0;
    const points: Array<{ x: number; y: number }> = [this.gridToWorld(col, row)];
    const wifiActive = this.time.now < this.wifiUntil;

    for (let step = 0; step < 30; step += 1) {
      col += dx;
      row += dy;
      if (col < 0 || col >= 9 || row < 0 || row >= 5) {
        const last = points[points.length - 1];
        points.push({ x: last.x + dx * CELL_SIZE * 0.6, y: last.y + dy * CELL_SIZE * 0.6 });
        break;
      }

      const key = `${col}:${row}`;
      points.push(this.gridToWorld(col, row));

      if (this.forbiddenCoords.has(key) && !wifiActive) {
        this.hittingCrystal = true;
        break;
      }

      const target = this.targetGridMap.get(key);
      if (target && !target.broken && target.active) {
        this.heatedTargets.add(target);
        if (!wifiActive) break;
      }

      const mirror = this.mirrors.find((m) => m.col === col && m.row === row);
      if (mirror) {
        if (mirror.mode === "slash") {
          const nextDx = -dy;
          const nextDy = -dx;
          dx = nextDx;
          dy = nextDy;
        } else if (mirror.mode === "backslash") {
          const nextDx = dy;
          const nextDy = dx;
          dx = nextDx;
          dy = nextDy;
        }
      }
    }

    if (!this.hittingCrystal) {
      this.crystalHeatMs = 0;
    }

    const beamColor = this.hittingCrystal ? 0xfacc15 : 0xef4444;
    this.laserGraphics.lineStyle(5, beamColor, 0.92);
    this.laserGraphics.beginPath();
    this.laserGraphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      this.laserGraphics.lineTo(points[i].x, points[i].y);
    }
    this.laserGraphics.strokePath();
  }

  private spawnWifiBonus(): void {
    if (this.wifiOrb || this.isPopupOpen || this.isExternalPaused) return;
    const orb = this.add.container(860, 270).setDepth(20);
    const bg = this.add.circle(0, 0, 20, 0x0ea5e9, 0.95).setStrokeStyle(2, 0xffffff, 1);
    const ico = this.add.text(0, 0, "📡", { fontSize: "20px" }).setOrigin(0.5);
    orb.add([bg, ico]);
    orb.setSize(40, 40).setInteractive({ useHandCursor: true });

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.wifiUntil = this.time.now + 5000;
      EventBus.emit("bonus:activated", { id: "wifi", label: "📡 Wi-Fi perçant (5s)", durationMs: 5000 });
      sound.playSuccess();
      this.recomputeLaser();
      orb.destroy();
      this.wifiOrb = undefined;
    });

    this.wifiOrb = orb;
    this.time.delayedCall(6000, () => {
      if (orb.active) orb.destroy();
      if (this.wifiOrb === orb) this.wifiOrb = undefined;
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;

    this.sandOverlay.setFillStyle(0x9a3412, this.time.now < this.sandstormUntil ? 0.42 : 0);

    if (this.hittingCrystal && this.time.now >= this.wifiUntil) {
      this.crystalHeatMs += delta;
      if (this.crystalHeatMs >= 850) {
        this.crystalHeatMs = 0;
        this.loseLife();
      }
    }

    if (this.heatedTargets.size > 0) {
      this.heatAccumulator += delta;
      if (this.heatAccumulator >= 420) {
        this.heatAccumulator = 0;
        for (const t of [...this.heatedTargets]) {
          if (!t.broken && t.active) {
            t.takeHit(1);
          }
        }
      }
    } else {
      this.heatAccumulator = 0;
    }

    this.effectElapsed += delta;
    if (this.effectElapsed >= 10000) {
      this.effectElapsed = 0;
      if (Math.random() < 0.5) {
        this.spawnWifiBonus();
      } else {
        this.sandstormUntil = this.time.now + 3500;
        EventBus.emit("malus:activated", { id: "tempete", label: "🌪️ Tempête Mars (3.5s)", durationMs: 3500 });
        sound.playFail();
      }
    }
  }
}
