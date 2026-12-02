/**
 * The in-app Update button: POST /api/data/refresh starts scripts/pipeline.ts
 * as a detached child process (never in the request), and both POST and GET
 * stream the run's NDJSON progress by tailing data/.refresh.log. A click while
 * a refresh is running (from the app or `npm run data:refresh`) attaches to
 * it; the pipeline's own lock decides which run wins.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readLock, refreshPaths, type LockInfo } from "../store/refreshLock";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Starts a refresh unless one is running; resolves once its lock is taken. */
export async function startRefresh(): Promise<{ started: boolean; running: LockInfo | null; error?: string }> {
  const { lock } = refreshPaths();
  const running = readLock(lock);
  if (running) return { started: false, running };
  const env: NodeJS.ProcessEnv = { ...process.env, BURRITO_REFRESH_TRIGGER: "app" };
  delete env.BURRITO_DB;
  delete env.NODE_TEST_CONTEXT;
  const child = spawn(path.join(process.cwd(), "node_modules", ".bin", "tsx"), ["scripts/pipeline.ts", "--json"], {
    cwd: process.cwd(),
    env,
    detached: true,
    stdio: "ignore",
  });
  let exited: number | null = null;
  child.on("exit", (code) => {
    exited = code ?? 1;
  });
  child.unref();
  for (let i = 0; i < 100; i++) {
    const info = readLock(lock);
    if (info) return { started: info.pid === child.pid, running: info };
    if (exited !== null) return { started: false, running: null, error: `pipeline exited ${exited} before starting` };
    await sleep(100);
  }
  return { started: false, running: null, error: "pipeline did not start within 10s" };
}

/**
 * The current (or last) run's events as an NDJSON stream. Ends after the
 * `done` event, or when no run is going and the log stops growing.
 */
export function tailRun(signal?: AbortSignal, prefix: Record<string, unknown>[] = []): ReadableStream<Uint8Array> {
  const { log, lock } = refreshPaths();
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const ev of prefix) controller.enqueue(enc.encode(`${JSON.stringify(ev)}\n`));
      let offset = 0;
      let partial = "";
      let idleSince = Date.now();
      let done = false;
      while (!done && !signal?.aborted) {
        let chunk = "";
        try {
          const size = fs.statSync(log).size;
          if (size < offset) offset = 0; // a new run truncated the log
          if (size > offset) {
            const fd = fs.openSync(log, "r");
            const buf = Buffer.alloc(size - offset);
            fs.readSync(fd, buf, 0, buf.length, offset);
            fs.closeSync(fd);
            offset = size;
            chunk = buf.toString("utf8");
          }
        } catch {
          /* no log yet */
        }
        if (chunk) {
          idleSince = Date.now();
          const lines = (partial + chunk).split("\n");
          partial = lines.pop() ?? "";
          for (const line of lines) {
            if (!line) continue;
            controller.enqueue(enc.encode(`${line}\n`));
            if (line.includes('"type":"done"')) done = true;
          }
        } else if (!readLock(lock) && Date.now() - idleSince > 3000) {
          break;
        }
        if (!done) await sleep(250);
      }
      controller.close();
    },
  });
}
