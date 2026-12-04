"use client";

import { useEffect, useState } from "react";
import type { Innovation } from "@/types/innovation";
import type { PopupStyle } from "@/game/core/themes";

export interface InnovationPopupProps {
  innovation: Innovation;
  annee: number;
  popupStyle: PopupStyle;
  onContinue: () => void;
}

const DURATION_MS = 10_000;

const POPUP_CLASS_MAP: Record<PopupStyle, string> = {
  "retro-2006":
    "theme-2006 rounded-none border-4 border-slate-300 bg-slate-800 text-emerald-300 shadow-[8px_8px_0_#000]",
  "sms-2007":
    "rounded-3xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-950 to-slate-900 text-emerald-50 shadow-2xl",
  "finance-2008":
    "rounded-md border-2 border-stone-400 bg-stone-900 font-mono text-stone-100 shadow-2xl",
  "voxel-2009":
    "rounded-none border-4 border-lime-500 bg-stone-900 font-mono text-lime-200 shadow-[6px_6px_0_#365314]",
  "polaroid-2010":
    "rounded-sm border-8 border-b-[28px] border-amber-50 bg-stone-900 text-amber-50 shadow-2xl",
  "wave-2011":
    "rounded-3xl border-2 border-fuchsia-400/60 bg-purple-950/95 text-fuchsia-50 shadow-2xl",
  "mars-2012":
    "rounded-xl border-2 border-orange-500/70 bg-stone-950/95 font-mono text-orange-100 shadow-2xl",
  "flat-2013":
    "rounded-xl border-0 bg-teal-900 text-white",
  "ice-2014":
    "theme-2014 rounded-3xl border-2 border-cyan-200/70 bg-sky-950/90 text-sky-50 shadow-2xl backdrop-blur-md",
  "telemetry-2015":
    "rounded-xl border border-orange-400/60 bg-slate-950/95 font-mono text-slate-100 shadow-2xl",
  "gps-2016":
    "rounded-2xl border-2 border-emerald-400/60 bg-emerald-950/95 text-emerald-50 shadow-2xl",
  "loot-2017":
    "rounded-2xl border-2 border-amber-400 bg-purple-950/95 text-amber-50 shadow-2xl",
  "rgpd-2018":
    "rounded-xl border-2 border-blue-400 bg-blue-950/95 text-blue-50 shadow-2xl",
  "space-2019":
    "rounded-2xl border border-orange-500/50 bg-black/95 text-orange-50 shadow-[0_0_30px_rgba(249,115,22,0.3)]",
  "lab-2020":
    "theme-2020 rounded-2xl border-2 border-blue-400/50 bg-slate-900/95 text-slate-100 shadow-2xl",
  "jwst-2021":
    "rounded-2xl border-2 border-yellow-400/70 bg-stone-950/95 text-yellow-50 shadow-2xl",
  "chat-2022":
    "rounded-2xl border border-teal-400/50 bg-gray-900/95 font-mono text-teal-50 shadow-2xl",
  "glass-2023":
    "rounded-3xl border border-white/30 bg-slate-900/75 text-white shadow-2xl backdrop-blur-xl",
  "mission-2024":
    "rounded-xl border-2 border-purple-400/60 bg-slate-950/95 text-slate-100 shadow-2xl",
  "orb-2025":
    "rounded-3xl border border-indigo-400/60 bg-gradient-to-br from-indigo-950 to-slate-950 text-indigo-50 shadow-2xl",
  "whiteglass-2026":
    "rounded-2xl border border-teal-300/60 bg-slate-900/90 text-teal-50 shadow-2xl backdrop-blur-md",
  "holo-2027":
    "theme-2027 rounded-2xl border-2 border-cyan-400 bg-slate-950/95 text-cyan-100 shadow-[0_0_35px_rgba(6,182,212,0.45)]",
  default:
    "rounded-2xl border border-indigo-400/40 bg-slate-900/95 text-slate-100 shadow-2xl",
};

export function InnovationPopup({
  innovation,
  annee,
  popupStyle,
  onContinue,
}: InnovationPopupProps) {
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);

  useEffect(() => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const next = Math.max(0, DURATION_MS - elapsed);
      setRemainingMs(next);
      if (next === 0) {
        window.clearInterval(interval);
        onContinue();
      }
    }, 100);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onContinue]);

  const progressPct = Math.round((remainingMs / DURATION_MS) * 100);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isPositive = innovation.type === "positive";
  const cardThemeClass = POPUP_CLASS_MAP[popupStyle] ?? POPUP_CLASS_MAP.default;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="innovation-popup-title"
    >
      <div className={`w-full max-w-lg p-6 ${cardThemeClass}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-3xl">
              {innovation.icone}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-bold">
                  {annee}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isPositive
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                      : "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40"
                  }`}
                >
                  {isPositive ? "Innovation +" : "Revers de la médaille −"}
                </span>
                {annee === 2027 && (
                  <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-xs font-bold text-fuchsia-300 ring-1 ring-fuchsia-400/40">
                    Innovation imaginée
                  </span>
                )}
              </div>
              <h2 id="innovation-popup-title" className="mt-1.5 text-lg font-extrabold">
                {innovation.nom}
              </h2>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed opacity-95">{innovation.info}</p>

        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs opacity-75">
            <span>Fermeture automatique</span>
            <span>{secondsLeft}s</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-cyan-400 transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onContinue}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            {popupStyle === "retro-2006" ? "OK" : "Continuer"} (Entrée / Espace)
          </button>
        </div>
      </div>
    </div>
  );
}
