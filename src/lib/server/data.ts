/**
 * Server-side data access for pages and route handlers.
 *
 * Importing this module puts the process's store in read-only mode with an
 * idle close, so the refresh pipeline and CLI scripts (other processes) can
 * write while the app runs. `pageData(fn)` marks the render as dynamic and
 * runs the synchronous loaders in `fn` with whatever datasets they need.
 */
import { connection } from "next/server";
import { configureStore } from "../store/db";
import { dataVersion, withData } from "../store/sync";

configureStore({ readOnly: true, idleCloseMs: 2000, lockTimeoutMs: 30_000 });

export async function pageData<T>(fn: () => T): Promise<T> {
  await connection();
  return withData(fn);
}

export { dataVersion, withData };
