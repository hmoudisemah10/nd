"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
import { renderLucideToPhaserTexture } from "@/game/core/icons";
import { sound } from "@/game/core/sound";

interface TargetTimer {
  target: InnovationTarget;
  remainingMs: number;
  maxMs: number;
  ring: Phaser.GameObjects.Graphics;
}

const KEYWORDS_2025 = ["robot", "quantique", "ia", "futur", "raison", "ethique"];

export class CriePourCasserScene extends BaseMiniGame {
  private targetTimers: TargetTimer[] = [];
  private selectedIdx = 0;
  private volumeLevel = 0;
  private holdAboveMs = 0;
  private volumeFill?: Phaser.GameObjects.Rectangle;
  private waveGraphics?: Phaser.GameObjects.Graphics;
  private wavePhase = 0;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private isHoldingButton = false;

  private micActive = false;
  private micStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micData?: Uint8Array<ArrayBuffer>;
  private micStatusText!: Phaser.GameObjects.Text;

  private echoUntil = 0;
  private iaBonusUntil = 0;
  private activeKeyword = "";
  private keywordBuffer = "";
  private keywordText?: Phaser.GameObjects.Text;
  private keyListener?: (e: KeyboardEvent) => void;
  private effectElapsed = 0;

  constructor() {
    super({ key: "CriePourCasserScene" });
  }

  create(): void {
    this.setupCommonLifecycle();
    this.targetTimers = [];
    this.selectedIdx = 0;
    this.volumeLevel = 0;
    this.holdAboveMs = 0;
    this.isHoldingButton = false;
    this.micActive = false;
    this.echoUntil = 0;
    this.iaBonusUntil = 0;
    this.keywordBuffer = "";
    this.effectElapsed = 0;

    const { annee, innovations, theme, difficulty } = this.levelData;
    const isAi2025 = annee === 2025;

    if (isAi2025) {
      // Aurora glowing violet/white concentric AI orb (PDF p.20)
      this.add.circle(480, 240, 128, 0x7b5cff, 0.14);
      this.add.circle(480, 240, 102, 0xc7b8ff, 0.22);
      const orb = this.add.circle(480, 240, 76, 0x8b6dff, 0.92);
      this.add.circle(464, 218, 28, 0xffffff, 0.38);
      this.tweens.add({ targets: orb, scale: 1.08, duration: 1300, yoyo: true, repeat: -1 });
    } else {
      // 2011 Sine wave + glowing purple mic orb at center-bottom (PDF p.6)
      this.waveGraphics = this.add.graphics().setDepth(4);
      this.add.circle(480, 444, 52, 0x7b3fe4, 0.24);
      this.add.circle(480, 444, 40, 0x7b3fe4, 0.95).setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.POINTER_DOWN, () => {
          this.isHoldingButton = true;
        });
      renderLucideToPhaserTexture(
        this,
        "ui:mic",
        { color: "#FFFFFF", strokeWidth: 2, size: 28 },
        (key) => {
          if (!this.sys || !this.textures.exists(key)) return;
          this.add.image(480, 444, key).setDepth(6);
        }
      );
    }

    const maxTimerMs = 19000;

    innovations.forEach((inn, idx) => {
      let x = 480;
      let y = 160;
      if (isAi2025) {
        // Pills placed around the central AI orb (PDF p.20)
        const slots = [
          [185, 130],
          [775, 130],
          [185, 345],
          [775, 345],
          [480, 62],
        ];
        [x, y] = slots[idx % slots.length];
      } else {
        // 2011 Speech bubbles in 2 clean rows (PDF p.6)
        const row = idx < 3 ? 0 : 1;
        const col = idx < 3 ? idx : idx - 3;
        x = row === 0 ? 185 + col * 295 : 295 + col * 365;
        y = row === 0 ? 115 : 230;
      }

      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
        width: isAi2025 ? 195 : 210,
        height: isAi2025 ? 56 : 74,
        onHit: (t, rem) => this.handleTargetHit(t, rem),
        onBreak: (t) => {
          const entry = this.targetTimers.find((e) => e.target === t);
          entry?.ring.destroy();
          this.targetTimers = this.targetTimers.filter((e) => e.target !== t);
          this.handleTargetBroken(t);
          this.selectNextValid();
        },
      });
      this.registerTarget(target);

      const ring = this.add.graphics().setDepth(8);
      this.targetTimers.push({ target, remainingMs: maxTimerMs, maxMs: maxTimerMs, ring });

