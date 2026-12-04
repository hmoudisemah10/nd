"use client";

import { createElement } from "react";
import { getInnovationIconName, LUCIDE_ICON_REGISTRY } from "@/game/core/icons";

export interface LucideIconProps {
  idOrKey: string;
  fallbackEmoji?: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  className?: string;
  crispEdges?: boolean;
}

export function LucideIcon({
  idOrKey,
  fallbackEmoji = "✦",
  size = 22,
  strokeWidth = 2,
  color,
  className,
  crispEdges = false,
}: LucideIconProps) {
  const iconName = getInnovationIconName(idOrKey);
  if (!iconName) {
    return (
      <span className={className} aria-hidden="true">
        {fallbackEmoji}
      </span>
    );
  }

  return createElement(LUCIDE_ICON_REGISTRY[iconName], {
    size,
    strokeWidth,
    color,
    className,
    shapeRendering: crispEdges ? "crispEdges" : undefined,
    "aria-hidden": true,
  });
}
