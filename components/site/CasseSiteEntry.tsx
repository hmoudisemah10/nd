"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sound } from "@/game/core/sound";
import { useGameStore } from "@/store/gameStore";

const KONAMI_SEQUENCE = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
];

export function CasseSiteEntry() {
  const router = useRouter();
  const { startNewGame } = useGameStore();
  const bufferRef = useRef<string[]>([]);
  const [cracking, setCracking] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toLowerCase();
      const next = [...bufferRef.current, key].slice(-KONAMI_SEQUENCE.length);
      bufferRef.current = next;

      if (
        next.length === KONAMI_SEQUENCE.length &&
        next.every((val, idx) => val === KONAMI_SEQUENCE[idx])
      ) {
        bufferRef.current = [];
        sound.playBreak("holo");
        setCracking(true);
        startNewGame();
        window.setTimeout(() => {
          router.push("/casse-site/jouer");
        }, 850);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, startNewGame]);

  return (
    <>
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-1.5">
        <Link
          href="/casse-site"
          data-testid="casse-site-entry-btn"
          className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-slate-900/90 px-4 py-2.5 text-xs font-bold text-cyan-200 shadow-lg shadow-cyan-500/15 backdrop-blur transition hover:scale-105 hover:border-cyan-300 hover:bg-slate-800"
          title="Astuce secrète : essayez ↑ ↑ ↓ ↓ ← → ← → B A"
        >
          <span>🧱</span>
          <span>Casser le site ?</span>
        </Link>
      </div>

      {cracking && (
        <div
          className="glitch-transition fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs"
          aria-live="assertive"
        >
          <svg
            viewBox="0 0 800 600"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
            aria-hidden="true"
          >
            <path
              d="M400 0 L385 130 L430 210 L360 310 L410 430 L390 600"
              stroke="#22d3ee"
              strokeWidth="4"
              fill="none"
            />
            <path
              d="M0 280 L190 250 L290 320 L360 310 L520 260 L660 300 L800 270"
              stroke="#ec4899"
              strokeWidth="3"
              fill="none"
            />
          </svg>
          <div className="relative rounded-2xl border-2 border-cyan-400 bg-slate-950/95 px-8 py-5 text-center shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-fuchsia-300">
              Code Konami activé !
            </p>
            <p className="mt-1 text-2xl font-black text-cyan-300">
              Initialisation Casse-Site...
            </p>
          </div>
        </div>
      )}
    </>
  );
}
