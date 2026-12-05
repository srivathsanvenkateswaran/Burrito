"use client";

import { useEffect, useState } from "react";
import { decodeToolSeries, type ToolSeries, type ToolSeriesFile } from "@/lib/tools/series";
import { chartUrl, useDataVersion } from "@/components/DataVersion";

const cache = new Map<string, Promise<ToolSeries>>();

/** Fetches and decodes `/api/chart/<id>/_tools`, once per asset and data version. */
export function loadToolSeries(id: string, version = ""): Promise<ToolSeries> {
  const key = `${id}@${version}`;
  let p = cache.get(key);
  if (!p) {
    p = fetch(chartUrl(id, "_tools", version))
      .then((res) => {
        if (!res.ok) throw new Error(`${id}: ${res.status}`);
        return res.json() as Promise<ToolSeriesFile>;
      })
      .then(decodeToolSeries);
    p.catch(() => cache.delete(key));
    cache.set(key, p);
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
  const { version } = useDataVersion();
  const idList = ids.join(",");
  const key = `${idList}@${version}`;
  const [loaded, setLoaded] = useState<{ key: string; data: Record<string, ToolSeries> | null; error: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const list = idList ? idList.split(",") : [];
    Promise.all(list.map((id) => loadToolSeries(id, version)))
      .then((all) => {
        if (!cancelled) setLoaded({ key, data: Object.fromEntries(all.map((s) => [s.id, s])), error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoaded({ key, data: null, error: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, idList, version]);

  if (!loaded || loaded.key !== key) return { data: null, error: null };
  return { data: loaded.data, error: loaded.error };
}
