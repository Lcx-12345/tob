export type CropId = "cabbage" | "carrot" | "strawberry" | "corn" | "watermelon" | "sunflower";

export interface Crop {
  id: CropId;
  name: string;
  emoji: string;
  growSeconds: number;
  seedPrice: number;
  sellPrice: number;
  xp: number;
  unlockLevel: number;
  yieldMin: number;
  yieldMax: number;
  bar: string;
}

export const CROPS: Record<CropId, Crop> = {
  cabbage: {
    id: "cabbage",
    name: "白菜",
    emoji: "🥬",
    growSeconds: 20,
    seedPrice: 20,
    sellPrice: 45,
    xp: 10,
    unlockLevel: 1,
    yieldMin: 2,
    yieldMax: 3,
    bar: "bg-lime-400",
  },
  carrot: {
    id: "carrot",
    name: "胡萝卜",
    emoji: "🥕",
    growSeconds: 40,
    seedPrice: 50,
    sellPrice: 120,
    xp: 18,
    unlockLevel: 1,
    yieldMin: 2,
    yieldMax: 4,
    bar: "bg-orange-400",
  },
  strawberry: {
    id: "strawberry",
    name: "草莓",
    emoji: "🍓",
    growSeconds: 70,
    seedPrice: 90,
    sellPrice: 240,
    xp: 30,
    unlockLevel: 2,
    yieldMin: 2,
    yieldMax: 4,
    bar: "bg-rose-400",
  },
  corn: {
    id: "corn",
    name: "玉米",
    emoji: "🌽",
    growSeconds: 110,
    seedPrice: 140,
    sellPrice: 400,
    xp: 48,
    unlockLevel: 3,
    yieldMin: 3,
    yieldMax: 5,
    bar: "bg-amber-400",
  },
  watermelon: {
    id: "watermelon",
    name: "西瓜",
    emoji: "🍉",
    growSeconds: 160,
    seedPrice: 220,
    sellPrice: 650,
    xp: 72,
    unlockLevel: 4,
    yieldMin: 2,
    yieldMax: 3,
    bar: "bg-green-500",
  },
  sunflower: {
    id: "sunflower",
    name: "向日葵",
    emoji: "🌻",
    growSeconds: 220,
    seedPrice: 320,
    sellPrice: 980,
    xp: 105,
    unlockLevel: 5,
    yieldMin: 2,
    yieldMax: 4,
    bar: "bg-yellow-400",
  },
};

export const CROP_ORDER: CropId[] = ["cabbage", "carrot", "strawberry", "corn", "watermelon", "sunflower"];

export const PLOT_COUNT = 12;
export const FREE_PLOTS = 8;
export const PLOT_COSTS = [0, 0, 0, 0, 0, 0, 0, 0, 300, 600, 1000, 1600];

/** 每一级所需的最低经验，索引 0 对应 Lv.1 */
export const LEVEL_XP = [0, 40, 110, 220, 380];

export type PlotStage = "empty" | "sprout" | "growing" | "ripe";

export interface PlotState {
  id: number;
  unlocked: boolean;
  cropId: CropId | null;
  plantedAt: number | null;
  bonusMs: number;
  watered: boolean;
}

export interface PlotView {
  stage: PlotStage;
  progress: number;
  remainSeconds: number;
}

export function levelFromXp(xp: number): number {
  let level = 1;
  for (let i = 1; i < LEVEL_XP.length; i++) {
    if (xp >= LEVEL_XP[i]) level = i + 1;
  }
  return level;
}

export function xpProgress(xp: number) {
  const level = levelFromXp(xp);
  const base = LEVEL_XP[level - 1];
  const next = LEVEL_XP[level];

  if (next === undefined) {
    return { level, current: xp - base, needed: 0, percent: 100 };
  }

  const current = xp - base;
  const needed = next - base;
  return { level, current, needed, percent: Math.min(100, (current / needed) * 100) };
}

export function createInitialPlots(): PlotState[] {
  return Array.from({ length: PLOT_COUNT }, (_, index) => ({
    id: index,
    unlocked: index < FREE_PLOTS,
    cropId: null,
    plantedAt: null,
    bonusMs: 0,
    watered: false,
  }));
}

export function createEmptySeeds(): Record<CropId, number> {
  return CROP_ORDER.reduce((acc, id) => {
    acc[id] = 0;
    return acc;
  }, {} as Record<CropId, number>);
}

export function createEmptyProduce(): Record<CropId, number> {
  return createEmptySeeds();
}

export function getPlotView(plot: PlotState, now: number): PlotView {
  if (!plot.cropId || plot.plantedAt === null) {
    return { stage: "empty", progress: 0, remainSeconds: 0 };
  }

  const crop = CROPS[plot.cropId];
  const totalMs = crop.growSeconds * 1000;
  const elapsed = now - plot.plantedAt + plot.bonusMs;
  const progress = Math.min(1, Math.max(0, elapsed / totalMs));
  const remainMs = Math.max(0, totalMs - elapsed);

  let stage: PlotStage = "growing";
  if (progress >= 1) stage = "ripe";
  else if (progress < 0.35) stage = "sprout";

  return { stage, progress, remainSeconds: Math.ceil(remainMs / 1000) };
}

export function randomYield(crop: Crop): number {
  const span = crop.yieldMax - crop.yieldMin + 1;
  return crop.yieldMin + Math.floor(Math.random() * span);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} 秒`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} 分钟` : `${minutes} 分 ${rest} 秒`;
}
