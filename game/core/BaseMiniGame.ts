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
    const isBoss =
      this.levelData.annee === 2027 || this.levelData.theme.popupStyle === "holo-2027";
    if (!isBoss) {
      this.cameras.main.setBackgroundColor(this.levelData.theme.bgHex);
      this.renderEraBackdrop();
    } else {
      this.cameras.main.setBackgroundColor("rgba(0,0,0,0)");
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

  protected addSceneHeader(_title: string, subtitle?: string): Phaser.GameObjects.Text | null {
    const { theme } = this.levelData;
    if (!subtitle) return null;

    const isLight = theme.tone === "light";
    return this.add
      .text(480, 14, subtitle, {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: isLight ? "#1E293B" : "#E2E8F0",
        backgroundColor: isLight ? "rgba(255, 255, 255, 0.85)" : "rgba(15, 23, 42, 0.65)",
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5, 0)
      .setDepth(20);
  }

  protected renderEraBackdrop(): void {
    const { width, height } = this.scale;
    const { annee } = this.levelData;
    const g = this.add.graphics().setDepth(-10);

    // 2006 — Arcade CRT black + scanlines overlay handled across full scene
    if (annee === 2006) {
      g.fillStyle(0x070a08, 1);
      g.fillRect(0, 0, width, height);
      const scan = this.add.graphics().setDepth(50);
      scan.lineStyle(1, 0x000000, 0.45);
      for (let y = 0; y <= height; y += 3) {
        scan.lineBetween(0, y, width, y);
      }
      return;
    }

    // 2007 — Aqua Pinstripes + Sky-blue rounded play area (#BFE0FF -> #EAF5FF)
    if (annee === 2007) {
      g.fillStyle(0xf4f6f9, 1);
      g.fillRect(0, 0, width, height);
      g.lineStyle(2, 0xe9edf2, 1);
      for (let y = 0; y <= height; y += 4) {
        g.lineBetween(0, y, width, y);
      }
      g.fillGradientStyle(0xbfe0ff, 0xbfe0ff, 0xeaf5ff, 0xeaf5ff, 1);
      g.fillRoundedRect(26, 20, width - 52, height - 48, 22);
      g.lineStyle(2, 0x93c5fd, 0.85);
      g.strokeRoundedRect(26, 20, width - 52, height - 48, 22);
      return;
    }

    // 2008 — Web 2.0 Diagonal pale-green stripes (#F7FBE9 / #EEF6D6)
    if (annee === 2008) {
      g.fillStyle(0xf7fbe9, 1);
      g.fillRect(0, 0, width, height);
      g.lineStyle(12, 0xeef6d6, 1);
      for (let x = -height; x <= width + height; x += 34) {
        g.lineBetween(x, 0, x + height, height);
      }
      return;
    }

    // 2009 — Voxels sky, blocky sun, blocky cloud, grass & dirt
    if (annee === 2009) {
      g.fillStyle(0x87c8ee, 1);
      g.fillRect(0, 0, width, height);
      // Blocky white cloud
      g.fillStyle(0xffffff, 0.92);
      g.fillRect(105, 58, 72, 26);
      g.fillRect(122, 42, 38, 18);
      // Blocky sun
      g.fillStyle(0xfde68a, 0.45);
      g.fillRect(628, 34, 72, 72);
      g.fillStyle(0xfef08a, 0.95);
      g.fillRect(640, 46, 48, 48);
      // Grass + dirt blocks
      g.fillStyle(0x5fa83a, 1);
      g.fillRect(0, height - 62, width, 16);
      g.fillStyle(0x7a5230, 1);
      g.fillRect(0, height - 46, width, 46);
      g.fillStyle(0x634022, 0.7);
      for (let x = 0; x < width; x += 48) {
        g.fillRect(x, height - 46, 24, 46);
      }
      return;
    }

    // 2010 — Darkroom film viewfinder inside stitched leather
    if (annee === 2010) {
      g.fillStyle(0x140d08, 1);
      g.fillRoundedRect(12, 12, width - 24, height - 24, 14);
      g.lineStyle(2, 0xffd27a, 0.3);
      g.strokeRoundedRect(12, 12, width - 24, height - 24, 14);
      return;
    }

    // 2011 — Cross-hatch dark linen (#1E1B24)
    if (annee === 2011) {
      g.fillStyle(0x1e1b24, 1);
      g.fillRect(0, 0, width, height);
      g.lineStyle(1, 0xffffff, 0.03);
      for (let x = 0; x < width; x += 6) g.lineBetween(x, 0, x, height);
      for (let y = 0; y < height; y += 6) g.lineBetween(0, y, width, y);
      return;
    }

    // 2012 — Mars surface (#C9643A -> #7A2F12) + fine white grid
    if (annee === 2012) {
      g.fillGradientStyle(0xc9643a, 0xc9643a, 0x7a2f12, 0x7a2f12, 1);
      g.fillRect(0, 0, width, height);
      g.lineStyle(1, 0xffffff, 0.16);
      for (let x = 80; x <= 880; x += 100) {
        g.lineBetween(x, 40, x, height - 40);
      }
      for (let y = 40; y <= height - 40; y += 92) {
        g.lineBetween(80, y, 880, y);
      }
      return;
    }

    // 2013 — Ultra clean iOS 7 light (#F7F7F9)
    if (annee === 2013) {
      g.fillStyle(0xf7f7f9, 1);
      g.fillRect(0, 0, width, height);
      return;
    }

    // 2014 — Material Design clean #E8EAF6 surface
    if (annee === 2014) {
      g.fillStyle(0xe8eaf6, 1);
      g.fillRect(0, 0, width, height);
      return;
    }

    // 2015 — Deep navy #1B2A41 + square stars + wavy sea #1F4E79
    if (annee === 2015) {
      g.fillStyle(0x1b2a41, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0xffffff, 0.85);
      const stars = [
        [118, 42], [290, 96], [420, 128], [600, 178], [760, 58], [860, 140],
      ];
      for (const [sx, sy] of stars) g.fillRect(sx, sy, 4, 4);
      g.fillStyle(0x1f4e79, 1);
      g.fillRect(0, height - 74, width, 74);
      g.fillStyle(0x286294, 0.75);
      for (let x = 0; x < width; x += 120) {
        g.fillEllipse(x + 60, height - 74, 140, 18);
      }
      return;
    }

    // 2016 — Vector GPS Day Map (#CFE8C4 parks, #9FD3F0 water, white roads, #FDD835 highway)
    if (annee === 2016) {
      g.fillStyle(0xcfe8c4, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0x9fd3f0, 1);
      g.fillEllipse(width - 60, 20, 320, 180);
      g.fillStyle(0xdcd3c6, 0.85);
      g.fillRoundedRect(320, 120, 125, 105, 8);
      g.fillRoundedRect(305, 305, 225, 115, 8);
      g.fillStyle(0xb6dca8, 0.9);
      g.fillRoundedRect(36, 315, 165, 105, 8);
      // White roads
      g.fillStyle(0xffffff, 1);
      g.fillRect(245, 0, 18, height);
      g.fillRect(0, 255, width, 16);
      // Yellow primary highway curve
      g.lineStyle(11, 0xfdd835, 1);
      g.lineBetween(0, 72, 540, 32);
      return;
    }

    // 2017 — Cartoon island in #1E9BD7 ocean + sandy shore + green grass + purple storm halo
    if (annee === 2017) {
      g.fillStyle(0x1e9bd7, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0xf2d98d, 1);
      g.fillEllipse(width / 2, height / 2 + 8, 760, 440);
      g.fillStyle(0x6cc04a, 1);
      g.fillEllipse(width / 2, height / 2 + 8, 690, 390);
      // Bushes
      g.fillStyle(0x4b8f30, 0.85);
      g.fillCircle(210, 130, 28);
      g.fillCircle(745, 155, 26);
      g.fillCircle(675, 425, 32);
      return;
    }

    // 2018 — EU dark blue #0B1A4A + subtle yellow star ring
    if (annee === 2018) {
      g.fillStyle(0x0b1a4a, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0xffcc00, 0.14);
      for (let i = 0; i < 12; i += 1) {
        const ang = (Math.PI * 2 * i) / 12;
        g.fillCircle(width / 2 + Math.cos(ang) * 90, 185 + Math.sin(ang) * 90, 7);
      }
      return;
    }

    // 2019 — OLED pure black #000000 + tiny white stars
    if (annee === 2019) {
      g.fillStyle(0x000000, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0xffffff, 0.75);
      const stars = [
        [62, 54], [160, 210], [820, 96], [305, 455], [710, 430],
      ];
      for (const [sx, sy] of stars) g.fillCircle(sx, sy, 2);
      return;
    }

    // 2020 — Soft Neomorphic #E4E9F0
    if (annee === 2020) {
      g.fillStyle(0xe4e9f0, 1);
      g.fillRect(0, 0, width, height);
      return;
    }

    // 2021 — Glassmorphism Deep Space #070512 + warm orange & violet nebula halos
    if (annee === 2021) {
      g.fillStyle(0x070512, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0xff6e3c, 0.14);
      g.fillCircle(170, height - 110, 220);
      g.fillStyle(0xff6e3c, 0.1);
      g.fillCircle(170, height - 110, 140);
      g.fillStyle(0x7850ff, 0.16);
      g.fillCircle(width - 150, 130, 220);
      g.fillStyle(0xffffff, 0.85);
      g.fillCircle(148, 86, 3);
      g.fillCircle(720, height - 110, 3);
      g.fillCircle(420, height - 60, 2);
      return;
    }

    // 2022 — Chat IA Dark #202123
    if (annee === 2022) {
      g.fillStyle(0x202123, 1);
      g.fillRect(0, 0, width, height);
      return;
    }

    // 2023 — Blurred beige living room (#B9A991 + soft window + sofa silhouette)
    if (annee === 2023) {
      g.fillStyle(0xb9a991, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0x8e7c64, 1);
      g.fillRect(0, height * 0.65, width, height * 0.35);
      // Soft window frame
      g.fillStyle(0xe5e7eb, 0.72);
      g.fillRoundedRect(540, 48, 290, 220, 12);
      g.lineStyle(10, 0x9ca3af, 0.55);
      g.strokeRoundedRect(540, 48, 290, 220, 12);
      // Sofa silhouette
      g.fillStyle(0x52493f, 0.78);
      g.fillRoundedRect(88, 220, 360, 140, 28);
      return;
    }

    // 2024 — Bento Dusk Gradient (#2A1846 -> #8A3B4A -> #F29A5A) + brown pad ground
    if (annee === 2024) {
      g.fillGradientStyle(0x2a1846, 0x2a1846, 0xf29a5a, 0xf29a5a, 1);
      g.fillRect(0, 0, width, height - 62);
      g.fillStyle(0x4a2e16, 1);
      g.fillRect(0, height - 62, width, 62);
      return;
    }

    // 2025 — Aurora IA (#0D0B1F + turquoise + violet radial halos)
    if (annee === 2025) {
      g.fillStyle(0x0d0b1f, 1);
      g.fillRect(0, 0, width, height);
      g.fillStyle(0x7ef0d4, 0.12);
      g.fillCircle(230, 120, 250);
      g.fillStyle(0x7b5cff, 0.16);
      g.fillCircle(width - 200, 170, 270);
      return;
    }

    // 2026 — Liquid Glass Mint Sky (#DFF3F0 -> #F4F6F5) + Concrete floor (#E6E8E6)
    if (annee === 2026) {
      g.fillGradientStyle(0xdff3f0, 0xdff3f0, 0xf4f6f5, 0xf4f6f5, 1);
      g.fillRect(0, 0, width, height - 64);
      g.fillStyle(0xe6e8e6, 1);
      g.fillRect(0, height - 64, width, 64);
      g.lineStyle(1, 0xd1d5db, 1);
      g.lineBetween(0, height - 64, width, height - 64);
      return;
    }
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