      target.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        const idxInTargets = this.targets.indexOf(target);
        if (idxInTargets >= 0) {
          this.selectedIdx = idxInTargets;
          this.updateSelectionHighlight();
        }
      });
    });

    this.selectNextValid();

    if (!isAi2025) {
      // 2011 Bottom-left threshold gauge + prompt (PDF p.6)
      this.add.text(56, 404, "Volume — tiens 1 seconde au-dessus du seuil", {
        fontFamily: theme.canvasFont,
        fontSize: "12px",
        color: "#CBD5E1",
      });
      this.add.rectangle(206, 434, 300, 14, 0x312c3c).setStrokeStyle(1, 0x4a4258);
      this.volumeFill = this.add.rectangle(58, 434, 0, 10, 0xb88cff).setOrigin(0, 0.5);
      this.add.rectangle(58 + 300 * 0.65, 434, 2, 22, 0xffffff);
      this.add.text(56, 452, "Pas de micro ? Maintiens Espace", {
        fontFamily: theme.canvasFont,
        fontSize: "11px",
        color: "#94A3B8",
      });

      const micBtn = this.add
        .rectangle(745, 444, 210, 38, 0x2e2938, 0.95)
        .setStrokeStyle(1.5, 0xb88cff, 0.85)
        .setInteractive({ useHandCursor: true });
      this.micStatusText = this.add
        .text(745, 444, "Activer le micro", {
          fontFamily: theme.canvasFont,
          fontSize: "13px",
          color: "#F8FAFC",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      micBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
        void this.enableMicrophone();
      });
    } else {
      // 2025 White pill keyword + equalizer waveform bars + mic pill (PDF p.20)
      this.activeKeyword = KEYWORDS_2025[0];
      this.keywordText = this.add
        .text(480, 412, `Dis : « ${this.activeKeyword} »`, {
          fontFamily: theme.canvasFont,
          fontSize: "15px",
          color: "#0D0B1F",
          backgroundColor: "#FFFFFF",
          padding: { x: 20, y: 8 },
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(10);

      this.waveGraphics = this.add.graphics().setDepth(10);

      const micBtn = this.add
        .rectangle(790, 488, 210, 36, 0x1b173a, 0.9)
        .setStrokeStyle(1.5, 0x7ef0d4, 0.85)
        .setInteractive({ useHandCursor: true });
      this.micStatusText = this.add
        .text(790, 488, "Activer micro / Espace", {
          fontFamily: theme.canvasFont,
          fontSize: "12px",
          color: "#7EF0D4",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      micBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
        void this.enableMicrophone();
      });

      this.keyListener = (e: KeyboardEvent) => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        if (e.key.length !== 1 || e.key === " ") return;
        const ch = e.key.toLowerCase();
        if (!/[a-z]/.test(ch)) return;
        this.keywordBuffer = (this.keywordBuffer + ch).slice(-12);
        if (this.keywordBuffer.endsWith(this.activeKeyword)) {
          this.keywordBuffer = "";
          this.sendSonicWave(2);
          this.activeKeyword = KEYWORDS_2025[Phaser.Math.Between(0, KEYWORDS_2025.length - 1)];
          this.keywordText?.setText(`Dis : « ${this.activeKeyword} »`);
        }
      };
      window.addEventListener("keydown", this.keyListener);
    }

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.isHoldingButton = false;
    });

    this.spaceKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.cursors = this.input.keyboard?.createCursorKeys();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupAudio());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupAudio());
  }

  private async enableMicrophone(): Promise<void> {
    if (this.micActive || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.micStatusText.setText("Micro indisponible (Espace OK)");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      this.micStream = stream;
      this.audioCtx = ctx;
      this.analyser = analyser;
      this.micData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      this.micActive = true;
      this.micStatusText.setText("Micro actif !");
    } catch {
      this.micStatusText.setText("Micro refusé (Utilisez Espace)");
    }
  }

  private cleanupAudio(): void {
    if (this.keyListener) {
      window.removeEventListener("keydown", this.keyListener);
      this.keyListener = undefined;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) track.stop();
      this.micStream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }

  private selectNextValid(): void {
    const idx = this.targets.findIndex((t) => !t.broken && t.active);
    if (idx >= 0) {
      this.selectedIdx = idx;
      this.updateSelectionHighlight();
    }
  }

  private updateSelectionHighlight(): void {
    this.targets.forEach((t, i) => {
      if (t.active && !t.broken) {
        t.setTargetSelected(i === this.selectedIdx);
      }
    });
    sound.playClick();
  }

  private sendSonicWave(damage: number): void {
    let target = this.targets[this.selectedIdx];
    if (!target || target.broken || !target.active) {
      this.selectNextValid();
      target = this.targets[this.selectedIdx];
    }
    if (!target) return;

    const ring = this.add.circle(480, 422, 18, 0xb88cff, 0.7);
    this.tweens.add({
      targets: ring,
      x: target.x,
      y: target.y,
      scale: 2.2,
      alpha: 0,
      duration: 280,
      onComplete: () => ring.destroy(),
    });

    const finalDmg = this.time.now < this.iaBonusUntil ? damage + 1 : damage;
    target.takeHit(finalDmg);
  }

  update(_time: number, delta: number): void {
    if (this.isPopupOpen || this.isExternalPaused) return;
    const dt = delta / 1000;
    const isAi2025 = this.levelData.annee === 2025;
    this.wavePhase += dt * 4;

    if (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
      for (let step = 1; step <= this.targets.length; step += 1) {
        const candidate = (this.selectedIdx - step + this.targets.length) % this.targets.length;
        if (!this.targets[candidate].broken) {
          this.selectedIdx = candidate;
          this.updateSelectionHighlight();
          break;
        }
      }
    } else if (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
      for (let step = 1; step <= this.targets.length; step += 1) {
        const candidate = (this.selectedIdx + step) % this.targets.length;
        if (!this.targets[candidate].broken) {
          this.selectedIdx = candidate;
          this.updateSelectionHighlight();
          break;
        }
      }
    }

    let inputLevel = 0;
    if (this.micActive && this.analyser && this.micData) {
      this.analyser.getByteFrequencyData(this.micData);
      let sum = 0;
      for (let i = 0; i < this.micData.length; i += 1) sum += this.micData[i];
      inputLevel = Math.min(1, sum / this.micData.length / 75);
    }

    if (this.spaceKey?.isDown || this.isHoldingButton) {
      this.volumeLevel = Math.min(1, this.volumeLevel + 1.5 * dt);
    } else if (inputLevel > 0.1) {
      this.volumeLevel = inputLevel;
    } else {
      this.volumeLevel = Math.max(0, this.volumeLevel - 1.2 * dt);
    }

    const displayLevel =
      this.time.now < this.echoUntil
        ? Phaser.Math.Clamp(this.volumeLevel + (Math.random() - 0.5) * 0.35, 0, 1)
        : this.volumeLevel;

    if (this.volumeFill) {
      this.volumeFill.width = displayLevel * 296;
    }

    if (this.waveGraphics) {
      this.waveGraphics.clear();
      if (!isAi2025) {
        // Draw purple double sine waves above mic orb (PDF p.6)
        this.waveGraphics.lineStyle(3, 0xb88cff, 0.85);
        this.waveGraphics.beginPath();
        for (let x = 280; x <= 680; x += 12) {
          const amp = 14 + displayLevel * 18;
          const y = 342 + Math.sin(x * 0.04 + this.wavePhase) * amp;
          if (x === 280) this.waveGraphics.moveTo(x, y);
          else this.waveGraphics.lineTo(x, y);
        }
        this.waveGraphics.strokePath();
      } else {
        // Draw vertical equalizer bars below keyword pill (PDF p.20)
        const bars = 7;
        for (let b = 0; b < bars; b += 1) {
          const h = 10 + Math.abs(Math.sin(this.wavePhase + b * 0.7)) * (14 + displayLevel * 22);
          this.waveGraphics.fillStyle(0xc7b8ff, 0.9);
          this.waveGraphics.fillRoundedRect(450 + b * 10, 462 - h / 2, 5, h, 2.5);
        }
      }
    }

    if (this.volumeLevel >= 0.65) {
      this.holdAboveMs += delta;
      if (this.holdAboveMs >= 850) {
        this.holdAboveMs = 0;
        this.sendSonicWave(1);
      }
    } else {
      this.holdAboveMs = Math.max(0, this.holdAboveMs - delta * 0.5);
    }

    for (const entry of this.targetTimers) {
      if (entry.target.broken || !entry.target.active) continue;
      entry.remainingMs -= delta;
      const ratio = Math.max(0, entry.remainingMs / entry.maxMs);
      entry.ring.clear();
      if (isAi2025) {
        // Circular timer ring on right side of Aurora pill (PDF p.20)
        const rx = entry.target.x + 68;
        const ry = entry.target.y;
        entry.ring.lineStyle(3, ratio < 0.25 ? 0xfda4af : 0x7ef0d4, 0.9);
        entry.ring.beginPath();
        entry.ring.arc(rx, ry, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        entry.ring.strokePath();
      }
      if (entry.remainingMs <= 0) {
        entry.remainingMs = entry.maxMs;
        this.loseLife();
      }
    }

    this.effectElapsed += delta;
    if (this.effectElapsed >= 11500) {
      this.effectElapsed = 0;
      if (this.levelData.annee === 2011) {
        this.echoUntil = this.time.now + 4000;
        EventBus.emit("malus:activated", {
          id: "echo",
          label: "Écho (jauge brouillée 4s)",
          durationMs: 4000,
        });
      } else {
        this.iaBonusUntil = this.time.now + 5000;
        EventBus.emit("bonus:activated", {
          id: "ia",
          label: "IA : +1 dégât onde",
          durationMs: 5000,
        });
      }
    }
  }
}
