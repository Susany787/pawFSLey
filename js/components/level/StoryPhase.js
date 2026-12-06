import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { getGame } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { COMIC_PANELS } from "../../data/comicPanels.js";
import { fill, neighborName } from "../../data/content.js";
import { cloudMessage, currentLang, t, tx } from "../../data/i18n.js";
import { icons } from "../icons.js";

function isEmbeddedComicArt(src) {
  return typeof src === "string" && (src.includes("prologue-") || src.includes("comic"));
}

function panelKeyFromSrc(src) {
  if (typeof src !== "string") return "";
  const m = /assets\/comics\/(.+)\.[a-z0-9]+$/i.exec(src.replace(/\\/g, "/"));
  return m ? m[1] : "";
}

function buildStoryShots(slides, gender) {
  const shots = [];
  slides.forEach((slide, slideIdx) => {
    const src = slide.images?.[gender] ?? slide.image;
    const key = panelKeyFromSrc(src);
    const panels = COMIC_PANELS[key];
    if (Array.isArray(panels) && panels.length > 0) {
      panels.forEach((p, panelIdx) => {
        shots.push({
          slideIdx,
          panelIdx,
          slide,
          src,
          cx: p.cx,
          cy: p.cy,
          zoom: p.zoom,
        });
      });
    } else {
      shots.push({
        slideIdx,
        panelIdx: 0,
        slide,
        src,
        cx: 50,
        cy: 50,
        zoom: 1,
      });
    }
  });
  return shots;
}

function cameraTransform(cx, cy, zoom, wideView, zoomOffset = 0, panX = 0, panY = 0) {
  const base = wideView ? 1 : zoom;
  const eff = Math.max(1, Math.min(3.2, base + zoomOffset));
  if (eff <= 1.01) return "translate(0%, 0%) scale(1)";
  const vLimit = (eff - 1) * 50;
  const txVal = (wideView ? 0 : (50 - cx) * eff) + panX;
  const tyVal = Math.max(-vLimit, Math.min(vLimit, (wideView ? 0 : (50 - cy) * eff) + panY));
  return `translate(${txVal.toFixed(2)}%, ${tyVal.toFixed(2)}%) scale(${eff.toFixed(2)})`;
}

