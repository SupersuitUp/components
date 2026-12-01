#!/usr/bin/env node
// Download shadcn's base-nova source for the 22 parts into registry/style/, exactly as shadcn ships it.
// Records URL, date and sha256 of each file in registry/style/SOURCE.json, so a re-fetch shows drift.
// A part that base-nova does not have is recorded as missing, never invented.
//
//   node scripts/fetch-parts.mjs            fetch and write
//   node scripts/fetch-parts.mjs --check    fetch and compare with SOURCE.json; exit 1 on drift
//
// The fetched files are shadcn's. Our edits are applied after this by scripts/own-parts.mjs.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PARTS = [
  "avatar", "badge", "button", "card", "checkbox", "dialog", "drawer", "dropdown-menu",
  "field", "input", "label", "progress", "radio-group", "select", "separator", "sheet",
  "skeleton", "sonner", "spinner", "switch", "tabs", "textarea",
];
export const STYLE = "base-nova";
export const urlFor = (part) => `https://ui.shadcn.com/r/styles/${STYLE}/${part}.json`;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "registry", "style");
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

async function fetchPart(part) {
  const url = urlFor(part);
  const res = await fetch(url);
  if (res.status === 404) return { part, url, missing: `HTTP 404: ${STYLE} has no "${part}"` };
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const item = await res.json();
  const files = (item.files ?? []).filter((f) => typeof f.content === "string");
  if (files.length === 0) return { part, url, missing: `the item for "${part}" carries no file content` };
  return {
    part,
    url,
    files: files.map((f) => ({ file: basename(f.path), path: f.path, content: f.content, sha256: sha256(f.content) })),
  };
}

async function main() {
  const check = process.argv.includes("--check");
  const fetchedAt = new Date().toISOString();
  const results = await Promise.all(PARTS.map(fetchPart));

  if (check) {
    const prev = JSON.parse(await readFile(join(outDir, "SOURCE.json"), "utf8"));
    const before = new Map(prev.parts.flatMap((p) => (p.files ?? []).map((f) => [f.file, f.sha256])));
    const drift = results.flatMap((r) => (r.files ?? []).filter((f) => before.get(f.file) !== f.sha256).map((f) => f.file));
    if (drift.length) {
      console.error(`shadcn ${STYLE} drifted since ${prev.fetchedAt}: ${drift.join(", ")}`);
      process.exit(1);
    }
    console.log(`no drift since ${prev.fetchedAt}`);
    return;
  }

  await mkdir(outDir, { recursive: true });
  const seen = new Map();
  for (const r of results) {
    for (const f of r.files ?? []) {
      if (seen.has(f.file)) throw new Error(`two parts write ${f.file}: ${seen.get(f.file)} and ${r.part}`);
      seen.set(f.file, r.part);
      await writeFile(join(outDir, f.file), f.content);
    }
  }
  const source = {
    style: STYLE,
    fetchedAt,
    note: "Files as shadcn ships them, before scripts/own-parts.mjs. sha256 is of the fetched content, so a re-fetch with --check shows drift.",
    parts: results.map((r) =>
      r.missing
        ? { part: r.part, url: r.url, missing: r.missing }
        : { part: r.part, url: r.url, files: r.files.map(({ file, path, sha256 }) => ({ file, path, sha256 })) },
    ),
  };
  await writeFile(join(outDir, "SOURCE.json"), JSON.stringify(source, null, 2) + "\n");
  const missing = results.filter((r) => r.missing);
  console.log(`fetched ${results.length - missing.length} of ${PARTS.length} parts from shadcn ${STYLE}`);
  for (const m of missing) console.log(`missing: ${m.part} (${m.missing})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
