import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Sparkles, Sprout, Sun } from "lucide-react";
import { toast } from "sonner";
import { FarmPlot } from "@/components/farm/FarmPlot";
import { SeedShop } from "@/components/farm/SeedShop";
import { WarehousePanel } from "@/components/farm/WarehousePanel";
import { CROPS, PLOT_COUNT, getPlotView, xpProgress } from "@/data/farmData";
import type { CropId } from "@/data/farmData";
import { useFarmStore } from "@/store/farmStore";
import type { ActionResult } from "@/store/farmStore";

export default function FarmPage() {
  const farm = useFarmStore();
  const [selectedSeed, setSelectedSeed] = useState<CropId>("cabbage");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { level, current, needed, percent } = xpProgress(farm.xp);

  const views = useMemo(() => farm.plots.map((plot) => getPlotView(plot, now)), [farm.plots, now]);
  const unlockedCount = farm.plots.filter((plot) => plot.unlocked).length;
  const growingCount = views.filter((view) => view.stage === "sprout" || view.stage === "growing").length;
  const ripeCount = views.filter((view) => view.stage === "ripe").length;
  const selectedCrop = CROPS[selectedSeed];

  const notifyAction = (result: ActionResult) => {
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  };

  const notifyBatch = (result: ActionResult) => {
    if (result.ok) toast.success(result.message);
    else toast.info(result.message);
  };

  const handlePlant = (index: number) => notifyAction(farm.plant(index, selectedSeed));
  const handleWater = (index: number) => notifyAction(farm.water(index));
  const handleHarvest = (index: number) => notifyAction(farm.harvest(index));
  const handleUnlock = (index: number) => notifyAction(farm.unlockPlot(index));
  const handleBuy = (cropId: CropId) => notifyAction(farm.buySeed(cropId));

  const handleSelectSeed = (cropId: CropId) => {
    const crop = CROPS[cropId];
    if (level < crop.unlockLevel) {
      toast.error(`${crop.name}需要 Lv.${crop.unlockLevel} 才能种植`);
      return;
    }
    setSelectedSeed(cropId);
    if ((farm.seeds[cropId] ?? 0) <= 0) {
      toast.info(`还没有${crop.name}种子，先在商店买一颗吧`);
    }
  };

  const handleReset = () => {
    if (!window.confirm("确定清空农场并重新开始吗？金币、作物和土地都会重置。")) return;
    farm.reset();
    setSelectedSeed("cabbage");
    toast.success("农场已重置，重新开始种菜吧");
  };

  return (
    <div className="min-h-screen bg-[#f4f7e9] pb-16 text-stone-800">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <section className="relative overflow-hidden rounded-[28px] border-4 border-amber-200/80 bg-gradient-to-b from-sky-300 via-sky-100 to-lime-100 px-4 pb-6 pt-6 shadow-[0_24px_60px_-30px_rgba(22,101,52,0.55)] sm:px-7">
          <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-yellow-300/70 blur-md" />
          <div className="pointer-events-none absolute right-10 top-5 h-16 w-16 rounded-full bg-yellow-200 shadow-[0_0_50px_18px_rgba(253,224,71,0.55)]" />
          <div className="pointer-events-none absolute left-10 top-6 flex animate-farm-drift gap-1.5 opacity-90">
            <span className="h-6 w-16 rounded-full bg-white/85" />
            <span className="mt-2 h-5 w-10 rounded-full bg-white/85" />
          </div>
          <div className="pointer-events-none absolute left-1/2 top-12 h-4 w-20 rounded-full bg-white/50" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-lime-300/80 via-lime-200/40 to-transparent" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-800">
                <Sun className="h-3.5 w-3.5" />
                经典农场 · 种菜致富
              </span>

              <div className="mt-3 inline-flex -rotate-1 items-center gap-2 rounded-2xl border-4 border-amber-700/40 bg-amber-100 px-4 py-2 shadow-[0_6px_0_rgba(120,53,15,0.25)]">
                <span className="text-3xl">🌾</span>
                <h1 className="text-2xl font-black tracking-wide text-amber-900 sm:text-3xl">QQ 农场</h1>
              </div>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-emerald-950/70">
                买种子、播种、浇水、收获，再把收成卖出去。作物按真实时间生长，关掉页面也不会耽误。
              </p>
            </div>

            <div className="w-full max-w-xs rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-500">我的金币</span>
                <span className="inline-flex items-center gap-1.5 text-2xl font-black text-amber-600">
                  <span>🪙</span>
                  {farm.coins.toLocaleString()}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-bold text-emerald-800">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5">Lv.{level}</span>
                <span className="text-[11px] font-semibold text-stone-500">
                  {needed === 0 ? "已满级" : `${current}/${needed} 经验`}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-lime-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                累计收获 {farm.harvests} 次 · 浇水 {farm.waterings} 次
              </p>
            </div>
          </div>
        </section>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_336px]">
          <section className="rounded-3xl border border-amber-200 bg-white/85 p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-black text-emerald-900">
                  <Sprout className="h-5 w-5" />
                  我的农田
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  已开垦 {unlockedCount}/{PLOT_COUNT} · 生长中 {growingCount} · 可收获 {ripeCount}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => notifyBatch(farm.waterAll())}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-100"
                >
                  💧 一键浇水
                </button>
                <button
                  type="button"
                  onClick={() => notifyBatch(farm.harvestAll())}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-100"
                >
                  🧺 一键收获
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <span className="text-base">{selectedCrop.emoji}</span>
                当前种子：{selectedCrop.name}
              </span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                持有 {farm.seeds[selectedSeed] ?? 0} 颗
              </span>
              <span className="w-full text-[11px] text-emerald-700/70 sm:ml-auto sm:w-auto">
                点击空地播种 · 点击成长中的作物浇水
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {farm.plots.map((plot, index) => (
                <FarmPlot
                  key={plot.id}
                  plot={plot}
                  index={index}
                  now={now}
                  selectedSeed={selectedSeed}
                  onPlant={handlePlant}
                  onWater={handleWater}
                  onHarvest={handleHarvest}
                  onUnlock={handleUnlock}
                />
              ))}
            </div>

            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              💡 小贴士：浇水能缩短 30% 生长时间；作物成熟后会发光，记得及时收获；把收成卖给仓库，就能买更值钱的种子。
            </p>
          </section>

          <aside className="space-y-4">
            <SeedShop
              coins={farm.coins}
              level={level}
              seeds={farm.seeds}
              selectedSeed={selectedSeed}
              onSelect={handleSelectSeed}
              onBuy={handleBuy}
            />
            <WarehousePanel
              produce={farm.produce}
              harvests={farm.harvests}
              onSell={(cropId) => notifyAction(farm.sellProduce(cropId))}
              onSellAll={() => notifyAction(farm.sellAll())}
            />
          </aside>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            本地存档 · 作物成长进度会自动保存
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-1 font-semibold text-stone-500 transition-colors hover:bg-white"
          >
            <RotateCcw className="h-3 w-3" />
            重置农场
          </button>
        </div>
      </div>
    </div>
  );
}
