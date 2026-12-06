import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import worker from "../worker/media.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist");

async function allFiles(directory, base = directory) {
  const result = [];
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, item.name);
    if (item.isDirectory()) result.push(...await allFiles(full, base));
    else result.push(path.relative(base, full).replaceAll(path.sep, "/"));
  }
  return result;
}

async function assertRelativeImportsResolve(directory, files) {
  for (const file of files.filter((item) => item.endsWith(".js"))) {
    const source = await readFile(path.join(directory, file), "utf8");
    for (const [, specifier] of source.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)) {
      await access(path.resolve(directory, path.dirname(file), specifier));
    }
  }
}

test("test and production packages have independent markers and safe public contents", async () => {
  const testOutput = path.join(dist, "cloudflare");
  const productionOutput = path.join(dist, "cloudflare-production");
  await access(testOutput);
  await access(productionOutput);
  const testMarkerPath = path.join(testOutput, "js", "core", "production-marker.js");
  const testEntryPath = path.join(testOutput, "js", "entry.js");
  const testMarker = await readFile(testMarkerPath, "utf8");
  const testEntry = await readFile(testEntryPath, "utf8");
  assert.match(testMarker, /productionBuild = false/);
  assert.match(testEntry, /cloudDemo\.js/);

  const productionFiles = await allFiles(productionOutput);
  const productionSet = new Set(productionFiles);
  const productionMarker = await readFile(path.join(productionOutput, "js", "core", "production-marker.js"), "utf8");
  const productionEntry = await readFile(path.join(productionOutput, "js", "entry.js"), "utf8");
  assert.match(productionMarker, /^export const productionBuild = true;/);
  assert.equal(productionEntry, 'import "./main.js";\n');
  assert.ok(!productionSet.has("js/pages/cloudDemo.js"));
  assert.doesNotMatch(productionEntry, /cloud-demo|cloudDemo/);
  for (const file of ["js/core/cloud-client.js", "js/core/checkpoint-queue.js", "js/core/pawpass.js"]) {
    assert.equal(
      await readFile(path.join(productionOutput, file), "utf8"),
      await readFile(path.join(root, file), "utf8"),
      `${file} must be preserved verbatim in production`,
    );
  }
  for (const required of ["index.html", "_headers", "js/main.js", "js/core/environment.js", "css/pages/gameplay.css", "assets"]) {
    if (required === "assets") assert.ok(productionFiles.some((file) => file.startsWith("assets/")));
    else assert.ok(productionSet.has(required), `missing ${required}`);
  }
  for (const forbidden of ["server.js", "worker/api.js", "worker/media.js", "migrations", "tests", "scripts", "wrangler.production.jsonc", ".dev.vars", ".env", ".wrangler", "test-results"]) {
    assert.ok(!productionSet.has(forbidden) && !productionFiles.some((file) => file.startsWith(forbidden + "/")), `included ${forbidden}`);
  }
  await assertRelativeImportsResolve(productionOutput, productionFiles);
  assert.equal(await readFile(testMarkerPath, "utf8"), testMarker);
  assert.equal(await readFile(testEntryPath, "utf8"), testEntry);
  await access(path.join(testOutput, "js", "pages", "cloudDemo.js"));

  const savedLocation = globalThis.location;
  const savedWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const savedStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const savedSessionStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  let storageReads = 0, storageWrites = 0, sessionReads = 0, sessionWrites = 0;
  const existingLocalSave = new Map([
    ["pawfsley:active-user-v1", "old-local-player"],
    ["pawfsley:v1:old-local-player", JSON.stringify({ profile: { username: "old-local-player" }, completedLevels: [1, 2] })],
  ]);
  const localStorage = {
    getItem(key) { storageReads++; return existingLocalSave.get(key) ?? null; },
    setItem(key, value) { storageWrites++; existingLocalSave.set(key, String(value)); },
    removeItem(key) { storageWrites++; existingLocalSave.delete(key); },
  };
  const savedEntries = [...existingLocalSave];
  const sessionStorage = {
    getItem() { sessionReads++; return null; },
    setItem() { sessionWrites++; },
    removeItem() { sessionWrites++; },
  };
  globalThis.location = { search: "?cloud-test=1&cloud-demo=1&mode=local" };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: localStorage,
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: sessionStorage,
  });
  globalThis.window = { localStorage, sessionStorage };
  try {
    const productionEnvironment = await import(`${pathToFileURL(path.join(productionOutput, "js", "core", "environment.js")).href}?marker-check`);
    const productionStore = await import(`${pathToFileURL(path.join(productionOutput, "js", "core", "store.js")).href}?storage-check`);
    const productionClient = await import(`${pathToFileURL(path.join(productionOutput, "js", "core", "cloud-client.js")).href}?mode-check`);
    assert.equal(productionEnvironment.environment.name, "production");
    assert.equal(productionEnvironment.environment.cloudEnabled, true);
    assert.equal(productionEnvironment.environment.useLocalAccountStorage, false);
    assert.equal(productionEnvironment.environment.preserveCloudTestQuery, false);
    assert.equal(productionEnvironment.environment.allowInternalDemo, false);
    assert.equal(productionClient.cloudMode, true);
    productionStore.load();
    assert.equal(productionStore.getActiveAccount(), "");
    assert.equal(productionStore.getGame().profile, null);
    assert.equal(storageReads, 0);
    assert.equal(storageWrites, 0);
    assert.deepEqual([...existingLocalSave], savedEntries);
    assert.equal(sessionReads, 0);
    assert.equal(sessionWrites, 0);
  } finally {
    if (savedLocation === undefined) delete globalThis.location;
    else globalThis.location = savedLocation;
    if (savedWindow === undefined) delete globalThis.window;
    else Object.defineProperty(globalThis, "window", savedWindow);
    if (savedStorage === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, "localStorage", savedStorage);
    if (savedSessionStorage === undefined) delete globalThis.sessionStorage;
    else Object.defineProperty(globalThis, "sessionStorage", savedSessionStorage);
  }
});

test("Worker fails closed when production D1 or AUTH_PEPPER bindings are missing", async () => {
  const request = new Request("https://production.example/api/v1/me");
  for (const env of [{}, { AUTH_PEPPER: "a".repeat(32) }, { DB: {} }, { DB: {}, AUTH_PEPPER: "short" }]) {
    const response = await worker.fetch(request.clone(), env);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: { code: "unavailable" } });
  }
});

test("production Wrangler template binds isolated production assets and an explicit D1 placeholder", async () => {
  const config = await readFile(path.join(root, "wrangler.production.jsonc"), "utf8");
  assert.match(config, /"name":\s*"pawfsley-production"/);
  assert.match(config, /"compatibility_date":\s*"2026-12-01"/);
  assert.match(config, /"directory":\s*"\.\/dist\/cloudflare-production"/);
  assert.match(config, /"binding":\s*"ASSETS"/);
  assert.match(config, /"run_worker_first":\s*\["\/api\/\*",\s*"\/assets\/videos\/\*",\s*"\/assets\/clues\/\*"\]/);
  assert.match(config, /"binding":\s*"DB"/);
  assert.match(config, /"database_name":\s*"pawfsley-production-db"/);
  assert.match(config, /"database_id":\s*"REPLACE_WITH_PRODUCTION_DATABASE_ID"/);
  assert.doesNotMatch(config, /pawfsley-phase2a-test|phase2d|test-db/i);
  assert.doesNotMatch(config, /[0-9a-f]{8}-[0-9a-f-]{27}/i);
});
