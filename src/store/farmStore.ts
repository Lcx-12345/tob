import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  CROPS,
  PLOT_COSTS,
  PLOT_COUNT,
  createEmptyProduce,
  createEmptySeeds,
  createInitialPlots,
  getPlotView,
  levelFromXp,
  randomYield,
} from "@/data/farmData";
import type { CropId, PlotState } from "@/data/farmData";

export interface ActionResult {
  ok: boolean;
  message: string;
}

interface FarmData {
  coins: number;
  xp: number;
  seeds: Record<CropId, number>;
  produce: Record<CropId, number>;
  plots: PlotState[];
  harvests: number;
  waterings: number;
}

interface FarmActions {
  buySeed: (cropId: CropId) => ActionResult;
  plant: (index: number, cropId: CropId) => ActionResult;
  water: (index: number) => ActionResult;
  harvest: (index: number) => ActionResult;
  waterAll: () => ActionResult;
  harvestAll: () => ActionResult;
  sellProduce: (cropId: CropId) => ActionResult;
  sellAll: () => ActionResult;
  unlockPlot: (index: number) => ActionResult;
  reset: () => void;
}

export type FarmState = FarmData & FarmActions;

const WATER_BONUS_RATE = 0.3;

const initialData = (): FarmData => ({
  coins: 300,
  xp: 0,
  seeds: { ...createEmptySeeds(), cabbage: 4, carrot: 2 },
  produce: createEmptyProduce(),
  plots: createInitialPlots(),
  harvests: 0,
  waterings: 0,
});

const fail = (message: string): ActionResult => ({ ok: false, message });

