import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import worker from "../worker/media.js";

const url = "https://example.test/assets/videos/lesson.mp4";
const type = { "Content-Type": "video/mp4" };
const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6]);

before(() => {
  globalThis.FixedLengthStream = class extends TransformStream {
    constructor(length) {
      let written = 0;
      super({
        transform(chunk, controller) {
          written += chunk.byteLength;
          assert.ok(written <= length);
          controller.enqueue(chunk);
        },
        flush() {
          assert.equal(written, length);
        },
      });
    }
  };
});

after(() => {
  delete globalThis.FixedLengthStream;
});

function makeAssetBinding({ omitLength = false } = {}) {
  return {
    async fetch(request) {
      assert.equal(request.headers.get("range"), null);
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(bytes.subarray(0, 2));
          controller.enqueue(bytes.subarray(2));
          controller.close();
        },
      });
      return new Response(request.method === "HEAD" ? null : body, {
        headers: {
          ...type,
          ...(omitLength ? {} : { "Content-Length": String(bytes.length) }),
          ETag: '"video-v1"',
        },
      });
    },
  };
}

test("video worker returns exact bytes and headers for bounded, open-ended, and suffix ranges", async () => {
  const cases = [
    ["bytes=1-3", "bytes 1-3/7", [1, 2, 3]],
    ["bytes=4-", "bytes 4-6/7", [4, 5, 6]],
    ["bytes=-2", "bytes 5-6/7", [5, 6]],
    ["bytes=5-99", "bytes 5-6/7", [5, 6]],
  ];
  for (const [range, contentRange, expected] of cases) {
    const response = await worker.fetch(new Request(url, { headers: { range } }), {
      ASSETS: makeAssetBinding(),
    });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("content-range"), contentRange);
    assert.equal(response.headers.get("content-length"), String(expected.length));
    assert.equal(response.headers.get("accept-ranges"), "bytes");
    assert.equal(response.headers.get("content-type"), "video/mp4");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], expected);
  }
});

test("video worker handles unsatisfiable ranges and responses without a content length", async () => {
  const ASSETS = makeAssetBinding({ omitLength: true });
  const outOfBounds = await worker.fetch(new Request(url, { headers: { range: "bytes=7-" } }), { ASSETS });
  assert.equal(outOfBounds.status, 416);
  assert.equal(outOfBounds.headers.get("content-range"), "bytes */7");
  assert.equal(outOfBounds.body, null);

  const partial = await worker.fetch(new Request(url, { headers: { range: "bytes=0-1" } }), { ASSETS });
  assert.equal(partial.status, 206);
  assert.deepEqual([...new Uint8Array(await partial.arrayBuffer())], [0, 1]);
});

test("video worker preserves full responses, validators, and bodyless HEAD requests", async () => {
  const ASSETS = makeAssetBinding();
  const head = await worker.fetch(new Request(url, { method: "HEAD", headers: { range: "bytes=0-0" } }), { ASSETS });
  assert.equal(head.status, 200);
  assert.equal(head.body, null);
  assert.equal(head.headers.get("content-length"), "7");

  const full = await worker.fetch(new Request(url, {
    headers: { range: "bytes=0-0", "if-range": '"another-version"' },
  }), { ASSETS });
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("etag"), '"video-v1"');
  assert.deepEqual([...new Uint8Array(await full.arrayBuffer())], [...bytes]);
});

test("video worker rejects a missing clip even when the asset binding returns the SPA shell", async () => {
  const response = await worker.fetch(new Request("https://example.test/assets/clues/missing.mp4"), {
    ASSETS: { fetch: async () => new Response("<html>", { headers: { "Content-Type": "text/html" } }) },
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});

test("the worker delegates non-media URLs to Static Assets", async () => {
  const asset = new Response("stylesheet", { headers: { "Content-Type": "text/css" } });
  const response = await worker.fetch(new Request("https://example.test/css/base.css"), {
    ASSETS: { fetch: async () => asset },
  });
  assert.equal(response, asset);
});

test("route links on a nested Cloudflare entry use the current document", async () => {
  const handlers = new Map();
  const location = { pathname: "/level/2", hash: "", hostname: "example.test" };
  globalThis.window = {
    location,
    addEventListener() {},
    scrollTo() {},
  };
  globalThis.document = {
    querySelector: () => ({}),
    addEventListener: (name, fn) => handlers.set(name, fn),
  };

  try {
    const { currentRoute } = await import("../js/core/router.js?cloudflare-test");
    assert.equal(currentRoute(), "/level/2");

    const link = {
      target: "",
      hasAttribute: () => false,
      getAttribute: () => "#/map",
    };
    const event = {
      button: 0,
      target: { closest: () => link },
      preventDefault() { this.defaultPrevented = true; },
    };
    handlers.get("click")({ ...event, ctrlKey: true });
    assert.equal(location.hash, "");
    handlers.get("click")(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(location.pathname, "/level/2");
    assert.equal(currentRoute(), "/map");
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("paired history events mount Practice once per visit", async () => {
  const events = new EventTarget();
  const location = { pathname: "/", hash: "#/practice", hostname: "localhost" };
  globalThis.window = { location, addEventListener: events.addEventListener.bind(events) };
  try {
    const { subscribeRoute } = await import("../js/core/router.js?practice-navigation");
    const visits = [];
    subscribeRoute(route => visits.push(route));
    for (const route of ["/practice/name-the-sign", "/practice", "/practice/name-the-sign"]) {
      location.hash = "#" + route;
      events.dispatchEvent(new Event("popstate"));
      events.dispatchEvent(new Event("hashchange"));
    }
    assert.deepEqual(visits, ["/practice/name-the-sign", "/practice", "/practice/name-the-sign"]);
  } finally {
    delete globalThis.window;
  }
});
