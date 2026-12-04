"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    if (activeBonuses.length === 0) return;
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [activeBonuses.length]);

  const visibleBonuses = activeBonuses.filter(
    (b) => b.expiresAt === null || now === 0 || b.expiresAt > now
  );

  const ERA_STAGES: { id: YearTheme["eraStage"]; label: string }[] = [
    { id: "retro", label: "Rétro" },
    { id: "skeuo", label: "Glossy" },
    { id: "flat", label: "Flat" },
    { id: "modern", label: "Moderne" },
    { id: "spatial", label: "Spatial" },
    { id: "future", label: "Futur" },
  ];

  const activeStageIndex = Math.max(
    0,
    ERA_STAGES.findIndex((s) => s.id === theme.eraStage)
  );

  return (
    <header
      className={`px-4 py-2.5 transition-all duration-300 ${theme.hudClass} ${theme.cssClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-2 rounded-xl bg-white/10 px-3 py-1">
            <span className="text-xl font-black leading-none" style={{ color: theme.primary }}>
              {year}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {theme.eraIndex}/22
            </span>
          </div>

          <span
            className="hidden rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide sm:inline-block"
            style={{
              borderColor: `${theme.primary}55`,
              backgroundColor: `${theme.primary}18`,
              color: theme.primary,
            }}
          >
            {theme.eraLabel}
          </span>

          <div className="flex items-center gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-1" aria-label="Vies restantes">
              {infiniteLives ? (
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                  {theme.lifeIcon} ∞
                </span>
              ) : (
                Array.from({ length: 3 }, (_, idx) => (
                  <span
                    key={idx}
                    className={`text-base transition-opacity ${
                      idx < lives ? "opacity-100" : "opacity-20 grayscale"
                    }`}
                  >
                    {theme.lifeIcon}
                  </span>
                ))
              )}
            </div>
            <span>•</span>
            <span>
              <strong className="text-white">{brokenCount}</strong>/{totalTargets}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {timeRemaining !== null && (
            <div
              className={`rounded-lg border px-2.5 py-1 text-center font-mono text-xs font-bold ${
                timeRemaining <= 15
                  ? "border-rose-400/60 bg-rose-500/20 text-rose-200"
                  : "border-white/15 bg-slate-950/60 text-slate-100"
              }`}
            >
              ⏱ {timeRemaining}s
            </div>
          )}

          <div className="rounded-lg border border-white/15 bg-slate-950/60 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-300">
            ★ {score}
          </div>

          {demoMode && onBreakNextDemo && (
            <button
              type="button"
              onClick={onBreakNextDemo}
              className="rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
              title="Raccourci démo (touche N)"
            >
              Casser [N]
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
            title="Activer / couper le son (touche M)"
            aria-label={muted ? "Activer le son" : "Couper le son"}
          >
            {muted ? "🔇" : "🔊"}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
            title="Mettre en pause (P ou Échap)"
          >
            ⏸
          </button>

          <Link
            href="/"
            className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Accueil
          </Link>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider">
            {ERA_STAGES.map((stage, idx) => {
              const current = idx === activeStageIndex;
              return (
                <span
                  key={stage.id}
                  className={`rounded px-1.5 py-0.5 transition-all ${
                    current ? "text-slate-950 shadow-sm" : "bg-white/5 text-slate-400"
                  }`}
                  style={current ? { backgroundColor: theme.primary } : undefined}
                >
                  {stage.label}
                </span>
              );
            })}
          </div>
          <YearTimeline currentYear={year} maxYear={maxYear} tone="dark" />
        </div>

        {visibleBonuses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleBonuses.map((b) => {
              const secLeft =
                b.expiresAt !== null && now > 0
                  ? Math.max(1, Math.ceil((b.expiresAt - now) / 1000))
                  : null;
              return (
                <span
                  key={b.id}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    b.kind === "bonus"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {b.label}
                  {secLeft !== null ? ` (${secLeft}s)` : ""}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
