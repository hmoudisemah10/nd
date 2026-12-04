"use client";

import * as Phaser from "phaser";
import type { Innovation } from "@/types/innovation";
import type { DifficultyConfig } from "@/game/core/difficulty";
import type { YearTheme } from "@/game/core/themes";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { sound } from "@/game/core/sound";

export interface SceneInitData {
  annee: number;
  innovations: Innovation[];
  theme: YearTheme;
  difficulty: DifficultyConfig;
  variant: string;
  infiniteLives: boolean;
  demoMode: boolean;
}

export abstract class BaseMiniGame extends Phaser.Scene {
  protected levelData!: SceneInitData;
  protected targets: InnovationTarget[] = [];
  protected livesLeft = 3;
  protected brokenCount = 0;
  protected pendingAllBroken = false;
  protected isPopupOpen = false;
  protected isExternalPaused = false;
  protected remainingSeconds: number | null = null;
  protected timerEvent: Phaser.Time.TimerEvent | null = null;
  private unsubscribers: Array<() => void> = [];

  init(data: SceneInitData): void {
    this.levelData = data;
    this.targets = [];
    this.livesLeft = 3;
    this.brokenCount = 0;
    this.pendingAllBroken = false;
    this.isPopupOpen = false;
    this.isExternalPaused = false;
    this.remainingSeconds = data.difficulty.timerSeconds;
    this.timerEvent = null;
  }

  protected setupCommonLifecycle(): void {
    const isBoss = this.levelData.annee === 2027 || this.levelData.theme.popupStyle === "holo-2027";
    if (!isBoss) {
      this.cameras.main.setBackgroundColor(this.levelData.theme.bgHex);
      this.renderEraBackdrop();
    } else {
      this.cameras.main.setBackgroundColor(this.levelData.theme.bgHex);
    }

    this.unsubscribers.push(
      EventBus.on("game:pause", () => {
        this.isExternalPaused = true;
        if (!this.scene.isPaused()) {
          this.scene.pause();
        }
      }),
      EventBus.on("game:resume", () => {
        this.isExternalPaused = false;
        if (!this.isPopupOpen && !this.pendingAllBroken && this.scene.isPaused()) {
          this.scene.resume();
        }
      }),
      EventBus.on("popup:closed", () => {
        this.isPopupOpen = false;
        if (this.pendingAllBroken) {
          this.pendingAllBroken = false;
          if (this.shouldDelayAllBroken()) {
            if (!this.isExternalPaused) {
              this.scene.resume();
            }
            return;
          }
          EventBus.emit("level:allBroken", {});
          return;
        }
        if (!this.isExternalPaused) {
          this.scene.resume();
        }
      }),
      EventBus.on("game:mute", ({ muted }) => {
        sound.setMuted(muted);
      }),
      EventBus.on("demo:breakNext", () => {
        if (this.isPopupOpen || this.isExternalPaused || this.pendingAllBroken) {
          return;
        }
        const next = this.targets.find((t) => !t.broken && t.active);
        if (next) {
          next.instantBreak();
        } else if (this.brokenCount >= this.levelData.innovations.length) {
          this.onDemoBreakNextWhenAllBroken();
        }
      })
    );

    if (this.remainingSeconds !== null) {
      EventBus.emit("timer:tick", { remaining: this.remainingSeconds });
      this.timerEvent = this.time.addEvent({
        delay: 1000,
        loop: true,
        callback: () => {
          if (this.remainingSeconds === null || this.isPopupOpen || this.isExternalPaused) {
            return;
          }
          this.remainingSeconds = Math.max(0, this.remainingSeconds - 1);
          EventBus.emit("timer:tick", { remaining: this.remainingSeconds });
          if (this.remainingSeconds === 0) {
            this.loseLife();
            if (this.livesLeft > 0 || this.levelData.infiniteLives) {
              this.remainingSeconds = this.levelData.difficulty.timerSeconds;
              EventBus.emit("timer:tick", { remaining: this.remainingSeconds });
            }
          }
        },
      });
    } else {
      EventBus.emit("timer:tick", { remaining: null });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());
  }

  protected shouldDelayAllBroken(): boolean {
    return false;
  }

