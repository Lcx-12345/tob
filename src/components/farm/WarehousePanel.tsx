import { Package } from "lucide-react";
import { CROP_ORDER, CROPS } from "@/data/farmData";
import type { CropId } from "@/data/farmData";

interface WarehousePanelProps {
  produce: Record<CropId, number>;
  harvests: number;
  onSell: (cropId: CropId) => void;
  onSellAll: () => void;
}

export function WarehousePanel({ produce, harvests, onSell, onSellAll }: WarehousePanelProps) {
  const rows = CROP_ORDER.filter((cropId) => (produce[cropId] ?? 0) > 0);
  const totalItems = rows.reduce((sum, cropId) => sum + produce[cropId], 0);
  const totalValue = rows.reduce((sum, cropId) => sum + produce[cropId] * CROPS[cropId].sellPrice, 0);

  return (
    <section className="rounded-3xl border border-amber-200 bg-white/90 p-4 shadow-sm">
      <header className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-black text-emerald-900">
          <Package className="h-4 w-4" />
          仓库
        </h2>
        <span className="text-[11px] font-semibold text-stone-400">累计收获 {harvests} 次</span>
      </header>

      {rows.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-3 py-7 text-center text-xs text-stone-400">
          仓库还是空的，去收获作物吧 🌱
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((cropId) => {
            const crop = CROPS[cropId];
            const count = produce[cropId];
            return (
              <li
                key={cropId}
                className="flex items-center gap-2.5 rounded-2xl border border-stone-200 bg-white p-2.5"
              >
                <span className="text-2xl">{crop.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-800">
                    {crop.name} <span className="text-stone-400">×{count}</span>
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {crop.sellPrice} 金币/个 · 共 {count * crop.sellPrice}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSell(cropId)}
                  className="shrink-0 rounded-xl border border-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                >
                  卖出
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={onSellAll}
        disabled={totalItems === 0}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2 text-xs font-bold text-white transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-300"
      >
        全部卖出{totalItems > 0 ? `（+${totalValue} 金币）` : ""}
      </button>
    </section>
  );
}
