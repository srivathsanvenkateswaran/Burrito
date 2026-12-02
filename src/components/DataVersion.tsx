"use client";

/**
 * The data version the page was rendered with (the database file's identity,
 * see src/lib/store/sync.ts). Chart fetches carry it in their URL, so the
 * browser can cache a chart for as long as the data doesn't change, and a
 * refresh that bumps it makes every chart on screen fetch again.
 */
import { createContext, useContext, useState } from "react";

interface DataVersionValue {
  version: string;
  setVersion: (v: string) => void;
}

const Ctx = createContext<DataVersionValue>({ version: "", setVersion: () => {} });

export function DataVersionProvider({ version, children }: { version: string; children: React.ReactNode }) {
  const [state, setState] = useState({ fromServer: version, current: version });
  // A server re-render (router.refresh after an update) brings a newer version.
  if (state.fromServer !== version) setState({ fromServer: version, current: version });
  const current = state.fromServer !== version ? version : state.current;
  return (
    <Ctx.Provider value={{ version: current, setVersion: (v) => setState((s) => ({ ...s, current: v })) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useDataVersion(): DataVersionValue {
  return useContext(Ctx);
}

/** The chart payload URL for an asset/slug at a data version. */
export function chartUrl(asset: string, slug: string, version: string): string {
  return `/api/chart/${asset}/${slug}${version ? `?v=${encodeURIComponent(version)}` : ""}`;
}