export function mountStoryPhase(container, level, onDone, signal, opts = {}) {
  const initGender = getGame().profile?.gender ?? "girl";
  const initialShots = buildStoryShots(level.story ?? [], initGender);
  const maxIndex = Math.max(0, initialShots.length - 1);
  let i = Number.isInteger(opts.initialPage) ? Math.max(0, Math.min(maxIndex, opts.initialPage)) : 0;
  let furthestVisited = Math.max(
    i,
    Number.isInteger(opts.initialFurthest) ? Math.max(0, Math.min(maxIndex, opts.initialFurthest)) : 0,
  );
  let wideView = false;
  let zoomOffset = 0;
  let panX = 0;
  let panY = 0;

  const resetAdjustments = () => {
    zoomOffset = 0;
    panX = 0;
    panY = 0;
  };

  const getCurrentShots = () => {
    const gender = getGame().profile?.gender ?? "girl";
    return buildStoryShots(level.story ?? [], gender);
  };

  const syncCamera = () => {
    const shots = getCurrentShots();
    const shot = shots[i] || shots[0];
    if (!shot) return;
    const base = wideView ? 1 : shot.zoom;
    const eff = Math.max(1, Math.min(3.2, base + zoomOffset));
    zoomOffset = eff - base;
    if (eff <= 1.01) {
      panX = 0;
      panY = 0;
    } else {
      const limit = (eff - 1) * 50;
      panX = Math.max(-limit, Math.min(limit, panX));
      panY = Math.max(-limit, Math.min(limit, panY));
    }

    const media = container.querySelector("[data-comic-media]");
    if (media) {
      media.style.transform = cameraTransform(shot.cx, shot.cy, shot.zoom, wideView, zoomOffset, panX, panY);
    }
    const readout = container.querySelector("[data-story-zoom-readout]");
    if (readout) {
      readout.textContent = `${Math.round(eff * 100)}%`;
    }
    const tl = currentLang() === "tl";
    const toggleBtn = container.querySelector("[data-story-wide]");
    if (toggleBtn) {
      toggleBtn.classList.toggle("is-active", wideView);
      const labelSpan = toggleBtn.querySelector("span");
      if (labelSpan) {
        labelSpan.textContent = wideView
          ? tl ? "I-zoom ang Kahon" : "Focus Panel"
          : tl ? "Buong Pahina" : "Full Page";
      }
    }
  };

  let saving = false;
  async function next() {
    if (saving || signal?.aborted) return;
    sfx.tap();
    if (i === 0 && furthestVisited === 0 && opts.confirmFirstPanel) {
      saving = true;
      const button = container.querySelector("[data-story-next]");
      const label = container.querySelector(".gp-dock-page-lbl");
      button.disabled = true;
      label.setAttribute("role", "status");
      label.textContent = t("cloudCheckpointSave");
      try { await opts.confirmFirstPanel(); }
      catch (error) { label.textContent = cloudMessage(error); return; }
      finally { saving = false; button.disabled = false; }
      if (signal?.aborted) return;
    }
    if (i >= getCurrentShots().length - 1) onDone();
    else {
      i += 1;
      resetAdjustments();
      paint();
    }
  }

  const paint = () => {
    const { profile, completedLevels } = getGame();
    const isReplay = completedLevels.includes(level.id);
    const tl = currentLang() === "tl";
    const gender = profile?.gender ?? "girl";
    const shots = buildStoryShots(level.story ?? [], gender);
    if (i >= shots.length) i = Math.max(0, shots.length - 1);

    furthestVisited = Math.max(furthestVisited, i);
    opts.onPageChange?.(i, furthestVisited);
    const shot = shots[i];
    const slide = shot.slide;
    const storyImage = shot.src;
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(gender) };
    const last = i === shots.length - 1;
    const canSkip = !last && isReplay;
    const hasEmbeddedComic = slide.hasEmbeddedText || isEmbeddedComicArt(storyImage);
    const captionPov = fill(tx(slide.pov), vars);
    const captionText = fill(tx(slide.text), vars);
    const effZoom = Math.max(1, Math.min(3.2, (wideView ? 1 : shot.zoom) + zoomOffset));

    container.innerHTML = `
      <section class="gp-docked-phase gp-story-open">
        <div class="ob-comic-stage">
          <div class="ob-comic-meta-bar" style="justify-content:flex-end">
            <div class="ob-comic-tools">
              <div class="ob-zoom-group" role="group" aria-label="${esc(tl ? "I-zoom ang komiks" : "Zoom comic")}">
                <button type="button" data-story-zoom-out class="ob-zoom-btn" aria-label="${esc(tl ? "I-zoom out" : "Zoom out")}">−</button>
                <span data-story-zoom-readout class="ob-zoom-readout">${Math.round(effZoom * 100)}%</span>
                <button type="button" data-story-zoom-in class="ob-zoom-btn" aria-label="${esc(tl ? "I-zoom in" : "Zoom in")}">+</button>
              </div>
              <button type="button" data-story-wide class="qv-btn-secondary ob-wide-toggle ${wideView ? "is-active" : ""}">
                ${icons.maximize("size-4")}
                <span>${esc(wideView ? (tl ? "I-zoom ang Kahon" : "Focus Panel") : tl ? "Buong Pahina" : "Full Page")}</span>
              </button>
            </div>
          </div>

          <div class="ob-prologue-frame">
            <div class="comic-viewport ob-prologue-viewport" data-story-viewport>
              <img
                data-comic-media
                src="${esc(storyImage)}"
                alt="${esc(captionText)}"
                draggable="false"
                style="transform:${cameraTransform(shot.cx, shot.cy, shot.zoom, wideView, zoomOffset, panX, panY)}"
              />
              ${slide.showParsley ? `<img src="${img.parsley}" alt="Parsley" class="gp-parsley-overlay animate-bob" draggable="false" />` : ""}
              ${!hasEmbeddedComic && captionText ? `
                <div class="gp-comic-caption-box" aria-live="polite">
                  ${captionPov ? `<span class="gp-comic-caption-pov">${esc(captionPov)}</span>` : ""}
                  <p class="gp-comic-caption-text">${esc(captionText)}</p>
                </div>
              ` : ""}
            </div>
          </div>
        </div>

        <footer class="qv-dock-bar is-idle">
          <div class="qv-dock-inner qv-dock-inner--3col">
            <div class="qv-dock-left">
              <button type="button" data-story-prev class="qv-btn-secondary gp-dock-back" ${i === 0 ? "disabled" : ""}>
                ${icons.chevronLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
            </div>

            <div class="qv-dock-center">
              <div class="gp-dots gp-dots--center" aria-hidden="true">
                ${shots
                  .map(
                    (_, k) =>
                      `<button type="button" data-story-dot="${k}" tabindex="-1"
                        ${!isReplay && k > furthestVisited ? "disabled" : ""}
                        class="gp-dot is-btn ${k === i ? "is-active" : k <= furthestVisited ? "is-done" : ""}">
                      </button>`,
                  )
                  .join("")}
              </div>
              <span class="gp-dock-page-lbl tabular-nums">${esc(t("pageOf", { i: i + 1, n: shots.length }))}</span>
            </div>

            <div class="qv-dock-right gp-dock-actions-right">
              ${
                canSkip
                  ? `<button type="button" data-story-skip class="qv-btn-secondary gp-dock-skip">
                      <span>${esc(t("skipStory"))}</span>
                      ${icons.chevronRight("size-4")}
                    </button>`
                  : ""
              }
              <button type="button" data-story-next class="cel-btn cel-btn--purple qv-dock-cta">
                <span>${esc(last ? t("continueBtn") : t("next"))}</span>
                ${icons.chevronRight("size-5")}
              </button>
            </div>
          </div>
        </footer>
      </section>
    `;

    container.querySelector("[data-story-zoom-in]")?.addEventListener("click", () => {
      sfx.tap();
      zoomOffset += 0.25;
      syncCamera();
    });
    container.querySelector("[data-story-zoom-out]")?.addEventListener("click", () => {
      sfx.tap();
      zoomOffset -= 0.25;
      syncCamera();
    });
    container.querySelector("[data-story-wide]")?.addEventListener("click", () => {
      sfx.tap();
      wideView = !wideView;
      resetAdjustments();
      syncCamera();
    });

    const viewport = container.querySelector("[data-story-viewport]");
    if (viewport) {
      viewport.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          zoomOffset += e.deltaY < 0 ? 0.2 : -0.2;
          syncCamera();
        },
        { passive: false },
      );
      let dragStart = null;
      viewport.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        viewport.setPointerCapture(e.pointerId);
        viewport.classList.add("is-dragging");
        dragStart = { x: e.clientX, y: e.clientY, startPanX: panX, startPanY: panY };
      });
      viewport.addEventListener("pointermove", (e) => {
        if (!dragStart) return;
        const rect = viewport.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        panX = dragStart.startPanX + ((e.clientX - dragStart.x) / rect.width) * 140;
        panY = dragStart.startPanY + ((e.clientY - dragStart.y) / rect.height) * 140;
        syncCamera();
      });
      const endDrag = () => {
        dragStart = null;
        viewport.classList.remove("is-dragging");
      };
      viewport.addEventListener("pointerup", endDrag);
      viewport.addEventListener("pointercancel", endDrag);
    }

    container.querySelectorAll("[data-story-dot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-story-dot"));
        if (!Number.isInteger(target) || target < 0 || target >= shots.length) return;
        if (!isReplay && target > furthestVisited) return;
        sfx.tap();
        i = target;
        resetAdjustments();
        paint();
      });
    });
    container.querySelector("[data-story-prev]")?.addEventListener("click", () => {
      if (i > 0) {
        sfx.tap();
        i -= 1;
        resetAdjustments();
        paint();
      }
    });
    container.querySelector("[data-story-next]")?.addEventListener("click", (event) => {
      if (!opts.confirmFirstPanel || event.detail < 2) void next();
    });
    container.querySelector("[data-story-skip]")?.addEventListener("click", () => {
      sfx.tap();
      onDone();
    });
  };

  paint();
  if (typeof window !== "undefined") {
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
        if (e.key === "ArrowRight") {
          if (!opts.confirmFirstPanel || !e.repeat) void next();
        } else if (e.key === "ArrowLeft" && i > 0) {
          sfx.tap();
          i -= 1;
          resetAdjustments();
          paint();
        }
      },
      { signal },
    );
  }
}
