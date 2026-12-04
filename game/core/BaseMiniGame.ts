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
    this.cameras.main.setBackgroundColor(this.levelData.theme.bgHex);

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
          EventBus.emit("level:allBroken", {});
          return;
        }
        if (!this.isExternalPaused && this.scene.isPaused()) {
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
