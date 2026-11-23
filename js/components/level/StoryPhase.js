import { esc } from "../../core/html.js";
import { getGame } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { fill, neighborName } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { icons } from "../icons.js";

export function mountStoryPhase(container, level, onDone, signal) {
  let i = 0;

  const paint = () => {
    const { profile } = getGame();
    const slide = level.story[i];
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(profile?.gender ?? "girl") };
    const last = i === level.story.length - 1;

    container.innerHTML = `
      <div style="margin:0 auto;display:grid;max-width:72rem;gap:1.5rem;align-items:center" class="story-grid">
        <div class="animate-pop" style="position:relative;overflow:hidden;border-radius:1.5rem;border:4px solid var(--surface);background:var(--surface);box-shadow:var(--shadow-soft)">
          <img src="${esc(slide.image)}" alt="" style="width:100%" />
          ${slide.showParsley ? `<img src="${img.parsley}" alt="Parsley" class="animate-bob" style="position:absolute;bottom:0.75rem;right:0.75rem;width:33%;filter:drop-shadow(0 12px 18px rgba(0,0,0,0.35))" />` : ""}
        </div>
        <div style="display:flex;flex-direction:column">
          <span class="font-display" style="align-self:flex-start;border-radius:0.75rem;border:2px solid var(--orange);background:var(--butter);padding:0.375rem 1rem;font-size:1.2rem;font-weight:800;color:var(--ink)">
            ${esc(t("dayOf", { day: level.day }).toUpperCase())}
          </span>
          <p class="font-display" style="margin-top:1rem;font-size:1.125rem;font-weight:700;text-transform:uppercase;color:var(--heart-ink)">
            ${esc(t("levelN", { n: level.id }))} · ${esc(tx(level.place))}
          </p>
          <h2 class="font-display" style="margin-top:0.25rem;font-size:2rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
            ${esc(fill(tx(slide.pov), vars))}
          </h2>
          <p style="margin-top:1rem;font-size:1.25rem;line-height:1.55;color:var(--ink)" aria-live="polite">
            ${esc(fill(tx(slide.text), vars))}
          </p>
          <div style="margin-top:1.5rem;display:flex;align-items:center;gap:0.5rem" aria-hidden="true">
            ${level.story
              .map((_, k) => `<span style="height:0.625rem;border-radius:9999px;width:${k === i ? "2rem" : "0.625rem"};background:${k === i ? "var(--brand)" : "var(--lavender)"}"></span>`)
              .join("")}
          </div>
          <div style="margin-top:1.5rem;display:flex;gap:0.75rem">
            <button type="button" data-story-next class="btn btn-brand btn-xl flex-1" autofocus>
              ${esc(last ? t("continueBtn") : t("next"))} ${icons.chevronRight("size-5")}
            </button>
            ${!last ? `<button type="button" data-story-skip class="btn btn-soft btn-xl">${esc(t("skipStory"))}</button>` : ""}
          </div>
        </div>
      </div>
      <style>@media(min-width:768px){.story-grid{grid-template-columns:1.25fr 1fr}}</style>
    `;

    container.querySelector("[data-story-next]")?.addEventListener("click", () => {
      if (last) onDone();
      else {
        i += 1;
        paint();
      }
    });
    container.querySelector("[data-story-skip]")?.addEventListener("click", onDone);
  };

  paint();
  signal?.addEventListener("abort", () => {});
}
