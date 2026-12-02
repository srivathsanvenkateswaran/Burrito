/**
 * Ask AI bridge: a tiny local HTTP server that lets the Burrito site talk to
 * the opencode CLI running a free model. Run with `npm run ai`.
 *
 *   GET  /health  → { ok, models, defaultModel, opencode }
 *   POST /ask     → NDJSON stream of {type:"status"|"text"|"done"|"error"}
 *
 * The site is a static export with no server routes, so this runs on the
 * user's own machine, bound to 127.0.0.1. Nothing here needs an API key:
 * opencode's free models are used as-is.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { byId, type AssetDef } from "./lib/assets";
import { chartCatalog, chartContext, marketOverview } from "./lib/chart-digest";
import { OpencodeStream, freeModels, type BridgeEvent } from "./lib/opencode-events";
import { chartSpec } from "../src/lib/chartSpec";
import { CHARTS, chartBySlug } from "../src/lib/charts";
import { chartAppliesTo, chartText, type AssetClass } from "../src/lib/chartText";
import { hasMetrics, loadAssetsSummary, loadEventStudies, loadMetrics, loadSupply } from "../src/lib/data";

// data.ts resolves data/ against the cwd at call time, and opencode should see
// the repo as its project, so run from the repo root wherever we were started.
const ROOT = path.resolve(__dirname, "..");
process.chdir(ROOT);

const PORT = Number(process.env.BURRITO_AI_PORT ?? 7878);
const HOST = "127.0.0.1";
const AGENT = "burrito-analyst";
const TIMEOUT_MS = Number(process.env.BURRITO_AI_TIMEOUT_MS ?? 180_000);
const MAX_CONCURRENT = 3;
/** Picked by measuring latency and answer quality across the free models; see docs/ask-ai.md. */
const PREFERRED_MODEL = "opencode/deepseek-v4.1-flash-free";

const SITE_URL = "https://burrito-finance.srivathsanvenkateswaran.workers.dev";

const ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  SITE_URL,
  ...(process.env.BURRITO_AI_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
]);

// ---------------------------------------------------------------------------
// opencode discovery

function findOpencode(): string | null {
  const candidates = [
    process.env.OPENCODE_BIN,
    ...(process.env.PATH ?? "").split(path.delimiter).map((d) => d && path.join(d, "opencode")),
    path.join(os.homedir(), ".opencode", "bin", "opencode"),
  ].filter((c): c is string => !!c);
  for (const c of candidates) {
    try {
      fs.accessSync(c, fs.constants.X_OK);
      if (fs.statSync(c).isFile()) return c;
    } catch {
      // not here
    }
  }
  return null;
}

const OPENCODE = findOpencode();
if (!OPENCODE) {
  console.error(
    [
      "Ask AI bridge: the opencode CLI was not found.",
      "",
      "  Install it:   curl -fsSL https://opencode.ai/install | bash",
      "  (or set OPENCODE_BIN to its path), then run `npm run ai` again.",
    ].join("\n"),
  );
  process.exit(1);
}

let models: string[] = [];

function loadModels(): string[] {
  const out = spawnSync(OPENCODE!, ["models"], { encoding: "utf8", timeout: 30_000 });
  if (out.status !== 0) {
    console.error(`opencode models failed: ${(out.stderr || out.error?.message || "").trim()}`);
    return [];
  }
  return freeModels(out.stdout);
}

function defaultModel(): string {
  const env = process.env.BURRITO_AI_MODEL;
  if (env && models.includes(env)) return env;
  if (models.includes(PREFERRED_MODEL)) return PREFERRED_MODEL;
  return models[0] ?? PREFERRED_MODEL;
}

// ---------------------------------------------------------------------------
// context

type ChartAssetArg = Parameters<typeof chartSpec>[1];

function toChartAsset(def: AssetDef): ChartAssetArg {
  return {
    id: def.id,
    symbol: def.symbol,
    name: def.name,
    class: def.class,
    benchmark: def.benchmark,
    periodsPerYear: def.periodsPerYear,
    quote: def.quote,
  };
}

