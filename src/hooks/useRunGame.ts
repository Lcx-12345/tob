import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { RunGame } from "@/game/runGame";
import type { DifficultyId, RunSnapshot } from "@/game/runGame";
import { useRunGameStore } from "@/store/runGameStore";

const INITIAL_SNAPSHOT: RunSnapshot = {
  status: "idle",
  score: 0,
  distance: 0,
  coins: 0,
  speed: 0,
  level: 1,
};

export interface RunResult {
  score: number;
  distance: number;
  coins: number;
  isRecord: boolean;
}

export function useRunGame(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const [snapshot, setSnapshot] = useState<RunSnapshot>(INITIAL_SNAPSHOT);
  const [result, setResult] = useState<RunResult | null>(null);
  const engineRef = useRef<RunGame | null>(null);
  const muted = useRunGameStore((state) => state.muted);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RunGame(canvas, {
      onSnapshot: setSnapshot,
      onGameOver: (final) => {
        const store = useRunGameStore.getState();
        const isRecord = final.score > store.bestScore;
        store.recordRun(final.score, final.distance);
        setResult({ score: final.score, distance: final.distance, coins: final.coins, isRecord });
      },
    });

    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [canvasRef]);

  useEffect(() => {
    engineRef.current?.setMuted(muted);
  }, [muted]);

  const start = useCallback((difficulty?: DifficultyId) => {
    setResult(null);
    engineRef.current?.start(difficulty);
  }, []);

  const restart = useCallback(() => {
    setResult(null);
    engineRef.current?.start(useRunGameStore.getState().difficulty);
  }, []);

  const togglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const jump = useCallback(() => {
    engineRef.current?.pressAction();
  }, []);

  const slide = useCallback(() => {
    engineRef.current?.pressSlide();
  }, []);

  const backToMenu = useCallback(() => {
    setResult(null);
    engineRef.current?.reset();
  }, []);

  return { snapshot, result, muted, start, restart, togglePause, jump, slide, backToMenu };
}
