"use client";

import Link from "next/link";
import type { ActiveBonus } from "@/types/innovation";
import type { YearTheme } from "@/game/core/themes";
import { YearTimeline } from "@/components/game/YearTimeline";

export interface HudProps {
  year: number;
  maxYear: number;
  lives: number;
  infiniteLives: boolean;
  score: number;
  timeRemaining: number | null;
  activeBonuses: ActiveBonus[];
  brokenCount: number;
  totalTargets: number;
  muted: boolean;
  demoMode: boolean;
  theme: YearTheme;
  onPause: () => void;
  onToggleMute: () => void;
  onBreakNextDemo?: () => void;
}

export function Hud({
  year,
  maxYear,
  lives,
  infiniteLives,
  score,
  timeRemaining,
  activeBonuses,
  brokenCount,
  totalTargets,
  muted,
  demoMode,
  theme,
  onPause,
  onToggleMute,
  onBreakNextDemo,
}: HudProps) {
  return (
    <header
      className={`rounded-2xl border border-white/15 bg-slate-900/90 px-4 py-3 shadow-xl backdrop-blur ${theme.cssClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-white/10 px-3.5 py-1.5 text-center">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Année</p>
            <p className="text-2xl font-black leading-none" style={{ color: theme.primary }}>
              {year}
            </p>
          </div>

          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5" aria-label="Vies restantes">
              {infiniteLives ? (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                  {theme.lifeIcon} ∞ Vies infinies
                </span>
              ) : (
                Array.from({ length: 3 }, (_, idx) => (
                  <span
                    key={idx}
                    className={`text-lg transition-opacity ${
                      idx < lives ? "opacity-100" : "opacity-20 grayscale"
                    }`}
                  >
                    {theme.lifeIcon}
                  </span>
                ))
              )}
            </div>
            <p className="text-xs text-slate-300">
              Cibles : <span className="font-bold text-white">{brokenCount}</span> / {totalTargets}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {timeRemaining !== null && (
            <div
              className={`rounded-xl border px-3 py-1.5 text-center ${
                timeRemaining <= 15
                  ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                  : "border-white/15 bg-slate-950/60 text-slate-100"
              }`}
            >
              <p className="text-[10px] uppercase tracking-wider opacity-75">Chrono</p>
              <p className="font-mono text-base font-bold leading-none">{timeRemaining}s</p>
            </div>
          )}

          <div className="rounded-xl border border-white/15 bg-slate-950/60 px-3.5 py-1.5 text-right">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Score</p>
            <p className="font-mono text-lg font-extrabold leading-none text-amber-300">
              {score}
            </p>
          </div>

          {demoMode && onBreakNextDemo && (
            <button
              type="button"
              onClick={onBreakNextDemo}
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
              title="Raccourci démo (touche N)"
            >
              Démo : Casser [N]
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
            title="Activer / couper le son (touche M)"
            aria-label={muted ? "Activer le son" : "Couper le son"}
          >
            {muted ? "🔇 Muet [M]" : "🔊 Son [M]"}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
            title="Mettre en pause (P ou Échap)"
          >
            ⏸ Pause [P]
          </button>

          <Link
            href="/"
            className="rounded-lg border border-white/10 px-2.5 py-2 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Retour au site
          </Link>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
        <YearTimeline currentYear={year} maxYear={maxYear} />

        {activeBonuses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeBonuses.map((b) => (
              <span
                key={b.id}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  b.kind === "bonus"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                {b.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
