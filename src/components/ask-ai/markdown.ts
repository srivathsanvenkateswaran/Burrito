/**
 * Markdown for Ask AI answers. Model output is untrusted: raw HTML is
 * escaped, links are limited to http(s) and site paths, images become their
 * alt text. On top of that, answers get what an analyst's note needs: tables
 * with right-aligned numeric columns, site links that navigate in-app
 * (`data-nav`), and calendar dates as buttons (`data-date`) that point the
 * chart at that day.
 */
import { Marked, type Tokens } from "marked";
import { dateAtStart, nextDateIndex, siteLink } from "@/lib/askai";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const SITE_PATH = /^\/(?:charts|assets|docs|tools|dashboard)(?:[/?#][^\s]*)?$/;
/** The agent is told the site lives at localhost:3000; any local origin's site path is ours. */
const LOCAL_URL = /^https?:\/\/(?:localhost|127\.0\.0\.1|\d{1,3}(?:\.\d{1,3}){3}|[a-z0-9-]+\.local)(?::\d+)?(\/.*)?$/i;

/** A site-relative path if `href` points into this app, else null. */
export function sitePath(href: string): string | null {
  if (/^\/(?!\/)/.test(href)) return href;
  const local = href.match(LOCAL_URL);
  if (local) {
    const p = local[1] ?? "/";
    return p === "/" || SITE_PATH.test(p) ? p : null;
  }
  return null;
}

/** Numbers as an analyst writes them: $19,013.87, -77.6%, 0.136, 2.4x, 1.8T, day 412. */
const NUMERIC = /^(?:[~≈<>≤≥]\s*)?[-+−–]?\s*[$€£₩]?\s*\d[\d,]*(?:\.\d+)?\s*(?:%|x|×|[KMBT]|bn|bps|pp|d|days?|wks?|weeks?|mo|months?|yrs?|years?)?$/i;
const EMPTYISH = /^(?:[-–—]|n\/a|na|null)?$/i;

function numericColumn(rows: Tokens.TableCell[][], col: number): boolean {
  let numbers = 0;
  for (const row of rows) {
    const text = (row[col]?.text ?? "").replace(/[*_`]/g, "").trim();
    if (EMPTYISH.test(text)) continue;
    if (!NUMERIC.test(text)) return false;
    numbers++;
  }
  return numbers > 0;
}

/** Whether the render in progress turns dates into buttons (parsing is synchronous). */
let dateButtons = false;

interface DateToken extends Tokens.Generic {
  type: "calendarDate";
  raw: string;
  iso: string;
}

const markdown = new Marked({
  gfm: true,
  extensions: [
    {
      name: "calendarDate",
      level: "inline",
      start: (src: string) => {
        const i = nextDateIndex(src);
        return i < 0 ? undefined : i;
      },
      tokenizer(src: string): DateToken | undefined {
        const d = dateAtStart(src);
        return d ? { type: "calendarDate", raw: d.raw, iso: d.iso } : undefined;
      },
      renderer: (token) => {
        const t = token as DateToken;
        if (!dateButtons) return escapeHtml(t.raw);
        return `<button type="button" class="ai-date" data-date="${t.iso}" title="Mark this day on the chart">${escapeHtml(t.raw)}</button>`;
      },
    },
  ],
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    image({ text }) {
      return escapeHtml(text);
    },
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens);
      const path = sitePath(href);
      // A link to a page that doesn't exist (models invent slugs) keeps its words and loses the link.
      if (path) return siteLink(path) ? `<a href="${escapeHtml(path)}" data-nav>${label}</a>` : label;
      if (/^https?:\/\//i.test(href)) {
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
      return label;
    },
    codespan({ text }) {
      // Models often write a chart's path in backticks instead of linking it.
      const link = SITE_PATH.test(text) ? siteLink(text) : null;
      if (link) return `<a href="${escapeHtml(link.href)}" data-nav title="${escapeHtml(text)}">${escapeHtml(link.label ?? text)}</a>`;
      return `<code>${escapeHtml(text)}</code>`;
    },
    table(token) {
      // The first column names the row (a cycle, a year), so it stays left even when it is a number.
      const numeric = token.header.map((_, i) => i > 0 && numericColumn(token.rows, i));
      const cell = (tag: "th" | "td", c: Tokens.TableCell, i: number) =>
        `<${tag}${numeric[i] ? ' class="num"' : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
      const head = token.header.map((c, i) => cell("th", c, i)).join("");
      const body = token.rows.map((r) => `<tr>${r.map((c, i) => cell("td", c, i)).join("")}</tr>`).join("");
      return `<div class="ai-table"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    },
  },
});

/** `dates`: render calendar dates as buttons carrying `data-date`. */
export function renderMarkdown(text: string, dates = false): string {
  dateButtons = dates;
  return markdown.parse(text, { async: false }) as string;
}
