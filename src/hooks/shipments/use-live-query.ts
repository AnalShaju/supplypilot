"use client";

import { useCallback, useEffect, useState } from "react";
import { subscribeToChanges } from "@/lib/realtime/changes";

export interface LiveQuery<T> {
  /** undefined until the first load for the current inputs finishes. */
  data: T | undefined;
  /** true until the first load for the current inputs finishes. */
  isLoading: boolean;
  error: Error | null;
  /** Manual reload, e.g. a "Retry" button. Live updates already happen on their own. */
  refetch: () => Promise<void>;
}

interface Options {
  /** Keep showing the previous result while new inputs load (lists, search). */
  keepPrevious?: boolean;
}

const REFETCH_DELAY_MS = 100; // coalesces bursts, e.g. one simulator tick touching many rows
const toError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

/**
 * Loads data with `fetcher` and reloads it on every realtime change.
 * `fetcher` must be memoised (useCallback) on the inputs it depends on.
 */
export function useLiveQuery<T>(
  fetcher: () => Promise<T>,
  { keepPrevious = false }: Options = {},
): LiveQuery<T> {
  const [result, setResult] = useState<{
    fetcher: () => Promise<T>;
    data?: T;
    error?: Error;
  } | null>(null);
  const [previous, setPrevious] = useState<T | undefined>(undefined);

  useEffect(() => {
    let active = true;
    let seq = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      const mine = ++seq;
      fetcher().then(
        (data) => {
          if (!active || mine !== seq) return;
          setResult({ fetcher, data });
          setPrevious(data);
        },
        (e: unknown) => {
          if (!active || mine !== seq) return;
          setResult({ fetcher, error: toError(e) });
        },
      );
    };

    run();
    const unsubscribe = subscribeToChanges(() => {
      clearTimeout(timer);
      timer = setTimeout(run, REFETCH_DELAY_MS);
    });

    return () => {
      active = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [fetcher]);

  const refetch = useCallback(async () => {
    try {
      const data = await fetcher();
      setResult({ fetcher, data });
      setPrevious(data);
    } catch (e) {
      setResult({ fetcher, error: toError(e) });
    }
  }, [fetcher]);

  const current = result?.fetcher === fetcher ? result : null;
  return {
    data: current ? current.data : keepPrevious ? previous : undefined,
    isLoading: current === null,
    error: current?.error ?? null,
    refetch,
  };
}
