"use client";

import { useEffect, useState } from "react";
import type { Innovation } from "@/types/innovation";
import { sound } from "@/game/core/sound";
import { LucideIcon } from "@/components/game/LucideIcon";
import { CheckCircle2, XCircle } from "lucide-react";

export interface ShuffledChoice {
  text: string;
  isCorrect: boolean;
}

export interface QuestionPopupProps {
  annee: number;
  innovation: Innovation;
  choices: ShuffledChoice[];
  onComplete: (result: {
    correct: boolean;
    innovationId: string;
  }) => void;
}

export function buildQuestionChoices(innovation: Innovation): ShuffledChoice[] {
  const list = innovation.question.choix.map((text, idx) => ({
    text,
    isCorrect: idx === innovation.question.reponse,
  }));
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function QuestionPopup({
  annee,
  innovation,
  choices,
  onComplete,
}: QuestionPopupProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const answered = selectedIndex !== null;
  const isCorrect = answered ? choices[selectedIndex]?.isCorrect ?? false : false;

  useEffect(() => {
    if (!answered) return;
    const timer = window.setTimeout(() => {
      onComplete({
        correct: isCorrect,
        innovationId: innovation.id,
      });
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [answered, isCorrect, innovation.id, onComplete]);

  const handlePick = (idx: number) => {
    if (answered) return;
    setSelectedIndex(idx);
    if (choices[idx].isCorrect) {
      sound.playSuccess();
    } else {
      sound.playFail();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-popup-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-indigo-400/40 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <LucideIcon idOrKey={innovation.id} fallbackEmoji={innovation.icone} size={24} />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Question de validation • {annee}
            </p>
            <h2 id="question-popup-title" className="text-lg font-extrabold text-white">
              {innovation.question.texte}
            </h2>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          {choices.map((choice, idx) => {
            let style =
              "border-white/15 bg-slate-800/80 text-slate-100 hover:border-indigo-400 hover:bg-slate-800";
            if (answered) {
              if (choice.isCorrect) {
                style = "border-emerald-400 bg-emerald-500/25 text-emerald-200";
              } else if (idx === selectedIndex) {
                style = "border-rose-400 bg-rose-500/25 text-rose-200";
              } else {
                style = "border-white/10 bg-slate-800/40 text-slate-400 opacity-60";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => handlePick(idx)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${style}`}
              >
                <span>{choice.text}</span>
                {answered && choice.isCorrect && <CheckCircle2 size={18} className="text-emerald-400" />}
                {answered && !choice.isCorrect && idx === selectedIndex && <XCircle size={18} className="text-rose-400" />}
              </button>
            );
          })}
        </div>

        {answered && (
          <div
            className={`mt-5 rounded-xl border p-4 text-sm ${
              isCorrect
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                : "border-rose-400/40 bg-rose-500/15 text-rose-100"
            }`}
          >
            <p className="font-bold">
              {isCorrect
                ? "Bonne réponse ! (+500 points) — Passage à la suite dans 3 s..."
                : "Mauvaise réponse ! Recul de 2 ans dans 3 s..."}
            </p>
            <p className="mt-1 text-xs opacity-90">{innovation.info}</p>
          </div>
        )}
      </div>
    </div>
  );
}
