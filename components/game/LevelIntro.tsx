"use client";

import { useEffect } from "react";
import type { YearData } from "@/types/innovation";
import type { YearTheme } from "@/game/core/themes";

export interface LevelIntroProps {
  yearData: YearData;
  theme: YearTheme;
  onStart: () => void;
}

export function LevelIntro({ yearData, theme, onStart }: LevelIntroProps) {
  useEffect(() => {
    const timer = window.setTimeout(onStart, 3500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [onStart]);

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md ${theme.cssClass}`}
      onClick={onStart}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg rounded-3xl border-2 bg-slate-900/95 p-8 text-center shadow-2xl"
        style={{ borderColor: theme.primary }}
      >
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
          {yearData.imaginaire ? "Boss Final • Futur imaginaire" : "Année"}
        </p>
        <p
          className="mt-2 text-6xl font-black tracking-tight"
          style={{ color: theme.primary }}
        >
          {yearData.annee}
        </p>
        <h2 className="mt-3 text-xl font-bold text-white">
          Jeu : <span className="uppercase">{yearData.jeu}</span>
        </h2>
        <p className="mt-1 text-sm text-slate-300">Thème : {yearData.theme}</p>
        <p className="mt-5 rounded-xl bg-white/5 px-4 py-3 text-sm text-cyan-200">
          {theme.controlsHint}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStart();
          }}
          className="mt-6 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
        >
          Commencer maintenant (Espace / Clic)
        </button>
      </div>
    </div>
  );
}
