"use client";

import { useEffect, useState } from "react";
import { decodeToolSeries, type ToolSeries, type ToolSeriesFile } from "@/lib/tools/series";

const cache = new Map<string, Promise<ToolSeries>>();

/** Fetches and decodes `/chart-data/<id>/_tools.json`, once per asset per page load. */
export function loadToolSeries(id: string): Promise<ToolSeries> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`/chart-data/${id}/_tools.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`${id}: ${res.status}`);
        return res.json() as Promise<ToolSeriesFile>;
      })
      .then(decodeToolSeries);
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

export interface ToolSeriesState {
  /** Present once every requested id has loaded. */
  data: Record<string, ToolSeries> | null;
  error: string | null;
}

/**
 * Loads several assets' series. The result carries the key it was loaded
 * for, so changing `ids` falls back to loading without resetting state
 * synchronously inside the effect.
 */
export function useToolSeries(ids: string[]): ToolSeriesState {
  const key = ids.join(",");
  const [loaded, setLoaded] = useState<{ key: string; data: Record<string, ToolSeries> | null; error: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const list = key ? key.split(",") : [];
    Promise.all(list.map(loadToolSeries))
      .then((all) => {
        if (!cancelled) setLoaded({ key, data: Object.fromEntries(all.map((s) => [s.id, s])), error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoaded({ key, data: null, error: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (!loaded || loaded.key !== key) return { data: null, error: null };
  return { data: loaded.data, error: loaded.error };
}
