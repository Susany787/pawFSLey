import { esc } from "../core/html.js";
import { t } from "../data/i18n.js";
import { icons } from "./icons.js";

const BASE_MS = 2600;
const tileObservers = new WeakMap();

export function replaceQuestionMarkup(container, html) {
  tileObservers.get(container)?.disconnect();
  tileObservers.delete(container);
  const existing = new Map();
  for (const video of container.querySelectorAll("video[data-sign-src]")) {
    const source = video.dataset.signSrc;
    if (!existing.has(source)) existing.set(source, []);
    existing.get(source).push(video);
  }
  container.innerHTML = html;
  for (const replacement of container.querySelectorAll("video[data-sign-src]")) {
    const preserved = existing.get(replacement.dataset.signSrc)?.shift();
    if (preserved) replacement.replaceWith(preserved);
  }
}

export function observeSignTileVideos(container, signal) {
  const videos = [...container.querySelectorAll("video[data-sign-src]")];
  if (!videos.length) return;
  const start = video => {
    if (!video.hasAttribute("src")) video.src = video.dataset.signSrc;
    void video.play().catch(() => {});
  };
  if (typeof IntersectionObserver === "undefined") {
    videos.forEach(start);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) start(entry.target);
      else entry.target.pause();
    }
  }, { rootMargin: "80px" });
  tileObservers.set(container, observer);
  videos.forEach(video => observer.observe(video));
  signal?.addEventListener("abort", () => {
    observer.disconnect();
    if (tileObservers.get(container) === observer) tileObservers.delete(container);
  }, { once: true });
}

export function renderSignTile(sign, extraStyle = "") {
  return `
    <div class="sv-tile" ${extraStyle ? `style="${extraStyle}"` : ""}>
      ${
        sign.video
          ? `<video data-sign-src="${esc(sign.video)}" preload="none" loop muted playsinline aria-hidden="true" class="sv-tile-video"></video>`
          : `<span class="sv-tile-emoji" aria-hidden="true">${esc(sign.emoji)}</span>`
      }
    </div>
  `;
}

