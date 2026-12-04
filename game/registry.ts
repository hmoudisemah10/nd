"use client";

import type * as Phaser from "phaser";
import type { GameType } from "@/types/innovation";
import { CasseBriquesScene } from "@/game/scenes/CasseBriquesScene";
import { PicAGlaceScene } from "@/game/scenes/PicAGlaceScene";
import { DefenseAntivirusScene } from "@/game/scenes/DefenseAntivirusScene";
import { BossCasseSiteScene } from "@/game/scenes/BossCasseSiteScene";

export type SceneConstructor = new () => Phaser.Scene;

const SCENE_MAP: Partial<Record<GameType, SceneConstructor>> = {
  "casse-briques": CasseBriquesScene,
  "pic-a-glace": PicAGlaceScene,
  "defense-antivirus": DefenseAntivirusScene,
  "casse-briques-boss": BossCasseSiteScene,
};

export function getSceneForGame(jeu: GameType): {
  SceneClass: SceneConstructor;
  key: string;
} {
  const SceneClass = SCENE_MAP[jeu] ?? CasseBriquesScene;
  const key = SCENE_MAP[jeu] ? jeu : "casse-briques";
  return {
    SceneClass,
    key,
  };
}
