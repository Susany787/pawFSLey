import { esc } from "../core/html.js";
import { t } from "../data/i18n.js";
import { icons } from "./icons.js";

const BASE_MS = 2600;

export function renderSignTile(sign, extraStyle = "") {
  return `
    <div style="display:flex;aspect-ratio:4/3;width:100%;align-items:center;justify-content:center;border-radius:0.75rem;background:var(--stage);${extraStyle}">
      ${sign.video ? `<video src="${esc(sign.video)}" autoplay loop muted playsinline style="width:100%;height:100%;border-radius:0.75rem;object-fit:cover"></video>` : `<span style="font-size:3rem" aria-hidden="true">${esc(sign.emoji)}</span>`}
    </div>
  `;
}

export function mountSignVideo(container, { sign, caption, image, hotkeys = false }, signal) {
  let playing = true;
  let slow = false;
  let progress = 0;
  let rafId = 0;
  const src = sign?.video;

  const paint = () => {
    container.innerHTML = `
      <div class="sign-player">
        <div class="sign-stage">
          ${src ? `
            <video data-sv-video src="${esc(src)}" autoplay muted playsinline style="width:100%;height:100%;object-fit:contain"></video>
          ` : `
            ${image ? `<img src="${esc(image)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.9" />` : ""}
            <span style="position:absolute;left:0.75rem;top:0.5rem;z-index:10;border-radius:9999px;background:color-mix(in oklab,var(--surface) 90%,transparent);padding:0.15rem 0.65rem;font-size:0.75rem;font-weight:600;color:var(--brand)">
              ${esc(t("videoSoon"))}
            </span>
            ${sign ? `<span data-sv-emoji class="${playing ? "animate-wiggle" : ""}" style="position:relative;z-index:10;font-size:5rem;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.2))" aria-hidden="true">${esc(sign.emoji)}</span>` : ""}
          `}
          ${caption ? `<span style="position:absolute;left:0.75rem;right:0.75rem;bottom:0.75rem;z-index:10;border-radius:0.75rem;background:color-mix(in oklab,var(--surface) 95%,transparent);padding:0.5rem 0.75rem;text-align:center;font-size:0.95rem;font-weight:600;color:var(--ink)">${esc(caption)}</span>` : ""}
        </div>

        <div style="margin:0.75rem auto 0;display:flex;max-width:36rem;align-items:center;gap:0.75rem">
          <div style="height:0.375rem;flex:1;overflow:hidden;border-radius:9999px;background:var(--cloud)" aria-hidden="true">
            <div data-sv-bar style="height:100%;border-radius:9999px;background:var(--sky);width:${progress * 100}%"></div>
          </div>
        </div>

        <div style="margin-top:0.5rem;display:flex;align-items:center;justify-content:center;gap:0.5rem">
          <button type="button" data-sv-replay style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:0;background:transparent;padding:0.375rem 0.75rem;font-size:0.875rem;font-weight:600;color:var(--ink);cursor:pointer">
            ${icons.rotateCcw("size-4")} ${esc(t("replayBtn"))}
          </button>
          <button type="button" data-sv-toggle style="display:inline-flex;width:2.5rem;height:2.5rem;align-items:center;justify-content:center;border-radius:9999px;border:0;background:var(--ink);color:var(--surface);cursor:pointer" aria-label="${esc(playing ? t("pause") : t("playVideo"))}">
            ${playing ? icons.pause("size-5") : icons.play("size-5", true)}
          </button>
          <button type="button" data-sv-slow aria-pressed="${slow}" style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:0;background:${slow ? "var(--butter)" : "transparent"};padding:0.375rem 0.75rem;font-size:0.875rem;font-weight:600;color:var(--ink);cursor:pointer">
            ${icons.snail("size-4")} ${esc(t("slowMo"))} ${slow ? "0.5×" : ""}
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
      slowBtn.style.background = slow ? "var(--butter)" : "transparent";
      slowBtn.innerHTML = `${icons.snail("size-4")} ${esc(t("slowMo"))} ${slow ? "0.5×" : ""}`;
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
