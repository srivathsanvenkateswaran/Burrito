/**
 * Ask AI, served by the app itself: GET /api/ask reports the free opencode
 * models, POST /api/ask runs the `burrito-analyst` agent through the opencode
 * CLI and streams its answer as NDJSON ({type: "status"|"step"|"text"|"done"|"error"};
 * see scripts/lib/opencode-events.ts).
 *
 * The first message of a conversation carries a context file: the chart's
 * prose plus a digest of the exact data it plots (scripts/lib/chart-digest.ts)
 * and a market overview, or, for a general question, the overview and the
 * chart catalog. Follow-ups continue the opencode session. For anything else
 * the agent reads the per-chart digests in .ai-cache/charts/ or queries the
 * database read-only through the project's MCP server (opencode.json →
 * scripts/sql-mcp.mts). opencode runs with this repo as its project, so it
 * picks up the agent and that server; bash stays denied.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import "./data";
import { byId, type AssetDef } from "../../../scripts/lib/assets";
import { chartCatalog, chartContext, marketOverview } from "../../../scripts/lib/chart-digest";
import { OpencodeStream, freeModels, type BridgeEvent } from "../../../scripts/lib/opencode-events";
import { chartSpec } from "../chartSpec";
import { CHARTS, chartBySlug } from "../charts";
import { chartAppliesTo, chartText, type AssetClass } from "../chartText";
import { hasMetrics, loadAssetsSummary, loadEventStudies, loadMetrics, loadSupply } from "../data";
import { datasetKeysSync, dataVersion, isDataPending, withData } from "../store/sync";

const AGENT = "burrito-analyst";
const TIMEOUT_MS = Number(process.env.BURRITO_AI_TIMEOUT_MS ?? 180_000);
const MAX_CONCURRENT = 3;
/** Picked by measuring latency and answer quality across the free models; see docs/ask-ai.md. */
const PREFERRED_MODEL = "opencode/deepseek-v4.1-flash-free";
/** Chart links in answers are site paths; the catalog needs a base for its URL rules. */
const SITE_URL = "http://localhost:3000";

interface AskState {
  opencode: string | null | undefined;
  models: string[];
  modelsAt: number;
  running: number;
  digestVersion: string | null;
  digesting: Promise<void> | null;
}

const G = globalThis as typeof globalThis & { __burritoAsk?: AskState };
const S: AskState = (G.__burritoAsk ??= {
  opencode: undefined,
  models: [],
  modelsAt: 0,
  running: 0,
  digestVersion: null,
  digesting: null,
});

const root = () => process.cwd();

function findOpencode(): string | null {
  if (S.opencode !== undefined) return S.opencode;
  const candidates = [
    process.env.OPENCODE_BIN,
    ...(process.env.PATH ?? "").split(path.delimiter).map((d) => d && path.join(d, "opencode")),
    path.join(os.homedir(), ".opencode", "bin", "opencode"),
  ].filter((c): c is string => !!c);
  S.opencode = null;
  for (const c of candidates) {
    try {
      fs.accessSync(c, fs.constants.X_OK);
      if (fs.statSync(c).isFile()) {
        S.opencode = c;
        break;
      }
    } catch {
      // not here
    }
  }
  return S.opencode;
}

/** Free models, from `opencode models` (cached for ten minutes). */
function models(): string[] {
  const bin = findOpencode();
  if (!bin) return [];
  if (S.models.length && Date.now() - S.modelsAt < 600_000) return S.models;
  const out = spawnSync(bin, ["models"], { encoding: "utf8", timeout: 30_000 });
  if (out.status === 0) {
    S.models = freeModels(out.stdout);
    S.modelsAt = Date.now();
  }
  return S.models;
}

function defaultModel(list: string[]): string {
  const env = process.env.BURRITO_AI_MODEL;
  if (env && list.includes(env)) return env;
  if (list.includes(PREFERRED_MODEL)) return PREFERRED_MODEL;
  return list[0] ?? PREFERRED_MODEL;
}

export interface AskHealth {
  ok: boolean;
  opencode: string | null;
  models: string[];
  defaultModel: string;
  error?: string;
}

export function askHealth(): AskHealth {
  const bin = findOpencode();
  if (!bin) {
    return {
      ok: false,
      opencode: null,
      models: [],
      defaultModel: PREFERRED_MODEL,
      error: "The opencode CLI was not found. Install it (curl -fsSL https://opencode.ai/install | bash) or set OPENCODE_BIN.",
    };
  }
  const list = models();
  return {
    ok: list.length > 0,
    opencode: bin,
    models: list,
    defaultModel: defaultModel(list),
    ...(list.length ? {} : { error: "opencode lists no free models; is it signed in to its free tier?" }),
  };
}

// ------------------------------------------------------------------ context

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
  } catch (err) {
    if (isDataPending(err)) throw err;
    return "";
  }
}

function overview(): string {
  try {
    return marketOverview(loadAssetsSummary());
  } catch (err) {
    if (isDataPending(err)) throw err;
    return "";
  }
}

