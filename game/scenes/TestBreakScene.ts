"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { InnovationTarget, type TargetSkin } from "@/game/core/InnovationTarget";

interface MovingTargetEntry {
  target: InnovationTarget;
  vx: number;
  vy: number;
}

export class TestBreakScene extends BaseMiniGame {
  private movingTargets: MovingTargetEntry[] = [];

  constructor() {
    super({ key: "TestBreakScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.movingTargets = [];

    const { annee, innovations, theme, difficulty } = this.levelData;
    const width = 960;
    const height = 540;

    // Subtle themed grid backdrop
    const grid = this.add.graphics();
    grid.lineStyle(1, theme.primaryHex, 0.12);
    for (let x = 0; x <= width; x += 48) {
      grid.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += 48) {
      grid.lineBetween(0, y, width, y);
    }

    this.add
      .text(width / 2, 34, `${annee} • ${theme.ambiance}`, {
        fontSize: "20px",
        color: theme.primary,
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        62,
        `Cliquez sur chaque cible-innovation (${difficulty.targetHits} coups chacune) • Touche N en démo`,
        {
          fontSize: "13px",
          color: "#cbd5e1",
        }
      )
      .setOrigin(0.5);

    const skinVariant: TargetSkin =
      annee === 2006
        ? "pixel"
        : annee === 2014
        ? "ice"
        : annee === 2020
        ? "lab"
        : annee === 2027
        ? "holo"
        : "default";

    const total = innovations.length;
    const cols = Math.min(4, total);
    const rows = Math.ceil(total / cols);
    const startY = rows === 1 ? 250 : 185;
    const rowSpacing = 135;

    innovations.forEach((innovation, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const itemsInRow = row === rows - 1 ? total - row * cols : cols;
      const spacingX = Math.min(200, 760 / Math.max(1, itemsInRow));
      const startX = width / 2 - ((itemsInRow - 1) * spacingX) / 2;
      const x = startX + col * spacingX;
      const y = startY + row * rowSpacing;

      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation,
        maxHits: difficulty.targetHits,
        theme,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => this.handleTargetBroken(t),
      }).skin(skinVariant);

      const label = this.add
        .text(0, 52, innovation.nom, {
          fontSize: "11px",
          color: "#e2e8f0",
          backgroundColor: "rgba(15, 23, 42, 0.75)",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      target.add(label);

      target.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (!this.isPopupOpen && !this.isExternalPaused) {
          target.takeHit(1);
        }
      });

      this.registerTarget(target);

      if (difficulty.targetsMove) {
        const angle = (index * 1.15) % (Math.PI * 2);
        const speed = difficulty.targetMoveSpeed * 0.55;
        this.movingTargets.push({
          target,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
        });
      }
    });

    // Hazard button to test losing a life cleanly in Phase 1
    const hazardBg = this.add
      .rectangle(width - 140, height - 38, 230, 38, 0x7f1d1d, 0.85)
      .setStrokeStyle(1.5, 0xf87171, 0.9)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(width - 140, height - 38, "⚠️ Zone piège (−1 vie)", {
        fontSize: "13px",
        color: "#fecaca",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    hazardBg.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (!this.isPopupOpen && !this.isExternalPaused) {
        this.loseLife();
      }
    });
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused || this.movingTargets.length === 0) {
      return;
    }
    const dt = delta / 1000;
    for (const entry of this.movingTargets) {
      const { target } = entry;
      if (target.broken || !target.active) continue;

      target.x += entry.vx * dt;
      target.y += entry.vy * dt;

      if (target.x < 75 || target.x > 885) {
        entry.vx *= -1;
        target.x = Phaser.Math.Clamp(target.x, 75, 885);
      }
      if (target.y < 120 || target.y > 430) {
        entry.vy *= -1;
        target.y = Phaser.Math.Clamp(target.y, 120, 430);
      }
    }
  }
}
