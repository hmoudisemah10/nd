"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EventBus } from "@/game/core/EventBus";
import type { ActiveBonus } from "@/types/innovation";
import type { YearTheme } from "@/game/core/themes";
import { LucideIcon } from "@/components/game/LucideIcon";
import { Heart, Home, Pause, Volume2, VolumeX } from "lucide-react";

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

function formatClock(sec: number | null): string {
  if (sec === null) return "--:--";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function Hud({
  year,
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
  const [defenseState, setDefenseState] = useState<{
    budget: number;
    freeTowers: number;
    confinementActive: boolean;
  }>({ budget: 150, freeTowers: 0, confinementActive: false });
  const [fuseeTelemetry, setFuseeTelemetry] = useState<{
    fuelPct: number;
    verticalSpeed: number;
    angleDeg: number;
  }>({ fuelPct: 100, verticalSpeed: 0, angleDeg: 0 });

  useEffect(() => {
    if (activeBonuses.length === 0) return;
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [activeBonuses.length]);

  useEffect(() => {
    const unsubDef = EventBus.on("defense:state", (st) => {
      setDefenseState(st);
    });
    const unsubFus = EventBus.on("fusee:telemetry", (tel) => {
      setFuseeTelemetry(tel);
    });
    return () => {
      unsubDef();
      unsubFus();
    };
  }, []);

  const visibleBonuses = activeBonuses.filter(
    (b) => b.expiresAt === null || now === 0 || b.expiresAt > now
  );
  const latestBonus = visibleBonuses[visibleBonuses.length - 1] ?? null;

  const isLight = theme.tone === "light";

  const utilityButtons = (btnClass: string, demoClass: string) => (
    <div className="flex items-center gap-1.5">
      {demoMode && onBreakNextDemo && (
        <button
          type="button"
          onClick={onBreakNextDemo}
          className={demoClass}
          title="Casser la cible suivante (touche N)"
        >
          Casser [N]
        </button>
      )}
      <button
        type="button"
        onClick={onToggleMute}
        className={btnClass}
        title="Activer / couper le son (touche M)"
        aria-label={muted ? "Activer le son" : "Couper le son"}
      >
        {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
      </button>
      <button
        type="button"
        onClick={onPause}
        className={btnClass}
        title="Mettre en pause (P ou Échap)"
        aria-label="Mettre en pause"
      >
        <Pause size={15} />
      </button>
      <Link href="/" className={btnClass} title="Retour à l'accueil" aria-label="Accueil">
        <Home size={15} />
      </Link>
    </div>
  );

  // =========================================================
  // SPECIAL LAYOUT: 2012 METRO SUR MARS (Colonne gauche noire)
  // =========================================================
  if (year === 2012) {
    return (
      <aside className="flex h-full flex-col justify-between bg-[#1D1D1D] p-5 text-white">
        <div>
          <h1 className="font-era-2012 text-5xl font-light tracking-tight text-white">2012</h1>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <div className="flex aspect-square flex-col justify-between bg-[#D24726] p-3">
              <span className="text-2xl font-light leading-tight">{score.toLocaleString("fr-FR")}</span>
              <span className="text-xs font-normal text-white/95">score</span>
            </div>
            <div className="flex aspect-square flex-col justify-between bg-[#00A300] p-3">
              <span className="text-3xl font-light leading-none">
                {infiniteLives ? "∞" : lives}
              </span>
              <span className="text-xs font-normal text-white/95">vies</span>
            </div>
            <div className="flex aspect-square flex-col justify-between bg-[#2D89EF] p-3">
              <span className="text-2xl font-light leading-none">
                {brokenCount}/{totalTargets}
              </span>
              <span className="text-xs font-normal text-white/95">cibles</span>
            </div>
            <div className="flex aspect-square flex-col justify-between bg-[#603CBA] p-3">
              <span className="text-sm font-semibold leading-tight">
                {latestBonus ? latestBonus.label : formatClock(timeRemaining)}
              </span>
              <span className="text-xs font-normal text-white/95">
                {latestBonus ? "bonus" : "chrono"}
              </span>
            </div>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-slate-300">
            Clique un miroir pour le tourner de 45°. Évite les cristaux cyan.
          </p>
        </div>

        <div className="mt-4 border-t border-white/15 pt-4">
          {utilityButtons(
            "flex h-9 w-9 items-center justify-center bg-[#2B2B2B] text-white hover:bg-[#3A3A3A] transition",
            "h-9 bg-[#2D89EF] px-2.5 text-xs font-semibold text-white hover:bg-[#1E6FCC] transition"
          )}
        </div>
      </aside>
    );
  }

  // =========================================================
  // SPECIAL LAYOUT: 2022 CHAT IA (Barre latérale #171717)
  // =========================================================
  if (year === 2022) {
    const hasMalus = visibleBonuses.some((b) => b.kind === "malus");
    return (
      <aside className="flex h-full flex-col justify-between bg-[#171717] p-4 text-[#ECECF1]">
        <div>
          <h1 className="font-era-2022 text-3xl font-bold tracking-tight text-[#2DD4BF]">
            2022
          </h1>
          <div className="mt-5 space-y-2.5 text-sm">
            <div className="rounded-lg bg-[#202123] px-3.5 py-2.5">
              <span className="text-slate-300">Score </span>
              <strong className="font-era-2022-mono text-white">
                {score.toLocaleString("fr-FR")}
              </strong>
            </div>
            <div className="rounded-lg bg-[#202123] px-3.5 py-2.5">
              Vies : <strong>{infiniteLives ? "∞" : lives}</strong> · Cibles{" "}
              <strong>
                {brokenCount}/{totalTargets}
              </strong>
            </div>
            <div className="rounded-lg bg-[#202123] px-3.5 py-2.5">
              Chrono <strong className="font-era-2022-mono">{formatClock(timeRemaining)}</strong>
            </div>
            <div
              className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                hasMalus || latestBonus?.kind === "malus"
                  ? "bg-[#3F1D22] text-[#FCA5A5] border border-[#F87171]/40"
                  : "bg-[#202123] text-slate-300"
              }`}
            >
              {latestBonus ? latestBonus.label : "Malus : hallucination"}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-400">
            Tape le mot de la bulle pour la casser. Les mots avec des fautes font perdre du temps.
          </p>
          <div className="border-t border-white/10 pt-3">
            {utilityButtons(
              "flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#202123] text-slate-200 hover:bg-[#2C2D33]",
              "h-9 rounded-lg bg-[#2DD4BF] px-2.5 text-xs font-bold text-slate-950 hover:bg-[#5EEAD4]"
            )}
          </div>
        </div>
      </aside>
    );
  }

  // =========================================================
  // SPECIAL LAYOUT: 2024 BENTO INDUSTRIEL (Top Bento Row)
  // =========================================================
  if (year === 2024) {
    return (
      <header className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-2xl bg-[#FF7A1A] p-4 text-[#121212]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#121212]/80">
            ANNÉE
          </span>
          <span className="font-era-2024-num text-5xl font-bold leading-none">2024</span>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-4 text-white">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            SCORE
          </span>
          <span className="font-era-2024-num text-4xl font-bold leading-none">
            {score.toLocaleString("fr-FR")}
          </span>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-4 text-white">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>CARBURANT</span>
            <span>{Math.round(fuseeTelemetry.fuelPct)}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#2E2E2E]">
            <div
              className="h-full rounded-full bg-[#FF7A1A] transition-all duration-150"
              style={{ width: `${Math.max(4, Math.min(100, fuseeTelemetry.fuelPct))}%` }}
            />
          </div>
          <span className="mt-1 text-xs text-slate-400">
            Cibles : {brokenCount}/{totalTargets}
          </span>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                VIES
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                {infiniteLives ? (
                  <span className="text-sm font-bold text-[#7EE08A]">∞</span>
                ) : (
                  Array.from({ length: 3 }, (_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 w-4 rounded-sm ${
                        idx < lives ? "bg-white" : "bg-[#3A3A3A]"
                      }`}
                    />
                  ))
                )}
              </div>
            </div>
            <span className="font-era-2024-num text-3xl font-bold text-white">
              {formatClock(timeRemaining)}
            </span>
          </div>
          <div className="mt-2 flex justify-end">
            {utilityButtons(
              "flex h-7 w-7 items-center justify-center rounded-lg border border-[#3A3A3A] bg-[#141414] text-slate-200 hover:bg-[#2A2A2A]",
              "h-7 rounded-lg bg-[#FF7A1A] px-2 text-[11px] font-bold text-[#121212] hover:bg-[#FF9447]"
            )}
          </div>
        </div>
      </header>
    );
  }

  // =========================================================
  // 2006 — ARCADE CRT
  // =========================================================
  if (year === 2006) {
    const scoreSix = String(score).padStart(6, "0");
    return (
      <header className="relative overflow-hidden bg-[#070A08] px-4 py-3 border-b-2 border-[#39FF14]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-[11px] text-[#FF3DF2]">1UP</span>
            <span className="text-sm text-[#39FF14] tracking-wider">{scoreSix}</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xl text-[#FFE600] tracking-wide">AN 2006</span>
            <span className="hidden text-[10px] text-[#00D8FF] sm:inline">
              [{brokenCount}/{totalTargets}]
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-label="Vies restantes">
              <span className="text-[11px] text-[#39FF14]">VIES</span>
              {infiniteLives ? (
                <span className="text-xs text-[#FF3DF2]">∞</span>
              ) : (
                Array.from({ length: 3 }, (_, idx) => (
                  <span
                    key={idx}
                    className={`inline-block h-4 w-4 ${
                      idx < lives ? "bg-[#FF3DF2]" : "bg-[#2C102B]"
                    }`}
                  />
                ))
              )}
            </div>
            {utilityButtons(
              "flex h-8 w-8 items-center justify-center border-2 border-[#39FF14] bg-[#070A08] text-[#39FF14] hover:bg-[#39FF14] hover:text-[#070A08]",
              "h-8 border-2 border-[#FFE600] bg-[#070A08] px-2 text-[10px] text-[#FFE600] hover:bg-[#FFE600] hover:text-[#070A08]"
            )}
          </div>
        </div>
      </header>
    );
  }

  // =========================================================
  // 2007 — AQUA GLOSSY
  // =========================================================
  if (year === 2007) {
    return (
      <header className="aqua-brushed-metal flex flex-wrap items-center justify-between gap-3 rounded-t-xl px-4 py-2.5 text-slate-900">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-b from-[#FF8A80] to-[#FF3B30] shadow-inner ring-1 ring-black/15" />
          <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-b from-[#FFE57F] to-[#FFCC00] shadow-inner ring-1 ring-black/15" />
          <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-b from-[#B9F6CA] to-[#34C759] shadow-inner ring-1 ring-black/15" />
          <span className="ml-2 text-xs font-semibold text-slate-600">
            {brokenCount}/{totalTargets}
          </span>
        </div>

        <h1 className="text-base font-bold text-slate-800">2007 — Tranche-tout</h1>

        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-slate-800">
            {score.toLocaleString("fr-FR")} pts
          </span>
          <div className="flex items-center gap-1.5" aria-label="Vies restantes">
            {infiniteLives ? (
              <span className="rounded-full bg-[#2F7DE0] px-2 py-0.5 text-xs font-bold text-white">
                ∞
              </span>
            ) : (
              Array.from({ length: 3 }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-4 w-4 rounded-full shadow-inner ${
                    idx < lives
                      ? "bg-gradient-to-br from-[#6FB3FF] to-[#1B5FC1] ring-1 ring-blue-900/20"
                      : "bg-slate-300/70"
                  }`}
                />
              ))
            )}
          </div>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-400/70 bg-gradient-to-b from-white to-slate-200 text-slate-800 shadow-sm hover:brightness-95",
            "h-8 rounded-full bg-gradient-to-b from-[#5BA4FF] to-[#2F7DE0] px-3 text-xs font-bold text-white shadow hover:brightness-105"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2008 — WEB 2.0
  // =========================================================
  if (year === 2008) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4A940B] bg-gradient-to-b from-[#8DE537] to-[#56AA0D] px-4 py-2.5 text-white shadow-md">
        <span className="text-xl font-bold drop-shadow-sm">Crise 2008</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold text-slate-800 shadow">
            Pièces : {brokenCount} / {totalTargets}
          </span>
          <span className="rounded-full bg-gradient-to-b from-[#FF8C1A] to-[#FF6A00] px-3.5 py-1 text-xs font-bold text-white shadow">
            {score.toLocaleString("fr-FR")} pts
          </span>
          <span className="rounded-full bg-gradient-to-b from-[#46A8F0] to-[#1B8AD8] px-3.5 py-1 text-xs font-bold text-white shadow">
            Vies {infiniteLives ? "∞" : `${lives} / 3`}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow hover:bg-white",
            "h-8 rounded-full bg-white px-3 text-xs font-bold text-[#3D7A08] shadow hover:bg-slate-100"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2009 — VOXELS
  // =========================================================
  if (year === 2009) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-2 bg-[#87C8EE] px-3 py-2 text-[#F3E6CF]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="border-4 border-[#3D2812] bg-[#6B4A2B] px-3 py-1 text-lg font-bold">
            2009
          </span>
          <span className="border-4 border-[#3D2812] bg-[#6B4A2B] px-3 py-1 text-sm font-bold">
            Score {score.toLocaleString("fr-FR")}
          </span>
          <div className="flex items-center gap-1.5 border-4 border-[#3D2812] bg-[#6B4A2B] px-2.5 py-1">
            {infiniteLives ? (
              <span className="text-sm font-bold text-white">∞</span>
            ) : (
              Array.from({ length: 3 }, (_, idx) => (
                <span
                  key={idx}
                  className={`inline-block h-4 w-4 border border-black ${
                    idx < lives ? "bg-[#EF4444]" : "bg-[#4A321F]"
                  }`}
                />
              ))
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {latestBonus && (
            <span className="border-4 border-[#1B3A18] bg-[#2F6B28] px-3 py-1 text-xs font-bold text-white">
              {latestBonus.label}
            </span>
          )}
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center border-2 border-[#3D2812] bg-[#6B4A2B] text-white hover:bg-[#7D5733]",
            "h-8 border-2 border-[#3D2812] bg-[#F2B705] px-2.5 text-xs font-bold text-[#2B1D0E] hover:bg-[#FFD23F]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2010 — SKEUOMORPHISME
  // =========================================================
  if (year === 2010) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#543214] bg-gradient-to-b from-[#B07A45] to-[#7A4F28] px-4 py-2.5 text-[#F3E6CF] shadow-lg">
        <span className="text-lg font-bold tracking-wide drop-shadow">Pellicule 2010</span>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Score {score.toLocaleString("fr-FR")}</span>
          <div className="flex items-center gap-1.5">
            {infiniteLives ? (
              <span className="text-sm font-bold">∞</span>
            ) : (
              Array.from({ length: 3 }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-4 w-4 rounded-sm border border-[#3E240E] ${
                    idx < lives ? "bg-[#F3E6CF]" : "bg-[#4A2F1C]"
                  }`}
                />
              ))
            )}
          </div>
          <span className="hidden rounded-full bg-[#3A2110] px-3 py-1 text-xs font-semibold text-[#FFD27A] sm:inline">
            {latestBonus ? latestBonus.label : `Flash prêt · ${brokenCount}/${totalTargets}`}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-lg border border-[#3E240E] bg-[#5C3A1D] text-[#F3E6CF] hover:bg-[#6E4624]",
            "h-8 rounded-full border border-[#FFD27A]/60 bg-[#3A2110] px-3 text-xs font-bold text-[#FFD27A] hover:bg-[#4A2B16]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2011 — LIN SOMBRE & VOIX
  // =========================================================
  if (year === 2011) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 px-2 py-2 text-slate-100">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-white">2011</span>
          <span className="text-sm text-slate-400">· Crie pour casser</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-200">
            {score.toLocaleString("fr-FR")} pts
          </span>
          <div className="flex items-center gap-1.5">
            {infiniteLives ? (
              <span className="text-xs font-bold text-[#B88CFF]">∞</span>
            ) : (
              Array.from({ length: 3 }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-3 w-3 rounded-full ${
                    idx < lives ? "bg-[#B88CFF]" : "bg-[#383244]"
                  }`}
                />
              ))
            )}
          </div>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full border border-[#4A4258] bg-[#2E2938] text-slate-200 hover:bg-[#3B3448]",
            "h-8 rounded-full bg-[#7B3FE4] px-3 text-xs font-bold text-white hover:bg-[#8E57EE]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2013 — FLAT iOS 7
  // =========================================================
  if (year === 2013) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F7F7F9] px-3 py-2.5 text-slate-900">
        <span className="text-3xl font-light tracking-tight text-slate-900">2013</span>
        <div className="flex items-center gap-4 text-sm font-light">
          <span>
            Score <strong className="font-semibold">{score.toLocaleString("fr-FR")}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            {infiniteLives ? (
              <span className="font-semibold text-[#007AFF]">∞</span>
            ) : (
              Array.from({ length: 3 }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-3 w-3 rounded-full border border-[#FF2D55] ${
                    idx < lives ? "bg-[#FF2D55]" : "bg-transparent"
                  }`}
                />
              ))
            )}
          </div>
          <span className="hidden text-xs text-slate-500 sm:inline">
            {latestBonus ? latestBonus.label : "Pas de bonus"}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-[#007AFF] hover:bg-slate-100",
            "h-8 rounded-full bg-[#007AFF] px-3 text-xs font-medium text-white hover:bg-[#0066D6]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2014 — MATERIAL DESIGN
  // =========================================================
  if (year === 2014) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 bg-[#3F51B5] px-5 py-3 text-white shadow-md">
        <div className="flex items-center gap-3">
          <span className="text-lg font-medium tracking-wide">2014 · Pic à glace</span>
          <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-medium">
            {brokenCount}/{totalTargets}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">{score.toLocaleString("fr-FR")}</span>
          <div className="flex items-center gap-1" aria-label="Vies restantes">
            {infiniteLives ? (
              <span className="text-sm font-bold text-[#FF4081]">♥ ∞</span>
            ) : (
              Array.from({ length: 3 }, (_, idx) => (
                <Heart
                  key={idx}
                  size={17}
                  className={idx < lives ? "fill-[#FF4081] text-[#FF4081]" : "text-white/40"}
                />
              ))
            )}
          </div>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded bg-white/15 text-white hover:bg-white/25",
            "h-8 rounded bg-[#FF4081] px-3 text-xs font-bold text-white shadow hover:bg-[#F50057]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2015 — FLAT LONG SHADOW
  // =========================================================
  if (year === 2015) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 bg-[#121D2E] pr-4 text-white border-b border-slate-700/60">
        <div className="flex items-center gap-5">
          <span className="bg-[#E74C3C] px-4 py-2.5 text-2xl font-bold tracking-wider">
            2015
          </span>
          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            <span>
              <span className="text-xs text-slate-400">SCORE </span>
              {score.toLocaleString("fr-FR")}
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <span className="text-xs text-slate-400">VIES </span>
              {infiniteLives ? "∞" : lives}
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <span className="text-xs text-slate-400">CHRONO </span>
              {formatClock(timeRemaining)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 py-1.5">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-xs font-semibold text-slate-300">CARBURANT</span>
            <div className="h-3 w-32 bg-[#2B3D55]">
              <div
                className="h-full bg-[#F39C12] transition-all duration-150"
                style={{ width: `${Math.max(4, Math.min(100, fuseeTelemetry.fuelPct))}%` }}
              />
            </div>
          </div>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center bg-[#1F314A] text-white hover:bg-[#2A4263]",
            "h-8 bg-[#2ECC71] px-2.5 text-xs font-bold text-[#0E1A2B] hover:bg-[#43E086]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2016 — CARTE GPS
  // =========================================================
  if (year === 2016) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-slate-900 shadow-lg">
        <span className="text-lg font-extrabold tracking-tight text-slate-900">2016</span>
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <span className="text-slate-800">{score.toLocaleString("fr-FR")} pts</span>
          <span className="text-[#E53935]">Vies {infiniteLives ? "∞" : lives}</span>
          <span className="text-slate-700">
            Capsules {brokenCount} / {totalTargets}
          </span>
          <span className="rounded-full bg-[#E3F2FD] px-3 py-1 text-[#1E88E5]">
            Chrono {formatClock(timeRemaining)}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-800 hover:bg-slate-200",
            "h-8 rounded-full bg-[#1E88E5] px-3 text-xs font-bold text-white hover:bg-[#1565C0]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2017 — CARTOON & DÉGRADÉS
  // =========================================================
  if (year === 2017) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-black bg-gradient-to-r from-[#FF3D7F] to-[#FF8A00] px-4 py-2 text-white">
        <span className="font-era-2017-title text-3xl text-white drop-shadow-[2px_2px_0_#000]">
          2017
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <span className="rounded-lg bg-black/30 px-3 py-1.5">
            Score {score.toLocaleString("fr-FR")}
          </span>
          <span className="rounded-lg bg-black/30 px-3 py-1.5">
            Zone {formatClock(timeRemaining)}
          </span>
          <span className="rounded-lg bg-[#FFD400] px-3 py-1.5 text-black">
            {latestBonus ? latestBonus.label : "Munitions d'or"}
          </span>
          <div className="hidden h-3 w-28 overflow-hidden rounded-full border-2 border-white bg-black/30 sm:block">
            <div
              className="h-full bg-[#4ADE80]"
              style={{ width: `${infiniteLives ? 100 : Math.max(10, (lives / 3) * 100)}%` }}
            />
          </div>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-lg border-2 border-black bg-white text-black hover:bg-slate-100",
            "h-8 rounded-lg border-2 border-black bg-[#FFD400] px-2.5 text-xs font-extrabold text-black hover:bg-[#FFE44D]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2018 — RGPD
  // =========================================================
  if (year === 2018) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-800/70 bg-[#0B1A4A] px-4 py-2.5 text-white">
        <div className="flex items-baseline gap-2.5">
          <span className="text-xl font-bold">2018</span>
          <span className="text-sm text-blue-200">Invasion de cookies</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span>{score.toLocaleString("fr-FR")} pts</span>
          <span>Vies {infiniteLives ? "∞" : lives}</span>
          <span className="font-semibold text-[#FFCC00]">Chrono {formatClock(timeRemaining)}</span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded border border-blue-400/40 bg-[#003399] text-white hover:bg-blue-700",
            "h-8 rounded bg-[#FFCC00] px-3 text-xs font-bold text-[#0B1A4A] hover:bg-yellow-300"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2019 — DARK MODE
  // =========================================================
  if (year === 2019) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 bg-black px-3 py-2.5 text-white">
        <span className="text-2xl font-bold tracking-tight">2019</span>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full border border-[#38383A] bg-[#1C1C1E] px-3 py-1.5">
            {score.toLocaleString("fr-FR")} pts
          </span>
          <span className="rounded-full border border-[#38383A] bg-[#1C1C1E] px-3 py-1.5">
            Vies {infiniteLives ? "∞" : lives}
          </span>
          <span className="rounded-full border border-[#38383A] bg-[#1C1C1E] px-3 py-1.5">
            {formatClock(timeRemaining)}
          </span>
          <span className="rounded-full bg-[#FF9F0A] px-3 py-1.5 font-bold text-black">
            {latestBonus ? latestBonus.label : "5G · tir double"}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full border border-[#38383A] bg-[#1C1C1E] text-white hover:bg-[#2C2C2E]",
            "h-8 rounded-full bg-[#0A84FF] px-3 text-xs font-bold text-white hover:bg-[#3399FF]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2020 — NÉOMORPHISME
  // =========================================================
  if (year === 2020) {
    return (
      <header className="neomorph-raised flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3 text-[#44506A]">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-extrabold tracking-tight text-[#44506A]">2020</span>
          <span className="hidden text-xs font-semibold text-[#64748B] sm:inline">
            Néomorphisme · {brokenCount}/{totalTargets}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span className="neomorph-inset rounded-full px-3.5 py-1.5">
            {score.toLocaleString("fr-FR")} pts
          </span>
          <span className="neomorph-inset rounded-full px-3.5 py-1.5">
            Budget {defenseState.budget}
          </span>
          <span className="neomorph-inset rounded-full px-3.5 py-1.5">
            Vies {infiniteLives ? "∞" : lives}
          </span>
          {(defenseState.confinementActive || latestBonus?.kind === "malus") && (
            <span className="rounded-full bg-[#F7D6D6] px-3.5 py-1.5 font-bold text-[#9E2B2B] shadow-inner">
              {latestBonus ? latestBonus.label : "Confinement"}
            </span>
          )}
          {utilityButtons(
            "neomorph-raised flex h-8 w-8 items-center justify-center rounded-full text-[#44506A] hover:brightness-95",
            "neomorph-raised h-8 rounded-full px-3 text-xs font-bold text-[#0D6E52] hover:brightness-95"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2021 — GLASSMORPHISM
  // =========================================================
  if (year === 2021) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-white backdrop-blur-xl shadow-lg">
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold">2021</span>
          <span className="text-sm text-slate-300">· Télescope</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span>{score.toLocaleString("fr-FR")} pts</span>
          <span>Vies {infiniteLives ? "∞" : lives}</span>
          <span>Chrono {formatClock(timeRemaining)}</span>
          <span className="rounded-full border border-[#FFD27A]/50 bg-[#FFD27A]/15 px-3 py-1 text-[#FFD27A]">
            {latestBonus ? latestBonus.label : "Infrarouge prêt"}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20",
            "h-8 rounded-full border border-[#FFD27A]/60 bg-[#FFD27A]/25 px-3 text-xs font-bold text-[#FFD27A] hover:bg-[#FFD27A]/35"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2023 — VERRE SPATIAL
  // =========================================================
  if (year === 2023) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <header className="mx-auto flex flex-wrap items-center gap-4 rounded-full border border-white/50 bg-white/25 px-6 py-2 text-white backdrop-blur-2xl shadow-lg">
          <span className="text-lg font-bold">2023</span>
          <span className="text-sm font-medium">{score.toLocaleString("fr-FR")} pts</span>
          <span className="text-sm font-medium">Vies {infiniteLives ? "∞" : lives}</span>
          <span className="text-sm font-medium">{formatClock(timeRemaining)}</span>
          {utilityButtons(
            "flex h-7 w-7 items-center justify-center rounded-full bg-white/30 text-white hover:bg-white/45",
            "h-7 rounded-full bg-white px-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100"
          )}
        </header>
      </div>
    );
  }

  // =========================================================
  // 2025 — AURORA IA
  // =========================================================
  if (year === 2025) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 px-2 py-2 text-white">
        <span className="text-3xl font-light tracking-tight text-white">2025</span>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-md">
            {score.toLocaleString("fr-FR")} pts
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-md">
            Vies {infiniteLives ? "∞" : lives}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-md">
            {formatClock(timeRemaining)}
          </span>
          <span className="rounded-full bg-[#7B5CFF]/55 border border-[#C7B8FF]/40 px-3.5 py-1.5 text-[#E9E4FF]">
            {latestBonus ? latestBonus.label : "IA : visée auto"}
          </span>
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20",
            "h-8 rounded-full bg-[#7EF0D4] px-3 text-xs font-bold text-[#0D0B1F] hover:bg-[#A6F7E3]"
          )}
        </div>
      </header>
    );
  }

  // =========================================================
  // 2026 — LIQUID GLASS
  // =========================================================
  if (year === 2026) {
    return (
      <div className="flex justify-center">
        <header className="liquid-glass-capsule flex flex-wrap items-center justify-center gap-4 rounded-full px-6 py-2.5 text-[#1A2224]">
          <span className="text-lg font-extrabold">2026</span>
          <span className="text-xs font-semibold">{score.toLocaleString("fr-FR")} pts</span>
          <span className="text-xs font-semibold">Vies {infiniteLives ? "∞" : lives}</span>
          <span className="text-xs font-semibold">{formatClock(timeRemaining)}</span>
          {latestBonus && (
            <span className="rounded-full bg-[#FDE8E8] px-3 py-1 text-xs font-bold text-[#9B1C1C]">
              {latestBonus.label}
            </span>
          )}
          {utilityButtons(
            "flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-[#0A7A6A] hover:bg-white shadow-sm",
            "h-7 rounded-full bg-[#0A7A6A] px-2.5 text-xs font-bold text-white hover:bg-[#0D9488]"
          )}
        </header>
      </div>
    );
  }

  // =========================================================
  // 2027 — HOLOGRAMME (Boss Final Casse-Site)
  // =========================================================
  if (year === 2027) {
    return (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00F0FF]/45 bg-[#05030D]/90 px-4 py-2.5 text-white">
        <div className="flex items-center gap-3">
          <h1 className="glitch-title text-lg font-black tracking-wider text-white sm:text-xl">
            2027 · CASSE-SITE
          </h1>
          <span className="hidden rounded border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-2 py-0.5 text-[11px] font-bold text-[#00F0FF] sm:inline">
            {brokenCount}/{totalTargets} FRAGMENTS
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold tracking-wider">
          <span>
            SCORE <strong className="text-[#00F0FF]">{score.toLocaleString("fr-FR")}</strong>
          </span>
          <span>
            VIES <strong className="text-white">{infiniteLives ? "∞" : lives}</strong>
          </span>
          {latestBonus && (
            <span className="text-[#FF2BD6] uppercase">{latestBonus.label}</span>
          )}
          {utilityButtons(
            "flex h-8 w-8 items-center justify-center border border-[#00F0FF]/60 bg-[#05030D] text-[#00F0FF] hover:bg-[#00F0FF] hover:text-[#05030D]",
            "h-8 border border-[#FF2BD6] bg-[#FF2BD6]/15 px-2.5 text-[11px] font-bold text-[#FF7BE5] hover:bg-[#FF2BD6] hover:text-white"
          )}
        </div>
      </header>
    );
  }

  // Fallback
  return (
    <header
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 ${
        isLight ? "bg-white text-slate-900" : "bg-slate-900 text-white"
      }`}
    >
      <div className="flex items-center gap-3">
        <LucideIcon idOrKey="ui:sparkles" size={18} />
        <span className="font-bold">{year}</span>
      </div>
      <div className="flex items-center gap-3 text-xs font-bold">
        <span>{score} pts</span>
        <span>Vies {infiniteLives ? "∞" : lives}</span>
        {utilityButtons(
          "flex h-8 w-8 items-center justify-center rounded border border-current/25",
          "h-8 rounded bg-indigo-600 px-2.5 text-xs font-bold text-white"
        )}
      </div>
    </header>
  );
}

export function BentoTelemetryStrip({ year }: { year: number }) {
  const [telemetry, setTelemetry] = useState({
    fuelPct: 100,
    verticalSpeed: -1.8,
    angleDeg: 0,
  });
  const [latestBonus, setLatestBonus] = useState<string>("Carburant +");

  useEffect(() => {
    if (year !== 2024) return;
    const unsubTel = EventBus.on("fusee:telemetry", (tel) => setTelemetry(tel));
    const unsubBonus = EventBus.on("bonus:activated", (b) => setLatestBonus(b.label));
    return () => {
      unsubTel();
      unsubBonus();
    };
  }, [year]);

  if (year !== 2024) return null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          VITESSE VERTICALE
        </p>
        <p className="font-era-2024-num mt-1 text-3xl font-bold text-[#7EE08A]">
          {telemetry.verticalSpeed.toFixed(1).replace(".", ",")} m/s
        </p>
      </div>
      <div className="rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">ANGLE</p>
        <p className="font-era-2024-num mt-1 text-3xl font-bold text-white">
          {Math.round(telemetry.angleDeg)}°
        </p>
      </div>
      <div className="rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">BONUS</p>
        <p className="mt-1 text-2xl font-bold text-[#FF7A1A]">{latestBonus}</p>
      </div>
    </div>
  );
}
