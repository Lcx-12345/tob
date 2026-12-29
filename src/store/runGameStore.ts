import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DifficultyId } from "@/game/runGame";

interface RunGameState {
  bestScore: number;
  bestDistance: number;
  runs: number;
  muted: boolean;
  difficulty: DifficultyId;
  recordRun: (score: number, distance: number) => void;
  toggleMuted: () => void;
  setDifficulty: (difficulty: DifficultyId) => void;
}

export const useRunGameStore = create<RunGameState>()(
  persist(
    (set) => ({
      bestScore: 0,
      bestDistance: 0,
      runs: 0,
      muted: false,
      difficulty: "normal",

      recordRun: (score, distance) =>
        set((state) => ({
          bestScore: Math.max(state.bestScore, score),
          bestDistance: Math.max(state.bestDistance, distance),
          runs: state.runs + 1,
        })),

      toggleMuted: () => set((state) => ({ muted: !state.muted })),

      setDifficulty: (difficulty) => set({ difficulty }),
    }),
    {
      name: "run-game-stats",
      partialize: (state) => ({
        bestScore: state.bestScore,
        bestDistance: state.bestDistance,
        runs: state.runs,
        muted: state.muted,
        difficulty: state.difficulty,
      }),
    }
  )
);