const CATALOG_CLASSES: AssetClass[] = ["crypto", "equity", "index", "commodity", "fx"];

function catalogClasses(def: (typeof CHARTS)[number]): string[] | undefined {
  if (def.scope !== "asset") return undefined;
  const classes = CATALOG_CLASSES.filter((cls) => chartAppliesTo(def, cls));
  return classes.length === CATALOG_CLASSES.length ? undefined : classes;
}

/** Event-study slug → the assets that have that study and whose suite shows it. */
function eventStudyAssets(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const key of datasetKeysSync("metrics/").filter((k) => k.endsWith("/event-studies"))) {
    const id = key.split("/")[1];
    const asset = byId(id);
    for (const slug of Object.keys(loadEventStudies(id)?.studies ?? {})) {
      const def = chartBySlug(slug);
      if (!asset || !def || !chartAppliesTo(def, asset.class)) continue;
      out.set(slug, [...(out.get(slug) ?? []), id]);
    }
  }
  return out;
}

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
        if (isDataPending(err)) throw err;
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

/**
 * Digests of every /charts/<slug> page under .ai-cache/charts/, so the agent
 * can read what any chart plots cheaply. Rewritten once per data version
 * (the first question after a refresh pays for it).
 */
async function ensureDigests(): Promise<void> {
  const version = dataVersion();
  const dir = path.join(root(), ".ai-cache", "charts");
  const stamp = path.join(root(), ".ai-cache", "version");
  if (S.digestVersion === version) return;
  if (fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8") === version) {
    S.digestVersion = version;
    return;
  }
  if (S.digesting) return S.digesting;
  S.digesting = (async () => {
    const btc = byId("btc");
    if (!btc) return;
    const asset = toChartAsset(btc);
    const files: [string, string][] = [];
    for (const def of CHARTS) {
      const md = await withData(() => {
        let spec = null;
        try {
          spec = chartSpec(def.slug, asset);
        } catch (err) {
          if (isDataPending(err)) throw err;
          return null; // e.g. stablecoin-supply has no BTC variant
        }
        if (!spec) return null;
        const text = chartText(def, asset);
        const scope = def.scope === "asset" ? "Bitcoin's version" : def.scope === "btc" ? "Bitcoin only" : "market-wide";
        return chartContext({ slug: def.slug, assetLabel: scope, title: text.title, description: text.description, explanation: [], spec });
      });
      if (md) files.push([`${def.slug}.md`, md]);
    }
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, md] of files) fs.writeFileSync(path.join(dir, name), md);
    fs.writeFileSync(stamp, version);
    S.digestVersion = version;
  })().finally(() => {
    S.digesting = null;
  });
  return S.digesting;
}

// ---------------------------------------------------------------------- ask

const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SESSION_RE = /^ses_[A-Za-z0-9]{6,64}$/;

export interface AskRequest {
  question?: unknown;
  asset?: unknown;
  slug?: unknown;
  model?: unknown;
  sessionId?: unknown;
  /**
   * Earlier questions and answers of a saved conversation being continued in
   * a new session (its opencode session is stale or gone), oldest first.
   */
  history?: unknown;
}

const RECAP_EXCHANGES = 6;
const RECAP_ANSWER_CHARS = 2500;

/** The earlier exchanges as a section of the context file, or null when there are none. */
export function recapText(history: unknown): { text: string; count: number } | null {
  if (!Array.isArray(history)) return null;
  const pairs = history
    .filter(
      (h): h is { question: string; answer: string } =>
        !!h && typeof h === "object" && typeof h.question === "string" && typeof h.answer === "string" && !!h.answer.trim(),
    )
    .slice(-RECAP_EXCHANGES);
  if (!pairs.length) return null;
  const body = pairs
    .map((p) => {
      const a = p.answer.trim();
      const answer = a.length > RECAP_ANSWER_CHARS ? `${a.slice(0, RECAP_ANSWER_CHARS)}… (cut short)` : a;
      return `### Q: ${p.question.trim().slice(0, 1000)}\n\n${answer}`;
    })
    .join("\n\n");
  return {
    text:
      "# Earlier in this conversation\n\n" +
      "The user is continuing a conversation saved from an earlier visit. These were their questions and your answers. " +
      "Burrito's data may have been refreshed since: where a number below differs from the data attached above, the attached data is current.\n\n" +
      body,
    count: pairs.length,
  };
}

export type AskResult = { error: string; status: number } | { stream: ReadableStream<Uint8Array> };

