import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { actions, getGame } from "../../core/store.js";
import { getLevel } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { getHeartStatus } from "../HeartPill.js";
import { renderOutOfHearts } from "../OutOfHearts.js";
import { mountSignVideo } from "../SignVideo.js";
import { renderOptionButton } from "../UiWidgets.js";
import { icons } from "../icons.js";

export function mountCluePhase(container, { level, onSolved }, signal) {
  actions.carryIntoClue();
  const clue = level.clue;

  let stage = "watch";
  let hint = false;
  let selected = null;
  let status = "idle";
  let failed = false;
  let videoAc = null;

  const paint = () => {
    videoAc?.abort();
    videoAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, videoAc.signal]) : videoAc.signal;
    const { hearts, out } = getHeartStatus();

    if (failed) {
      container.innerHTML = renderOutOfHearts(true);
      container.querySelector("[data-out-retry]")?.addEventListener("click", () => {
        failed = false;
        selected = null;
        status = "idle";
        paint();
      });
      return;
    }

    if (stage === "watch") {
      container.innerHTML = `
        <div style="margin:0 auto;display:grid;max-width:72rem;gap:1.5rem;align-items:center" class="clue-watch-grid">
          <div data-clue-video></div>
          <div style="display:flex;flex-direction:column">
            <span class="font-display" style="align-self:flex-start;border-radius:0.75rem;border:2px solid var(--orange);background:var(--butter);padding:0.375rem 1rem;font-size:1.2rem;font-weight:800;color:var(--ink)">
              ${esc(t("dayOf", { day: level.day }).toUpperCase())}
            </span>
            <h2 class="font-display" style="margin-top:1rem;font-size:2rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(tx(clue.helper))}</h2>
            <p class="font-display" style="margin-top:0.75rem;font-size:1.5rem;font-weight:700;color:var(--brand)">
              ${esc(t("watchClue"))}. <em>${esc(t("whereNext"))}</em>
            </p>
            ${hint ? `
              <p class="animate-pop" role="status" style="margin-top:1rem;display:flex;align-items:flex-start;gap:0.5rem;border-radius:1rem;background:var(--butter);padding:1rem;font-size:1.125rem;font-weight:600;color:var(--ink)">
                <span style="color:var(--orange);display:flex;margin-top:0.15rem">${icons.lightbulb("size-5")}</span>
                <span>${esc(tx(clue.hint))}</span>
              </p>
            ` : ""}
            <div style="margin-top:1.5rem;display:flex;flex-direction:column;gap:0.75rem">
              <button type="button" data-clue-hint class="btn btn-soft btn-lg" ${hint || hearts <= 1 ? "disabled" : ""}>
                ${icons.lightbulb("size-5")} ${esc(t("hintCost"))}
              </button>
              <button type="button" data-clue-answer class="btn btn-brand btn-xl" autofocus>
                ${icons.mapPin("size-6")} ${esc(t("iKnowWhere"))}
              </button>
            </div>
          </div>
        </div>
        <style>@media(min-width:768px){.clue-watch-grid{grid-template-columns:1.3fr 1fr}}</style>
      `;

      mountSignVideo(container.querySelector("[data-clue-video]"), { image: level.scene, caption: tx(clue.signed) }, mergedSignal);
      container.querySelector("[data-clue-hint]")?.addEventListener("click", () => {
        actions.loseHeart();
        hint = true;
        paint();
      });
      container.querySelector("[data-clue-answer]")?.addEventListener("click", () => {
        stage = "answer";
        paint();
      });
      return;
    }

    const stateOf = (id) => (id !== selected ? "idle" : status === "correct" ? "correct" : status === "wrong" ? "wrong" : "selected");

    container.innerHTML = `
      <div style="margin:0 auto;max-width:64rem">
        <h2 class="font-display" style="margin-bottom:1rem;font-size:1.75rem;font-weight:700;color:var(--ink)">${esc(t("whereNext"))}</h2>
        <div data-clue-video></div>
        <div style="margin-top:1.25rem;display:grid;gap:1.25rem;align-items:center" class="clue-ans-grid">
          <div style="display:grid;gap:0.75rem" class="clue-opts-grid">
            ${clue.options
              .map((id, idx) => {
                const l = getLevel(id);
                return renderOptionButton({
                  index: idx,
                  state: stateOf(id),
                  label: tx(l.place),
                  disabled: status !== "idle",
                  attr: `data-clue-opt="${id}"`,
                });
              })
              .join("")}
          </div>
          <div style="display:flex;flex-direction:column;gap:0.5rem;align-items:stretch">
            ${status === "correct" ? `
              <button type="button" data-clue-solved class="btn btn-teal btn-xl" autofocus>${esc(t("continueBtn"))}</button>
            ` : status === "wrong" ? `
              <button type="button" data-clue-retry class="btn btn-teal btn-xl" ${out ? "disabled" : ""}>${esc(t("tryAgain"))}</button>
            ` : `
              <button type="button" data-clue-check class="btn btn-teal btn-xl" ${selected === null ? "disabled" : ""}>${esc(t("check"))}</button>
            `}
            ${status !== "idle" ? `<p role="status" style="text-align:center;font-weight:700;color:${status === "correct" ? "var(--success)" : "var(--danger)"}">${esc(status === "correct" ? t("correct") : t("wrong"))}</p>` : ""}
          </div>
        </div>
        <style>
          @media(min-width:640px){.clue-opts-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
          @media(min-width:768px){.clue-ans-grid{grid-template-columns:1fr auto}}
        </style>
      </div>
    `;

    mountSignVideo(container.querySelector("[data-clue-video]"), { image: level.scene, caption: tx(clue.signed) }, mergedSignal);

    container.querySelectorAll("[data-clue-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.tap();
        selected = Number(btn.getAttribute("data-clue-opt"));
        paint();
      });
    });
    container.querySelector("[data-clue-check]")?.addEventListener("click", () => {
      if (selected === null || status !== "idle") return;
      if (selected === clue.answer) {
        status = "correct";
        sfx.win();
      } else {
        status = "wrong";
        sfx.wrong();
        actions.loseHeart();
        if (getGame().hearts <= 0) {
          window.setTimeout(() => {
            if (!signal?.aborted) {
              failed = true;
              paint();
            }
          }, 700);
        }
      }
      paint();
    });
    container.querySelector("[data-clue-retry]")?.addEventListener("click", () => {
      selected = null;
      status = "idle";
      paint();
    });
    container.querySelector("[data-clue-solved]")?.addEventListener("click", onSolved);
  };

  paint();
  signal?.addEventListener("abort", () => videoAc?.abort());
  return { onHeartRefill: () => failed && paint() };
}
