import type { CSSProperties } from "react";
import { Droplets, Lock } from "lucide-react";
import { CROPS, PLOT_COSTS, getPlotView } from "@/data/farmData";
import type { CropId, PlotState } from "@/data/farmData";
import { cn } from "@/lib/utils";

const SOIL =
  "relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-amber-900/30 bg-gradient-to-b from-[#cf925f] via-[#aa6c3f] to-[#86502d] text-amber-50 shadow-[inset_0_2px_8px_rgba(74,40,17,0.35)]";

const SOIL_LINES: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(0deg, rgba(66,32,10,0.32) 0px, rgba(66,32,10,0.32) 3px, transparent 3px, transparent 18px)",
};

interface FarmPlotProps {
  plot: PlotState;
  index: number;
  now: number;
  selectedSeed: CropId;
  onPlant: (index: number) => void;
  onWater: (index: number) => void;
  onHarvest: (index: number) => void;
  onUnlock: (index: number) => void;
}

export function FarmPlot({ plot, index, now, selectedSeed, onPlant, onWater, onHarvest, onUnlock }: FarmPlotProps) {
  const indexBadge = (
    <span className="absolute left-2 top-1.5 z-10 text-[10px] font-semibold text-amber-100/60">#{index + 1}</span>
  );

  if (!plot.unlocked) {
    return (
      <button
        type="button"
        onClick={() => onUnlock(index)}
        className="group relative flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-amber-400/70 bg-amber-50/80 text-amber-800 transition-colors hover:border-amber-500 hover:bg-amber-100"
      >
        <Lock className="h-5 w-5" />
        <span className="text-xs font-bold">开垦土地</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold">
          🪙 {PLOT_COSTS[index] ?? 0}
        </span>
        {indexBadge}
      </button>
    );
  }

  if (!plot.cropId) {
    const seed = CROPS[selectedSeed];
    return (
      <button
        type="button"
        onClick={() => onPlant(index)}
        className={cn(SOIL, "transition-transform hover:-translate-y-0.5 hover:brightness-105")}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={SOIL_LINES} />
        <span className="relative z-10 text-[11px] font-semibold text-amber-100/80">空地</span>
        <span className="relative z-10 mt-1 inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-1 text-[11px] font-bold">
          <span className="text-sm">{seed.emoji}</span>
          点击播种
        </span>
        {indexBadge}
      </button>
    );
  }

  const crop = CROPS[plot.cropId];
  const view = getPlotView(plot, now);

  if (view.stage === "ripe") {
    return (
      <button
        type="button"
        onClick={() => onHarvest(index)}
        className="relative flex aspect-[4/3] flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#d9a06a] to-[#8a5330] shadow-[0_0_26px_rgba(250,204,21,0.5)] transition-transform hover:-translate-y-0.5"
      >
        <span aria-hidden className="absolute inset-0 bg-amber-300/15" />
        <span className="relative z-10 animate-farm-float text-4xl drop-shadow sm:text-5xl">{crop.emoji}</span>
        <span className="relative z-10 rounded-full bg-amber-300 px-2.5 py-0.5 text-[11px] font-black text-amber-950">
          收获
        </span>
        <span className="absolute right-1.5 top-1.5 z-10 rounded-full bg-amber-400/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-950">
          成熟
        </span>
        {indexBadge}
      </button>
    );
  }

  return (
    <div
      onClick={() => {
        if (!plot.watered) onWater(index);
      }}
      className={cn(SOIL, "p-2", !plot.watered && "cursor-pointer transition-transform hover:-translate-y-0.5")}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={SOIL_LINES} />
      <span className="absolute right-1.5 top-1.5 z-10 rounded-full bg-sky-500/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
        {plot.watered ? "已浇水" : "生长中"}
      </span>
      {indexBadge}

      <span className="relative z-10 mt-2 animate-farm-sway text-3xl drop-shadow sm:text-4xl">
        {view.stage === "sprout" ? "🌱" : "🌿"}
      </span>

      <div className="relative z-10 mt-1 w-full">
        <div className="flex items-center justify-between text-[10px] font-semibold text-amber-50/90">
          <span>{crop.name}</span>
          <span>{view.remainSeconds}s</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/35">
          <div
            className={cn("h-full rounded-full transition-all duration-500", crop.bar)}
            style={{ width: `${Math.max(6, view.progress * 100)}%` }}
          />
        </div>

        {plot.watered ? (
          <p className="mt-1.5 text-center text-[10px] text-sky-100/80">水滴已被吸收</p>
        ) : (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onWater(index);
            }}
            className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg bg-sky-400/90 py-1 text-[10px] font-bold text-sky-950 transition-colors hover:bg-sky-300"
          >
            <Droplets className="h-3 w-3" />
            浇水 -30% 时间
          </button>
        )}
      </div>
    </div>
  );
}
