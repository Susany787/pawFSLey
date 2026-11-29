import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { getGame } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { fill, neighborName } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { icons } from "../icons.js";

export function mountStoryPhase(container, level, onDone, signal) {
  let i = 0;

  const paint = () => {
    const { profile, completedLevels } = getGame();
    const slide = level.story[i];
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(profile?.gender ?? "girl") };
    const last = i === level.story.length - 1;
    // Kids must read the story on their first playthrough; Skip only unlocks on replay!
    const canSkip = !last && completedLevels.includes(level.id);

    container.innerHTML = `
      <div class="gp-split-wrap">
        <div class="gp-split gp-split--story">
          <div class="gp-media-frame animate-pop">
            <div class="gp-media-inner">
              <img src="${esc(slide.image)}" alt="" draggable="false" />
              ${slide.showParsley ? `<img src="${img.parsley}" alt="Parsley" class="gp-parsley-overlay animate-bob" draggable="false" />` : ""}
            </div>
          </div>

          <article class="gp-cream-card gp-story-card">
            <div class="gp-card-top gp-card-top--center">
              <span class="gp-day-pill">${esc(t("dayOf", { day: level.day }).toUpperCase())}</span>
              <p class="gp-eyebrow">${esc(t("levelN", { n: level.id }))} · ${esc(tx(level.place))}</p>
              <h2 class="gp-heading">${esc(fill(tx(slide.pov), vars))}</h2>
              <p class="gp-body gp-body--story" aria-live="polite">${esc(fill(tx(slide.text), vars))}</p>
            </div>

            <div class="gp-card-bottom">
              <div class="gp-dots gp-dots--center" aria-hidden="true">
                ${level.story
                  .map((_, k) => `<span class="gp-dot ${k === i ? "is-active" : k < i ? "is-done" : ""}"></span>`)
                  .join("")}
              </div>

              <div class="gp-nav-row">
                <button type="button" data-story-prev class="gp-back-btn" ${i === 0 ? "disabled" : ""} aria-label="${esc(t("back"))}">
                  ${icons.chevronLeft("size-6")}
                </button>
                <button type="button" data-story-next class="cel-btn cel-btn--purple gp-cta-btn" autofocus>
                  <span>${esc(last ? t("continueBtn") : t("next"))}</span>
                  ${icons.chevronRight("size-5")}
                </button>
              </div>

              ${canSkip ? `<button type="button" data-story-skip class="gp-replay-skip">${esc(t("skipStory"))}</button>` : ""}
            </div>
          </article>
        </div>
      </div>
    `;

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
  signal?.addEventListener("abort", () => {});
}
