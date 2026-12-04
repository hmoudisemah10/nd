"use client";

import { useEffect, useState } from "react";
import type { Innovation } from "@/types/innovation";
import type { PopupStyle } from "@/game/core/themes";
import { LucideIcon } from "@/components/game/LucideIcon";
import { X } from "lucide-react";

export interface InnovationPopupProps {
  innovation: Innovation;
  annee: number;
  popupStyle: PopupStyle;
  onContinue: () => void;
}

const DURATION_MS = 10_000;

export function InnovationPopup({
  innovation,
  annee,
  popupStyle,
  onContinue,
}: InnovationPopupProps) {
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);

  useEffect(() => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const next = Math.max(0, DURATION_MS - elapsed);
      setRemainingMs(next);
      if (next === 0) {
        window.clearInterval(interval);
        onContinue();
      }
    }, 100);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onContinue]);

  const progressPct = Math.round((remainingMs / DURATION_MS) * 100);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isPositive = innovation.type === "positive";
  const badgeText =
    annee === 2027
      ? isPositive
        ? "INNOVATION IMAGINÉE +"
        : "INNOVATION IMAGINÉE −"
      : isPositive
      ? "INNOVATION +"
      : "REVERS DE LA MÉDAILLE −";

  // 2006 — Win95 INFO.EXE beveled window
  if (popupStyle === "retro-2006") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="win95-bevel w-full max-w-lg font-era-2006">
          <div className="flex items-center justify-between bg-[#000080] px-3 py-1.5 text-white">
            <span className="text-xs tracking-wide">INFO.EXE</span>
            <button
              type="button"
              onClick={onContinue}
              aria-label="Fermer"
              className="win95-btn flex h-5 w-5 items-center justify-center text-xs font-bold"
            >
              <X size={12} />
            </button>
          </div>
          <div className="p-5 text-[#111111]">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#404040] bg-[#070A08]">
                <LucideIcon
                  idOrKey={innovation.id}
                  fallbackEmoji={innovation.icone}
                  size={24}
                  color={isPositive ? "#39FF14" : "#FF3DF2"}
                  crispEdges
                />
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold ${
                    isPositive ? "text-[#0B5D1E]" : "text-[#990F52]"
                  }`}
                >
                  {badgeText}
                </p>
                <h2 id="innovation-popup-title" className="mt-1 text-xs font-bold leading-snug">
                  {innovation.nom}
                </h2>
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-[#111111]">{innovation.info}</p>

            <div className="mt-4 flex items-center justify-between gap-4">
              <span className="text-[9px] text-[#333333]">{secondsLeft}s</span>
              <button
                type="button"
                onClick={onContinue}
                className="win95-btn px-6 py-2 text-xs font-bold hover:brightness-95"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2007 — Green SMS Bubble
  if (popupStyle === "sms-2007") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-end bg-slate-900/45 p-6 backdrop-blur-[2px] sm:items-center sm:justify-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2007 w-full max-w-md rounded-3xl border border-[#34A818] bg-gradient-to-b from-[#B4F498] to-[#58CE34] p-6 text-[#0A2906] shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/75 text-[#14532D] shadow-inner">
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={22} />
            </span>
            <div>
              <span className="inline-block rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
                {badgeText}
              </span>
              <h2 id="innovation-popup-title" className="mt-1 text-lg font-bold text-[#052003]">
                {innovation.nom}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm font-medium leading-relaxed text-[#0B2E07]">
            {innovation.info}
          </p>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14532D]">Fermeture ({secondsLeft}s)</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-gradient-to-b from-[#4993EE] to-[#2F7DE0] px-5 py-2 text-xs font-bold text-white shadow hover:brightness-105"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2008 — Web 2.0 Yellow Tooltip #FFF9C4 border #F2B705
  if (popupStyle === "finance-2008") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2008 w-full max-w-md rounded-2xl border-2 border-[#F2B705] bg-[#FFF9C4] p-6 text-slate-900 shadow-2xl">
          <span
            className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white ${
              isPositive ? "bg-[#5BB30E]" : "bg-[#C4121A]"
            }`}
          >
            {badgeText}
          </span>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1E3A5F] shadow-sm">
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={22} />
            </span>
            <h2 id="innovation-popup-title" className="text-lg font-bold text-slate-900">
              {innovation.nom}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-800">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-700">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-gradient-to-b from-[#46A8F0] to-[#1B8AD8] px-5 py-2 text-xs font-bold text-white shadow hover:brightness-105"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2009 — Voxel Parchment #E9D7A8
  if (popupStyle === "voxel-2009") {
    const hashCode = innovation.id
      .split("")
      .reduce((acc, c) => ((acc * 33) ^ c.charCodeAt(0)) >>> 0, 5381)
      .toString(16)
      .padStart(6, "0");
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2009 w-full max-w-lg border-4 border-[#6B4A2B] bg-[#E9D7A8] p-6 text-[#2B1D0E] shadow-[8px_8px_0_#3D2812]">
          <p className="font-mono text-xs text-[#5C4024]">
            bloc #{hashCode}…{annee}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center border-2 border-[#6B4A2B] bg-[#F2B705]">
              <LucideIcon
                idOrKey={innovation.id}
                fallbackEmoji={innovation.icone}
                size={22}
                color="#1E1B18"
                crispEdges
              />
            </span>
            <div>
              <span
                className={`inline-block px-2 py-0.5 text-[11px] font-bold text-white ${
                  isPositive ? "bg-[#2F6B28]" : "bg-[#B91C1C]"
                }`}
              >
                {badgeText}
              </span>
              <h2 id="innovation-popup-title" className="mt-1 text-xl font-bold">
                {innovation.nom}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-base leading-snug text-[#2B1D0E]">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs font-bold">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="border-4 border-[#3D2812] bg-[#5FA83A] px-5 py-1.5 text-sm font-bold text-white hover:bg-[#6CB844]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2010 — Large Tilted Polaroid
  if (popupStyle === "polaroid-2010") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="w-full max-w-md -rotate-1 bg-[#F3E6CF] p-5 pb-7 text-stone-900 shadow-2xl">
          <div
            className={`flex h-28 items-center justify-center ${
              isPositive ? "bg-[#D98A54]" : "bg-[#7F2D2D]"
            }`}
          >
            <LucideIcon
              idOrKey={innovation.id}
              fallbackEmoji={innovation.icone}
              size={44}
              color="#FFFFFF"
            />
          </div>
          <div className="font-era-2010-hand mt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-600">{badgeText}</p>
            <h2 id="innovation-popup-title" className="mt-1 text-2xl font-bold text-stone-900">
              {innovation.nom}
            </h2>
            <p className="mt-2 text-lg leading-snug text-stone-800">{innovation.info}</p>
          </div>
          <div className="mt-5 flex items-center justify-between font-era-2010">
            <span className="text-xs text-stone-700">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-[#4A2F1C] px-5 py-2 text-xs font-bold text-[#F3E6CF] hover:bg-[#5E3C24]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2011 — Dark Linen Card #2E2938
  if (popupStyle === "wave-2011") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2011 w-full max-w-md rounded-2xl border border-[#4A4258] bg-[#2E2938] p-6 text-slate-100 shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#7B3FE4]/30 text-[#B88CFF]">
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={24} />
            </span>
            <div>
              <span
                className={`text-xs font-bold ${
                  isPositive ? "text-[#C4B5FD]" : "text-[#FCA5A5]"
                }`}
              >
                {badgeText}
              </span>
              <h2 id="innovation-popup-title" className="text-lg font-bold text-white">
                {innovation.nom}
              </h2>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-200">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-400">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-[#7B3FE4] px-5 py-2 text-xs font-bold text-white hover:bg-[#8E57EE]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2012 — Full-width Metro Burgundy Notification Bar #A20025
  if (popupStyle === "mars-2012") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/55"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2012 w-full bg-[#A20025] px-8 py-6 text-white shadow-2xl">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center bg-white/15">
                <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={26} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/85">
                  {badgeText}
                </p>
                <h2 id="innovation-popup-title" className="mt-0.5 text-2xl font-light text-white">
                  {innovation.nom}
                </h2>
                <p className="mt-1 max-w-3xl text-sm text-white/95">{innovation.info}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-white/80">{secondsLeft}s</span>
              <button
                type="button"
                onClick={onContinue}
                className="border-2 border-white bg-transparent px-6 py-2 text-sm font-semibold text-white hover:bg-white hover:text-[#A20025]"
              >
                Continuer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2013 — Translucent iOS 7 Card (18px radius + #007AFF button)
  if (popupStyle === "flat-2013") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2013 w-full max-w-md rounded-[18px] bg-white/92 p-6 text-slate-900 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-white ${
                isPositive ? "bg-[#4CD964]" : "bg-[#FF2D55]"
              }`}
            >
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={22} />
            </span>
            <div>
              <p
                className={`text-xs font-bold ${
                  isPositive ? "text-[#15803D]" : "text-[#BE123C]"
                }`}
              >
                {badgeText}
              </p>
              <h2 id="innovation-popup-title" className="text-xl font-normal text-slate-900">
                {innovation.nom}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm font-normal leading-relaxed text-slate-700">
            {innovation.info}
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-5 w-full rounded-xl bg-[#007AFF] py-3 text-sm font-semibold text-white hover:bg-[#0066D6]"
          >
            Continuer ({secondsLeft}s)
          </button>
        </div>
      </div>
    );
  }

  // 2014 — Material Design Dark Gray Bottom Snackbar + Pink #FF4081 OK
  if (popupStyle === "ice-2014") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2014 w-full max-w-3xl rounded bg-[#323232] px-6 py-4 text-white shadow-[0_8px_28px_rgba(0,0,0,0.42)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                <LucideIcon
                  idOrKey={innovation.id}
                  fallbackEmoji={innovation.icone}
                  size={20}
                  color={isPositive ? "#B3E5FC" : "#FF80AB"}
                />
              </span>
              <div>
                <p
                  className={`text-[11px] font-bold uppercase tracking-wider ${
                    isPositive ? "text-[#80D8FF]" : "text-[#FF80AB]"
                  }`}
                >
                  {badgeText}
                </p>
                <h2 id="innovation-popup-title" className="text-base font-medium text-white">
                  {innovation.nom}
                </h2>
                <p className="mt-1 text-sm text-slate-200">{innovation.info}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">{secondsLeft}s</span>
              <button
                type="button"
                onClick={onContinue}
                className="px-4 py-2 text-sm font-bold uppercase tracking-wider text-[#FF4081] hover:bg-white/10 rounded"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2015 — Dark Telemetry Card with green left border & offset shadow
  if (popupStyle === "telemetry-2015") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div
          className={`font-era-2015 w-full max-w-lg border-l-4 bg-[#142033] p-6 text-white shadow-[10px_10px_0_rgba(0,0,0,0.5)] ${
            isPositive ? "border-[#2ECC71]" : "border-[#E74C3C]"
          }`}
        >
          <p className="text-xs font-bold tracking-widest text-[#2ECC71]">
            TÉLÉMÉTRIE · {badgeText}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={24} />
            <h2 id="innovation-popup-title" className="text-2xl font-bold">
              {innovation.nom}
            </h2>
          </div>
          <p className="mt-3 text-base leading-relaxed text-slate-200">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-400">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="bg-[#2ECC71] px-5 py-2 text-sm font-bold text-[#0E1A2B] hover:bg-[#43E086]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2016 — GPS White Notification Card with blue pin badge
  if (popupStyle === "gps-2016") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2016 w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
          <div className="flex items-start gap-3.5">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${
                isPositive ? "bg-[#1E88E5]" : "bg-[#E53935]"
              }`}
            >
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={22} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#1E88E5]">{badgeText}</p>
              <h2 id="innovation-popup-title" className="text-lg font-extrabold text-slate-900">
                {innovation.nom}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{innovation.info}</p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-500">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-[#1E88E5] px-5 py-2 text-xs font-bold text-white hover:bg-[#1565C0]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2017 — Cartoon White Card with 4px black border + solid black offset shadow
  if (popupStyle === "loot-2017") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2017 w-full max-w-md rounded-2xl border-4 border-black bg-white p-6 text-slate-900 shadow-[8px_8px_0_#000000]">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-black bg-[#FFD400]">
              <LucideIcon
                idOrKey={innovation.id}
                fallbackEmoji={innovation.icone}
                size={22}
                color="#111827"
              />
            </span>
            <div>
              <p className="font-era-2017-title text-xl text-[#E11D48]">
                BUTIN : {innovation.nom} {isPositive ? "+" : "−"}
              </p>
              <span className="text-[11px] font-extrabold text-slate-600">{badgeText}</span>
            </div>
          </div>
          <h2 id="innovation-popup-title" className="sr-only">
            {innovation.nom}
          </h2>
          <p className="mt-3 text-sm font-bold leading-relaxed text-slate-800">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-600">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-xl border-2 border-black bg-[#FFD400] px-5 py-2 text-xs font-extrabold text-black shadow-[3px_3px_0_#000] hover:bg-[#FFE44D]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2018 — RGPD White Card with EU Blue top border
  if (popupStyle === "rgpd-2018") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1A4A]/70 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2018 w-full max-w-md rounded-xl border-t-4 border-[#003399] bg-white p-6 text-slate-900 shadow-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#003399]">
            CONSENTEMENT · {badgeText}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#003399] text-[#FFCC00]">
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={20} />
            </span>
            <h2 id="innovation-popup-title" className="text-xl font-bold text-slate-900">
              {innovation.nom}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-500">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-lg bg-[#003399] px-5 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2019 — Dark Mode #1C1C1E border #38383A
  if (popupStyle === "space-2019") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2019 w-full max-w-md rounded-2xl border border-[#38383A] bg-[#1C1C1E] p-6 text-white shadow-2xl">
          <p className="text-xs font-bold text-[#FF9F0A]">SIGNAL REÇU · {badgeText}</p>
          <div className="mt-2 flex items-center gap-3">
            <LucideIcon
              idOrKey={innovation.id}
              fallbackEmoji={innovation.icone}
              size={24}
              color={isPositive ? "#30D158" : "#FF453A"}
            />
            <h2 id="innovation-popup-title" className="text-xl font-bold">
              {innovation.nom}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-400">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-[#FF9F0A] px-5 py-2 text-xs font-bold text-black hover:bg-[#FFB340]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2020 — Neomorphic Raised Card with Inset Icon Well
  if (popupStyle === "lab-2020") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-end bg-[#44506A]/35 p-6 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2020 neomorph-raised w-full max-w-sm rounded-3xl p-6 text-[#44506A]">
          <div className="neomorph-inset flex h-14 w-14 items-center justify-center rounded-2xl">
            <LucideIcon
              idOrKey={innovation.id}
              fallbackEmoji={innovation.icone}
              size={28}
              color={isPositive ? "#0F766E" : "#B91C1C"}
            />
          </div>
          <p
            className={`mt-4 text-xs font-bold uppercase tracking-wider ${
              isPositive ? "text-[#0F766E]" : "text-[#B91C1C]"
            }`}
          >
            {badgeText}
          </p>
          <h2 id="innovation-popup-title" className="mt-1 text-xl font-extrabold text-[#2B3448]">
            {innovation.nom}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#44506A]">{innovation.info}</p>
          <div className="mt-5 h-2 w-full overflow-hidden rounded-full neomorph-inset">
            <div
              className="h-full rounded-full bg-[#4FA58A] transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="neomorph-raised rounded-full px-5 py-2 text-xs font-bold text-[#2B3448] hover:brightness-95"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2021 — Glassmorphism Observation Card
  if (popupStyle === "jwst-2021") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2021 w-full max-w-md rounded-2xl border border-white/25 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-2xl">
          <p className="text-xs font-bold text-[#FFD27A]">OBSERVATION · {badgeText}</p>
          <div className="mt-2 flex items-center gap-3">
            <LucideIcon
              idOrKey={innovation.id}
              fallbackEmoji={innovation.icone}
              size={24}
              color="#FFD27A"
            />
            <h2 id="innovation-popup-title" className="text-xl font-bold">
              {innovation.nom}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-200">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-300">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full border border-[#FFD27A]/60 bg-[#FFD27A]/25 px-5 py-2 text-xs font-bold text-[#FFD27A] hover:bg-[#FFD27A]/35"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2022 — Chat IA Assistant Message
  if (popupStyle === "chat-2022") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2022 w-full max-w-xl rounded-xl border border-white/15 bg-[#343541] p-6 text-[#ECECF1] shadow-2xl">
          <div className="flex items-start gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#2DD4BF] text-[#171717]">
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={20} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#2DD4BF]">{badgeText}</p>
              <h2 id="innovation-popup-title" className="mt-0.5 text-lg font-bold text-white">
                {innovation.nom}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">{innovation.info}</p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-400">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-lg bg-[#2DD4BF] px-5 py-2 text-xs font-bold text-slate-950 hover:bg-[#5EEAD4]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2023 — Spatial Glass Window + Pill Button
  if (popupStyle === "glass-2023") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2023 w-full max-w-md rounded-[30px] border border-white/55 bg-white/30 p-7 text-white shadow-2xl backdrop-blur-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-white/90">{badgeText}</p>
          <div className="mt-2 flex items-center gap-3">
            <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={24} />
            <h2 id="innovation-popup-title" className="text-2xl font-bold text-white">
              {innovation.nom}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-white/95">{innovation.info}</p>
          <div className="mt-6 flex items-center justify-between">
            <span className="text-xs text-white/80">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-white px-6 py-2.5 text-sm font-bold text-slate-900 shadow hover:bg-slate-100"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2024 — Bento Industrial Tile
  if (popupStyle === "mission-2024") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-end bg-black/65 p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2024 w-full max-w-sm rounded-2xl border border-[#2E2E2E] bg-[#1E1E1E] p-6 text-white shadow-2xl">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
              isPositive ? "bg-[#FF7A1A] text-[#121212]" : "bg-[#EF4444] text-white"
            }`}
          >
            {badgeText}
          </span>
          <h2 id="innovation-popup-title" className="mt-4 text-2xl font-bold leading-tight">
            {innovation.nom}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{innovation.info}</p>
          <div className="mt-6 flex items-center justify-center rounded-2xl bg-[#252525] p-5">
            <LucideIcon
              idOrKey={innovation.id}
              fallbackEmoji={innovation.icone}
              size={36}
              color="#FF7A1A"
            />
          </div>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-slate-400">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-xl bg-[#FF7A1A] px-5 py-2 text-xs font-bold text-[#121212] hover:bg-[#FF9447]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2025 — Aurora IA Translucent Pill
  if (popupStyle === "orb-2025") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-start bg-black/45 p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2025 w-full max-w-xl rounded-full border border-white/25 bg-[#1B173A]/90 px-8 py-5 text-white shadow-2xl backdrop-blur-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <LucideIcon
                idOrKey={innovation.id}
                fallbackEmoji={innovation.icone}
                size={24}
                color="#7EF0D4"
              />
              <div>
                <h2 id="innovation-popup-title" className="text-base font-bold text-[#7EF0D4]">
                  {innovation.nom} {isPositive ? "+" : "−"}
                </h2>
                <p className="text-sm text-slate-200">{innovation.info}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-[#7EF0D4] px-5 py-2 text-xs font-bold text-[#0D0B1F] hover:bg-[#A6F7E3]"
            >
              Continuer ({secondsLeft}s)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2026 — Liquid Glass Card
  if (popupStyle === "whiteglass-2026") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A7A6A]/20 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2026 liquid-glass-capsule w-full max-w-md rounded-3xl p-6 text-[#1A2224]">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/80 text-[#0A7A6A]">
              <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={22} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#0A7A6A]">{badgeText}</p>
              <h2 id="innovation-popup-title" className="text-lg font-extrabold text-[#1A2224]">
                {innovation.nom}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#2C383B]">{innovation.info}</p>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0A7A6A]">{secondsLeft}s</span>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-full bg-[#0A7A6A] px-5 py-2 text-xs font-bold text-white hover:bg-[#0D9488]"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2027 — Hologramme Cyan Neon Panel
  if (popupStyle === "holo-2027") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#05030D]/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="innovation-popup-title"
      >
        <div className="font-era-2027 relative w-full max-w-lg border-2 border-[#00F0FF] bg-[#05030D]/95 p-6 text-white shadow-[0_0_35px_rgba(0,240,255,0.38)]">
          <div className="pointer-events-none absolute inset-0 scanlines opacity-40" />
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center border border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]">
                <LucideIcon
                  idOrKey={innovation.id}
                  fallbackEmoji={innovation.icone}
                  size={24}
                  color={isPositive ? "#00F0FF" : "#FF2BD6"}
                />
              </span>
              <div>
                <p
                  className={`text-xs font-bold tracking-wider ${
                    isPositive ? "text-[#FF2BD6]" : "text-[#FF2BD6]"
                  }`}
                >
                  {badgeText}
                </p>
                <h2 id="innovation-popup-title" className="mt-0.5 text-lg font-bold text-white">
                  {innovation.nom}
                </h2>
              </div>
            </div>
            <p className="mt-4 font-sans text-sm leading-relaxed text-slate-200">
              {innovation.info}
            </p>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs text-[#00F0FF]">{secondsLeft}s</span>
              <button
                type="button"
                onClick={onContinue}
                className="border border-[#00F0FF] bg-[#00F0FF] px-5 py-2 text-xs font-bold text-[#05030D] hover:bg-[#5CF6FF]"
              >
                Continuer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="innovation-popup-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-indigo-400/40 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
            <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={24} />
          </span>
          <div>
            <span className="text-xs font-bold text-cyan-300">{badgeText}</span>
            <h2 id="innovation-popup-title" className="text-lg font-extrabold">
              {innovation.nom}
            </h2>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed">{innovation.info}</p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onContinue}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white"
          >
            Continuer ({secondsLeft}s)
          </button>
        </div>
      </div>
    </div>
  );
}
