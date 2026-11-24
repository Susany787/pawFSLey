import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SOUND_PROFILES, classifyButtonSound } from "../js/core/sound.js";

function mockEl({ classes = [], attrs = {}, disabled = false, closestMatch = "" } = {}) {
  const tokens = closestMatch ? closestMatch.split(",").map((s) => s.trim()) : [];
  const checkMatch = (selector) =>
    selector
      .split(",")
      .map((s) => s.trim())
      .some((part) => {
        if (part.startsWith(".")) return classes.includes(part.slice(1));
        const attrMatch = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(part);
        if (attrMatch) {
          const [, k, v] = attrMatch;
          if (!(k in attrs)) return false;
          return v === undefined ? true : attrs[k] === v;
        }
        return part === "button";
      });

  return {
    disabled,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    matches: (sel) => checkMatch(sel),
    closest: (sel) => {
      if (tokens.some((t) => sel.includes(t))) return {};
      return checkMatch(sel) ? {} : null;
    },
  };
}

describe("sound effect categories", () => {
  it("defines distinct audio profiles for every interaction category", () => {
    for (const key of ["nav", "primary", "select", "toggle", "peek", "correct", "wrong", "win"]) {
      assert.ok(SOUND_PROFILES[key], `Missing profile: ${key}`);
      assert.ok(SOUND_PROFILES[key].freqs.length > 0);
    }
  });

  it("classifies buttons cleanly without double-triggering custom quiz handlers", () => {
    assert.equal(classifyButtonSound(mockEl({ classes: ["sidebar-link"] })), "nav");
    assert.equal(classifyButtonSound(mockEl({ classes: ["btn", "btn-brand"] })), "primary");
    assert.equal(classifyButtonSound(mockEl({ attrs: { role: "radio" } })), "toggle");
    assert.equal(classifyButtonSound(mockEl({ attrs: { "data-peek-now": "" } })), "peek");
    assert.equal(classifyButtonSound(mockEl({ attrs: { "data-level": "3" } })), "select");
    assert.equal(classifyButtonSound(mockEl({ classes: ["option-btn"] })), "none");
    assert.equal(classifyButtonSound(mockEl({ attrs: { "data-test-code": "404" } })), "none");
    assert.equal(classifyButtonSound(mockEl({ classes: ["btn-brand"], disabled: true })), "none");
    assert.equal(classifyButtonSound(mockEl({ classes: ["btn-soft"], attrs: { "data-sfx": "win" } })), "win");
  });
});
