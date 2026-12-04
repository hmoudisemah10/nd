"use client";

const YEARS = Array.from({ length: 22 }, (_, i) => 2006 + i);

export interface YearTimelineProps {
  currentYear: number;
  maxYear: number;
  rewindFrom?: number | null;
  tone?: "light" | "dark";
}

export function YearTimeline({
  currentYear,
  maxYear,
  rewindFrom,
  tone = "dark",
}: YearTimelineProps) {
  const isLight = tone === "light";

  return (
    <div className="flex flex-wrap items-center gap-1" aria-label="Progression 2006 à 2027">
      {YEARS.map((year) => {
        const isCurrent = year === currentYear;
        const isReached = year <= maxYear;
        const isRewound =
          rewindFrom !== null &&
          rewindFrom !== undefined &&
          year > currentYear &&
          year <= rewindFrom;

        return (
          <div
            key={year}
            title={String(year)}
            className={`flex h-5 items-center justify-center rounded px-1 text-[10px] font-bold transition-all ${
              isCurrent
                ? isLight
                  ? "scale-110 bg-slate-900 text-white ring-2 ring-cyan-500"
                  : "scale-110 bg-cyan-400 text-slate-950 ring-2 ring-white"
                : isRewound
                ? "animate-pulse bg-rose-500/50 text-rose-100"
                : isReached
                ? isLight
                  ? "bg-indigo-600/20 text-indigo-950"
                  : "bg-indigo-500/40 text-indigo-100"
                : isLight
                ? "bg-slate-900/10 text-slate-600"
                : "bg-white/10 text-slate-400"
            }`}
          >
            {String(year).slice(2)}
          </div>
        );
      })}
    </div>
  );
}
