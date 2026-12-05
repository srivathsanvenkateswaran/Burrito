/**
 * A minimal MCP server (stdio, JSON-RPC) with one tool, `sql`: read-only
 * queries over Burrito's database through scripts/sql.mts. opencode starts it
 * for the Ask AI agent (see opencode.json); the agent's tool is
 * `burrito_sql`, and bash stays denied.
 *
 *   node scripts/sql-mcp.mts   (speaks MCP on stdin/stdout)
 */
import readline from "node:readline";
import { runQuery } from "./sql.mts";

const TOOL = {
  name: "sql",
  description:
    "Run one read-only SQL query (DuckDB dialect) on Burrito's database and get up to 200 rows back as a text table. " +
    "Use it for numbers the chart context does not show: a past date, another asset, a macro or on-chain series, an aggregate. " +
    "Main tables: prices(asset_id, date, open, high, low, close, ...), asset_metrics(asset_id, date, close, fair, risk, mayer, sma200w, ...), " +
    "asset_ta, observations(series_id, date, value) with series(series_id, name, unit), onchain_btc, onchain_risk_btc, mcap_aggregates, " +
    "events(kind, date, label), blobs(key, json). SHOW TABLES and DESCRIBE <table> list the rest. Always filter and LIMIT.",
  inputSchema: {
    type: "object",
    properties: { query: { type: "string", description: "One SELECT (or WITH / DESCRIBE / SHOW) statement." } },
    required: ["query"],
  },
};

type Msg = { jsonrpc: "2.0"; id?: number | string; method?: string; params?: Record<string, unknown> };

function send(msg: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...msg })}\n`);
}

async function handle(msg: Msg): Promise<void> {
  const { id, method, params } = msg;
  if (id === undefined) return; // notifications (initialized, cancelled …)
  switch (method) {
    case "initialize":
      return send({
        id,
        result: {
          protocolVersion: (params?.protocolVersion as string) ?? "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "burrito", version: "1.0.0" },
        },
      });
    case "ping":
      return send({ id, result: {} });
    case "tools/list":
      return send({ id, result: { tools: [TOOL] } });
    case "tools/call": {
      const name = params?.name;
      const query = String((params?.arguments as { query?: unknown } | undefined)?.query ?? "").trim();
      if (name !== "sql") return send({ id, error: { code: -32602, message: `unknown tool ${String(name)}` } });
      try {
        const text = await runQuery(query);
        return send({ id, result: { content: [{ type: "text", text }] } });
      } catch (err) {
        return send({ id, result: { content: [{ type: "text", text: `SQL error: ${(err as Error).message}` }], isError: true } });
      }
    }
    default:
      return send({ id, error: { code: -32601, message: `method not found: ${method}` } });
  }
}

readline.createInterface({ input: process.stdin }).on("line", (line) => {
  if (!line.trim()) return;
  let msg: Msg;
  try {
    msg = JSON.parse(line) as Msg;
  } catch {
    return send({ id: null, error: { code: -32700, message: "parse error" } });
  }
  void handle(msg);
});