  protected onDemoBreakNextWhenAllBroken(): void {
    // Optional hook for scenes that require a post-break action (e.g. landing)
  }

  protected registerTarget(target: InnovationTarget): void {
    this.targets.push(target);
  }

  protected handleTargetHit(target: InnovationTarget, remaining: number): void {
    EventBus.emit("score:add", { points: 10 });
    EventBus.emit("target:hit", {
      innovationId: target.innovationId,
      remaining,
    });
  }

  protected handleTargetBroken(target: InnovationTarget): void {
    this.brokenCount += 1;
    EventBus.emit("score:add", { points: 100 });
    if (this.brokenCount >= this.levelData.innovations.length) {
      this.pendingAllBroken = true;
    }
    this.isPopupOpen = true;
    EventBus.emit("target:broken", { innovationId: target.innovationId });
    if (!this.scene.isPaused()) {
      this.scene.pause();
    }
  }

  protected loseLife(): void {
    sound.playLifeLost();
    if (!this.levelData.infiniteLives) {
      this.livesLeft = Math.max(0, this.livesLeft - 1);
    }
    EventBus.emit("life:lost", { livesLeft: this.livesLeft });
    this.cameras.main.flash(180, 239, 68, 68, false);
  }

  protected addSceneHeader(title: string, subtitle?: string): Phaser.GameObjects.Text {
    const { theme } = this.levelData;
    const titleObj = this.add
      .text(20, 12, title, {
        fontFamily: theme.canvasFont,
        fontSize: "13px",
        color: theme.primary,
        fontStyle: "bold",
        backgroundColor: "rgba(2, 6, 23, 0.72)",
        padding: { x: 10, y: 4 },
      })
      .setDepth(20);

    if (subtitle) {
      this.add
        .text(480, 42, subtitle, {
          fontFamily: theme.canvasFont,
          fontSize: "12px",
          color: "#cbd5e1",
          backgroundColor: "rgba(2, 6, 23, 0.66)",
          padding: { x: 10, y: 3 },
        })
        .setOrigin(0.5, 0)
        .setDepth(20);
    }
    return titleObj;
  }

