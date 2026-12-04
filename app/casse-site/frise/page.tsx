"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getAllYears } from "@/lib/data";
import { useGameStore } from "@/store/gameStore";

export default function FrisePage() {
  const years = getAllYears();
  const { unlockedInnovations } = useGameStore();
  const [filter, setFilter] = useState<"all" | "positive" | "negative">("all");

  const unlockedSet = useMemo(() => new Set(unlockedInnovations), [unlockedInnovations]);
  const totalCount = useMemo(
    () => years.reduce((acc, y) => acc + y.innovations.length, 0),
    [years]
  );
  const progressPct = totalCount > 0 ? Math.round((unlockedInnovations.length / totalCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-white">
              Frise chronologique (2006 → 2027)
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Innovations débloquées :{" "}
              <strong className="text-cyan-300">
                {unlockedInnovations.length} / {totalCount}
              </strong>{" "}
              ({progressPct}%)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "Toutes"],
                ["positive", "Positives (+)"],
                ["negative", "Revers (−)"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filter === key
                    ? "bg-indigo-600 text-white"
                    : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}

            <Link
              href="/casse-site"
              className="ml-2 rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Menu du jeu
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Retour au site
            </Link>
          </div>
        </div>

        <div className="mb-8 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-6">
          {years.map((year) => {
            const visible = year.innovations.filter(
              (inn) => filter === "all" || inn.type === filter
            );
            if (visible.length === 0) return null;

            return (
              <section
                key={year.annee}
                className="rounded-2xl border border-white/10 bg-slate-900/70 p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xl font-black text-indigo-300">{year.annee}</span>
                    <span className="text-xs text-slate-400">{year.theme}</span>
                    {year.imaginaire && (
                      <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                        Imaginaire
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-white/10 px-2 py-0.5 text-xs text-slate-300">
                      {year.jeu}
                    </span>
                    <Link
                      href={`/casse-site/jouer?annee=${year.annee}&demo=1`}
                      className="rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/20"
                    >
                      Jouer {year.annee}
                    </Link>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {visible.map((inn) => {
                    const unlocked = unlockedSet.has(inn.id);
                    if (!unlocked) {
                      return (
                        <div
                          key={inn.id}
                          className="rounded-xl border border-dashed border-white/15 bg-slate-950/60 p-4 text-slate-500"
                        >
                          <p className="text-lg">❓</p>
                          <p className="mt-1 text-sm font-bold">???</p>
                          <p className="mt-1 text-xs">
                            Cassez cette cible en {year.annee} pour la débloquer.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={inn.id}
                        className="rounded-xl border border-white/15 bg-slate-950/80 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-2xl">{inn.icone}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              inn.type === "positive"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-rose-500/20 text-rose-300"
                            }`}
                          >
                            {inn.type === "positive" ? "+" : "−"}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-bold text-white">{inn.nom}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{inn.info}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
