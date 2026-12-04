"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

type MirrorMode = "open" | "slash" | "backslash";

interface MirrorCell {
  col: number;
  row: number;
  mode: MirrorMode;
  gfx: Phaser.GameObjects.Graphics;
}

const CELL_SIZE = 92;
const GRID_LEFT = 80;
const GRID_TOP = 40;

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

  private drawMirrorGlyph(gfx: Phaser.GameObjects.Graphics, mode: MirrorMode): void {
    gfx.clear();
    if (mode === "open") {
      gfx.lineStyle(1.5, 0xffffff, 0.35);
      gfx.strokeRect(-22, -22, 44, 44);
      gfx.lineStyle(3, 0xffffff, 0.45);
      gfx.lineBetween(-14, 0, 14, 0);
    } else if (mode === "slash") {
      gfx.lineStyle(7, 0xffffff, 0.98);
      gfx.lineBetween(-22, 22, 22, -22);
    } else {
      gfx.lineStyle(7, 0xffffff, 0.98);
      gfx.lineBetween(-22, -22, 22, 22);
    }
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

    const { innovations, theme, difficulty } = this.levelData;

    // Black Metro Laser Emitter at left (col 0, row 2) matching PDF p.7
    const src = this.gridToWorld(0, 2);
    this.add.rectangle(src.x - 10, src.y, 34, 62, 0x1d1d1d, 1);
    this.add.rectangle(src.x - 4, src.y, 10, 10, 0xef4444, 1);

    const mirrorCoords = [
      { col: 2, row: 2 },
      { col: 4, row: 2 },
      { col: 6, row: 2 },
      { col: 8, row: 2 },
    ];
    for (const mc of mirrorCoords) {
      const pos = this.gridToWorld(mc.col, mc.row);
      const hitArea = this.add
        .rectangle(pos.x, pos.y, 70, 70, 0xffffff, 0.01)
        .setInteractive({ useHandCursor: true })
        .setDepth(12);
      const gfx = this.add.graphics().setPosition(pos.x, pos.y).setDepth(11);
      const cell: MirrorCell = { col: mc.col, row: mc.row, mode: "open", gfx };
      this.drawMirrorGlyph(gfx, "open");
      this.mirrors.push(cell);

      hitArea.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        const order: MirrorMode[] = ["open", "slash", "backslash"];
        const next = order[(order.indexOf(cell.mode) + 1) % order.length];
        cell.mode = next;
        this.drawMirrorGlyph(gfx, next);
        sound.playClick();
        this.recomputeLaser();
      });
    }

    // Cyan diamond crystals with crisp white outline (PDF p.7)
    for (const key of this.forbiddenCoords) {
      const [cStr, rStr] = key.split(":");
      const pos = this.gridToWorld(Number(cStr), Number(rStr));
      const diamond = this.add
        .rectangle(pos.x, pos.y, 44, 44, 0x67e8f9, 1)
        .setStrokeStyle(3, 0xffffff, 1)
        .setAngle(45)
        .setDepth(8);
      void diamond;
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
        width: 78,
        height: 76,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          this.targetGridMap.delete(`${slot.col}:${slot.row}`);
          this.handleTargetBroken(t);
          this.recomputeLaser();
        },
      });
      target.setDepth(9);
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

    // Red outer laser + light pink inner core (PDF p.7)
    const outerColor = this.hittingCrystal ? 0xfacc15 : 0xef4444;
    this.laserGraphics.lineStyle(6, outerColor, 0.92);
    this.laserGraphics.beginPath();
    this.laserGraphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      this.laserGraphics.lineTo(points[i].x, points[i].y);
    }
    this.laserGraphics.strokePath();

    this.laserGraphics.lineStyle(2.5, 0xfbcfe8, 0.96);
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
    const bg = this.add.rectangle(0, 0, 44, 44, 0x603cba, 0.96).setStrokeStyle(2, 0xffffff, 1);
    orb.add(bg);
    orb.setSize(44, 44).setInteractive({ useHandCursor: true });

    renderLucideToPhaserTexture(
      this,
      "ui:wifi",
      { color: "#FFFFFF", strokeWidth: 2.2, size: 22 },
      (key) => {
        if (!orb.active || !this.textures.exists(key)) return;
        orb.add(this.add.image(0, 0, key));
      }
    );

    orb.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.wifiUntil = this.time.now + 5000;
      EventBus.emit("bonus:activated", { id: "wifi", label: "Wi-Fi bonus 5s", durationMs: 5000 });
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
        EventBus.emit("malus:activated", {
          id: "tempete",
          label: "Tempête Mars (3.5s)",
          durationMs: 3500,
        });
        sound.playFail();
      }
    }
  }
}
