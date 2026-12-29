import { Coins, Store } from "lucide-react";
import { CROP_ORDER, CROPS, formatDuration } from "@/data/farmData";
import type { CropId } from "@/data/farmData";
import { cn } from "@/lib/utils";

interface SeedShopProps {
  coins: number;
  level: number;
  seeds: Record<CropId, number>;
  selectedSeed: CropId;
  onSelect: (cropId: CropId) => void;
  onBuy: (cropId: CropId) => void;
}

export function SeedShop({ coins, level, seeds, selectedSeed, onSelect, onBuy }: SeedShopProps) {
  return (
    <section className="rounded-3xl border border-amber-200 bg-white/90 p-4 shadow-sm">
      <header className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-black text-emerald-900">
          <Store className="h-4 w-4" />
          种子商店
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
          <Coins className="h-3.5 w-3.5" />
          {coins.toLocaleString()}
        </span>
      </header>
      <p className="mt-1 text-[11px] text-stone-500">点卡片选种子，买好后去农田播种。</p>

      <div className="mt-3 max-h-[360px] space-y-2 overflow-y-auto pr-1">
        {CROP_ORDER.map((cropId) => {
          const crop = CROPS[cropId];
          const locked = level < crop.unlockLevel;
          const owned = seeds[cropId] ?? 0;
          const selected = cropId === selectedSeed;
          const affordable = coins >= crop.seedPrice;

          return (
            <div
              key={cropId}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(cropId)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(cropId);
                }
              }}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 transition-all",
                selected
                  ? "border-emerald-500 bg-emerald-50 shadow-sm"
                  : "border-stone-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40",
                locked && "opacity-70"
              )}
            >
              <span className="text-2xl">{crop.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="text-sm font-bold text-stone-800">{crop.name}</span>
                  {locked ? (
                    <span className="rounded bg-stone-200 px-1 py-0.5 text-[10px] font-bold text-stone-600">
                      Lv.{crop.unlockLevel} 解锁
                    </span>
                  ) : (
                    <span className="text-[10px] text-stone-400">持有 {owned}</span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500">
                  🪙 {crop.seedPrice} · {formatDuration(crop.growSeconds)} · 售 {crop.sellPrice}/个
                </p>
              </div>
              <button
                type="button"
                disabled={locked || !affordable}
                onClick={(event) => {
                  event.stopPropagation();
                  onBuy(cropId);
                }}
                className="shrink-0 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                买 1 颗
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
