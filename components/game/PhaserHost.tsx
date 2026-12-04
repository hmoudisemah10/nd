"use client";

import { useEffect, useRef } from "react";
import * as Phaser from "phaser";
import type { YearData } from "@/types/innovation";
import { getDifficulty } from "@/game/core/difficulty";
import { getTheme } from "@/game/core/themes";
import type { SceneInitData } from "@/game/core/BaseMiniGame";
import { getSceneForGame } from "@/game/registry";

export interface PhaserHostProps {
  yearData: YearData;
  runKey: number;
  infiniteLives: boolean;
  demoMode: boolean;
}

export default function PhaserHost({
  yearData,
  runKey,
  infiniteLives,
  demoMode,
}: PhaserHostProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const yearDataRef = useRef<YearData>(yearData);

  useEffect(() => {
    yearDataRef.current = yearData;
  }, [yearData]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const currentYearData = yearDataRef.current;
    const theme = getTheme(currentYearData.annee, currentYearData.theme);
    const difficulty = getDifficulty(currentYearData.annee);
    const { SceneClass, key } = getSceneForGame(currentYearData.jeu);
    const isBoss = currentYearData.jeu === "casse-briques-boss";

    const initData: SceneInitData = {
      annee: currentYearData.annee,
      innovations: currentYearData.innovations,
      theme,
      difficulty,
      variant: currentYearData.theme,
      infiniteLives,
      demoMode,
    };

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: 960,
      height: 540,
      transparent: isBoss,
      ...(isBoss ? {} : { backgroundColor: theme.background }),
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: "arcade",
        arcade: { gravity: { x: 0, y: 0 }, debug: false },
      },
      scene: [],
      callbacks: {
        postBoot: (bootedGame) => {
          bootedGame.scene.add(key, SceneClass, true, initData);
        },
      },
    });

    return () => {
      game.destroy(true);
    };
  }, [yearData.annee, yearData.jeu, runKey, infiniteLives, demoMode]);

  const isBoss = yearData.jeu === "casse-briques-boss";
  const theme = getTheme(yearData.annee, yearData.theme);

  return (
    <div
      ref={containerRef}
      style={{ backgroundColor: isBoss ? "transparent" : theme.background }}
      className={`aspect-video w-full overflow-hidden transition-all duration-300 ${
        isBoss ? "rounded-2xl bg-transparent" : theme.canvasFrameClass
      }`}
    />
  );
}
