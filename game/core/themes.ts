"use client";

export type SoundPreset = "retro" | "glossy" | "ice" | "lab" | "holo" | "modern";

export type EraStage = "retro" | "skeuo" | "flat" | "modern" | "spatial" | "future";

export type TargetSkinName =
  | "default"
  | "pixel"
  | "glossy"
  | "voxel"
  | "flat"
  | "ice"
  | "lab"
  | "glass"
  | "holo";

export type PopupStyle =
  | "retro-2006"
  | "sms-2007"
  | "finance-2008"
  | "voxel-2009"
  | "polaroid-2010"
  | "wave-2011"
  | "mars-2012"
  | "flat-2013"
  | "ice-2014"
  | "telemetry-2015"
  | "gps-2016"
  | "loot-2017"
  | "rgpd-2018"
  | "space-2019"
  | "lab-2020"
  | "jwst-2021"
  | "chat-2022"
  | "glass-2023"
  | "mission-2024"
  | "orb-2025"
  | "whiteglass-2026"
  | "holo-2027"
  | "default";

export interface YearTheme {
  annee: number;
  ambiance: string;
  eraIndex: number;
  eraLabel: string;
  eraStage: EraStage;
  tone: "light" | "dark";
  background: string;
  bgHex: number;
  pageBackground: string;
  primary: string;
  primaryHex: number;
  secondary: string;
  secondaryHex: number;
  accent: string;
  accentHex: number;
  fontClass: string;
  fontFamily: string;
  canvasFont: string;
  particles: number[];
  sfx: SoundPreset;
  popupStyle: PopupStyle;
  cssClass: string;
  hudClass: string;
  canvasFrameClass: string;
  introCardClass: string;
  targetSkin: TargetSkinName;
  lifeIcon: string;
  controlsHint: string;
}

