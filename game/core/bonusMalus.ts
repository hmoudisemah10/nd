"use client";

export interface BonusMalusDef {
  id: string;
  label: string;
  icon: string;
  kind: "bonus" | "malus";
  description: string;
  durationMs: number;
  years: number[];
}

export const BONUS_MALUS_CATALOG: BonusMalusDef[] = [
  {
    id: "appel-entrant",
    label: "📞 Appel entrant",
    icon: "📞",
    kind: "malus",
    description: "Un faux écran d'appel bloque 2 s.",
    durationMs: 2000,
    years: [2007],
  },
  {
    id: "krach",
    label: "📉 Krach",
    icon: "📉",
    kind: "malus",
    description: "Projectiles/raquette affaiblis 6 s.",
    durationMs: 6000,
    years: [2008],
  },
  {
    id: "4g",
    label: "📶 4G (x2 dégâts)",
    icon: "📶",
    kind: "bonus",
    description: "Double dégât pendant 8 s.",
    durationMs: 8000,
    years: [2009, 2027],
  },
  {
    id: "flash",
    label: "⚡ Flash",
    icon: "⚡",
    kind: "bonus",
    description: "Révèle toutes les cibles cachées 2 s.",
    durationMs: 2000,
    years: [2010],
  },
  {
    id: "echo",
    label: "🔊 Écho",
    icon: "🔊",
    kind: "malus",
    description: "Jauge de volume brouillée 4 s.",
    durationMs: 4000,
    years: [2011],
  },
  {
    id: "wifi",
    label: "📡 Wi-Fi (perçant)",
    icon: "📡",
    kind: "bonus",
    description: "Les tirs traversent un obstacle.",
    durationMs: 6000,
    years: [2012, 2027],
  },
  {
    id: "tempete-sable",
    label: "🌪️ Tempête de sable",
    icon: "🌪️",
    kind: "malus",
    description: "Vision réduite 5 s.",
    durationMs: 5000,
    years: [2012],
  },
  {
    id: "seau-glace",
    label: "🪣 Seau de glace",
    icon: "🪣",
    kind: "bonus",
    description: "Fragilise toutes les cibles (1 coup en moins).",
    durationMs: 4000,
    years: [2014],
  },
  {
    id: "carburant",
    label: "⛽ Carburant",
    icon: "⛽",
    kind: "bonus",
    description: "Réservoir rempli.",
    durationMs: 3000,
    years: [2015, 2024],
  },
  {
    id: "ia",
    label: "🤖 IA (visée auto)",
    icon: "🤖",
    kind: "bonus",
    description: "Visée automatique 5 s.",
    durationMs: 5000,
    years: [2016, 2025, 2027],
  },
  {
    id: "munitions-or",
    label: "🪙 Munitions or",
    icon: "🪙",
    kind: "bonus",
    description: "Double dégât 8 s.",
    durationMs: 8000,
    years: [2017],
  },
  {
    id: "zone",
    label: "🟣 Zone rapide",
    icon: "🟣",
    kind: "malus",
    description: "La zone rétrécit 2x plus vite 5 s.",
    durationMs: 5000,
    years: [2017],
  },
  {
    id: "banniere-cookies",
    label: "🍪 Bannière RGPD",
    icon: "🍪",
    kind: "malus",
    description: "Bannière bloquante à refuser.",
    durationMs: 5000,
    years: [2018],
  },
  {
    id: "5g",
    label: "🚀 5G (tir double)",
    icon: "🚀",
    kind: "bonus",
    description: "Tir double.",
    durationMs: 6000,
    years: [2019],
  },
  {
    id: "confinement",
    label: "🔒 Confinement",
    icon: "🔒",
    kind: "malus",
    description: "Impossible de poser/tirer pendant 5 s.",
    durationMs: 5000,
    years: [2020],
  },
  {
    id: "cloud",
    label: "☁️ Cloud",
    icon: "☁️",
    kind: "bonus",
    description: "Ressource gratuite / raquette plus large.",
    durationMs: 8000,
    years: [2020, 2027],
  },
  {
    id: "infrarouge",
    label: "🔴 Infrarouge",
    icon: "🔴",
    kind: "bonus",
    description: "Voir toutes les cibles 3 s.",
    durationMs: 3000,
    years: [2021],
  },
  {
    id: "hallucination",
    label: "🌀 Hallucination",
    icon: "🌀",
    kind: "malus",
    description: "Fausses cibles/mots qui font perdre du temps.",
    durationMs: 5000,
    years: [2022],
  },
  {
    id: "bug-glitch",
    label: "👾 Bug Glitch",
    icon: "👾",
    kind: "malus",
    description: "Commandes inversées 4 s.",
    durationMs: 4000,
    years: [2026, 2027],
  },
];

export function getEffectsForYear(annee: number): BonusMalusDef[] {
  if (annee === 2006 || annee === 2013 || annee === 2023) {
    return [];
  }
  return BONUS_MALUS_CATALOG.filter((item) => item.years.includes(annee));
}
