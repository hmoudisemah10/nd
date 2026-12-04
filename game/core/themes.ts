"use client";

export type SoundPreset = "retro" | "glossy" | "ice" | "lab" | "holo" | "modern";
export type PopupStyle = "retro-2006" | "ice-2014" | "lab-2020" | "holo-2027" | "default";

export interface YearTheme {
  annee: number;
  ambiance: string;
  background: string;
  bgHex: number;
  primary: string;
  primaryHex: number;
  secondary: string;
  secondaryHex: number;
  accent: string;
  accentHex: number;
  fontClass: string;
  fontFamily: string;
  particles: number[];
  sfx: SoundPreset;
  popupStyle: PopupStyle;
  cssClass: string;
  lifeIcon: string;
  controlsHint: string;
}

const THEMES: Record<number, YearTheme> = {
  2006: {
    annee: 2006,
    ambiance: "Pixel art, scanlines légères",
    background: "#071409",
    bgHex: 0x071409,
    primary: "#22c55e",
    primaryHex: 0x22c55e,
    secondary: "#14532d",
    secondaryHex: 0x14532d,
    accent: "#a3e635",
    accentHex: 0xa3e635,
    fontClass: "theme-2006",
    fontFamily: "var(--font-press-start), monospace",
    particles: [0x22c55e, 0xa3e635, 0xfacc15, 0xffffff],
    sfx: "retro",
    popupStyle: "retro-2006",
    cssClass: "theme-2006",
    lifeIcon: "💚",
    controlsHint: "Souris ou ← → pour la raquette • Clic ou Espace pour lancer la balle.",
  },
  2014: {
    annee: 2014,
    ambiance: "Glace, givre, flocons",
    background: "#082032",
    bgHex: 0x082032,
    primary: "#38bdf8",
    primaryHex: 0x38bdf8,
    secondary: "#e0f2fe",
    secondaryHex: 0xe0f2fe,
    accent: "#22d3ee",
    accentHex: 0x22d3ee,
    fontClass: "theme-2014",
    fontFamily: "var(--font-baloo), sans-serif",
    particles: [0xe0f2fe, 0x38bdf8, 0x22d3ee, 0xffffff],
    sfx: "ice",
    popupStyle: "ice-2014",
    cssClass: "theme-2014",
    lifeIcon: "❄️",
    controlsHint: "Cliquez un glaçon puis appuyez sur Espace ou Clic dans la zone verte/jaune.",
  },
  2020: {
    annee: 2020,
    ambiance: "Labo clinique",
    background: "#0b1b2b",
    bgHex: 0x0b1b2b,
    primary: "#3b82f6",
    primaryHex: 0x3b82f6,
    secondary: "#dbeafe",
    secondaryHex: 0xdbeafe,
    accent: "#10b981",
    accentHex: 0x10b981,
    fontClass: "theme-2020",
    fontFamily: "var(--font-poppins), sans-serif",
    particles: [0x3b82f6, 0x10b981, 0x93c5fd, 0xffffff],
    sfx: "lab",
    popupStyle: "lab-2020",
    cssClass: "theme-2020",
    lifeIcon: "🩺",
    controlsHint: "Cliquez sur les cases libres pour poser des tours-vaccins (50 crédits) avant l'hôpital.",
  },
  2027: {
    annee: 2027,
    ambiance: "Hologrammes, glitch, scanlines",
    background: "#090418",
    bgHex: 0x090418,
    primary: "#06b6d4",
    primaryHex: 0x06b6d4,
    secondary: "#ec4899",
    secondaryHex: 0xec4899,
    accent: "#22d3ee",
    accentHex: 0x22d3ee,
    fontClass: "theme-2027",
    fontFamily: "var(--font-orbitron), sans-serif",
    particles: [0x06b6d4, 0xec4899, 0xa855f7, 0xffffff],
    sfx: "holo",
    popupStyle: "holo-2027",
    cssClass: "theme-2027",
    lifeIcon: "💠",
    controlsHint: "Souris ou ← → + Espace : détruisez les briques du site et les 6 fragments du Cœur de l'IA !",
  },
};

const PALETTE_PRESETS: Array<{
  bgHex: number;
  background: string;
  primary: string;
  primaryHex: number;
  accent: string;
  accentHex: number;
  sfx: SoundPreset;
  lifeIcon: string;
}> = [
  { bgHex: 0x0f172a, background: "#0f172a", primary: "#38bdf8", primaryHex: 0x38bdf8, accent: "#818cf8", accentHex: 0x818cf8, sfx: "glossy", lifeIcon: "❤️" },
  { bgHex: 0x1a1412, background: "#1a1412", primary: "#f59e0b", primaryHex: 0xf59e0b, accent: "#10b981", accentHex: 0x10b981, sfx: "modern", lifeIcon: "💰" },
  { bgHex: 0x1c1026, background: "#1c1026", primary: "#e879f9", primaryHex: 0xe879f9, accent: "#38bdf8", accentHex: 0x38bdf8, sfx: "modern", lifeIcon: "⚡" },
  { bgHex: 0x22100d, background: "#22100d", primary: "#fb7185", primaryHex: 0xfb7185, accent: "#facc15", accentHex: 0xfacc15, sfx: "retro", lifeIcon: "🔥" },
  { bgHex: 0x0b1d26, background: "#0b1d26", primary: "#2dd4bf", primaryHex: 0x2dd4bf, accent: "#60a5fa", accentHex: 0x60a5fa, sfx: "modern", lifeIcon: "💎" },
];

export function getTheme(annee: number, themeLabel?: string): YearTheme {
  if (THEMES[annee]) {
    return THEMES[annee];
  }
  const preset = PALETTE_PRESETS[(annee - 2006) % PALETTE_PRESETS.length];
  return {
    annee,
    ambiance: themeLabel ?? `Année ${annee}`,
    background: preset.background,
    bgHex: preset.bgHex,
    primary: preset.primary,
    primaryHex: preset.primaryHex,
    secondary: "#cbd5e1",
    secondaryHex: 0xcbd5e1,
    accent: preset.accent,
    accentHex: preset.accentHex,
    fontClass: "theme-2020",
    fontFamily: "var(--font-inter), sans-serif",
    particles: [preset.primaryHex, preset.accentHex, 0xffffff],
    sfx: preset.sfx,
    popupStyle: "default",
    cssClass: "",
    lifeIcon: preset.lifeIcon,
    controlsHint: "Cliquez sur les cibles-innovations pour les casser avant de perdre vos vies.",
  };
}
