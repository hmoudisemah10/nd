"use client";

import { getLucideIconComponent } from "@/game/core/icons";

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
  const IconComp = getLucideIconComponent(idOrKey);
  if (!IconComp) {
    return (
      <span className={className} aria-hidden="true">
        {fallbackEmoji}
      </span>
    );
  }

  return (
    <IconComp
      size={size}
      strokeWidth={strokeWidth}
      color={color}
      className={className}
      shapeRendering={crispEdges ? "crispEdges" : undefined}
      aria-hidden="true"
    />
  );
}
