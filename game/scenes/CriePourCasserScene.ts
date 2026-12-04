"use client";

import * as Phaser from "phaser";
import { BaseMiniGame } from "@/game/core/BaseMiniGame";
import { EventBus } from "@/game/core/EventBus";
import { InnovationTarget } from "@/game/core/InnovationTarget";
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
  private selectionRing!: Phaser.GameObjects.Rectangle;
  private volumeLevel = 0;
  private holdAboveMs = 0;
  private volumeFill!: Phaser.GameObjects.Rectangle;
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
      const orb = this.add.circle(480, 260, 80, 0x6366f1, 0.2).setStrokeStyle(2, 0x38bdf8, 0.6);
      this.tweens.add({ targets: orb, scale: 1.15, duration: 1200, yoyo: true, repeat: -1 });
    }

    this.addSceneHeader(
      `${annee} • ${theme.eraLabel}`,
      "← → ou Clic pour viser • Maintenez ESPACE (ou CRIER) 1 s pour envoyer une onde !"
    );

    this.selectionRing = this.add
      .rectangle(0, 0, 102, 92)
      .setStrokeStyle(3, 0xe879f9, 1)
      .setVisible(false);

    const spacing = Math.min(165, 780 / Math.max(1, innovations.length));
    const startX = 480 - ((innovations.length - 1) * spacing) / 2;
    const maxTimerMs = 19000;

    innovations.forEach((inn, idx) => {
      const x = startX + idx * spacing;
      const y = idx % 2 === 0 ? 175 : 230;
      const target = new InnovationTarget({
        scene: this,
        x,
        y,
        innovation: inn,
        maxHits: difficulty.targetHits,
        theme,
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

      const ring = this.add.graphics();
      this.targetTimers.push({ target, remainingMs: maxTimerMs, maxMs: maxTimerMs, ring });

      target.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (this.isPopupOpen || this.isExternalPaused) return;
        const idxInTargets = this.targets.indexOf(target);
        if (idxInTargets >= 0) {
          this.selectedIdx = idxInTargets;
          this.updateSelectionRing();
        }
      });
    });

    this.selectNextValid();

    // Volume bar
    this.add.text(230, 392, "Jauge d'onde (seuil 65 %) :", { fontSize: "12px", color: "#e2e8f0" });
    this.add.rectangle(480, 422, 500, 26, 0x1e293b).setStrokeStyle(2, 0x94a3b8);
    this.volumeFill = this.add.rectangle(232, 422, 0, 22, 0xe879f9).setOrigin(0, 0.5);
    this.add.rectangle(232 + 500 * 0.65, 422, 3, 32, 0x4ade80);

    // Explicit click button for microphone (Compatibility Rule #4)
    const micBtn = this.add
      .rectangle(270, 484, 210, 40, 0x334155, 0.95)
      .setStrokeStyle(1.5, 0x38bdf8, 0.9)
      .setInteractive({ useHandCursor: true });
    this.micStatusText = this.add
      .text(270, 484, "🎙️ Activer le micro", { fontSize: "13px", color: "#e0f2fe", fontStyle: "bold" })
      .setOrigin(0.5);

    micBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
      void this.enableMicrophone();
    });

    // Fallback hold button
    const shoutBtn = this.add
      .rectangle(640, 484, 260, 40, 0x9333ea, 0.95)
      .setStrokeStyle(2, 0xf0abfc, 0.95)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(640, 484, "🔊 CRIER [Maintenir ESPACE]", { fontSize: "13px", color: "#ffffff", fontStyle: "bold" })
      .setOrigin(0.5);

    shoutBtn.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.isHoldingButton = true;
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.isHoldingButton = false;
    });

    if (isAi2025) {
      this.activeKeyword = KEYWORDS_2025[0];
      this.keywordText = this.add
        .text(480, 344, `Mot-clé IA (x2 dégâts) : tapez "${this.activeKeyword.toUpperCase()}"`, {
          fontSize: "14px",
          color: "#a5f3fc",
          backgroundColor: "rgba(15,23,42,0.8)",
          padding: { x: 10, y: 4 },
        })
        .setOrigin(0.5);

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
          this.keywordText?.setText(`Mot-clé IA (x2 dégâts) : tapez "${this.activeKeyword.toUpperCase()}"`);
        }
      };
      window.addEventListener("keydown", this.keyListener);
    }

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
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      this.micStatusText.setText("🎙️ Micro actif !");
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
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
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
      this.updateSelectionRing();
    } else {
      this.selectionRing.setVisible(false);
    }
  }

  private updateSelectionRing(): void {
    const t = this.targets[this.selectedIdx];
    if (t && !t.broken && t.active) {
      this.selectionRing.setPosition(t.x, t.y).setVisible(true);
      sound.playClick();
    }
  }

  private sendSonicWave(damage: number): void {
    let target = this.targets[this.selectedIdx];
    if (!target || target.broken || !target.active) {
      this.selectNextValid();
      target = this.targets[this.selectedIdx];
    }
    if (!target) return;

    const ring = this.add.circle(480, 422, 18, 0xe879f9, 0.7);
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

    if (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
      for (let step = 1; step <= this.targets.length; step += 1) {
        const candidate = (this.selectedIdx - step + this.targets.length) % this.targets.length;
        if (!this.targets[candidate].broken) {
          this.selectedIdx = candidate;
          this.updateSelectionRing();
          break;
        }
      }
    } else if (this.cursors && Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
      for (let step = 1; step <= this.targets.length; step += 1) {
        const candidate = (this.selectedIdx + step) % this.targets.length;
        if (!this.targets[candidate].broken) {
          this.selectedIdx = candidate;
          this.updateSelectionRing();
          break;
        }
      }
    }

    // Read mic or Space fallback
    let inputLevel = 0;
    if (this.micActive && this.analyser && this.micData) {
      this.analyser.getByteFrequencyData(this.micData);
      let sum = 0;
      for (let i = 0; i < this.micData.length; i += 1) {
        sum += this.micData[i];
      }
      inputLevel = Math.min(1, (sum / this.micData.length) / 75);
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
    this.volumeFill.width = displayLevel * 496;

    if (this.volumeLevel >= 0.65) {
      this.holdAboveMs += delta;
      if (this.holdAboveMs >= 850) {
        this.holdAboveMs = 0;
        this.sendSonicWave(1);
      }
    } else {
      this.holdAboveMs = Math.max(0, this.holdAboveMs - delta * 0.5);
    }

    // Update target individual timers
    for (const entry of this.targetTimers) {
      if (entry.target.broken || !entry.target.active) continue;
      entry.remainingMs -= delta;
      const ratio = Math.max(0, entry.remainingMs / entry.maxMs);
      entry.ring.clear();
      entry.ring.lineStyle(3, ratio < 0.25 ? 0xef4444 : 0x38bdf8, 0.85);
      entry.ring.beginPath();
      entry.ring.arc(entry.target.x, entry.target.y, 50, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      entry.ring.strokePath();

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
        EventBus.emit("malus:activated", { id: "echo", label: "🔊 Écho (jauge brouillée 4s)", durationMs: 4000 });
      } else {
        this.iaBonusUntil = this.time.now + 5000;
        EventBus.emit("bonus:activated", { id: "ia", label: "🤖 IA (+1 dégât onde 5s)", durationMs: 5000 });
      }
    }
  }
}
