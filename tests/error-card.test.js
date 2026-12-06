import assert from "node:assert/strict";
import test from "node:test";
import { renderHttpErrorCard } from "../js/components/HttpErrorCard.js";
import { hrefFor } from "../js/core/router.js";

test("HTTP 500 application error card keeps its cloud art, retry, home, and debug details", () => {
  const html = renderHttpErrorCard({
    code: 500,
    detail: "A page failed to render.",
    path: "/home",
    hasRetry: true,
    retryAttr: "data-global-retry",
    homeHref: "/",
    homeLabel: "Go Home",
  });

  assert.match(html, /Something Broke on Our Server/);
  assert.match(html, /The server encountered an unexpected problem while handling your request/);
  assert.match(html, /<svg[\s\S]*?<path d="M28 62c-6 0/);
  assert.match(html, /data-global-retry/);
  assert.match(html, /Try Again/);
  assert.match(html, /href="#\/"[^>]*>[\s\S]*?Go Home/);
  assert.match(html, /<details class="debug-strip">[\s\S]*?Developer Debug Details/);
  assert.match(html, /A page failed to render\./);
});

test("HTTP 403 locked-level card keeps its lock art, Back to Map action, and debug details", () => {
  const html = renderHttpErrorCard({
    code: 403,
    detail: "Level 2 is locked until prior levels are completed.",
    path: "/level/2",
    extraActionHtml: `<a href="${hrefFor("/map")}" class="btn btn-brand btn-lg">Back to Map</a>`,
  });

  assert.match(html, /Access Locked \(403 Forbidden\)/);
  assert.match(html, /permission is required before opening this stop/);
  assert.match(html, /<path d="M33 43V33a15 15 0 0 1 30 0v10"/);
  assert.match(html, /href="#\/map"[^>]*>Back to Map</);
  assert.match(html, /<details class="debug-strip">[\s\S]*?Developer Debug Details/);
  assert.match(html, /Level 2 is locked/);
});
