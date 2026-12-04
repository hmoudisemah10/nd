"use client";

import type * as Phaser from "phaser";
import type { GameType } from "@/types/innovation";
import { CasseBriquesScene } from "@/game/scenes/CasseBriquesScene";
import { TrancheToutScene } from "@/game/scenes/TrancheToutScene";
import { LancePierreScene } from "@/game/scenes/LancePierreScene";
import { DemolitionScene } from "@/game/scenes/DemolitionScene";
import { ViseurScene } from "@/game/scenes/ViseurScene";
import { CriePourCasserScene } from "@/game/scenes/CriePourCasserScene";
import { LaserMiroirsScene } from "@/game/scenes/LaserMiroirsScene";
import { PicAGlaceScene } from "@/game/scenes/PicAGlaceScene";
import { FuseeScene } from "@/game/scenes/FuseeScene";
import { BattleRoyaleScene } from "@/game/scenes/BattleRoyaleScene";
import { InvasionCookiesScene } from "@/game/scenes/InvasionCookiesScene";
import { GolfGravitationnelScene } from "@/game/scenes/GolfGravitationnelScene";
import { DefenseAntivirusScene } from "@/game/scenes/DefenseAntivirusScene";
import { FrappeClavierScene } from "@/game/scenes/FrappeClavierScene";
import { GestesMagiquesScene } from "@/game/scenes/GestesMagiquesScene";
import { BossCasseSiteScene } from "@/game/scenes/BossCasseSiteScene";

export type SceneConstructor = new () => Phaser.Scene;

const SCENE_MAP: Record<GameType, { SceneClass: SceneConstructor; key: string }> = {
  "casse-briques": { SceneClass: CasseBriquesScene, key: "CasseBriquesScene" },
  "tranche-tout": { SceneClass: TrancheToutScene, key: "TrancheToutScene" },
  "lance-pierre": { SceneClass: LancePierreScene, key: "LancePierreScene" },
  demolition: { SceneClass: DemolitionScene, key: "DemolitionScene" },
  viseur: { SceneClass: ViseurScene, key: "ViseurScene" },
  "crie-pour-casser": { SceneClass: CriePourCasserScene, key: "CriePourCasserScene" },
  "laser-miroirs": { SceneClass: LaserMiroirsScene, key: "LaserMiroirsScene" },
  "pic-a-glace": { SceneClass: PicAGlaceScene, key: "PicAGlaceScene" },
  fusee: { SceneClass: FuseeScene, key: "FuseeScene" },
  "battle-royale": { SceneClass: BattleRoyaleScene, key: "BattleRoyaleScene" },
  "invasion-cookies": { SceneClass: InvasionCookiesScene, key: "InvasionCookiesScene" },
  "golf-gravitationnel": { SceneClass: GolfGravitationnelScene, key: "GolfGravitationnelScene" },
  "defense-antivirus": { SceneClass: DefenseAntivirusScene, key: "DefenseAntivirusScene" },
  "frappe-clavier": { SceneClass: FrappeClavierScene, key: "FrappeClavierScene" },
  "gestes-magiques": { SceneClass: GestesMagiquesScene, key: "GestesMagiquesScene" },
  "casse-briques-boss": { SceneClass: BossCasseSiteScene, key: "BossCasseSiteScene" },
};

export function getSceneForGame(jeu: GameType): {
  SceneClass: SceneConstructor;
  key: string;
} {
  return SCENE_MAP[jeu] ?? { SceneClass: CasseBriquesScene, key: "CasseBriquesScene" };
}
