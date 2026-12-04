"use client";

import type * as Phaser from "phaser";
import type { GameType } from "@/types/innovation";
import { CasseBriquesScene } from "@/game/scenes/CasseBriquesScene";
import { PicAGlaceScene } from "@/game/scenes/PicAGlaceScene";
import { DefenseAntivirusScene } from "@/game/scenes/DefenseAntivirusScene";
import { BossCasseSiteScene } from "@/game/scenes/BossCasseSiteScene";

export type SceneConstructor = new () => Phaser.Scene;

const SCENE_MAP: Partial<Record<GameType, { SceneClass: SceneConstructor; key: string }>> = {
  "casse-briques": { SceneClass: CasseBriquesScene, key: "CasseBriquesScene" },
  "pic-a-glace": { SceneClass: PicAGlaceScene, key: "PicAGlaceScene" },
  "defense-antivirus": { SceneClass: DefenseAntivirusScene, key: "DefenseAntivirusScene" },
  "casse-briques-boss": { SceneClass: BossCasseSiteScene, key: "BossCasseSiteScene" },
};

export function getSceneForGame(jeu: GameType): {
  SceneClass: SceneConstructor;
  key: string;
} {
  return SCENE_MAP[jeu] ?? { SceneClass: CasseBriquesScene, key: "CasseBriquesScene" };
}
