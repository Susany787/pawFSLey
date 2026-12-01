import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { getGame } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { fill, neighborName } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { icons } from "../icons.js";

function isEmbeddedComicArt(src) {
  return typeof src === "string" && (src.includes("prologue-") || src.includes("comic"));
}

export function mountStoryPhase(container, level, onDone, signal) {
  let i = 0;
  let furthestVisited = 0;

  const paint = () => {
    const { profile, completedLevels } = getGame();
    const isReplay = completedLevels.includes(level.id);

    furthestVisited = Math.max(furthestVisited, i);
    const slide = level.story[i];
    const gender = profile?.gender ?? "girl";
    const storyImage = slide.images?.[gender] ?? slide.image;
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(profile?.gender ?? "girl") };
    const last = i === level.story.length - 1;
    // Kids must read the story on their first playthrough; Skip only unlocks on replay!
    const canSkip = !last && isReplay;
    const hasEmbeddedComic = slide.hasEmbeddedText || isEmbeddedComicArt(storyImage);
    const captionPov = fill(tx(slide.pov), vars);
    const captionText = fill(tx(slide.text), vars);

    container.innerHTML = `
      <section class="gp-story-open">
        <div class="gp-story-stage">
          <div class="gp-story-meta">
            <span class="gp-day-pill">${esc(t("dayOf", { day: level.day }).toUpperCase())}</span>
            <span class="gp-story-place">${esc(t("levelN", { n: level.id }))} · ${esc(tx(level.place))}</span>
          </div>

          <div class="gp-comic-frame animate-pop">
            <div class="gp-comic-inner ${hasEmbeddedComic ? "is-comic-art" : "is-scene-art"}">
              <img src="${esc(storyImage)}" alt="${esc(captionText)}" draggable="false" />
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
                ${level.story
                  .map(
                    (_, k) =>
                      `<button type="button" data-story-dot="${k}" tabindex="-1"
                        ${!isReplay && k > furthestVisited ? "disabled" : ""}
                        class="gp-dot is-btn ${k === i ? "is-active" : k <= furthestVisited ? "is-done" : ""}">
                      </button>`,
                  )
                  .join("")}
              </div>
              <span class="gp-dock-page-lbl tabular-nums">${esc(t("pageOf", { i: i + 1, n: level.story.length }))}</span>
              ${canSkip ? `<button type="button" data-story-skip class="gp-replay-skip">${esc(t("skipStory"))}</button>` : ""}
            </div>

            <div class="qv-dock-right">
              <button type="button" data-story-next class="cel-btn cel-btn--purple qv-dock-cta" autofocus>
                <span>${esc(last ? t("continueBtn") : t("next"))}</span>
                ${icons.chevronRight("size-5")}
              </button>
            </div>
          </div>
        </footer>
      </section>
    `;

    container.querySelectorAll("[data-story-dot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-story-dot"));

        if (!Number.isInteger(target) || target < 0 || target >= level.story.length) return;
        if (!isReplay && target > furthestVisited) return;

        sfx.tap();
        i = target;
        paint();
      });
    });
    container.querySelector("[data-story-prev]")?.addEventListener("click", () => {
      if (i > 0) {
        sfx.tap();
        i -= 1;
        paint();
      }
    });
    container.querySelector("[data-story-next]")?.addEventListener("click", () => {
      sfx.tap();
      if (last) onDone();
      else {
        i += 1;
        paint();
      }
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
          sfx.tap();
          if (i < level.story.length - 1) {
            i += 1;
            paint();
          } else {
            onDone();
          }
        } else if (e.key === "ArrowLeft" && i > 0) {
          sfx.tap();
          i -= 1;
          paint();
        }
      },
      { signal },
    );
  }
}
