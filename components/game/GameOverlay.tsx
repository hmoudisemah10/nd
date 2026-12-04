"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LevelOutcome } from "@/types/innovation";
import { YearTimeline } from "@/components/game/YearTimeline";
import { sound } from "@/game/core/sound";

export interface GameOverlayProps {
  paused: boolean;
  outcome: LevelOutcome | null;
  currentYear: number;
  maxYear: number;
  score: number;
  onResume: () => void;
  onRestartYear: () => void;
  onNextLevel: () => void;
  onRetryAfterFailure: () => void;
  onPlayAgainVictory: () => void;
}

export function GameOverlay({
  paused,
  outcome,
  currentYear,
  maxYear,
  score,
  onResume,
  onRestartYear,
  onNextLevel,
  onRetryAfterFailure,
  onPlayAgainVictory,
}: GameOverlayProps) {
  const [rewindStepYear, setRewindStepYear] = useState<number | null>(null);

  useEffect(() => {
    if (!outcome || outcome.status !== "failure") return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || outcome.fromYear === outcome.toYear) {
      return;
    }

    sound.playRewind();
    const t0 = window.setTimeout(() => setRewindStepYear(outcome.fromYear), 0);
    const t1 = window.setTimeout(
      () => setRewindStepYear(Math.max(outcome.toYear, outcome.fromYear - 1)),
      260
    );
    const t2 = window.setTimeout(() => setRewindStepYear(outcome.toYear), 540);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [outcome]);

  if (outcome) {
    if (outcome.status === "victory") {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl border-2 border-cyan-400 bg-slate-900 p-8 text-center shadow-[0_0_50px_rgba(34,211,238,0.35)]">
            <p className="text-5xl">🏆</p>
            <h2 className="mt-3 text-3xl font-black text-cyan-300">
              Victoire finale ! 2006 → 2027
            </h2>
            <p className="mt-3 text-sm text-slate-300">
              Vous avez traversé les 22 années d&apos;innovations et vaincu le Boss Casse-Site de 2027.
            </p>
            <p className="mt-4 font-mono text-2xl font-extrabold text-amber-300">
              Score final : {score}
            </p>
            <div className="mt-5 flex justify-center">
              <YearTimeline currentYear={2027} maxYear={2027} />
            </div>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onPlayAgainVictory}
                className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
              >
                Rejouer depuis 2006
              </button>
              <Link
                href="/casse-site/classement"
                className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Voir le classement
              </Link>
              <Link
                href="/casse-site"
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Menu
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (outcome.status === "success") {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border-2 border-emerald-400 bg-slate-900 p-7 text-center shadow-2xl">
            <p className="text-4xl">🎉</p>
            <h2 className="mt-2 text-2xl font-black text-emerald-300">
              Année {outcome.fromYear} réussie !
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              +{outcome.scoreDelta} points • Score total :{" "}
              <span className="font-bold text-amber-300">{score}</span>
            </p>
            <p className="mt-3 text-base font-bold text-white">
              Prochaine étape : {outcome.toYear} →
            </p>
            <button
              type="button"
              onClick={onNextLevel}
              className="mt-6 w-full rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400"
            >
              Continuer vers {outcome.toYear}
            </button>
          </div>
        </div>
      );
    }

    const displayedYear = rewindStepYear ?? outcome.toYear;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
        <div className="w-full max-w-lg rounded-3xl border-2 border-rose-500 bg-slate-900 p-7 text-center shadow-2xl">
          <p className="text-4xl">⏪</p>
          <h2 className="mt-2 text-2xl font-black text-rose-300">
            Retour vers {outcome.toYear} !
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            {outcome.reason === "lives"
              ? `Vous avez perdu vos 3 vies en ${outcome.fromYear}.`
              : `Mauvaise réponse sur l'année ${outcome.fromYear}.`}{" "}
            Échec = recul de 2 ans (minimum 2006). Votre score ({score}) est conservé.
          </p>
          <div className="mt-4 flex justify-center">
            <YearTimeline
              currentYear={displayedYear}
              maxYear={maxYear}
              rewindFrom={outcome.fromYear}
            />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onRetryAfterFailure}
              className="rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-rose-400"
            >
              Reprendre en {outcome.toYear}
            </button>
            <Link
              href="/casse-site"
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
            >
              Menu principal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!paused) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-slate-900 p-6 text-center shadow-2xl">
        <h2 className="text-2xl font-black text-white">Jeu en pause</h2>
        <p className="mt-1 text-xs text-slate-400">Année {currentYear}</p>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
          >
            Reprendre
          </button>
          <button
            type="button"
            onClick={onRestartYear}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            Recommencer l&apos;année
          </button>
          <Link
            href="/casse-site"
            className="block w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            Quitter vers le menu
          </Link>
        </div>
      </div>
    </div>
  );
}