const THEMES: Record<number, YearTheme> = {
  2006: {
    annee: 2006,
    ambiance: "Terminal CRT 8-bit, grille phosphore & scanlines",
    eraIndex: 1,
    eraLabel: "Pixel CRT",
    eraStage: "retro",
    tone: "dark",
    background: "#041108",
    bgHex: 0x041108,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #0b2e16 0%, #041108 58%, #020804 100%)",
    primary: "#22c55e",
    primaryHex: 0x22c55e,
    secondary: "#bbf7d0",
    secondaryHex: 0xbbf7d0,
    accent: "#a3e635",
    accentHex: 0xa3e635,
    fontClass: "font-era-pixel",
    fontFamily: "var(--font-press-start), monospace",
    canvasFont: '"Press Start 2P", monospace',
    particles: [0x22c55e, 0xa3e635, 0xfacc15, 0xffffff],
    sfx: "retro",
    popupStyle: "retro-2006",
    cssClass: "font-era-pixel theme-2006",
    hudClass: "era-hud-pixel",
    canvasFrameClass: "era-frame-pixel",
    introCardClass:
      "rounded-none border-2 border-emerald-400/90 bg-[#041108]/95 shadow-[0_0_32px_rgba(34,197,94,0.28)]",
    targetSkin: "pixel",
    lifeIcon: "💚",
    controlsHint: "Souris ou ← → pour la raquette • Clic ou Espace pour lancer la balle.",
  },
  2007: {
    annee: 2007,
    ambiance: "Aqua Glossy tactile, reflets saphir & verre poli",
    eraIndex: 2,
    eraLabel: "Aqua Glossy",
    eraStage: "skeuo",
    tone: "dark",
    background: "#071b2e",
    bgHex: 0x071b2e,
    pageBackground:
      "radial-gradient(circle at 50% -10%, #0e4a73 0%, #071b2e 55%, #030d18 100%)",
    primary: "#38bdf8",
    primaryHex: 0x38bdf8,
    secondary: "#e0f2fe",
    secondaryHex: 0xe0f2fe,
    accent: "#7dd3fc",
    accentHex: 0x7dd3fc,
    fontClass: "font-era-glossy",
    fontFamily: "var(--font-nunito), sans-serif",
    canvasFont: '"Nunito", system-ui, sans-serif',
    particles: [0x38bdf8, 0x7dd3fc, 0xffffff],
    sfx: "glossy",
    popupStyle: "sms-2007",
    cssClass: "font-era-glossy",
    hudClass: "era-hud-glossy",
    canvasFrameClass: "era-frame-glossy",
    introCardClass:
      "rounded-3xl border border-sky-300/45 bg-gradient-to-b from-sky-950/95 via-slate-900/95 to-slate-950/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_24px_60px_rgba(14,165,233,0.3)]",
    targetSkin: "glossy",
    lifeIcon: "📱",
    controlsHint: "Maintenez le clic et glissez pour trancher les cibles ; évitez les bombes !",
  },
  2008: {
    annee: 2008,
    ambiance: "Terminal boursier graphite, acier & ticker or",
    eraIndex: 3,
    eraLabel: "Métal Finance",
    eraStage: "skeuo",
    tone: "dark",
    background: "#111318",
    bgHex: 0x111318,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #27272a 0%, #111318 58%, #07080a 100%)",
    primary: "#22c55e",
    primaryHex: 0x22c55e,
    secondary: "#e4e4e7",
    secondaryHex: 0xe4e4e7,
    accent: "#f59e0b",
    accentHex: 0xf59e0b,
    fontClass: "font-era-terminal",
    fontFamily: "var(--font-ibm-mono), monospace",
    canvasFont: '"IBM Plex Mono", monospace',
    particles: [0x22c55e, 0xfacc15, 0xef4444],
    sfx: "modern",
    popupStyle: "finance-2008",
    cssClass: "font-era-terminal",
    hudClass: "era-hud-metal",
    canvasFrameClass: "era-frame-metal",
    introCardClass:
      "rounded-2xl border border-emerald-400/40 bg-zinc-950/95 shadow-[0_20px_50px_rgba(34,197,94,0.18)]",
    targetSkin: "glossy",
    lifeIcon: "💰",
    controlsHint: "Cliquez-glissez à gauche vers l'arrière et relâchez pour tirer !",
  },
  2009: {
    annee: 2009,
    ambiance: "Voxels cubiques arcade, grille isométrique & néon lime",
    eraIndex: 4,
    eraLabel: "Voxel Arcade",
    eraStage: "retro",
    tone: "dark",
    background: "#0f190c",
    bgHex: 0x0f190c,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #243b18 0%, #0f190c 58%, #060b05 100%)",
    primary: "#84cc16",
    primaryHex: 0x84cc16,
    secondary: "#ecfccb",
    secondaryHex: 0xecfccb,
    accent: "#facc15",
    accentHex: 0xfacc15,
    fontClass: "font-era-crt",
    fontFamily: "var(--font-vt323), monospace",
    canvasFont: '"VT323", monospace',
    particles: [0x84cc16, 0xfacc15, 0x22c55e],
    sfx: "retro",
    popupStyle: "voxel-2009",
    cssClass: "font-era-crt",
    hudClass: "era-hud-voxel",
    canvasFrameClass: "era-frame-voxel",
    introCardClass:
      "rounded-lg border-2 border-lime-400/75 bg-[#0f190c]/95 shadow-[0_0_35px_rgba(132,204,22,0.22)]",
    targetSkin: "voxel",
    lifeIcon: "⛓️",
    controlsHint: "Souris ou ← → pour la grue • Clic ou Espace pour lâcher/rattraper la boule.",
  },
  2010: {
    annee: 2010,
    ambiance: "Chambre noire Polaroid, ambre chaud & optique argentique",
    eraIndex: 5,
    eraLabel: "Optique Ambre",
    eraStage: "skeuo",
    tone: "dark",
    background: "#1f130c",
    bgHex: 0x1f130c,
    pageBackground:
      "radial-gradient(circle at 30% 10%, #4a2c17 0%, #1f130c 58%, #0e0805 100%)",
    primary: "#f59e0b",
    primaryHex: 0xf59e0b,
    secondary: "#fef3c7",
    secondaryHex: 0xfef3c7,
    accent: "#fbbf24",
    accentHex: 0xfbbf24,
    fontClass: "font-era-polaroid",
    fontFamily: "var(--font-kalam), sans-serif",
    canvasFont: '"Kalam", system-ui, sans-serif',
    particles: [0xf59e0b, 0xfef3c7, 0xffffff],
    sfx: "glossy",
    popupStyle: "polaroid-2010",
    cssClass: "font-era-polaroid",
    hudClass: "era-hud-polaroid",
    canvasFrameClass: "era-frame-polaroid",
    introCardClass:
      "rounded-2xl border border-amber-300/45 bg-[#1a100a]/95 shadow-[0_24px_60px_rgba(245,158,11,0.2)]",
    targetSkin: "glossy",
    lifeIcon: "📸",
    controlsHint: "Balayez la scène avec le viseur lumineux et cliquez sur les cibles !",
  },
  2011: {
    annee: 2011,
    ambiance: "Studio synthwave vocal, ondes néon & spectre audio",
    eraIndex: 6,
    eraLabel: "Synthé Vocal",
    eraStage: "skeuo",
    tone: "dark",
    background: "#18092b",
    bgHex: 0x18092b,
    pageBackground:
      "radial-gradient(circle at 75% 15%, #581c87 0%, #18092b 58%, #0b0416 100%)",
    primary: "#e879f9",
    primaryHex: 0xe879f9,
    secondary: "#fae8ff",
    secondaryHex: 0xfae8ff,
    accent: "#f472b6",
    accentHex: 0xf472b6,
    fontClass: "font-era-playful",
    fontFamily: "var(--font-baloo), sans-serif",
    canvasFont: '"Baloo 2", system-ui, sans-serif',
    particles: [0xe879f9, 0xf472b6, 0xffffff],
    sfx: "modern",
    popupStyle: "wave-2011",
    cssClass: "font-era-playful",
    hudClass:
      "rounded-2xl border border-fuchsia-400/45 bg-gradient-to-r from-[#1e0b38]/90 via-[#2a104a]/90 to-[#1e0b38]/90 shadow-[0_0_28px_rgba(232,121,249,0.22)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-fuchsia-400/60 shadow-[0_0_40px_rgba(232,121,249,0.25)]",
    introCardClass:
      "rounded-3xl border border-fuchsia-400/60 bg-[#18092b]/95 shadow-[0_0_45px_rgba(232,121,249,0.28)]",
    targetSkin: "glossy",
    lifeIcon: "🎙️",
    controlsHint: "Maintenez ESPACE (ou le bouton CRIER) pendant 1 s pour envoyer une onde !",
  },
  2012: {
    annee: 2012,
    ambiance: "Canyon martien sombre, optique laser & télémétrie rover",
    eraIndex: 7,
    eraLabel: "Mars Rover",
    eraStage: "skeuo",
    tone: "dark",
    background: "#220b05",
    bgHex: 0x220b05,
    pageBackground:
      "radial-gradient(circle at 50% 10%, #5c1e0b 0%, #220b05 58%, #0f0402 100%)",
    primary: "#fb923c",
    primaryHex: 0xfb923c,
    secondary: "#fed7aa",
    secondaryHex: 0xfed7aa,
    accent: "#4ade80",
    accentHex: 0x4ade80,
    fontClass: "font-era-terminal",
    fontFamily: "var(--font-ibm-mono), monospace",
    canvasFont: '"IBM Plex Mono", monospace',
    particles: [0xfb923c, 0xef4444, 0xfacc15],
    sfx: "modern",
    popupStyle: "mars-2012",
    cssClass: "font-era-terminal",
    hudClass:
      "rounded-xl border border-orange-400/45 bg-[#260e07]/90 shadow-[0_0_24px_rgba(251,146,60,0.2)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-orange-500/65 shadow-[0_0_38px_rgba(251,146,60,0.25)]",
    introCardClass:
      "rounded-2xl border border-orange-400/60 bg-[#220b05]/95 shadow-[0_0_40px_rgba(251,146,60,0.25)]",
    targetSkin: "default",
    lifeIcon: "🔴",
    controlsHint: "Cliquez sur les miroirs (— / \\) pour orienter le laser vers les cibles (évitez 💎).",
  },
  2013: {
    annee: 2013,
    ambiance: "Flat Design géométrique, aplats néon & contraste pur",
    eraIndex: 8,
    eraLabel: "Flat Néon",
    eraStage: "flat",
    tone: "dark",
    background: "#0b1f26",
    bgHex: 0x0b1f26,
    pageBackground:
      "linear-gradient(145deg, #0b1f26 0%, #10323d 50%, #071419 100%)",
    primary: "#2dd4bf",
    primaryHex: 0x2dd4bf,
    secondary: "#ccfbf1",
    secondaryHex: 0xccfbf1,
    accent: "#fb7185",
    accentHex: 0xfb7185,
    fontClass: "font-era-flat",
    fontFamily: "var(--font-poppins), sans-serif",
    canvasFont: '"Poppins", system-ui, sans-serif',
    particles: [0x2dd4bf, 0xfb7185, 0xfacc15],
    sfx: "glossy",
    popupStyle: "flat-2013",
    cssClass: "font-era-flat",
    hudClass: "era-hud-flat",
    canvasFrameClass: "era-frame-flat",
    introCardClass:
      "rounded-xl border-2 border-teal-400/65 bg-[#0b1f26]/95 shadow-[0_0_36px_rgba(45,212,191,0.22)]",
    targetSkin: "flat",
    lifeIcon: "⌚",
    controlsHint: "Maintenez le clic et glissez pour trancher les cibles géométriques !",
  },
  2014: {
    annee: 2014,
    ambiance: "Glacier arctique profond, cristal facetté & aurore cyan",
    eraIndex: 9,
    eraLabel: "Cristal Polaire",
    eraStage: "flat",
    tone: "dark",
    background: "#071c2e",
    bgHex: 0x071c2e,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #0c4a6e 0%, #071c2e 55%, #030e1a 100%)",
    primary: "#38bdf8",
    primaryHex: 0x38bdf8,
    secondary: "#e0f2fe",
    secondaryHex: 0xe0f2fe,
    accent: "#22d3ee",
    accentHex: 0x22d3ee,
    fontClass: "font-era-playful",
    fontFamily: "var(--font-baloo), sans-serif",
    canvasFont: '"Baloo 2", system-ui, sans-serif',
    particles: [0xffffff, 0x38bdf8, 0x22d3ee, 0xbae6fd],
    sfx: "ice",
    popupStyle: "ice-2014",
    cssClass: "font-era-playful theme-2014",
    hudClass: "era-hud-ice",
    canvasFrameClass: "era-frame-ice",
    introCardClass:
      "rounded-3xl border border-sky-300/60 bg-[#071c2e]/95 shadow-[0_0_45px_rgba(56,189,248,0.28)]",
    targetSkin: "ice",
    lifeIcon: "❄️",
    controlsHint: "Cliquez un glaçon puis appuyez sur Espace ou Clic dans la zone verte/jaune.",
  },
  2015: {
    annee: 2015,
    ambiance: "Télémétrie orbitale nocturne, barge autonome & propulsion",
    eraIndex: 10,
    eraLabel: "Orbital HUD",
    eraStage: "flat",
    tone: "dark",
    background: "#051126",
    bgHex: 0x051126,
    pageBackground:
      "linear-gradient(180deg, #030a18 0%, #051126 55%, #0a2547 100%)",
    primary: "#f97316",
    primaryHex: 0xf97316,
    secondary: "#f1f5f9",
    secondaryHex: 0xf1f5f9,
    accent: "#38bdf8",
    accentHex: 0x38bdf8,
    fontClass: "font-era-space",
    fontFamily: "var(--font-space-grotesk), sans-serif",
    canvasFont: '"Space Grotesk", system-ui, sans-serif',
    particles: [0xf97316, 0xfacc15, 0x38bdf8],
    sfx: "modern",
    popupStyle: "telemetry-2015",
    cssClass: "font-era-space",
    hudClass:
      "rounded-xl border border-sky-400/45 bg-[#06142e]/90 shadow-[0_0_24px_rgba(56,189,248,0.2)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-sky-400/55 shadow-[0_0_38px_rgba(249,115,22,0.22)]",
    introCardClass:
      "rounded-2xl border border-orange-400/60 bg-[#051126]/95 shadow-[0_0_42px_rgba(249,115,22,0.25)]",
    targetSkin: "flat",
    lifeIcon: "🚀",
    controlsHint: "↑ / Z / W Poussée • ← → / Q D Rotation • Cassez les cibles puis posez-vous !",
  },
  2016: {
    annee: 2016,
    ambiance: "Radar GPS nocturne, tracés vectoriels émeraude & balises",
    eraIndex: 11,
    eraLabel: "GPS Radar",
    eraStage: "modern",
    tone: "dark",
    background: "#061f1a",
    bgHex: 0x061f1a,
    pageBackground:
      "radial-gradient(circle at 50% 10%, #064e3b 0%, #061f1a 58%, #020e0b 100%)",
    primary: "#34d399",
    primaryHex: 0x34d399,
    secondary: "#d1fae5",
    secondaryHex: 0xd1fae5,
    accent: "#fb7185",
    accentHex: 0xfb7185,
    fontClass: "font-era-flat",
    fontFamily: "var(--font-poppins), sans-serif",
    canvasFont: '"Poppins", system-ui, sans-serif',
    particles: [0x34d399, 0x38bdf8, 0xf43f5e],
    sfx: "modern",
    popupStyle: "gps-2016",
    cssClass: "font-era-flat",
    hudClass:
      "rounded-2xl border border-emerald-400/45 bg-[#06211b]/90 shadow-[0_0_24px_rgba(52,211,153,0.2)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-emerald-400/60 shadow-[0_0_36px_rgba(52,211,153,0.25)]",
    introCardClass:
      "rounded-2xl border border-emerald-400/60 bg-[#061f1a]/95 shadow-[0_0_40px_rgba(52,211,153,0.25)]",
    targetSkin: "flat",
    lifeIcon: "📍",
    controlsHint: "Tirez vers l'arrière à gauche pour lancer un projectile sur les cibles !",
  },
  2017: {
    annee: 2017,
    ambiance: "Arène Battle Royale néon, zone de tempête & butin or",
    eraIndex: 12,
    eraLabel: "Arcade Tempête",
    eraStage: "modern",
    tone: "dark",
    background: "#141033",
    bgHex: 0x141033,
    pageBackground:
      "radial-gradient(circle at 50% 15%, #4c1d95 0%, #141033 58%, #09071a 100%)",
    primary: "#facc15",
    primaryHex: 0xfacc15,
    secondary: "#fef08a",
    secondaryHex: 0xfef08a,
    accent: "#a855f7",
    accentHex: 0xa855f7,
    fontClass: "font-era-arcade",
    fontFamily: "var(--font-bangers), var(--font-poppins), sans-serif",
    canvasFont: '"Poppins", system-ui, sans-serif',
    particles: [0xfacc15, 0xa855f7, 0x4ade80],
    sfx: "modern",
    popupStyle: "loot-2017",
    cssClass: "font-era-arcade",
    hudClass:
      "rounded-2xl border border-amber-400/50 bg-gradient-to-r from-[#141033]/95 via-[#24144a]/95 to-[#141033]/95 shadow-[0_0_28px_rgba(168,85,247,0.3)]",
    canvasFrameClass:
      "rounded-2xl border-2 border-amber-400/65 shadow-[0_0_42px_rgba(168,85,247,0.38)]",
    introCardClass:
      "rounded-2xl border-2 border-amber-400/70 bg-[#141033]/95 shadow-[0_0_45px_rgba(250,204,21,0.22)]",
    targetSkin: "flat",
    lifeIcon: "🛡️",
    controlsHint: "ZQSD / WASD / Flèches pour bouger • Souris + Clic pour tirer • Restez dans le cercle !",
  },
  2018: {
    annee: 2018,
    ambiance: "Cyber-Europe cobalt, constellation dorée & bouclier RGPD",
    eraIndex: 13,
    eraLabel: "Europe RGPD",
    eraStage: "modern",
    tone: "dark",
    background: "#091742",
    bgHex: 0x091742,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #1e3a8a 0%, #091742 58%, #040a21 100%)",
    primary: "#facc15",
    primaryHex: 0xfacc15,
    secondary: "#eff6ff",
    secondaryHex: 0xeff6ff,
    accent: "#60a5fa",
    accentHex: 0x60a5fa,
    fontClass: "font-era-flat",
    fontFamily: "var(--font-poppins), sans-serif",
    canvasFont: '"Poppins", system-ui, sans-serif',
    particles: [0xfacc15, 0x60a5fa, 0xffffff],
    sfx: "retro",
    popupStyle: "rgpd-2018",
    cssClass: "font-era-flat",
    hudClass:
      "rounded-2xl border border-amber-300/45 bg-blue-950/90 shadow-[0_0_26px_rgba(59,130,246,0.3)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-amber-300/60 shadow-[0_0_36px_rgba(250,204,21,0.22)]",
    introCardClass:
      "rounded-2xl border border-amber-300/65 bg-[#091742]/95 shadow-2xl",
    targetSkin: "default",
    lifeIcon: "🇪🇺",
    controlsHint: "← → ou Souris + Espace/Clic pour tirer. Refusez la bannière RGPD !",
  },
  2019: {
    annee: 2019,
    ambiance: "Horizon des événements, puits gravitationnel & anneau de feu",
    eraIndex: 14,
    eraLabel: "Trou Noir",
    eraStage: "modern",
    tone: "dark",
    background: "#04040a",
    bgHex: 0x04040a,
    pageBackground:
      "radial-gradient(circle at 50% 45%, #451506 0%, #090612 45%, #020205 100%)",
    primary: "#fb923c",
    primaryHex: 0xfb923c,
    secondary: "#f8fafc",
    secondaryHex: 0xf8fafc,
    accent: "#facc15",
    accentHex: 0xfacc15,
    fontClass: "font-era-space",
    fontFamily: "var(--font-space-grotesk), sans-serif",
    canvasFont: '"Space Grotesk", system-ui, sans-serif',
    particles: [0xfb923c, 0xfacc15, 0x93c5fd],
    sfx: "holo",
    popupStyle: "space-2019",
    cssClass: "font-era-space",
    hudClass:
      "rounded-2xl border border-orange-400/45 bg-black/85 shadow-[0_0_28px_rgba(251,146,60,0.22)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-orange-500/55 shadow-[0_0_45px_rgba(251,146,60,0.28)]",
    introCardClass:
      "rounded-3xl border border-orange-400/65 bg-[#06050c]/95 shadow-[0_0_48px_rgba(251,146,60,0.28)]",
    targetSkin: "holo",
    lifeIcon: "🕳️",
    controlsHint: "Cliquez-glissez n'importe où pour courber votre astéroïde autour du trou noir !",
  },
  2020: {
    annee: 2020,
    ambiance: "Bio-laboratoire néon sombre, grille médicale & pouls ECG",
    eraIndex: 15,
    eraLabel: "Bio-Lab Néon",
    eraStage: "modern",
    tone: "dark",
    background: "#071726",
    bgHex: 0x071726,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #0d3b5c 0%, #071726 55%, #030a12 100%)",
    primary: "#38bdf8",
    primaryHex: 0x38bdf8,
    secondary: "#e0f2fe",
    secondaryHex: 0xe0f2fe,
    accent: "#10b981",
    accentHex: 0x10b981,
    fontClass: "font-era-flat",
    fontFamily: "var(--font-poppins), sans-serif",
    canvasFont: '"Poppins", system-ui, sans-serif',
    particles: [0x38bdf8, 0x10b981, 0x60a5fa, 0xffffff],
    sfx: "lab",
    popupStyle: "lab-2020",
    cssClass: "font-era-flat theme-2020",
    hudClass: "era-hud-lab",
    canvasFrameClass: "era-frame-lab",
    introCardClass:
      "rounded-2xl border border-cyan-400/55 bg-[#071726]/95 shadow-[0_0_42px_rgba(16,185,129,0.22)]",
    targetSkin: "lab",
    lifeIcon: "🩺",
    controlsHint: "Cliquez sur les cases libres pour poser des tours-vaccins (50 crédits) avant l'hôpital.",
  },
  2021: {
    annee: 2021,
    ambiance: "Miroirs hexagonaux d'or James Webb & spectre infrarouge",
    eraIndex: 16,
    eraLabel: "James Webb Or",
    eraStage: "modern",
    tone: "dark",
    background: "#12060e",
    bgHex: 0x12060e,
    pageBackground:
      "radial-gradient(circle at 60% 10%, #4c0519 0%, #12060e 55%, #070306 100%)",
    primary: "#facc15",
    primaryHex: 0xfacc15,
    secondary: "#fef08a",
    secondaryHex: 0xfef08a,
    accent: "#fb7185",
    accentHex: 0xfb7185,
    fontClass: "font-era-space",
    fontFamily: "var(--font-space-grotesk), sans-serif",
    canvasFont: '"Space Grotesk", system-ui, sans-serif',
    particles: [0xfacc15, 0xfb7185, 0xffffff],
    sfx: "holo",
    popupStyle: "jwst-2021",
    cssClass: "font-era-space",
    hudClass:
      "rounded-2xl border border-amber-400/55 bg-[#1a0912]/90 shadow-[0_0_28px_rgba(250,204,21,0.22)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-amber-400/65 shadow-[0_0_42px_rgba(250,204,21,0.25)]",
    introCardClass:
      "rounded-2xl border border-amber-400/65 bg-[#12060e]/95 shadow-2xl",
    targetSkin: "holo",
    lifeIcon: "🔭",
    controlsHint: "Balayez l'espace profond avec le viseur infrarouge et cliquez sur les astres !",
  },
  2022: {
    annee: 2022,
    ambiance: "Console IA sombre, flux de tokens & syntaxe néon",
    eraIndex: 17,
    eraLabel: "Prompt IA IDE",
    eraStage: "spatial",
    tone: "dark",
    background: "#0a0f18",
    bgHex: 0x0a0f18,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #0f2933 0%, #0a0f18 55%, #04070c 100%)",
    primary: "#14b8a6",
    primaryHex: 0x14b8a6,
    secondary: "#ccfbf1",
    secondaryHex: 0xccfbf1,
    accent: "#2dd4bf",
    accentHex: 0x2dd4bf,
    fontClass: "font-era-code",
    fontFamily: "var(--font-jetbrains-mono), monospace",
    canvasFont: '"JetBrains Mono", monospace',
    particles: [0x14b8a6, 0x2dd4bf, 0xffffff],
    sfx: "modern",
    popupStyle: "chat-2022",
    cssClass: "font-era-code",
    hudClass:
      "rounded-2xl border border-teal-400/45 bg-[#0a0f18]/92 shadow-[0_0_26px_rgba(20,184,166,0.2)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-teal-400/60 shadow-[0_0_36px_rgba(20,184,166,0.24)]",
    introCardClass:
      "rounded-2xl border border-teal-400/65 bg-[#0a0f18]/95 shadow-2xl",
    targetSkin: "glass",
    lifeIcon: "💬",
    controlsHint: "Tapez les mots des bulles (sans accents) • Backspace pour annuler • Évitez le rouge !",
  },
  2023: {
    annee: 2023,
    ambiance: "Glassmorphism spatial sombre, aurore indigo & réalité mixte",
    eraIndex: 18,
    eraLabel: "Spatial Glass",
    eraStage: "spatial",
    tone: "dark",
    background: "#121029",
    bgHex: 0x121029,
    pageBackground:
      "radial-gradient(circle at 20% 15%, #312e81 0%, #121029 52%, #080716 100%)",
    primary: "#a5b4fc",
    primaryHex: 0xa5b4fc,
    secondary: "#f5d0fe",
    secondaryHex: 0xf5d0fe,
    accent: "#38bdf8",
    accentHex: 0x38bdf8,
    fontClass: "font-era-glass",
    fontFamily: "var(--font-outfit), sans-serif",
    canvasFont: '"Outfit", system-ui, sans-serif',
    particles: [0xa5b4fc, 0x38bdf8, 0xf0abfc],
    sfx: "glossy",
    popupStyle: "glass-2023",
    cssClass: "font-era-glass",
    hudClass: "era-hud-glass",
    canvasFrameClass: "era-frame-glass",
    introCardClass:
      "rounded-3xl border border-indigo-300/45 bg-[#121029]/90 backdrop-blur-xl shadow-[0_0_50px_rgba(129,140,248,0.28)]",
    targetSkin: "glass",
    lifeIcon: "🥽",
    controlsHint: "Dessinez le symbole, cliquez sur les boutons ◯ △ ⚡ ∨ □ en bas ou tapez 1–5.",
  },
  2024: {
    annee: 2024,
    ambiance: "Inox spatial crépuscule, tour de capture & flammes cuivre",
    eraIndex: 19,
    eraLabel: "Inox Spatial",
    eraStage: "spatial",
    tone: "dark",
    background: "#180d24",
    bgHex: 0x180d24,
    pageBackground:
      "radial-gradient(circle at 50% 10%, #4c1d3d 0%, #180d24 55%, #090510 100%)",
    primary: "#fb923c",
    primaryHex: 0xfb923c,
    secondary: "#f1f5f9",
    secondaryHex: 0xf1f5f9,
    accent: "#c084fc",
    accentHex: 0xc084fc,
    fontClass: "font-era-space",
    fontFamily: "var(--font-space-grotesk), sans-serif",
    canvasFont: '"Space Grotesk", system-ui, sans-serif',
    particles: [0xfb923c, 0xc084fc, 0xffffff],
    sfx: "modern",
    popupStyle: "mission-2024",
    cssClass: "font-era-space",
    hudClass:
      "rounded-2xl border border-purple-300/40 bg-gradient-to-r from-[#180d24]/92 to-[#2a1438]/92 shadow-[0_0_28px_rgba(192,132,252,0.24)] backdrop-blur-md",
    canvasFrameClass:
      "rounded-2xl border-2 border-orange-300/60 shadow-[0_0_42px_rgba(251,146,60,0.26)]",
    introCardClass:
      "rounded-3xl border border-orange-300/65 bg-[#180d24]/95 shadow-2xl",
    targetSkin: "glass",
    lifeIcon: "🗼",
    controlsHint: "↑ / Z / W Poussée • ← → / Q D Rotation • Cassez les cibles puis posez le booster !",
  },
  2025: {
    annee: 2025,
    ambiance: "Orbe IA vocal ultraviolet, ondes neurales & halo cyan",
    eraIndex: 20,
    eraLabel: "Orbe Neural",
    eraStage: "spatial",
    tone: "dark",
    background: "#0d0a2e",
    bgHex: 0x0d0a2e,
    pageBackground:
      "radial-gradient(circle at 50% 15%, #312e81 0%, #0d0a2e 55%, #050414 100%)",
    primary: "#818cf8",
    primaryHex: 0x818cf8,
    secondary: "#e0e7ff",
    secondaryHex: 0xe0e7ff,
    accent: "#22d3ee",
    accentHex: 0x22d3ee,
    fontClass: "font-era-glass",
    fontFamily: "var(--font-outfit), sans-serif",
    canvasFont: '"Outfit", system-ui, sans-serif',
    particles: [0x818cf8, 0x22d3ee, 0xffffff],
    sfx: "holo",
    popupStyle: "orb-2025",
    cssClass: "font-era-glass",
    hudClass:
      "rounded-2xl border border-indigo-400/50 bg-[#110d3d]/90 backdrop-blur-md shadow-[0_0_32px_rgba(129,140,248,0.28)]",
    canvasFrameClass:
      "rounded-2xl border-2 border-cyan-400/60 shadow-[0_0_45px_rgba(129,140,248,0.32)]",
    introCardClass:
      "rounded-3xl border border-indigo-400/65 bg-[#0d0a2e]/95 shadow-2xl",
    targetSkin: "glass",
    lifeIcon: "✨",
    controlsHint: "Maintenez ESPACE (ou CRIER) pour charger l'onde, ou tapez le mot-clé IA !",
  },
  2026: {
    annee: 2026,
    ambiance: "Architecture verre fumé, néon menthe & physique fluide",
    eraIndex: 21,
    eraLabel: "Verre Menthe",
    eraStage: "future",
    tone: "dark",
    background: "#071b1e",
    bgHex: 0x071b1e,
    pageBackground:
      "radial-gradient(circle at 50% 0%, #115e59 0%, #071b1e 55%, #030d0f 100%)",
    primary: "#2dd4bf",
    primaryHex: 0x2dd4bf,
    secondary: "#ccfbf1",
    secondaryHex: 0xccfbf1,
    accent: "#5eead4",
    accentHex: 0x5eead4,
    fontClass: "font-era-glass",
    fontFamily: "var(--font-outfit), sans-serif",
    canvasFont: '"Outfit", system-ui, sans-serif',
    particles: [0x2dd4bf, 0x5eead4, 0xffffff],
    sfx: "modern",
    popupStyle: "whiteglass-2026",
    cssClass: "font-era-glass",
    hudClass: "era-hud-whiteglass",
    canvasFrameClass: "era-frame-whiteglass",
    introCardClass:
      "rounded-3xl border border-teal-300/60 bg-[#071b1e]/95 backdrop-blur-xl shadow-[0_0_50px_rgba(45,212,191,0.28)]",
    targetSkin: "glass",
    lifeIcon: "🏗️",
    controlsHint: "Souris ou ← → pour la grue • Clic ou Espace pour lâcher/rattraper la boule.",
  },
  2027: {
    annee: 2027,
    ambiance: "Hologrammes quantiques cyan/magenta & destruction du DOM",
    eraIndex: 22,
    eraLabel: "Hologramme 2027",
    eraStage: "future",
    tone: "dark",
    background: "#080416",
    bgHex: 0x080416,
    pageBackground:
      "radial-gradient(circle at 50% 10%, #2e1065 0%, #080416 55%, #02010a 100%)",
    primary: "#22d3ee",
    primaryHex: 0x22d3ee,
    secondary: "#ec4899",
    secondaryHex: 0xec4899,
    accent: "#06b6d4",
    accentHex: 0x06b6d4,
    fontClass: "font-era-holo",
    fontFamily: "var(--font-orbitron), sans-serif",
    canvasFont: '"Orbitron", system-ui, sans-serif',
    particles: [0x06b6d4, 0xec4899, 0xa855f7, 0xffffff],
    sfx: "holo",
    popupStyle: "holo-2027",
    cssClass: "font-era-holo theme-2027",
    hudClass: "era-hud-holo",
    canvasFrameClass: "era-frame-holo",
    introCardClass:
      "rounded-3xl border-2 border-cyan-400/75 bg-[#080416]/95 shadow-[0_0_55px_rgba(34,211,238,0.34)]",
    targetSkin: "holo",
    lifeIcon: "💠",
    controlsHint: "Souris ou ← → + Clic/Espace : brisez le site et les 6 fragments du Cœur de l'IA !",
  },
};

export function getTheme(annee: number, themeLabel?: string): YearTheme {
  return (
    THEMES[annee] ?? {
      ...THEMES[2020],
      annee,
      ambiance: themeLabel ?? `Année ${annee}`,
      popupStyle: "default",
    }
  );
}