export async function ask(body: AskRequest, signal: AbortSignal): Promise<AskResult> {
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 4000) return { error: "question must be 1-4000 characters", status: 400 };
  const bin = findOpencode();
  if (!bin) return { error: askHealth().error!, status: 503 };
  const asset = typeof body.asset === "string" && ID_RE.test(body.asset) ? body.asset : undefined;
  const slug = typeof body.slug === "string" && ID_RE.test(body.slug) ? body.slug : undefined;
  const sessionId = typeof body.sessionId === "string" && SESSION_RE.test(body.sessionId) ? body.sessionId : undefined;
  const list = models();
  const model = typeof body.model === "string" && body.model ? body.model : defaultModel(list);
  if (!list.includes(model)) return { error: `unknown or non-free model: ${model}`, status: 400 };
  if (S.running >= MAX_CONCURRENT) return { error: "too many questions in flight; try again shortly", status: 429 };

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start: async (controller) => {
      let closed = false;
      const send = (e: BridgeEvent) => {
        if (!closed) controller.enqueue(enc.encode(`${JSON.stringify(e)}\n`));
      };
      const close = () => {
        if (!closed) {
          closed = true;
          controller.close();
        }
      };

      const args = ["run", "--agent", AGENT, "-m", model, "--format", "json", "--archived"];
      let ctxFile: string | null = null;
      let message: string;
      S.running++;
      try {
        if (sessionId) {
          args.push("--session", sessionId);
          message = `Follow-up question: ${question}`;
          send({ type: "status", text: "Continuing the conversation" });
        } else {
          send({ type: "status", text: asset && slug ? "Gathering the chart's data" : "Gathering the market overview" });
          await ensureDigests();
          const ctx = await withData(() => buildContext(asset, slug));
          const recap = recapText(body.history);
          ctxFile = path.join(os.tmpdir(), `burrito-ask-${process.pid}-${Date.now()}.md`);
          fs.writeFileSync(ctxFile, recap ? `${ctx.text}\n\n${recap.text}` : ctx.text);
          args.push("--file", ctxFile);
          message = recap
            ? `${ctx.label ? `The user is looking at the Burrito chart "${ctx.label}".` : "The user is asking about Burrito as a whole."} ` +
              `The attached file holds current data and, at the end, the earlier part of this conversation.\n\nFollow-up question: ${question}`
            : ctx.label
            ? `The user is looking at the Burrito chart "${ctx.label}". Its context and data digest are attached.\n\nQuestion: ${question}`
            : `The user is asking a general question (no chart open). A market overview and the chart catalog are attached.\n\nQuestion: ${question}`;
          send({
            type: "step",
            kind: "context",
            title: ctx.label
              ? `Attached the ${ctx.label} chart's data and the market overview`
              : "Attached the market overview and the chart catalog",
            result: `${Math.max(1, Math.round(ctx.text.length / 1000))} KB`,
          });
          if (recap) {
            send({
              type: "step",
              kind: "context",
              title: `Attached the earlier conversation (${recap.count === 1 ? "1 answer" : `last ${recap.count} answers`})`,
            });
          }
          send({ type: "status", text: "Starting the model" });
        }
      } catch (err) {
        S.running--;
        send({ type: "error", message: `could not build the question's context: ${(err as Error).message}` });
        close();
        return;
      }
      args.push(message);

      const started = Date.now();
      // No shell: the question travels as one argv entry and is never interpreted.
      const env: NodeJS.ProcessEnv = { ...process.env };
      delete env.BURRITO_DB;
      const child = spawn(bin, args, { cwd: root(), stdio: ["ignore", "pipe", "pipe"], env });
      const parser = new OpencodeStream({
        root: root(),
        chartTitle: (s) => {
          const def = chartBySlug(s);
          return def ? chartText(def).title : undefined;
        },
      });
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
        send({
          type: "error",
          message: `No answer after ${Math.round(TIMEOUT_MS / 1000)}s; the free model may be overloaded. Try again or pick another model.`,
        });
        kill();
      }, TIMEOUT_MS);
      const forward = (events: BridgeEvent[]) => {
        for (const e of events) {
          if (e.type === "error") failed = true;
          send(e);
        }
      };
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk: string) => forward(parser.push(chunk)));
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk: string) => {
        stderr = (stderr + chunk).slice(-4000);
      });
      // The drawer closed or the page navigated away: stop the model.
      signal.addEventListener("abort", () => {
        if (!finished) kill();
      });
      child.on("error", (err) => {
        failed = true;
        send({ type: "error", message: `could not start opencode: ${err.message}` });
      });
      child.on("close", (code) => {
        finished = true;
        clearTimeout(timer);
        S.running--;
        if (ctxFile) fs.rm(ctxFile, { force: true }, () => {});
        forward(parser.end());
        if (!failed && !parser.textSeen) {
          const tail = stderr.trim().split("\n").slice(-3).join(" ").trim();
          send({ type: "error", message: tail || `opencode exited with code ${code} and no answer` });
          failed = true;
        }
        if (!failed) send({ type: "done", sessionId: parser.sessionId, model, ...(parser.usage ? { usage: parser.usage } : {}) });
        const secs = ((Date.now() - started) / 1000).toFixed(1);
        console.log(`ask ${slug ? `${asset}/${slug}` : "(general)"} ${model} ${secs}s ${failed ? "failed" : "ok"}`);
        close();
      });
    },
  });
  return { stream };
}
