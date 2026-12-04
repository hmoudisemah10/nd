"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  getDataset,
  getInnovationById,
  getYearData,
  loadDatasetFromSupabaseWithFallback,
} from "@/lib/data";
import {
  recordAnswerToSupabase,
  recordGamePartyToSupabase,
  syncProgressionToSupabase,
} from "@/lib/supabase/sync";
import { useGameStore } from "@/store/gameStore";
import { EventBus } from "@/game/core/EventBus";
import { getTheme } from "@/game/core/themes";
import { sound } from "@/game/core/sound";
import { GameCanvas } from "@/components/game/GameCanvas";
import { NationalSiteContent } from "@/components/site/NationalSiteContent";
import { Hud } from "@/components/game/Hud";
import { LevelIntro } from "@/components/game/LevelIntro";
import { InnovationPopup } from "@/components/game/InnovationPopup";
import {
  buildQuestionChoices,
  QuestionPopup,
  type ShuffledChoice,
} from "@/components/game/QuestionPopup";
import { GameOverlay } from "@/components/game/GameOverlay";
import type { Innovation, InnovationsDataset } from "@/types/innovation";

interface ActiveQuestion {
  innovation: Innovation;
  choices: ShuffledChoice[];
}

function PlayController({
  queryYearParam,
  queryDemoParam,
}: {
  queryYearParam: string | null;
  queryDemoParam: string | null;
}) {
  const {
    pseudo,
    currentYear,
    maxYear,
    lives,
    score,
    unlockedInnovations,
    startedAt,
    demoMode,
    infiniteLives,
    muted,
    paused,
    brokenInLevel,
    activeBonuses,
    timeRemaining,
    lastOutcome,
    startDemo,
    startNewGame,
    restartYear,
    registerHit,
    registerBroken,
    addScore,
    loseLife,
    setTimeRemaining,
    addActiveBonus,
    toggleMute,
    setPaused,
    completeLevelSuccess,
    failLevel,
    clearOutcome,
  } = useGameStore();

  const [dataset, setDataset] = useState<InnovationsDataset>(() => getDataset());
  const [runKey, setRunKey] = useState(0);
  const [introOpen, setIntroOpen] = useState(true);
  const [activePopupInnovation, setActivePopupInnovation] = useState<Innovation | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ActiveQuestion | null>(null);

  useEffect(() => {
    let active = true;
    loadDatasetFromSupabaseWithFallback().then(({ dataset: loaded, source }) => {
      if (active && source === "supabase") {
        setDataset(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!queryYearParam) return;
    const parsed = Number(queryYearParam);
    if (!Number.isInteger(parsed) || parsed < 2006 || parsed > 2027) return;

    if (queryDemoParam === "1") {
      startDemo(parsed, true);
    } else {
      useGameStore.setState({
        currentYear: parsed,
        lives: 3,
        brokenInLevel: [],
        activeBonuses: [],
        paused: false,
        lastOutcome: null,
      });
    }
  }, [queryYearParam, queryDemoParam, startDemo]);

  // Sync progression to Supabase (non-blocking, skipped in demo mode)
  useEffect(() => {
    if (demoMode) return;
    const timer = window.setTimeout(() => {
      void syncProgressionToSupabase({
        pseudo,
        anneeActuelle: currentYear,
        anneeMax: maxYear,
        innovationsDebloquees: unlockedInnovations,
        score,
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [demoMode, pseudo, currentYear, maxYear, unlockedInnovations, score]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  const yearData = useMemo(() => getYearData(currentYear, dataset), [currentYear, dataset]);
  const theme = useMemo(
    () => getTheme(yearData.annee, yearData.theme),
    [yearData.annee, yearData.theme]
  );

  useEffect(() => {
    const unsubHit = EventBus.on("target:hit", () => {
      registerHit(10);
    });

    const unsubBroken = EventBus.on("target:broken", ({ innovationId }) => {
      registerBroken(innovationId, 100);
      const inn =
        yearData.innovations.find((i) => i.id === innovationId) ??
        getInnovationById(innovationId);
      if (inn) {
        setActivePopupInnovation(inn);
      } else {
        EventBus.emit("popup:closed", { innovationId });
      }
    });

    const unsubLife = EventBus.on("life:lost", () => {
      const remaining = loseLife();
      if (remaining <= 0 && !useGameStore.getState().infiniteLives) {
        sound.playFail();
        failLevel("lives");
      }
    });

    const unsubAllBroken = EventBus.on("level:allBroken", () => {
      const brokenSet = new Set(useGameStore.getState().brokenInLevel);
      const candidates = yearData.innovations.filter((inn) => brokenSet.has(inn.id));
      const pool = candidates.length > 0 ? candidates : yearData.innovations;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      setActiveQuestion({
        innovation: chosen,
        choices: buildQuestionChoices(chosen),
      });
    });

    const unsubScore = EventBus.on("score:add", ({ points }) => {
      addScore(points);
    });

    const unsubTimer = EventBus.on("timer:tick", ({ remaining }) => {
      setTimeRemaining(remaining);
    });

    const unsubBonus = EventBus.on("bonus:activated", ({ id, label, durationMs }) => {
      addActiveBonus({
        id,
        label,
        kind: "bonus",
        expiresAt: durationMs > 0 ? Date.now() + durationMs : null,
      });
    });

    const unsubMalus = EventBus.on("malus:activated", ({ id, label, durationMs }) => {
      addActiveBonus({
        id,
        label,
        kind: "malus",
        expiresAt: durationMs > 0 ? Date.now() + durationMs : null,
      });
    });

    return () => {
      unsubHit();
      unsubBroken();
      unsubLife();
      unsubAllBroken();
      unsubScore();
      unsubTimer();
      unsubBonus();
      unsubMalus();
    };
  }, [
    yearData,
    registerHit,
    registerBroken,
    loseLife,
    failLevel,
    addScore,
    setTimeRemaining,
    addActiveBonus,
  ]);

  const handleTogglePause = useCallback(() => {
    if (introOpen || activePopupInnovation || activeQuestion || lastOutcome) {
      return;
    }
    const next = !paused;
    setPaused(next);
    EventBus.emit(next ? "game:pause" : "game:resume", {});
  }, [introOpen, activePopupInnovation, activeQuestion, lastOutcome, paused, setPaused]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    toggleMute();
    sound.setMuted(next);
    EventBus.emit("game:mute", { muted: next });
  }, [muted, toggleMute]);

  const handleBreakNextDemo = useCallback(() => {
    if (!demoMode || introOpen || activePopupInnovation || activeQuestion || lastOutcome || paused) {
      return;
    }
    EventBus.emit("demo:breakNext", {});
  }, [demoMode, introOpen, activePopupInnovation, activeQuestion, lastOutcome, paused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const isTypingGame = yearData.jeu === "frappe-clavier" || yearData.annee === 2025;
      const key = e.key.toLowerCase();
      if (e.key === "Escape" || (key === "p" && !isTypingGame)) {
        e.preventDefault();
        handleTogglePause();
      } else if (key === "m" && !isTypingGame) {
        e.preventDefault();
        handleToggleMute();
      } else if (key === "n" && demoMode && !isTypingGame) {
        e.preventDefault();
        handleBreakNextDemo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    yearData.jeu,
    yearData.annee,
    demoMode,
    handleTogglePause,
    handleToggleMute,
    handleBreakNextDemo,
  ]);

  const handleContinuePopup = useCallback(() => {
    const closedId = activePopupInnovation?.id;
    setActivePopupInnovation(null);
    EventBus.emit("popup:closed", { innovationId: closedId });
  }, [activePopupInnovation]);

  const handleQuestionComplete = useCallback(
    ({ correct, innovationId }: { correct: boolean; innovationId: string }) => {
      setActiveQuestion(null);
      if (!demoMode) {
        void recordAnswerToSupabase(innovationId, correct, pseudo);
      }

      if (correct) {
        if (currentYear >= 2027) {
          sound.playVictory();
        }
        const timeSec = timeRemaining ?? 0;
        completeLevelSuccess(timeSec);

        if (!demoMode && currentYear >= 2027) {
          const finalScore = useGameStore.getState().score;
          const duration = startedAt ? Math.round((Date.now() - startedAt) / 1000) : null;
          void recordGamePartyToSupabase({
            pseudo,
            anneeAtteinte: 2027,
            score: finalScore,
            victoire: true,
            dureeSecondes: duration,
          });
        }
      } else {
        failLevel("question");
      }
    },
    [demoMode, pseudo, currentYear, timeRemaining, startedAt, completeLevelSuccess, failLevel]
  );

  const handleCloseIntro = useCallback(() => {
    setIntroOpen(false);
  }, []);

  const handleRestartYear = useCallback(() => {
    restartYear();
    setActivePopupInnovation(null);
    setActiveQuestion(null);
    setIntroOpen(true);
    setRunKey((k) => k + 1);
  }, [restartYear]);

  const handleAdvanceOrRetry = useCallback(() => {
    clearOutcome();
    setActivePopupInnovation(null);
    setActiveQuestion(null);
    setIntroOpen(true);
    setRunKey((k) => k + 1);
  }, [clearOutcome]);

  const handlePlayAgainVictory = useCallback(() => {
    startNewGame();
    setActivePopupInnovation(null);
    setActiveQuestion(null);
    setIntroOpen(true);
    setRunKey((k) => k + 1);
  }, [startNewGame]);

  const isLight = theme.tone === "light";

  return (
    <div
      className={`min-h-screen px-4 py-4 transition-all duration-500 md:px-6 ${theme.cssClass} ${
        isLight ? "text-slate-900" : "text-slate-100"
      }`}
      style={{ background: theme.pageBackground }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <Hud
          year={yearData.annee}
          maxYear={maxYear}
          lives={lives}
          infiniteLives={infiniteLives}
          score={score}
          timeRemaining={timeRemaining}
          activeBonuses={activeBonuses}
          brokenCount={brokenInLevel.length}
          totalTargets={yearData.innovations.length}
          muted={muted}
          demoMode={demoMode}
          theme={theme}
          onPause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onBreakNextDemo={demoMode ? handleBreakNextDemo : undefined}
        />

        <p
          className={`rounded-xl border px-3 py-2 text-center text-xs md:hidden ${
            isLight
              ? "border-amber-600/30 bg-amber-500/15 text-amber-950"
              : "border-amber-400/20 bg-amber-500/10 text-amber-200"
          }`}
        >
          Astuce : l&apos;expérience est optimisée sur ordinateur (certains jeux utilisent le clavier).
        </p>

        <main className="relative">
          {yearData.jeu === "casse-briques-boss" ? (
            <div
              data-boss-stage="true"
              className="relative aspect-video w-full overflow-hidden rounded-2xl border border-cyan-400/40 bg-slate-950 shadow-[0_0_40px_rgba(6,182,212,0.2)]"
            >
              <div className="absolute inset-0 z-0">
                <NationalSiteContent
                  bossMode
                  reconstructed={lastOutcome?.status === "victory"}
                />
              </div>
              <div className="relative z-10 h-full w-full">
                {!introOpen && !lastOutcome ? (
                  <GameCanvas
                    yearData={yearData}
                    runKey={runKey}
                    infiniteLives={infiniteLives}
                    demoMode={demoMode}
                  />
                ) : null}
              </div>
            </div>
          ) : !introOpen && !lastOutcome ? (
            <GameCanvas
              yearData={yearData}
              runKey={runKey}
              infiniteLives={infiniteLives}
              demoMode={demoMode}
            />
          ) : (
            <div
              style={{ backgroundColor: theme.background }}
              className={`flex aspect-video w-full items-center justify-center text-sm ${
                isLight ? "text-slate-600" : "text-slate-300"
              } ${theme.canvasFrameClass}`}
            >
              Préparation de l&apos;année {yearData.annee}...
            </div>
          )}
        </main>
      </div>

      {introOpen && !lastOutcome && (
        <LevelIntro
          yearData={yearData}
          theme={theme}
          onStart={handleCloseIntro}
        />
      )}

      {activePopupInnovation && (
        <InnovationPopup
          innovation={activePopupInnovation}
          annee={yearData.annee}
          popupStyle={theme.popupStyle}
          onContinue={handleContinuePopup}
        />
      )}

      {activeQuestion && (
        <QuestionPopup
          annee={yearData.annee}
          innovation={activeQuestion.innovation}
          choices={activeQuestion.choices}
          onComplete={handleQuestionComplete}
        />
      )}

      <GameOverlay
        paused={paused}
        outcome={lastOutcome}
        currentYear={currentYear}
        maxYear={maxYear}
        score={score}
        onResume={() => {
          setPaused(false);
          EventBus.emit("game:resume", {});
        }}
        onRestartYear={handleRestartYear}
        onNextLevel={handleAdvanceOrRetry}
        onRetryAfterFailure={handleAdvanceOrRetry}
        onPlayAgainVictory={handlePlayAgainVictory}
      />
    </div>
  );
}

function PlayPageWithParams() {
  const searchParams = useSearchParams();
  const queryYearParam = searchParams.get("annee");
  const queryDemoParam = searchParams.get("demo");
  const routeKey = `${queryYearParam ?? "default"}-${queryDemoParam ?? "0"}`;

  return (
    <PlayController
      key={routeKey}
      queryYearParam={queryYearParam}
      queryDemoParam={queryDemoParam}
    />
  );
}

export default function JouerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
          Chargement du niveau...
        </div>
      }
    >
      <PlayPageWithParams />
    </Suspense>
  );
}