export function mountSignVideo(container, { sign, caption, image, hotkeys = false, clueLayout = false }, signal) {
  let playing = true;
  let slow = false;
  let progress = 0;
  let rafId = 0;
  const videos = sign?.videos?.length ? sign.videos : sign?.video ? [sign.video] : [];
  let activeVariation = 0;
  let src = videos[activeVariation];

  const paint = () => {
    container.innerHTML = `
      <div class="sv-card ${clueLayout ? "sv-card--clue" : ""}">
        <div class="sv-stage">
          ${src ? `
            <video data-sv-video src="${esc(src)}" autoplay muted playsinline preload="metadata" class="sv-video"></video>
          ` : `
            ${image ? `<img src="${esc(image)}" alt="" class="sv-bg-img" />` : ""}
            <span class="sv-status-tag">${esc(t("videoSoon"))}</span>
            ${sign ? `<span data-sv-emoji class="sv-hero-emoji ${playing ? "animate-wiggle" : ""}" aria-hidden="true">${esc(sign.emoji)}</span>` : ""}
          `}
          ${caption ? `<span class="${clueLayout ? "sv-clue-caption" : "sv-caption"}">${esc(caption)}</span>` : ""}
        </div>

        ${videos.length > 1 ? `
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:0.5rem;padding:0.5rem">
            ${videos.map((_, index) => `
              <button type="button" data-sv-variation="${index}" aria-pressed="${index === activeVariation}" class="sv-ctrl-pill ${index === activeVariation ? "is-active" : ""}">
                Variation ${index + 1}
              </button>
            `).join("")}
          </div>
        ` : ""}

        <div class="sv-scrub-row" aria-hidden="true">
          <div class="sv-scrub-track">
            <div data-sv-bar class="sv-scrub-fill" style="width:${progress * 100}%"></div>
          </div>
        </div>

        <div class="sv-controls">
          <button type="button" data-sv-replay class="sv-ctrl-pill">
            ${icons.rotateCcw("size-4")} <span>${esc(t("replayBtn"))}</span>
          </button>
          <button type="button" data-sv-toggle class="sv-play-btn" aria-label="${esc(playing ? t("pause") : t("playVideo"))}">
            ${playing ? icons.pause("size-5") : icons.play("size-5", true)}
          </button>
          <button type="button" data-sv-slow aria-pressed="${slow}" class="sv-ctrl-pill ${slow ? "is-active" : ""}">
            ${icons.snail("size-4")} <span>${esc(t("slowMo"))}</span>
          </button>
        </div>
      </div>
    `;

    const videoEl = container.querySelector("[data-sv-video]");
    if (videoEl) {
      videoEl.playbackRate = slow ? 0.5 : 1;
      videoEl.addEventListener("timeupdate", () => {
        progress = videoEl.currentTime / (videoEl.duration || 1);
        const bar = container.querySelector("[data-sv-bar]");
        if (bar) bar.style.width = `${progress * 100}%`;
      });
      videoEl.addEventListener("ended", () => {
        playing = false;
        updateControls();
      });
    }

    container.querySelectorAll("[data-sv-variation]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-sv-variation"));

        if (!Number.isInteger(target) || target < 0 || target >= videos.length || target === activeVariation) return;

        container.querySelector("[data-sv-video]")?.pause();
        cancelAnimationFrame(rafId);

        activeVariation = target;
        src = videos[activeVariation];
        progress = 0;
        playing = true;

        paint();
      });
    });
    container.querySelector("[data-sv-replay]")?.addEventListener("click", replay);
    container.querySelector("[data-sv-toggle]")?.addEventListener("click", togglePlay);
    container.querySelector("[data-sv-slow]")?.addEventListener("click", () => {
      slow = !slow;
      const vid = container.querySelector("[data-sv-video]");
      if (vid) vid.playbackRate = slow ? 0.5 : 1;
      updateControls();
      if (!src && playing) startRaf();
    });
  };

  const updateControls = () => {
    const emojiEl = container.querySelector("[data-sv-emoji]");
    if (emojiEl) emojiEl.classList.toggle("animate-wiggle", playing);
    const toggleBtn = container.querySelector("[data-sv-toggle]");
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-label", playing ? t("pause") : t("playVideo"));
      toggleBtn.innerHTML = playing ? icons.pause("size-5") : icons.play("size-5", true);
    }
    const slowBtn = container.querySelector("[data-sv-slow]");
    if (slowBtn) {
      slowBtn.setAttribute("aria-pressed", String(slow));
      slowBtn.classList.toggle("is-active", slow);
    }
  };

  const startRaf = () => {
    cancelAnimationFrame(rafId);
    if (src || !playing) return;
    const dur = slow ? BASE_MS * 2 : BASE_MS;
    const startAt = performance.now() - progress * dur;
    const tick = (ts) => {
      if (signal?.aborted) return;
      progress = Math.min(1, (ts - startAt) / dur);
      const bar = container.querySelector("[data-sv-bar]");
      if (bar) bar.style.width = `${progress * 100}%`;
      if (progress < 1 && playing) rafId = requestAnimationFrame(tick);
      else if (progress >= 1) {
        playing = false;
        updateControls();
      }
    };
    rafId = requestAnimationFrame(tick);
  };

  const replay = () => {
    progress = 0;
    playing = true;
    const vid = container.querySelector("[data-sv-video]");
    if (vid) {
      vid.currentTime = 0;
      void vid.play();
    } else {
      startRaf();
    }
    updateControls();
  };

  const togglePlay = () => {
    const vid = container.querySelector("[data-sv-video]");
    if (src && vid) {
      if (vid.paused) {
        void vid.play();
        playing = true;
      } else {
        vid.pause();
        playing = false;
      }
      updateControls();
      return;
    }
    if (!playing && progress >= 1) replay();
    else {
      playing = !playing;
      if (playing) startRaf();
      else cancelAnimationFrame(rafId);
      updateControls();
    }
  };

  paint();
  if (!src && playing) startRaf();

  if (hotkeys && typeof window !== "undefined") {
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "r" || e.key === "R") replay();
        if (e.key === "s" || e.key === "S") {
          slow = !slow;
          const vid = container.querySelector("[data-sv-video]");
          if (vid) vid.playbackRate = slow ? 0.5 : 1;
          updateControls();
          if (!src && playing) startRaf();
        }
        if (e.key === " ") {
          e.preventDefault();
          togglePlay();
        }
      },
      { signal },
    );
  }

  signal?.addEventListener("abort", () => cancelAnimationFrame(rafId));
}
