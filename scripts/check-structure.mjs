import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const appRoot = path.join(root, "FORECASTRA_GitHub_Pages_Ready");
const docs = path.join(appRoot, "docs");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const server = read("FORECASTRA_GitHub_Pages_Ready/server.js");
const pagesWorkflow = read(".github/workflows/pages.yml");
const packageJson = JSON.parse(read("FORECASTRA_GitHub_Pages_Ready/package.json"));
const lock = JSON.parse(read("FORECASTRA_GitHub_Pages_Ready/package-lock.json"));
const html = read("FORECASTRA_GitHub_Pages_Ready/docs/index.html");

assert.match(server, /path\.join\(__dirname,\s*['"]docs['"]\)/,
  "Render server must serve the canonical docs frontend.");
assert.match(pagesWorkflow, /path:\s*FORECASTRA_GitHub_Pages_Ready\/docs/,
  "GitHub Pages must deploy the same docs frontend.");
assert.deepEqual(Object.keys(packageJson.dependencies ?? {}), [],
  "This project currently declares no runtime npm dependencies.");
assert.deepEqual(Object.keys(lock.packages?.[""]?.dependencies ?? {}), [],
  "The root lockfile package must match the dependency-free package.json.");
assert.ok(fs.existsSync(path.join(docs, "index.html")), "Canonical docs/index.html is missing.");
assert.ok(fs.existsSync(path.join(docs, "app.js")), "Canonical docs/app.js is missing.");
assert.ok(html.includes("./app.js"), "Canonical HTML must load the app bundle.");

const localAssets = [...html.matchAll(/(?:src|href)=["'](\.\/[^"'?#]+)(?:\?[^"']*)?["']/g)]
  .map((match) => match[1]);
const missing = localAssets.filter((asset) => !fs.existsSync(path.join(docs, asset.slice(2))));
assert.deepEqual(missing, [], "Missing local frontend assets: " + missing.join(", "));

const drainage = read("FORECASTRA_GitHub_Pages_Ready/supabase/functions/forecastra-drainage-context/index.ts");
assert.match(drainage, /from ["']\.\.\/_shared\/cors\.ts["']/,
  "Drainage context must import the canonical shared CORS module.");
assert.ok(!fs.existsSync(path.join(appRoot, "supabase/functions/forecastra-drainage-context/_shared/cors.ts")),
  "A duplicate drainage-local CORS helper still exists.");

const migrationDir = path.join(appRoot, "supabase/migrations");
const migrations = fs.readdirSync(migrationDir).filter((name) => name.endsWith(".sql"));
assert.ok(migrations.length > 0, "No Supabase migrations found.");
console.log("FORECASTRA structure checks passed.");
console.log("Canonical frontend: docs/ (shared by GitHub Pages and Render).");
console.log("npm dependencies: " + Object.keys(packageJson.dependencies ?? {}).length);
console.log("Supabase migrations preserved: " + migrations.length);
