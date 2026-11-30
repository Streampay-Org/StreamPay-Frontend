import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { mergeCoverageFiles } from "./merge-coverage.mjs";

test("merges statement, function, and branch counts across shards", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "streampay-coverage-"));
  const first = path.join(directory, "shard-a", "coverage-final.json");
  const second = path.join(directory, "shard-b", "coverage-final.json");
  fs.mkdirSync(path.dirname(first), { recursive: true });
  fs.mkdirSync(path.dirname(second), { recursive: true });
  const base = {
    path: "app/example.ts",
    statementMap: {},
    fnMap: {},
    branchMap: {},
    s: { "0": 1 },
    f: { "0": 0 },
    b: { "0": [1, 0] },
  };
  fs.writeFileSync(first, JSON.stringify({ "app/example.ts": base }));
  fs.writeFileSync(
    second,
    JSON.stringify({
      "app/example.ts": {
        ...base,
        s: { "0": 2 },
        f: { "0": 1 },
        b: { "0": [0, 3] },
      },
    }),
  );

  const merged = mergeCoverageFiles([first, second])["app/example.ts"];
  expect(merged.s).toEqual({ "0": 3 });
  expect(merged.f).toEqual({ "0": 1 });
  expect(merged.b).toEqual({ "0": [1, 3] });
});
