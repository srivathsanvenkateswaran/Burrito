/**
 * Storage helpers for the pipeline scripts.
 *
 * Compute steps keep their synchronous code: they preload the datasets they
 * read (`await preloadPrefixes([...])`), read them with the sync accessors,
 * collect their outputs in an `Outputs` and save them in one transaction at
 * the end, so a step's results land together or not at all.
 */
import { saveDatasets, type SaveOptions } from "../../src/lib/store/datasets";
import { readDatasetOrNull } from "../../src/lib/store/sync";
import type { DailySeries } from "./marketData";

export {
  datasetKeysSync,
  hasDataset,
  preload,
  preloadPrefixes,
  readDataset,
  readDatasetOrNull,
  withData,
} from "../../src/lib/store/sync";
export { loadDataset, saveDataset, saveDatasets } from "../../src/lib/store/datasets";
export { upsertSeriesRows, lastSeriesDate } from "../../src/lib/store/observations";
export { closeStore } from "../../src/lib/store/db";

/**
 * Where an incremental fetch starts: `overlapDays` before the last stored
 * date, so a provider's late revisions to the newest days get written over;
 * null (fetch everything) when nothing is stored yet.
 */
export function fetchStart(lastStored: string | null, overlapDays: number): string | null {
  if (!lastStored) return null;
  return new Date(Date.parse(`${lastStored}T00:00:00Z`) - overlapDays * 86_400_000).toISOString().slice(0, 10);
}

/** A preloaded raw daily series (raw/<id>/daily), or null. */
export function seriesSync(id: string): DailySeries | null {
  return readDatasetOrNull<DailySeries>(`raw/${id.toLowerCase()}/daily`);
}

/** Datasets a step produces, saved together. */
export class Outputs {
  readonly items: [string, unknown][] = [];

  put(key: string, value: unknown): void {
    this.items.push([key, value]);
  }

  async save(opts: SaveOptions = {}): Promise<number> {
    await saveDatasets(this.items, opts);
    return this.items.length;
  }
}
