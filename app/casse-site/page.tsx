"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAllYears } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { ensureAnonymousPlayer } from "@/lib/supabase/sync";
import { useGameStore } from "@/store/gameStore";

export default function CasseSiteMenuPage() {
  const router = useRouter();
  const years = getAllYears();
  const {
    pseudo,
    setPseudo,
    currentYear,
    maxYear,
    score,
    unlockedInnovations,
    startNewGame,
    startDemo,
  } = useGameStore();

  const [demoYear, setDemoYear] = useState<number>(2006);
  const [demoInfiniteLives, setDemoInfiniteLives] = useState<boolean>(true);
  const [supabaseStatus, setSupabaseStatus] = useState<"checking" | "online" | "offline">(() =>
    isSupabaseConfigured() ? "checking" : "offline"
  );
  const [starting, setStarting] = useState(false);

  const hasProgress = currentYear > 2006 || score > 0 || unlockedInnovations.length > 0;

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }
    let active = true;
    ensureAnonymousPlayer(pseudo)
      .then(({ online }) => {
        if (active) {
          setSupabaseStatus(online ? "online" : "offline");
        }
      })
      .catch(() => {
        if (active) setSupabaseStatus("offline");
      });
    return () => {
      active = false;
    };
  }, [pseudo]);

  const handlePlay = async () => {
    setStarting(true);
    try {
      await ensureAnonymousPlayer(pseudo);
    } finally {
      startNewGame();
      router.push("/casse-site/jouer");
    }
  };

  const handleContinue = async () => {
    setStarting(true);
    try {
      await ensureAnonymousPlayer(pseudo);
    } finally {
      useGameStore.getState().restartYear();
      useGameStore.setState({ demoMode: false, infiniteLives: false });
      router.push("/casse-site/jouer");
    }
  };

  const handleLaunchDemo = () => {
    startDemo(demoYear, demoInfiniteLives);
    router.push(`/casse-site/jouer?annee=${demoYear}&demo=1`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">
                Défi Capgemini • Nuit de l&apos;Info
              </p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  supabaseStatus === "online"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : supabaseStatus === "offline"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-white/10 text-slate-300"
                }`}
              >
                {supabaseStatus === "online"
                  ? "☁️ Supabase connecté"
                  : supabaseStatus === "offline"
                  ? "💾 Mode hors ligne"
                  : "⏳ Connexion..."}
              </span>
            </div>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-white md:text-4xl">
              Casse-Site : 2006 → 2027
            </h1>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
          >
            ← Retour au site
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-3xl border border-white/15 bg-slate-900/80 p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-white">Aventure chronologique</h2>
            <p className="mt-1 text-sm text-slate-300">
              22 années, 15 mécaniques de jeu, un quiz final à chaque étape. Attention : échec = recul
              de 2 ans !
            </p>

            <div className="mt-5">
              <label htmlFor="pseudo-input" className="block text-xs font-semibold text-slate-300">
                Pseudo du joueur (2 à 20 caractères)
              </label>
              <input
                id="pseudo-input"
                type="text"
                maxLength={20}
                value={pseudo}
                onChange={(e) => setPseudo(e.target.value)}
                placeholder="Ex. AdaLovelace"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="mt-6 space-y-3">
              {hasProgress && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={handleContinue}
                  className="w-full rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  Continuer (Année {currentYear} • {score} pts)
                </button>
              )}

              <button
                type="button"
                disabled={starting}
                onClick={handlePlay}
                className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {hasProgress ? "Nouvelle partie (depuis 2006)" : "Jouer (2006 → 2027)"}
              </button>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <Link
                  href="/casse-site/frise"
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-center text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  🗂️ Frise ({unlockedInnovations.length})
                </Link>
                <Link
                  href="/casse-site/classement"
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-center text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  🏆 Classement
                </Link>
              </div>
            </div>

            {hasProgress && (
              <p className="mt-4 text-xs text-slate-400">
                Meilleure année atteinte : <strong className="text-cyan-300">{maxYear}</strong>
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-amber-400/25 bg-slate-900/80 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-amber-300">Mode démo (Jury)</h2>
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                Hors classement
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Accès direct à n&apos;importe quelle année avec touche{" "}
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-xs font-bold">N</kbd> pour
              casser instantanément la cible suivante.
            </p>

            <div className="mt-5">
              <label htmlFor="demo-year" className="block text-xs font-semibold text-slate-300">
                Choisir l&apos;année
              </label>
              <select
                id="demo-year"
                value={demoYear}
                onChange={(e) => setDemoYear(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {years.map((y) => (
                  <option key={y.annee} value={y.annee}>
                    {y.annee} — {y.jeu} ({y.theme})
                  </option>
                ))}
              </select>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={demoInfiniteLives}
                onChange={(e) => setDemoInfiniteLives(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-slate-950 text-amber-400"
              />
              <span>Vies infinies pendant la démo</span>
            </label>

            <button
              type="button"
              onClick={handleLaunchDemo}
              className="mt-6 w-full rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-400"
            >
              Lancer la démo en {demoYear}
            </button>

            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Évolution visuelle 2006 → 2027 (cliquez pour tester chaque ère)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { yr: 2006, label: "Pixel CRT", chip: "border-emerald-400/60 bg-emerald-950/70 text-emerald-300" },
                  { yr: 2010, label: "Optique Ambre", chip: "border-amber-400/60 bg-amber-950/70 text-amber-200" },
                  { yr: 2013, label: "Flat Néon", chip: "border-teal-400/60 bg-teal-950/70 text-teal-200" },
                  { yr: 2014, label: "Cristal Polaire", chip: "border-sky-400/60 bg-sky-950/70 text-sky-200" },
                  { yr: 2020, label: "Bio-Lab Néon", chip: "border-emerald-400/60 bg-slate-900/90 text-sky-300" },
                  { yr: 2023, label: "Spatial Glass", chip: "border-indigo-400/60 bg-indigo-950/80 text-indigo-200" },
                  { yr: 2026, label: "Verre Menthe", chip: "border-teal-300/60 bg-teal-950/80 text-teal-200" },
                  { yr: 2027, label: "Holo Cyber", chip: "border-cyan-400/70 bg-purple-950/80 text-cyan-300" },
                ].map((era) => (
                  <button
                    key={era.yr}
                    type="button"
                    onClick={() => {
                      startDemo(era.yr, demoInfiniteLives);
                      router.push(`/casse-site/jouer?annee=${era.yr}&demo=1`);
                    }}
                    className={`rounded-lg border px-2 py-1.5 text-center text-xs font-bold transition hover:scale-[1.03] ${era.chip}`}
                  >
                    <span className="block text-xs font-black">{era.yr}</span>
                    <span className="block text-[10px] opacity-85">{era.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
