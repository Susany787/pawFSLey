import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import { esc } from "../js/core/html.js";
import {
  createRateLimiter,
  isBlockedPath,
  safeExternalUrl,
  sanitizeProfile,
  sanitizeStoredState,
} from "../js/core/security.js";
import { DEFAULT_STATE } from "../js/core/store.js";
import { createServer } from "../server.js";

function request(port, method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: "127.0.0.1", port, method, path }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

describe("client-side security controls", () => {
  it("escapes HTML special characters to prevent XSS injection", () => {
    const payload = `<script>alert("xss" & '1')</script>`;
    assert.equal(
      esc(payload),
      "&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39;)&lt;/script&gt;",
    );
  });

  it("sanitizes player profiles, strips control chars, and enforces allowlists", () => {
    const clean = sanitizeProfile({
      nickname: "  Pip\u0000\u0007SuperLongExplorerName12345  ",
      gender: "girl",
      mode: "together",
      email: "  PIP@Example.COM ",
      authMethod: "pawpass",
      username: "Pip_1",
    });
    assert.deepEqual(clean, {
      mode: "together",
      gender: "girl",
      nickname: "PipSuperLongExpl",
      email: "pip@example.com",
      username: "Pip_1",
      authMethod: "pawpass",
    });

    assert.equal(sanitizeProfile({ nickname: "Pip", gender: "hacker" }), null);
    assert.equal(sanitizeProfile({ nickname: "   ", gender: "boy" }), null);
    assert.equal(sanitizeProfile({ nickname: "Pip", gender: "boy", username: "bad.name" }).username, undefined);
    assert.equal(sanitizeProfile({ nickname: "Pip", gender: "boy", authMethod: "unexpected-provider" }).authMethod, undefined);
  });

  it("validates stored state against tampering and prototype pollution", () => {
    const malicious = JSON.parse(
      '{"__proto__":{"polluted":true},"hearts":999,"completedLevels":[1,2,99,-3,"x"],"badges":["level-1","fake-admin"],"settings":{"theme":"evil","lang":"fr","sound":"yes"}}',
    );
    const cleaned = sanitizeStoredState(malicious, DEFAULT_STATE, {
      maxLevels: 10,
      maxHearts: 5,
      validBadgeIds: new Set(["level-1", "level-2"]),
    });

    assert.equal({}.polluted, undefined);
    assert.equal(cleaned.hearts, 5);
    assert.deepEqual(cleaned.completedLevels, [1, 2]);
    assert.deepEqual(cleaned.badges, ["level-1"]);
    assert.deepEqual(cleaned.settings, { sound: true, lang: "en" });
    assert.equal(Object.hasOwn(cleaned.settings, "theme"), false);

    const manyIds = Array.from({ length: 159 }, (_, idx) => `sign-${idx + 1}`);
    const withManySigns = sanitizeStoredState(
      { learnedSigns: [...manyIds, "invalid-sign"] },
      DEFAULT_STATE,
      { validSignIds: new Set(manyIds), maxSigns: manyIds.length },
    );
    assert.equal(withManySigns.learnedSigns.length, 159);
    assert.equal(withManySigns.learnedSigns.includes("invalid-sign"), false);
  });

  it("blocks dangerous URL schemes and protocol-relative open redirects", () => {
    assert.equal(safeExternalUrl("javascript:alert(1)"), null);
    assert.equal(safeExternalUrl("data:text/html,<script>alert(1)</script>"), null);
    assert.equal(safeExternalUrl("//evil.example/phish"), null);
    assert.equal(safeExternalUrl("https://pawfsley.example/help"), "https://pawfsley.example/help");
    assert.equal(safeExternalUrl("#/home"), "#/home");
  });

  it("identifies dotfiles, path traversal, and non-public server paths", () => {
    assert.equal(isBlockedPath("/.git/config"), true);
    assert.equal(isBlockedPath("/.env"), true);
    assert.equal(isBlockedPath("/server.js"), true);
    assert.equal(isBlockedPath("/package.json"), true);
    assert.equal(isBlockedPath("/tests/security.test.js"), true);
    assert.equal(isBlockedPath("/../secret.txt"), true);
    assert.equal(isBlockedPath("/index.html"), false);
    assert.equal(isBlockedPath("/assets/logo.png"), false);
  });

  it("enforces sliding-window rate limits cleanly", () => {
    const check = createRateLimiter({ windowMs: 10_000, maxRequests: 2 });
    assert.equal(check("127.0.0.1", 1000).allowed, true);
    assert.equal(check("127.0.0.1", 2000).allowed, true);
    assert.equal(check("127.0.0.1", 3000).allowed, false);
    assert.equal(check("127.0.0.1", 12000).allowed, true);
  });
});

describe("HTTP server security hardening", () => {
  let server;
  let port;

  before(async () => {
    server = createServer({ rateLimitMax: 4, rateLimitWindowMs: 60_000 });
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        port = server.address().port;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("attaches security headers to HTML and static responses", async () => {
    const res = await request(port, "GET", "/");
    assert.equal(res.status, 200);
    assert.match(res.headers["content-security-policy"] || "", /script-src 'self'/);
    assert.match(res.headers["content-security-policy"] || "", /frame-ancestors 'none'/);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-frame-options"], "DENY");
    assert.equal(res.headers["referrer-policy"], "strict-origin-when-cross-origin");
    assert.match(res.headers["permissions-policy"] || "", /camera=\(\)/);
    assert.equal(res.headers["cross-origin-opener-policy"], "same-origin");

    const asset = await request(port, "GET", "/favicon.ico");
    assert.equal(asset.status, 200);
    assert.equal(asset.headers["x-content-type-options"], "nosniff");
  });

  it("blocks access to dotfiles, source/server files, and path traversal with 403", async () => {
    for (const blocked of [
      "/.git/config",
      "/server.js",
      "/package.json",
      "/tests/security.test.js",
      "/wrangler.jsonc",
      "/wrangler.phase2d.local.jsonc",
      "/wrangler.test.local.jsonc",
      "/.env",
      "/.env.production",
      "/.dev.vars",
      "/.dev.vars.test",
      "/game.sqlite",
      "/game.sqlite-wal",
      "/players.db",
      "/players.db-shm",
      "/players.sqlite3-journal",
      "/test-results/report.json",
      "/coverage/coverage-final.json",
      "/scripts/phase2a-demo.mjs",
      "/worker/api.js",
      "/worker/media.js",
      "/scripts/package-static.mjs",
      "/dist/cloudflare/index.html",
      "/../etc/passwd",
      "/%2e%2e/server.js",
    ]) {
      const res = await request(port, "GET", blocked);
      assert.equal(res.status, 403, `Expected 403 for ${blocked}, got ${res.status}`);
    }
  });

  it("rejects malformed URI encoding with 400 and unsupported HTTP verbs with 405", async () => {
    const badUri = await request(port, "GET", "/%E0%A4%A");
    assert.equal(badUri.status, 400);

    const badStaticMethod = await request(port, "DELETE", "/");
    assert.equal(badStaticMethod.status, 405);
    assert.equal(badStaticMethod.headers.allow, "GET, HEAD");

    const removedDemo = await request(port, "GET", "/api/status?code=200");
    assert.equal(removedDemo.status, 404);
  });
});
