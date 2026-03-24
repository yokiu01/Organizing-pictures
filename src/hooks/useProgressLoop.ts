import { useState, useCallback } from "react";

interface ProgressState {
  current: number;
  total: number;
  isRunning: boolean;
}

export function useProgressLoop<T>() {
  const [progress, setProgress] = useState<ProgressState>({
    current: 0,
    total: 0,
    isRunning: false,
  });

  const runLoop = useCallback(async (
    items: T[],
    processor: (item: T, index: number) => Promise<void>,
    onError?: (item: T, error: Error) => void
  ) => {
    if (items.length === 0) return;

    setProgress({ current: 0, total: items.length, isRunning: true });

    for (let i = 0; i < items.length; i++) {
      setProgress((prev) => ({ ...prev, current: i + 1 }));
      try {
        await processor(items[i], i);
      } catch (error) {
        onError?.(items[i], error as Error);
      }
    }

    setProgress({ current: 0, total: 0, isRunning: false });
  }, []);

  const reset = useCallback(() => {
    setProgress({ current: 0, total: 0, isRunning: false });
  }, []);

  return { progress, runLoop, reset };
}
