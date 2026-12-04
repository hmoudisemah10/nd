"use client";

export interface DifficultyConfig {
  annee: number;
  t: number;
  targetHits: number;
  speedMultiplier: number;
  targetsMove: boolean;
  targetMoveSpeed: number;
  timerSeconds: number | null;
  secondaryCount: number;
  malusProbPer10s: number;
}

export function getDifficulty(annee: number): DifficultyConfig {
  const clamped = Math.min(2027, Math.max(2006, annee));
  const t = (clamped - 2006) / 21;

  return {
    annee: clamped,
    t,
    targetHits: 3 + Math.round(t * 5),
    speedMultiplier: Number((1 + t * 0.8).toFixed(2)),
    targetsMove: clamped >= 2013,
    targetMoveSpeed: clamped >= 2013 ? Math.round(40 + t * 120) : 0,
    timerSeconds: clamped >= 2015 ? 120 - Math.round((clamped - 2015) * 3.5) : null,
    secondaryCount: 2 + Math.round(t * 8),
    malusProbPer10s: Number((0.1 + t * 0.4).toFixed(2)),
  };
}
