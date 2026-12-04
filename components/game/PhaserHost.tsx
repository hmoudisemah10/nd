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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const theme = getTheme(yearData.annee, yearData.theme);
    const difficulty = getDifficulty(yearData.annee);
    const { SceneClass, key } = getSceneForGame(yearData.jeu);
    const isBoss = yearData.jeu === "casse-briques-boss";

    const useMatter =
      yearData.jeu === "lance-pierre" ||
      yearData.jeu === "demolition" ||
      yearData.jeu === "fusee";

    const initData: SceneInitData = {
      annee: yearData.annee,
      innovations: yearData.innovations,
      theme,
      difficulty,
      variant: yearData.theme,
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
      physics: useMatter
        ? {
            default: "matter",
            matter: { gravity: { x: 0, y: 1 } },
          }
        : {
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
  }, [yearData, runKey, infiniteLives, demoMode]);

  const isBoss = yearData.jeu === "casse-briques-boss";

  return (
    <div
      ref={containerRef}
      className={`aspect-video w-full overflow-hidden rounded-2xl ${
        isBoss ? "bg-transparent" : "border border-white/15 bg-slate-950 shadow-2xl"
      }`}
    />
  );
}