function updatedThrough(id: string): string {
  try {
    return hasMetrics(id) ? loadMetrics(id).updatedThrough : loadSupply(id).updatedThrough;
  } catch {
    return "";
  }
}

function overview(): string {
  try {
    return marketOverview(loadAssetsSummary());
  } catch {
    return "";
  }
}

/**
 * Digests of every /charts/<slug> page (Bitcoin and market-wide charts) under
 * .ai-cache/charts/, so the agent can read what any chart plots without
 * parsing the multi-megabyte, often single-line data files itself. Written at
 * startup; data.ts caches parsed files for the process lifetime anyway, so
 * new data means restarting the bridge.
 */
const DIGEST_DIR = path.join(ROOT, ".ai-cache", "charts");

function writeChartDigests(): number {
  const btc = byId("btc");
  if (!btc) return 0;
  const asset = toChartAsset(btc);
  fs.rmSync(DIGEST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIGEST_DIR, { recursive: true });
  let n = 0;
  for (const def of CHARTS) {
    let spec = null;
    try {
      spec = chartSpec(def.slug, asset);
    } catch {
      continue; // e.g. stablecoin-supply has no BTC variant
    }
    if (!spec) continue;
    const text = chartText(def, asset);
    const scope = def.scope === "asset" ? "Bitcoin's version" : def.scope === "btc" ? "Bitcoin only" : "market-wide";
    fs.writeFileSync(
      path.join(DIGEST_DIR, `${def.slug}.md`),
      chartContext({
        slug: def.slug,
        assetLabel: scope,
        title: text.title,
        description: text.description,
        explanation: [],
        spec,
      }),
    );
    n++;
  }
  return n;
}

/** Classes named in the catalog's "[… only]" tags; stablecoins have one supply chart and no suite. */
const CATALOG_CLASSES: AssetClass[] = ["crypto", "equity", "index", "commodity", "fx"];

/** The classes an asset-scoped chart renders for, or undefined when it renders for all of them. */
function catalogClasses(def: (typeof CHARTS)[number]): string[] | undefined {
  if (def.scope !== "asset") return undefined;
  const classes = CATALOG_CLASSES.filter((cls) => chartAppliesTo(def, cls));
  return classes.length === CATALOG_CLASSES.length ? undefined : classes;
}

/**
 * Event-study slug → the assets that have that study in
 * data/metrics/<id>/event-studies.json and whose suite shows it.
 */
function eventStudyAssets(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const metrics = path.join(ROOT, "data", "metrics");
  for (const id of fs.readdirSync(metrics)) {
    if (!fs.existsSync(path.join(metrics, id, "event-studies.json"))) continue;
    const asset = byId(id);
    const file = loadEventStudies(id);
    for (const slug of Object.keys(file?.studies ?? {})) {
      // a study computed for an asset whose suite doesn't show it (an IPO study for gold) isn't on the site
      const def = chartBySlug(slug);
      if (!asset || !def || !chartAppliesTo(def, asset.class)) continue;
      out.set(slug, [...(out.get(slug) ?? []), id]);
    }
  }
  return out;
}

/** The context file sent with the first message of a conversation. */
function buildContext(asset?: string, slug?: string): { text: string; label: string | null } {
  if (asset && slug) {
    const def = chartBySlug(slug);
    const a = byId(asset);
    if (def && a) {
      const chartAsset = toChartAsset(a);
      let spec = null;
      try {
        spec = chartSpec(slug, chartAsset);
      } catch (err) {
        console.error(`chartSpec(${slug}, ${asset}) failed: ${(err as Error).message}`);
      }
      const text = chartText(def, chartAsset);
      const ctx = chartContext({
        slug,
        assetLabel: `${a.name} (${a.symbol})`,
        title: text.title,
        description: text.description,
        explanation: text.explanation,
        spec,
        updatedThrough: updatedThrough(a.id),
      });
      // A chart that is itself an asset table already carries the overview.
      const tableChart = spec?.blocks.some((b) => b.kind === "asset-table");
      return { text: tableChart ? ctx : `${ctx}\n\n${overview()}`, label: `${a.symbol} · ${text.title}` };
    }
  }
  const studyAssets = eventStudyAssets();
  const catalog = chartCatalog(
    CHARTS.map((def) => ({
      slug: def.slug,
      title: chartText(def).title,
      category: def.category,
      scope: def.scope,
      classes: catalogClasses(def),
      assets: studyAssets.get(def.slug),
    })),
    SITE_URL,
  );
  return { text: `${overview()}\n\n${catalog}`, label: null };
}