export const useFarmStore = create<FarmState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      buySeed: (cropId) => {
        const state = get();
        const crop = CROPS[cropId];
        const level = levelFromXp(state.xp);

        if (level < crop.unlockLevel) {
          return fail(`${crop.name}种子需要 Lv.${crop.unlockLevel} 才能购买`);
        }
        if (state.coins < crop.seedPrice) {
          return fail(`金币不足，${crop.name}种子需要 ${crop.seedPrice} 金币`);
        }

        set({
          coins: state.coins - crop.seedPrice,
          seeds: { ...state.seeds, [cropId]: (state.seeds[cropId] ?? 0) + 1 },
        });
        return { ok: true, message: `买下 1 颗${crop.name}种子（-${crop.seedPrice} 金币）` };
      },

      plant: (index, cropId) => {
        const state = get();
        const plot = state.plots[index];
        if (!plot) return fail("这块地不存在");
        if (!plot.unlocked) return fail("这块土地还没开垦");
        if (plot.cropId) return fail("这块地已经种上作物了");

        const crop = CROPS[cropId];
        const level = levelFromXp(state.xp);
        if (level < crop.unlockLevel) {
          return fail(`${crop.name}需要 Lv.${crop.unlockLevel} 才能种植`);
        }

        const owned = state.seeds[cropId] ?? 0;
        if (owned <= 0) return fail(`还没有${crop.name}种子，先去商店买一颗吧`);

        set({
          seeds: { ...state.seeds, [cropId]: owned - 1 },
          plots: state.plots.map((item, i) =>
            i === index
              ? { ...item, cropId, plantedAt: Date.now(), bonusMs: 0, watered: false }
              : item
          ),
        });
        return { ok: true, message: `种下了${crop.name}，大约 ${crop.growSeconds} 秒后成熟` };
      },

      water: (index) => {
        const state = get();
        const plot = state.plots[index];
        if (!plot) return fail("这块地不存在");
        if (!plot.cropId) return fail("这块地还没有作物");
        if (plot.watered) return fail("已经浇过水啦，让它慢慢长吧");

        const view = getPlotView(plot, Date.now());
        if (view.stage === "ripe") return fail("作物已经成熟，直接收获吧");

        const bonus = CROPS[plot.cropId].growSeconds * 1000 * WATER_BONUS_RATE;
        set({
          plots: state.plots.map((item, i) =>
            i === index ? { ...item, bonusMs: item.bonusMs + bonus, watered: true } : item
          ),
          waterings: state.waterings + 1,
        });
        return { ok: true, message: `浇水成功，${CROPS[plot.cropId].name}生长时间缩短 30%` };
      },

      harvest: (index) => {
        const state = get();
        const plot = state.plots[index];
        if (!plot) return fail("这块地不存在");
        if (!plot.cropId) return fail("这块地还没有作物");

        const view = getPlotView(plot, Date.now());
        if (view.stage !== "ripe") {
          return fail(`还没成熟，大约还需要 ${view.remainSeconds} 秒`);
        }

        const crop = CROPS[plot.cropId];
        const amount = randomYield(crop);
        const levelBefore = levelFromXp(state.xp);
        const levelAfter = levelFromXp(state.xp + crop.xp);
        const levelTip = levelAfter > levelBefore ? `，升级到 Lv.${levelAfter}！` : "";

        set({
          plots: state.plots.map((item, i) =>
            i === index ? { ...item, cropId: null, plantedAt: null, bonusMs: 0, watered: false } : item
          ),
          produce: { ...state.produce, [crop.id]: (state.produce[crop.id] ?? 0) + amount },
          xp: state.xp + crop.xp,
          harvests: state.harvests + 1,
        });
        return {
          ok: true,
          message: `收获 ${amount} 个${crop.name}（+${crop.xp} 经验）${levelTip}`,
        };
      },

      waterAll: () => {
        const state = get();
        const now = Date.now();
        const targets = state.plots.filter(
          (plot) => plot.cropId && !plot.watered && getPlotView(plot, now).stage !== "ripe"
        );
        if (targets.length === 0) return fail("没有需要浇水的地块");

        const targetIds = new Set(targets.map((plot) => plot.id));
        set({
          plots: state.plots.map((plot) =>
            targetIds.has(plot.id)
              ? {
                  ...plot,
                  bonusMs: plot.bonusMs + CROPS[plot.cropId!].growSeconds * 1000 * WATER_BONUS_RATE,
                  watered: true,
                }
              : plot
          ),
          waterings: state.waterings + targets.length,
        });
        return { ok: true, message: `给 ${targets.length} 块地浇了水，生长时间缩短 30%` };
      },

      harvestAll: () => {
        const state = get();
        const now = Date.now();
        const ripe = state.plots.filter(
          (plot) => plot.cropId && getPlotView(plot, now).stage === "ripe"
        );
        if (ripe.length === 0) return fail("还没有成熟的作物，再等一等吧");

        let totalItems = 0;
        let gainedXp = 0;
        const produce = { ...state.produce };
        const ripeIds = new Set<number>();

        for (const plot of ripe) {
          const crop = CROPS[plot.cropId!];
          const amount = randomYield(crop);
          totalItems += amount;
          gainedXp += crop.xp;
          produce[crop.id] = (produce[crop.id] ?? 0) + amount;
          ripeIds.add(plot.id);
        }

        const levelBefore = levelFromXp(state.xp);
        const levelAfter = levelFromXp(state.xp + gainedXp);
        const levelTip = levelAfter > levelBefore ? `，升级到 Lv.${levelAfter}！` : "";

        set({
          plots: state.plots.map((plot) =>
            ripeIds.has(plot.id)
              ? { ...plot, cropId: null, plantedAt: null, bonusMs: 0, watered: false }
              : plot
          ),
          produce,
          xp: state.xp + gainedXp,
          harvests: state.harvests + ripe.length,
        });

        return {
          ok: true,
          message: `一键收获 ${ripe.length} 块地，共 ${totalItems} 个作物（+${gainedXp} 经验）${levelTip}`,
        };
      },

      sellProduce: (cropId) => {
        const state = get();
        const crop = CROPS[cropId];
        const count = state.produce[cropId] ?? 0;
        if (count <= 0) return fail(`仓库里没有${crop.name}`);

        const total = count * crop.sellPrice;
        set({
          coins: state.coins + total,
          produce: { ...state.produce, [cropId]: 0 },
        });
        return { ok: true, message: `卖出 ${count} 个${crop.name}，+${total} 金币` };
      },

      sellAll: () => {
        const state = get();
        let totalCoins = 0;
        let totalItems = 0;

        for (const [cropId, count] of Object.entries(state.produce) as [CropId, number][]) {
          if (count > 0) {
            totalCoins += count * CROPS[cropId].sellPrice;
            totalItems += count;
          }
        }

        if (totalItems === 0) return fail("仓库空空的，先去收获吧");
        set({ coins: state.coins + totalCoins, produce: createEmptyProduce() });
        return { ok: true, message: `卖出 ${totalItems} 个作物，+${totalCoins} 金币` };
      },

      unlockPlot: (index) => {
        const state = get();
        const plot = state.plots[index];
        if (!plot || index >= PLOT_COUNT) return fail("这块地不存在");
        if (plot.unlocked) return fail("这块地已经开垦过了");

        const cost = PLOT_COSTS[index] ?? 0;
        if (state.coins < cost) return fail(`开垦需要 ${cost} 金币，还差一点`);

        set({
          coins: state.coins - cost,
          plots: state.plots.map((item, i) => (i === index ? { ...item, unlocked: true } : item)),
        });
        return { ok: true, message: `开垦成功！第 ${index + 1} 块地可以种菜了（-${cost} 金币）` };
      },

      reset: () => set(initialData()),
    }),
    {
      name: "qq-farm-save-v1",
      version: 1,
    }
  )
);
