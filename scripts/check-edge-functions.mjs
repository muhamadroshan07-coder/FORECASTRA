import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "FORECASTRA_GitHub_Pages_Ready/supabase/functions");
const entries = fs.readdirSync(root, { withFileTypes: true }).filter((entry) =>
  entry.isDirectory() && !entry.name.startsWith("_")
);
assert.equal(entries.length, 18, "Expected all 18 deployed FORECASTRA Edge Function folders.");

const failures = [];
for (const entry of entries) {
  const file = path.join(root, entry.name, "index.ts");
  if (!fs.existsSync(file)) {
    failures.push(entry.name + ": missing index.ts");
    continue;
  }
  const source = fs.readFileSync(file, "utf8");
  if (!/Deno\.serve\s*\(/.test(source)) failures.push(entry.name + ": missing Deno.serve handler");
  if (!/jsr:@supabase\/functions-js\/edge-runtime\.d\.ts/.test(source)) {
    failures.push(entry.name + ": missing Supabase Edge Runtime type import");
  }
  if (/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/.test(source) ||
      /service_role[_ -]?key\s*[:=]\s*["'][^"']{20,}/i.test(source)) {
    failures.push(entry.name + ": possible hard-coded private credential");
  }
}
assert.deepEqual(failures, [], failures.join("\n"));
console.log("Edge Function entrypoint checks passed for " + entries.length + " functions.");
