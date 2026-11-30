#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function addCounts(left, right) {
  if (Array.isArray(left) || Array.isArray(right)) {
    const a = Array.isArray(left) ? left : [];
    const b = Array.isArray(right) ? right : [];
    const length = Math.max(a.length, b.length);
    return Array.from({ length }, (_, index) => addCounts(a[index] ?? 0, b[index] ?? 0));
  }
  if (left && typeof left === "object" || right && typeof right === "object") {
    const a = left && typeof left === "object" ? left : {};
    const b = right && typeof right === "object" ? right : {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return Object.fromEntries([...keys].map((key) => [key, addCounts(a[key], b[key])]));
  }
  return (typeof left === "number" ? left : 0) + (typeof right === "number" ? right : 0);
}

/** Merge Istanbul coverage JSON objects without requiring a coverage package. */
export function mergeCoverage(reports) {
  const merged = {};
  for (const report of reports) {
    for (const [file, coverage] of Object.entries(report)) {
      const current = merged[file];
      if (!current) {
        merged[file] = structuredClone(coverage);
        continue;
      }
      current.s = addCounts(current.s, coverage.s);
      current.f = addCounts(current.f, coverage.f);
      current.b = addCounts(current.b, coverage.b);
    }
  }
  return merged;
}

export function mergeCoverageFiles(files) {
  return mergeCoverage(
    files.map((file) => JSON.parse(fs.readFileSync(file, "utf8"))),
  );
}

function findCoverageFiles(inputs) {
  const files = [];
  for (const input of inputs) {
    if (!fs.existsSync(input)) continue;
    const stat = fs.statSync(input);
    if (stat.isFile()) {
      if (path.basename(input) === "coverage-final.json") files.push(input);
      continue;
    }
    for (const entry of fs.readdirSync(input, { withFileTypes: true })) {
      const child = path.join(input, entry.name);
      if (entry.isDirectory()) files.push(...findCoverageFiles([child]));
      else if (entry.name === "coverage-final.json") files.push(child);
    }
  }
  return files;
}

function runCli() {
  const args = process.argv.slice(2);
  const outputIndex = args.indexOf("--output");
  const output = outputIndex >= 0 ? args[outputIndex + 1] : "coverage/coverage-final.json";
  const inputs = args.filter((arg, index) => arg !== "--output" && index !== outputIndex + 1);
  const files = findCoverageFiles(inputs.length ? inputs : ["coverage"]);
  if (files.length === 0) {
    console.error("No coverage-final.json files found; refusing to write an empty report.");
    process.exitCode = 1;
    return;
  }
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(mergeCoverageFiles(files), null, 2)}\n`);
  console.log(`Merged ${files.length} coverage shard(s) into ${output}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