// ---------------------------------------------------------------------------
// HTTP

interface AskBody {
  question?: unknown;
  asset?: unknown;
  slug?: unknown;
  model?: unknown;
  sessionId?: unknown;
}

const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SESSION_RE = /^ses_[A-Za-z0-9]{6,64}$/;

function corsHeaders(req: http.IncomingMessage): Record<string, string> {
  const origin = req.headers.origin;
  if (!origin || !ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
  };
}

/** Requests must come from an allowed origin (or none, e.g. curl) and name this host. */
function allowed(req: http.IncomingMessage): string | null {
  const origin = req.headers.origin;
  if (origin && !ORIGINS.has(origin)) return `origin ${origin} is not allowed (set BURRITO_AI_ORIGINS)`;
  // DNS-rebinding guard: a page on evil.example resolving to 127.0.0.1 still sends its own Host.
  const host = (req.headers.host ?? "").replace(/:\d+$/, "");
  if (host && host !== "127.0.0.1" && host !== "localhost") return `host ${host} is not allowed`;
  return null;
}

function json(res: http.ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

function readBody(req: http.IncomingMessage, limit = 32_000): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("request body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

let running = 0;

async function handleAsk(req: http.IncomingMessage, res: http.ServerResponse, cors: Record<string, string>) {
  let body: AskBody;
  try {
    body = JSON.parse(await readBody(req)) as AskBody;
  } catch (err) {
    return json(res, 400, { error: (err as Error).message || "invalid JSON" }, cors);
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 4000) return json(res, 400, { error: "question must be 1-4000 characters" }, cors);
  const asset = typeof body.asset === "string" && ID_RE.test(body.asset) ? body.asset : undefined;
  const slug = typeof body.slug === "string" && ID_RE.test(body.slug) ? body.slug : undefined;
  const sessionId = typeof body.sessionId === "string" && SESSION_RE.test(body.sessionId) ? body.sessionId : undefined;
  if (models.length === 0) models = loadModels();
  const model = typeof body.model === "string" && body.model ? body.model : defaultModel();
  if (!models.includes(model)) return json(res, 400, { error: `unknown or non-free model: ${model}` }, cors);
  if (running >= MAX_CONCURRENT) return json(res, 429, { error: "too many questions in flight; try again shortly" }, cors);

  res.writeHead(200, {
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
    ...cors,
  });
  const send = (e: BridgeEvent) => {
    if (!res.writableEnded) res.write(`${JSON.stringify(e)}\n`);
  };

  // Follow-ups continue the opencode session, which already holds the context.
  const args = ["run", "--agent", AGENT, "-m", model, "--format", "json", "--archived"];
  let ctxFile: string | null = null;
  let message: string;
  if (sessionId) {
    args.push("--session", sessionId);
    message = `Follow-up question: ${question}`;
    send({ type: "status", text: "Thinking…" });
  } else {
    const ctx = buildContext(asset, slug);
    ctxFile = path.join(os.tmpdir(), `burrito-ask-${process.pid}-${Date.now()}.md`);
    fs.writeFileSync(ctxFile, ctx.text);
    args.push("--file", ctxFile);
    message = ctx.label
      ? `The user is looking at the Burrito chart "${ctx.label}". Its context and data digest are attached.\n\nQuestion: ${question}`
      : `The user is asking a general question (no chart open). A market overview and the chart catalog are attached.\n\nQuestion: ${question}`;
    send({ type: "status", text: ctx.label ? `Reading the ${ctx.label} chart…` : "Thinking…" });
  }
  args.push(message);

  running++;
  const started = Date.now();
  // No shell: the question travels as one argv entry and is never interpreted.
  const child = spawn(OPENCODE!, args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const stream = new OpencodeStream(ROOT);
  let stderr = "";
  let failed = false;
  let finished = false;

  const kill = () => {
    if (child.exitCode === null && !child.killed) {
      child.kill("SIGTERM");
      setTimeout(() => child.exitCode === null && child.kill("SIGKILL"), 2000).unref();
    }
  };
  const timer = setTimeout(() => {
    failed = true;
    send({ type: "error", message: `No answer after ${Math.round(TIMEOUT_MS / 1000)}s; the free model may be overloaded. Try again or pick another model.` });
    kill();
  }, TIMEOUT_MS);

  const forward = (events: BridgeEvent[]) => {
    for (const e of events) {
      if (e.type === "error") failed = true;
      send(e);
    }
  };
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => forward(stream.push(chunk)));
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderr = (stderr + chunk).slice(-4000);
  });

  // The browser closed the drawer or navigated away: stop the model.
  res.on("close", () => {
    if (!finished) kill();
  });

  child.on("error", (err) => {
    failed = true;
    send({ type: "error", message: `could not start opencode: ${err.message}` });
  });
  child.on("close", (code) => {
    finished = true;
    clearTimeout(timer);
    running--;
    if (ctxFile) fs.rm(ctxFile, { force: true }, () => {});
    forward(stream.end());
    if (!failed && !stream.textSeen) {
      const tail = stderr.trim().split("\n").slice(-3).join(" ").trim();
      send({ type: "error", message: tail || `opencode exited with code ${code} and no answer` });
      failed = true;
    }
    if (!failed) send({ type: "done", sessionId: stream.sessionId, model });
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    console.log(`${new Date().toISOString().slice(11, 19)} ask ${slug ? `${asset}/${slug}` : "(general)"} ${model} ${secs}s ${failed ? "failed" : "ok"}`);
    res.end();
  });
}

