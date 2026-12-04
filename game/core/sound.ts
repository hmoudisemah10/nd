"use client";

import type { SoundPreset } from "@/game/core/themes";

class SoundSynth {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.12,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playImpact(preset: SoundPreset = "modern"): void {
    switch (preset) {
      case "retro":
        this.playTone(340, 0.08, "square", 0.09, 180);
        break;
      case "glossy":
        this.playTone(720, 0.09, "sine", 0.1, 440);
        break;
      case "ice":
        this.playTone(1040, 0.1, "triangle", 0.1, 680);
        break;
      case "lab":
        this.playTone(540, 0.08, "sine", 0.09, 360);
        break;
      case "holo":
        this.playTone(640, 0.09, "sawtooth", 0.08, 280);
        break;
      default:
        this.playTone(460, 0.08, "triangle", 0.1, 220);
        break;
    }
  }

  playBreak(preset: SoundPreset = "modern"): void {
    const base =
      preset === "retro"
        ? "square"
        : preset === "holo"
        ? "sawtooth"
        : preset === "glossy" || preset === "lab"
        ? "sine"
        : "triangle";
    const startFreq = preset === "ice" ? 880 : preset === "retro" ? 420 : 560;
    this.playTone(startFreq, 0.12, base, 0.13, 150);
    setTimeout(() => this.playTone(startFreq * 1.4, 0.14, "sine", 0.1, 320), 45);
  }

  playLifeLost(): void {
    this.playTone(260, 0.25, "sawtooth", 0.12, 90);
  }

  playRewind(): void {
    this.playTone(440, 0.12, "triangle", 0.11, 260);
    setTimeout(() => this.playTone(320, 0.14, "triangle", 0.11, 180), 110);
  }

  playSuccess(): void {
    this.playTone(523.25, 0.12, "triangle", 0.12);
    setTimeout(() => this.playTone(659.25, 0.12, "triangle", 0.12), 90);
    setTimeout(() => this.playTone(783.99, 0.22, "triangle", 0.14), 180);
  }

  playFail(): void {
    this.playTone(311, 0.16, "sawtooth", 0.11, 240);
    setTimeout(() => this.playTone(220, 0.28, "sawtooth", 0.11, 130), 140);
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, "triangle", 0.14), idx * 110);
    });
  }

  playClick(): void {
    this.playTone(680, 0.05, "sine", 0.06);
  }
}

export const sound = new SoundSynth();
