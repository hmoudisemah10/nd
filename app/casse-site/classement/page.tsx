"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchLeaderboard, type LeaderboardEntry } from "@/lib/supabase/sync";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function ClassementPage() {
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(false);
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();

  const loadData = useCallback(async () => {
    try {
      const res = await fetchLeaderboard();
      setOnline(res.online);
      setRows(res.rows);
      setErrorMsg(res.error);
    } catch {
      setOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchLeaderboard()
      .then((res) => {
        if (!active) return;
        setOnline(res.online);
        setRows(res.rows);
        setErrorMsg(res.error);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setOnline(false);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-white">Classement (Top 20)</h1>
            <p className="mt-1 text-sm text-slate-400">
              Meilleurs scores enregistrés sur Casse-Site : 2006 → 2027.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadData();
              }}
              className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
            >
              ↻ Actualiser
            </button>
            <Link
              href="/casse-site"
              className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Menu du jeu
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Retour au site
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-white/15 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
            Chargement du classement Supabase...
          </div>
        ) : !online ? (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-8 text-center">
            <p className="text-3xl">💾</p>
            <p className="mt-3 text-base font-bold text-amber-200">
              Classement indisponible en mode hors ligne
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Le jeu reste 100 % jouable localement.{" "}
              {errorMsg ? `(${errorMsg})` : ""}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-white/15 bg-slate-900/70 p-8 text-center">
            <p className="text-3xl">🏆</p>
            <p className="mt-3 text-base font-bold text-white">Aucune partie enregistrée</p>
            <p className="mt-1 text-sm text-slate-400">
              Lancez une partie depuis le menu pour figurer dans le classement !
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900/75 shadow-xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Pseudo</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Année max</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {rows.map((row, idx) => (
                  <tr key={`${row.pseudo}-${idx}`} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-mono font-bold text-indigo-300">
                      {MEDALS[idx] ?? idx + 1}
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">{row.pseudo}</td>
                    <td className="px-4 py-3 font-mono font-bold text-amber-300">
                      {row.meilleur_score}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200">{row.annee_max}</td>
                    <td className="px-4 py-3">
                      {row.victoire ? (
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                          🏆 Victoire
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-300">
                          En cours
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
