"use client";

import dynamic from "next/dynamic";
import type { YearData } from "@/types/innovation";

const PhaserHost = dynamic(() => import("@/components/game/PhaserHost"), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-white/15 bg-slate-950 text-sm text-slate-400">
      Chargement du moteur de jeu...
    </div>
  ),
});

export interface GameCanvasProps {
  yearData: YearData;
  runKey: number;
  infiniteLives: boolean;
  demoMode: boolean;
}

export function GameCanvas(props: GameCanvasProps) {
  return <PhaserHost {...props} />;
}
