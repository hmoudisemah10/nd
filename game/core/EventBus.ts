"use client";

export interface GameEvents {
  "target:hit": { innovationId: string; remaining: number };
  "target:broken": { innovationId: string };
  "life:lost": { livesLeft: number };
  "level:allBroken": Record<string, never>;
  "bonus:activated": { id: string; label: string; durationMs: number };
  "malus:activated": { id: string; label: string; durationMs: number };
  "score:add": { points: number };
  "timer:tick": { remaining: number | null };
  "game:pause": Record<string, never>;
  "game:resume": Record<string, never>;
  "popup:closed": { innovationId?: string };
  "game:mute": { muted: boolean };
  "demo:breakNext": Record<string, never>;
  "fusee:telemetry": { fuelPct: number; verticalSpeed: number; angleDeg: number };
  "defense:state": { budget: number; freeTowers: number; confinementActive: boolean };
}

type EventKey = keyof GameEvents;
type EventHandler<K extends EventKey> = (payload: GameEvents[K]) => void;

class TypedEventBus {
  private listeners = new Map<EventKey, Set<(payload: never) => void>>();

  on<K extends EventKey>(event: K, handler: EventHandler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const fn = handler as (payload: never) => void;
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  }

  off<K extends EventKey>(event: K, handler: EventHandler<K>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as (payload: never) => void);
  }

  emit<K extends EventKey>(event: K, payload: GameEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      (handler as EventHandler<K>)(payload);
    }
  }

  clearAll(): void {
    this.listeners.clear();
  }
}

export const EventBus = new TypedEventBus();
