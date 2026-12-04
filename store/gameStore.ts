"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ActiveBonus, LevelOutcome } from "@/types/innovation";

export interface GameState {
  pseudo: string;
  currentYear: number;
  maxYear: number;
  lives: number;
  score: number;
  unlockedInnovations: string[];
  demoMode: boolean;
  infiniteLives: boolean;
  muted: boolean;
  paused: boolean;
  startedAt: number | null;
  brokenInLevel: string[];
  activeBonuses: ActiveBonus[];
  timeRemaining: number | null;
  lastOutcome: LevelOutcome | null;

  setPseudo: (pseudo: string) => void;
  startNewGame: () => void;
  startDemo: (annee: number, infiniteLives?: boolean) => void;
  restartYear: () => void;
  registerHit: (points?: number) => void;
  registerBroken: (innovationId: string, points?: number) => void;
  addScore: (points: number) => void;
  loseLife: () => number;
  setLives: (lives: number) => void;
  setTimeRemaining: (seconds: number | null) => void;
  setActiveBonuses: (bonuses: ActiveBonus[]) => void;
  addActiveBonus: (bonus: ActiveBonus) => void;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  completeLevelSuccess: (timeBonusSeconds?: number) => void;
  failLevel: (reason: "lives" | "question") => void;
  clearOutcome: () => void;
  setInfiniteLives: (enabled: boolean) => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      pseudo: "",
      currentYear: 2006,
      maxYear: 2006,
      lives: 3,
      score: 0,
      unlockedInnovations: [],
      demoMode: false,
      infiniteLives: false,
      muted: false,
      paused: false,
      startedAt: null,
      brokenInLevel: [],
      activeBonuses: [],
      timeRemaining: null,
      lastOutcome: null,

      setPseudo: (pseudo) => set({ pseudo: pseudo.trim().slice(0, 20) }),

      startNewGame: () =>
        set({
          currentYear: 2006,
          lives: 3,
          score: 0,
          demoMode: false,
          infiniteLives: false,
          paused: false,
          startedAt: Date.now(),
          brokenInLevel: [],
          activeBonuses: [],
          timeRemaining: null,
          lastOutcome: null,
        }),

      startDemo: (annee, infiniteLives = true) => {
        const clamped = Math.min(2027, Math.max(2006, annee));
        set({
          currentYear: clamped,
          lives: 3,
          demoMode: true,
          infiniteLives,
          paused: false,
          startedAt: Date.now(),
          brokenInLevel: [],
          activeBonuses: [],
          timeRemaining: null,
          lastOutcome: null,
        });
      },

      restartYear: () =>
        set({
          lives: 3,
          paused: false,
          brokenInLevel: [],
          activeBonuses: [],
          timeRemaining: null,
          lastOutcome: null,
        }),

      registerHit: (points = 10) =>
        set((state) => ({
          score: state.score + points,
        })),

      registerBroken: (innovationId, points = 100) =>
        set((state) => {
          const brokenInLevel = state.brokenInLevel.includes(innovationId)
            ? state.brokenInLevel
            : [...state.brokenInLevel, innovationId];
          const unlockedInnovations = state.unlockedInnovations.includes(innovationId)
            ? state.unlockedInnovations
            : [...state.unlockedInnovations, innovationId];
          return {
            score: state.score + points,
            brokenInLevel,
            unlockedInnovations,
          };
        }),

      addScore: (points) =>
        set((state) => ({
          score: Math.max(0, state.score + points),
        })),

      loseLife: () => {
        const state = get();
        if (state.infiniteLives) {
          return state.lives;
        }
        const nextLives = Math.max(0, state.lives - 1);
        set({ lives: nextLives });
        return nextLives;
      },

      setLives: (lives) => set({ lives: Math.max(0, lives) }),

      setTimeRemaining: (seconds) => set({ timeRemaining: seconds }),

      setActiveBonuses: (bonuses) => set({ activeBonuses: bonuses }),

      addActiveBonus: (bonus) =>
        set((state) => ({
          activeBonuses: [
            ...state.activeBonuses.filter((b) => b.id !== bonus.id),
            bonus,
          ],
        })),

      toggleMute: () => set((state) => ({ muted: !state.muted })),

      setMuted: (muted) => set({ muted }),

      setPaused: (paused) => set({ paused }),

      completeLevelSuccess: (timeBonusSeconds = 0) =>
        set((state) => {
          const timePoints = Math.max(0, Math.round(timeBonusSeconds) * 5);
          const scoreDelta = 500 + timePoints;
          if (state.currentYear >= 2027) {
            return {
              score: state.score + scoreDelta,
              maxYear: 2027,
              paused: false,
              brokenInLevel: [],
              activeBonuses: [],
              timeRemaining: null,
              lastOutcome: {
                status: "victory",
                fromYear: 2027,
                toYear: 2027,
                scoreDelta,
              },
            };
          }
          const nextYear = state.currentYear + 1;
          return {
            score: state.score + scoreDelta,
            currentYear: nextYear,
            maxYear: Math.max(state.maxYear, nextYear),
            lives: 3,
            paused: false,
            brokenInLevel: [],
            activeBonuses: [],
            timeRemaining: null,
            lastOutcome: {
              status: "success",
              fromYear: state.currentYear,
              toYear: nextYear,
              scoreDelta,
            },
          };
        }),

      failLevel: (reason) =>
        set((state) => {
          const fromYear = state.currentYear;
          const toYear = Math.max(2006, fromYear - 2);
          return {
            currentYear: toYear,
            lives: 3,
            paused: false,
            brokenInLevel: [],
            activeBonuses: [],
            timeRemaining: null,
            lastOutcome: {
              status: "failure",
              fromYear,
              toYear,
              reason,
              scoreDelta: 0,
            },
          };
        }),

      clearOutcome: () => set({ lastOutcome: null }),

      setInfiniteLives: (enabled) => set({ infiniteLives: enabled }),
    }),
    {
      name: "casse-site-storage",
      partialize: (state) => ({
        pseudo: state.pseudo,
        currentYear: state.currentYear,
        maxYear: state.maxYear,
        score: state.score,
        unlockedInnovations: state.unlockedInnovations,
        muted: state.muted,
      }),
    }
  )
);