const server = http.createServer((req, res) => {
  const cors = corsHeaders(req);
  const deny = allowed(req);
  if (deny) return json(res, 403, { error: deny });

  const url = new URL(req.url ?? "/", `http://${HOST}`);
  if (req.method === "OPTIONS") {
    const headers: Record<string, string> = { ...cors };
    // Chrome's Private Network Access preflight, for the deployed HTTPS site calling localhost.
    if (req.headers["access-control-request-private-network"] === "true") {
      headers["Access-Control-Allow-Private-Network"] = "true";
    }
    res.writeHead(204, headers);
    return res.end();
  }
  if (req.method === "GET" && url.pathname === "/health") {
    if (models.length === 0) models = loadModels();
    return json(res, 200, { ok: true, models, defaultModel: defaultModel(), opencode: OPENCODE }, cors);
  }
  if (req.method === "POST" && url.pathname === "/ask") {
    handleAsk(req, res, cors).catch((err) => {
      if (!res.headersSent) json(res, 500, { error: (err as Error).message }, cors);
      else res.end();
    });
    return;
  }
  json(res, 404, { error: "not found" }, cors);
});

models = loadModels();
const t0 = Date.now();
const digests = writeChartDigests();
console.log(`wrote ${digests} chart digests to .ai-cache/charts in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is busy. Is the bridge already running? Set BURRITO_AI_PORT to use another port.`);
  } else {
    console.error(err.message);
  }
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  console.log(
    [
      "Burrito Ask AI bridge",
      `  url:      http://${HOST}:${PORT}`,
      `  opencode: ${OPENCODE}`,
      `  model:    ${defaultModel()}`,
      `  free:     ${models.length ? models.join(", ") : "(none found; is opencode signed in to its free tier?)"}`,
      `  origins:  ${[...ORIGINS].join(", ")}`,
      "",
      "Open a chart on the site and press Ask AI. Ctrl+C to stop.",
    ].join("\n"),
  );
});
