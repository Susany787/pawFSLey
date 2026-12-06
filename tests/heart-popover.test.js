import test from "node:test";
import assert from "node:assert/strict";
import { bindHeartPill, closeHeartPopoverOnOutsideClick } from "../js/components/HeartPill.js";

test("outside pointer dismissal removes only the heart popover and updates its expanded state", () => {
  const previousDocument = globalThis.document;
  let toggleHandler;
  let expanded = "false";
  let popoverRemoved = true;
  let heartRenders = 0;
  const inside = {};
  const targets = ["background", "heading", "video", "answer", "progress"].map(kind => ({ kind }));
  const contexts = [];
  for (let level = 1; level <= 9; level += 1) {
    for (const questionType of ["name-the-sign", "sign-selection", "match-pairs", "build-conversation"]) {
      for (const mode of ["local", "cloud"]) {
        for (const replay of [false, true]) contexts.push({ page: "level", level, questionType, mode, replay });
      }
    }
  }
  for (const page of ["home", "map", "settings", "practice", "library"]) contexts.push({ page });
  const toggle = {
    addEventListener(type, handler) { if (type === "click") toggleHandler = handler; },
    setAttribute(name, value) { if (name === "aria-expanded") expanded = value; },
  };
  const popover = { remove() { popoverRemoved = true; } };
  const wrap = {
    contains(target) { return target === inside; },
    querySelector(selector) {
      if (selector === "[data-heart-toggle]") return toggle;
      if (selector === ".heart-popover" && !popoverRemoved) return popover;
      return null;
    },
    querySelectorAll() { return []; },
  };
  const root = { querySelector: selector => selector === "[data-heart-pill]" ? wrap : null };
  globalThis.document = { querySelector: selector => selector === "[data-heart-pill]" ? wrap : null };

  try {
    bindHeartPill(root, () => {
      heartRenders += 1;
      expanded = "true";
      popoverRemoved = false;
    });
    for (const context of contexts) {
      const pageState = { attempt: "same-attempt", questionIndex: 2, selected: "choice-1", feedback: "correct", hearts: 4 };
      const before = { ...pageState };
      for (const target of targets) {
        toggleHandler({ stopPropagation() {} });
        assert.equal(expanded, "true", `${context.page} ${target.kind}: opening exposes expanded accessibility state`);
        assert.equal(popoverRemoved, false);
        closeHeartPopoverOnOutsideClick(target);
        assert.equal(expanded, "false", `${context.page} ${target.kind}: outside dismissal resets aria-expanded`);
        assert.equal(popoverRemoved, true, `${context.page} ${target.kind}: outside dismissal removes the popover`);
        assert.deepEqual(pageState, before, `${JSON.stringify(context)} ${target.kind}: quiz state stays untouched`);
      }
    }

    toggleHandler({ stopPropagation() {} });
    closeHeartPopoverOnOutsideClick(inside);
    assert.equal(expanded, "true", "interacting inside the popover keeps it open");
    assert.equal(popoverRemoved, false);
    assert.equal(heartRenders, contexts.length * targets.length + 1, "dismissal does not rerender the page or heart component");
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
