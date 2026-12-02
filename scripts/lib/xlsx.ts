/**
 * Just enough of the XLSX format to read one worksheet as a grid of strings
 * and numbers: a ZIP central-directory reader (stored or deflate entries, via
 * node:zlib) plus regex parsing of the workbook, shared strings and sheet
 * XML. No styles, dates, formulas or rich text beyond concatenated runs.
 * Used for the World Bank Pink Sheet, the one source the repo reads as XLSX.
 */
import { inflateRawSync } from "node:zlib";

/** Every entry in a ZIP archive, decompressed, keyed by path. */
export function unzip(buf: Buffer): Map<string, Buffer> {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error("zip: end-of-central-directory record not found");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = new Map<string, Buffer>();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("zip: bad central-directory entry");
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;

    if (buf.readUInt32LE(localOff) !== 0x04034b50) throw new Error(`zip: bad local header for ${name}`);
    const dataStart = localOff + 30 + buf.readUInt16LE(localOff + 26) + buf.readUInt16LE(localOff + 28);
    const raw = buf.subarray(dataStart, dataStart + compSize);
    if (method === 0) out.set(name, Buffer.from(raw));
    else if (method === 8) out.set(name, inflateRawSync(raw));
    else throw new Error(`zip: unsupported compression method ${method} for ${name}`);
  }
  return out;
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, "&");
}

/** Zero-based column index of a cell reference's letters ("A5" → 0, "AB7" → 27). */
export function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? "";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export type Cell = string | number | null;

/** The named worksheet as rows of cells (sparse cells become null). */
export function readSheet(xlsx: Buffer, sheetName: string): Cell[][] {
  const files = unzip(xlsx);
  const text = (name: string) => {
    const b = files.get(name);
    if (!b) throw new Error(`xlsx: missing ${name}`);
    return b.toString("utf8");
  };

  const workbook = text("xl/workbook.xml");
  const sheetTag = [...workbook.matchAll(/<sheet\b[^>]*>/g)]
    .map((m) => m[0])
    .find((tag) => decodeXml(/name="([^"]*)"/.exec(tag)?.[1] ?? "") === sheetName);
  if (!sheetTag) throw new Error(`xlsx: no sheet named "${sheetName}"`);
  const rid = /r:id="([^"]+)"/.exec(sheetTag)?.[1];
  const rels = text("xl/_rels/workbook.xml.rels");
  const target = [...rels.matchAll(/<Relationship\b[^>]*>/g)]
    .map((m) => m[0])
    .find((tag) => tag.includes(`Id="${rid}"`));
  const targetPath = target && /Target="([^"]+)"/.exec(target)?.[1];
  if (!targetPath) throw new Error(`xlsx: no relationship for ${rid}`);
  const sheetPath = targetPath.startsWith("/") ? targetPath.slice(1) : `xl/${targetPath}`;

  const shared: string[] = files.has("xl/sharedStrings.xml")
    ? [...text("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
        decodeXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")),
      )
    : [];

  const grid: Cell[][] = [];
  for (const row of text(sheetPath).matchAll(/<row\b[^>]*?r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
    const r = Number(row[1]) - 1;
    const cells: Cell[] = [];
    for (const c of row[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const ref = /r="([A-Z]+\d+)"/.exec(attrs)?.[1];
      if (!ref) continue;
      const type = /t="([^"]+)"/.exec(attrs)?.[1];
      const body = c[2] ?? "";
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let value: Cell = null;
      if (type === "s" && v !== undefined) value = shared[Number(v)] ?? null;
      else if (type === "inlineStr") value = decodeXml(/<t[^>]*>([\s\S]*?)<\/t>/.exec(body)?.[1] ?? "");
      else if (type === "str" && v !== undefined) value = decodeXml(v);
      else if (v !== undefined) value = Number(v);
      cells[columnIndex(ref)] = value;
    }
    grid[r] = Array.from(cells, (x) => x ?? null);
  }
  return Array.from(grid, (x) => x ?? []);
}