  protected renderEraBackdrop(): void {
    const { width, height } = this.scale;
    const { annee, theme } = this.levelData;
    const g = this.add.graphics().setDepth(-10);

    // Subtle atmospheric radial glow unique to the year palette
    g.fillStyle(theme.primaryHex, 0.08);
    g.fillCircle(width * 0.22, height * 0.24, 240);
    g.fillStyle(theme.accentHex, 0.07);
    g.fillCircle(width * 0.78, height * 0.74, 260);

    if (annee === 2006 || annee === 2009) {
      const step = annee === 2009 ? 36 : 32;
      g.lineStyle(1, theme.primaryHex, 0.14);
      for (let x = 0; x <= width; x += step) {
        g.lineBetween(x, 0, x, height);
      }
      for (let y = 0; y <= height; y += step) {
        g.lineBetween(0, y, width, y);
      }
      if (annee === 2006) {
        g.lineStyle(1, 0x000000, 0.26);
        for (let y = 0; y <= height; y += 6) {
          g.lineBetween(0, y, width, y);
        }
      }
      g.lineStyle(2, theme.accentHex, 0.5);
      g.strokeRect(10, 10, width - 20, height - 20);
      return;
    }

    if (annee === 2007 || annee === 2008 || annee === 2010 || annee === 2011 || annee === 2012) {
      g.fillStyle(0xffffff, 0.045);
      g.fillEllipse(width / 2, 70, width * 0.92, 220);
      if (annee === 2010) {
        // Darkroom amber vignette + sprocket perforations
        g.lineStyle(2, 0xf59e0b, 0.25);
        g.strokeRoundedRect(14, 14, width - 28, height - 28, 12);
        g.fillStyle(0xfbbf24, 0.18);
        for (let x = 36; x < width - 36; x += 48) {
          g.fillRoundedRect(x, 18, 22, 10, 3);
          g.fillRoundedRect(x, height - 28, 22, 10, 3);
        }
      } else if (annee === 2011) {
        g.lineStyle(2, 0xe879f9, 0.18);
        for (let r = 80; r <= 320; r += 55) {
          g.strokeCircle(width / 2, height / 2, r);
        }
      } else if (annee === 2012) {
        g.fillStyle(0x9a3412, 0.24);
        g.fillTriangle(0, height, 260, height - 110, 520, height);
        g.fillTriangle(420, height, 720, height - 135, width, height);
      }
      return;
    }

    if (annee === 2013) {
      g.fillStyle(0x2dd4bf, 0.1);
      g.fillRect(0, 0, 230, 175);
      g.fillStyle(0xfb7185, 0.1);
      g.fillRect(width - 250, height - 180, 250, 180);
      g.fillStyle(0xfacc15, 0.12);
      g.fillTriangle(width - 200, 18, width - 24, 18, width - 24, 180);
      return;
    }

    if (annee === 2014) {
      g.lineStyle(1, 0x38bdf8, 0.15);
      for (let x = 0; x <= width; x += 64) {
        g.lineBetween(x, 0, x, height);
      }
      g.fillStyle(0x0c4a6e, 0.48);
      g.fillTriangle(0, height, 170, height - 115, 340, height);
      g.fillTriangle(260, height, 480, height - 85, 700, height);
      g.fillTriangle(620, height, 810, height - 130, width, height);
      g.lineStyle(2, 0x7dd3fc, 0.35);
      g.lineBetween(0, height - 1, width, height - 1);
      return;
    }

    if (annee === 2016) {
      g.lineStyle(1.5, 0x34d399, 0.18);
      for (let x = 0; x <= width; x += 64) {
        g.lineBetween(x, 0, x, height);
      }
      for (let y = 0; y <= height; y += 64) {
        g.lineBetween(0, y, width, y);
      }
      g.lineStyle(3, 0x38bdf8, 0.25);
      g.strokeRoundedRect(460, 72, 465, 435, 16);
      g.strokeCircle(480, 270, 175);
      return;
    }

    if (annee === 2020) {
      g.lineStyle(1, 0x38bdf8, 0.14);
      for (let x = 0; x <= width; x += 40) {
        g.lineBetween(x, 0, x, height);
      }
      for (let y = 0; y <= height; y += 40) {
        g.lineBetween(0, y, width, y);
      }
      g.lineStyle(2, 0x10b981, 0.35);
      g.beginPath();
      g.moveTo(0, height - 34);
      g.lineTo(280, height - 34);
      g.lineTo(310, height - 70);
      g.lineTo(335, height - 14);
      g.lineTo(360, height - 48);
      g.lineTo(385, height - 34);
      g.lineTo(width, height - 34);
      g.strokePath();
      return;
    }

    if (annee === 2021) {
      // JWST gold honeycomb hints
      g.lineStyle(1.5, 0xfacc15, 0.16);
      const cx = width / 2;
      const cy = height / 2;
      for (let a = 0; a < 6; a += 1) {
        const ang = (Math.PI / 3) * a;
        g.strokeCircle(cx + Math.cos(ang) * 90, cy + Math.sin(ang) * 90, 52);
      }
      g.strokeCircle(cx, cy, 52);
      return;
    }

    if (annee === 2023 || annee === 2025 || annee === 2026) {
      // Luminous dark-glass floating frame & orbital glow rings
      g.fillStyle(0xffffff, 0.04);
      g.fillRoundedRect(24, 52, width - 48, height - 72, 24);
      g.lineStyle(1.5, theme.primaryHex, 0.38);
      g.strokeRoundedRect(24, 52, width - 48, height - 72, 24);
      g.lineStyle(1.5, theme.accentHex, 0.18);
      g.strokeCircle(width / 2, height / 2, 165);
      return;
    }

    // Modern & dark eras (2015, 2017, 2018, 2019, 2022, 2024)
    g.lineStyle(1, theme.primaryHex, 0.13);
    for (let x = 0; x <= width; x += 80) {
      g.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += 80) {
      g.lineBetween(0, y, width, y);
    }
    g.lineStyle(2, theme.accentHex, 0.16);
    g.strokeCircle(width / 2, height / 2, 150);
    g.strokeCircle(width / 2, height / 2, 230);
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    if (this.timerEvent) {
      this.timerEvent.remove(false);
      this.timerEvent = null;
    }
  }
}
