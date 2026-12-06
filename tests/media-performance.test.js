import test from "node:test";
import assert from "node:assert/strict";
import { observeSignTileVideos, renderSignTile, replaceQuestionMarkup } from "../js/components/SignVideo.js";

test("sign tiles defer their video source until visibility-triggered playback", () => {
  const html = renderSignTile({ video: "./assets/videos/sign.mp4", emoji: "🐾" });
  assert.match(html, /data-sign-src="\.\/assets\/videos\/sign\.mp4"/);
  assert.match(html, /preload="none"/);
  assert.match(html, /loop muted playsinline/);
  assert.match(html, /aria-hidden="true"/);
  assert.doesNotMatch(html, /(?:\s|^)src="/);
  assert.doesNotMatch(html, /autoplay/);
});

class FakeVideo {
  constructor(source, parent) {
    this.dataset = { signSrc: source };
    this.parent = parent;
    this.currentTime = 0;
    this.started = 0;
    this.paused = 0;
  }
  hasAttribute(name) { return name === "src" && Boolean(this.src); }
  play() { this.started += 1; return Promise.resolve(); }
  pause() { this.paused += 1; }
  replaceWith(node) { this.parent.videos[this.parent.videos.indexOf(this)] = node; }
}

class FakeContainer {
  videos = [];
  querySelectorAll() { return this.videos; }
  set innerHTML(html) {
    this.videos = [...html.matchAll(/data-sign-src="([^"]+)"/g)]
      .map(([, source]) => new FakeVideo(source, this));
  }
}

test("question repaint preserves existing sign video elements and playback position", () => {
  const container = new FakeContainer();
  replaceQuestionMarkup(container, '<video data-sign-src="sign-a.mp4"></video>');
  const playing = container.videos[0];
  playing.src = "sign-a.mp4";
  playing.currentTime = 1.75;
  replaceQuestionMarkup(container, '<video data-sign-src="sign-a.mp4"></video>');
  assert.strictEqual(container.videos[0], playing);
  assert.equal(container.videos[0].currentTime, 1.75);
});

test("sign tile videos load and play on visibility, pause offscreen, and disconnect on cleanup", () => {
  const original = globalThis.IntersectionObserver;
  let active;
  globalThis.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; this.disconnected = false; active = this; }
    observe(video) { this.video = video; }
    disconnect() { this.disconnected = true; }
    reveal(isIntersecting) { this.callback([{ target: this.video, isIntersecting }]); }
  };
  try {
    const container = new FakeContainer();
    replaceQuestionMarkup(container, '<video data-sign-src="sign-a.mp4"></video>');
    const video = container.videos[0];
    const controller = new AbortController();
    observeSignTileVideos(container, controller.signal);
    assert.equal(video.src, undefined);
    active.reveal(true);
    assert.equal(video.src, "sign-a.mp4");
    assert.equal(video.started, 1);
    active.reveal(false);
    assert.equal(video.paused, 1);
    controller.abort();
    assert.equal(active.disconnected, true);
  } finally {
    if (original === undefined) delete globalThis.IntersectionObserver;
    else globalThis.IntersectionObserver = original;
  }
});
