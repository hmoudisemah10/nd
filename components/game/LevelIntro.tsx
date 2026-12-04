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

  const progressPct = Math.round(((yearData.annee - 2006) / 21) * 100);
  const isLightCard =
    theme.tone === "light" ||
    theme.annee === 2006 ||
    theme.annee === 2010 ||
    theme.annee === 2017 ||
    theme.annee === 2018;

  const yearHeadingColor = isLightCard ? "#111827" : theme.primary;
  const mutedText = isLightCard ? "text-slate-700" : "text-slate-300";
  const hintBox = isLightCard
    ? "bg-black/5 text-slate-900 ring-1 ring-black/10"
    : "bg-white/5 text-cyan-100 ring-1 ring-white/10";
  const ctaStyle =
    theme.annee === 2006
      ? { backgroundColor: "#000080", color: "#FFFFFF" }
      : isLightCard
      ? { backgroundColor: "#111827", color: "#FFFFFF" }
      : { backgroundColor: theme.primary, color: "#05080F" };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm ${theme.cssClass}`}
      onClick={onStart}
      role="dialog"
      aria-modal="true"
    >
      <div className={`w-full max-w-lg p-8 text-center transition-all ${theme.introCardClass}`}>
        <div className="flex items-center justify-center gap-2">
          <span
            className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-widest ${
              isLightCard ? "bg-black/10 text-slate-800" : "bg-white/10 text-slate-300"
            }`}
          >
            {yearData.imaginaire ? "Boss Final • Futur" : `Ère ${theme.eraIndex}/22`}
          </span>
          <span
            className="rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider"
            style={ctaStyle}
          >
            {theme.eraLabel}
          </span>
        </div>

        <p
          className="mt-3 text-6xl font-black tracking-tight"
          style={{ color: yearHeadingColor }}
        >
          {yearData.annee}
        </p>

        <h2 className={`mt-3 text-xl font-bold ${isLightCard ? "text-slate-900" : "text-white"}`}>
          Jeu : <span className="uppercase">{yearData.jeu}</span>
        </h2>
        <p className={`mt-1 text-sm ${mutedText}`}>Esthétique : {theme.ambiance}</p>

        <div className="mt-4">
          <div className={`mb-1 flex items-center justify-between text-[11px] font-bold ${mutedText}`}>
            <span>2006 Rétro</span>
            <span>Évolution : {progressPct}%</span>
            <span>2027 Holo</span>
          </div>
          <div
            className={`h-2 w-full overflow-hidden rounded-full ${
              isLightCard ? "bg-black/15" : "bg-white/10"
            }`}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(5, progressPct)}%`,
                backgroundColor: isLightCard ? "#111827" : theme.primary,
              }}
            />
          </div>
        </div>

        <p className={`mt-5 rounded-xl px-4 py-3 text-sm font-medium ${hintBox}`}>
          {theme.controlsHint}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStart();
          }}
          className="mt-6 rounded-xl px-6 py-2.5 text-sm font-extrabold shadow-lg transition hover:opacity-90"
          style={ctaStyle}
        >
          Commencer maintenant (Espace / Clic)
        </button>
      </div>
    </div>
  );
}
