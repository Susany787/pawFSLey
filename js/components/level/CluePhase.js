import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { actions, getGame } from "../../core/store.js";
import { getLevel } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { getHeartStatus } from "../HeartPill.js";
import { renderOutOfHearts } from "../OutOfHearts.js";
import { mountSignVideo } from "../SignVideo.js";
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
        <div class="gp-split gp-split--lesson">
          <div class="gp-lesson-video" data-clue-video></div>

          <article class="gp-cream-card">
            <div class="gp-card-top">
              <span class="gp-day-pill">${esc(t("dayOf", { day: level.day }).toUpperCase())}</span>
              <p class="gp-eyebrow">${esc(t("clue"))}</p>
              <h2 class="gp-heading">${esc(tx(clue.helper))}</h2>
              <p class="gp-body">${esc(t("watchClue"))}. <strong>${esc(t("whereNext"))}</strong></p>

              ${hint ? `
                <div class="gp-hint-callout animate-pop" role="status">
                  <span class="gp-hint-ico" aria-hidden="true">${icons.lightbulb("size-5")}</span>
                  <span>${esc(tx(clue.hint))}</span>
                </div>
              ` : ""}
            </div>

            <div class="gp-card-bottom gp-clue-actions">
              <button type="button" data-clue-hint class="qv-btn-secondary w-full" ${hint || hearts <= 1 ? "disabled" : ""}>
                ${icons.lightbulb("size-5")} <span>${esc(t("hintCost"))}</span>
              </button>
              <button type="button" data-clue-answer class="cel-btn cel-btn--purple gp-cta-btn" autofocus>
                ${icons.mapPin("size-5")} <span>${esc(t("iKnowWhere"))}</span>
              </button>
            </div>
          </article>
        </div>
      `;

      mountSignVideo(container.querySelector("[data-clue-video]"), { image: level.scene, caption: tx(clue.signed) }, mergedSignal);
      container.querySelector("[data-clue-hint]")?.addEventListener("click", () => {
        sfx.tap();
        actions.loseHeart();
        hint = true;
        paint();
      });
      container.querySelector("[data-clue-answer]")?.addEventListener("click", () => {
        sfx.tap();
        stage = "answer";
        paint();
      });
      return;
    }

    const stateOf = (id) => (id !== selected ? "idle" : status === "correct" ? "correct" : status === "wrong" ? "wrong" : "selected");

    container.innerHTML = `
      <div class="qv-shell qv-shell--name">
        <header class="qv-head">
          <h2 class="qv-title">${esc(t("whereNext"))}</h2>
        </header>

        <div class="qv-video-wrap" data-clue-video></div>

        <div class="gp-clue-grid">
          ${clue.options
            .map((id, idx) => {
              const l = getLevel(id);
              const st = stateOf(id);
              const stCls =
                st === "selected"
                  ? "is-selected"
                  : st === "correct"
                    ? "is-correct animate-pop"
                    : st === "wrong"
                      ? "is-wrong animate-shake"
                      : "";
              return `
                <button type="button" data-clue-opt="${id}" ${status !== "idle" ? "disabled" : ""} aria-pressed="${st === "selected"}" class="qv-choice-card ${stCls}">
                  <span class="qv-num-badge qv-num-badge--${idx % 4}" aria-hidden="true">
                    ${st === "correct" ? icons.check("size-4") : st === "wrong" ? icons.x("size-4") : idx + 1}
                  </span>
                  <span class="qv-choice-label">${esc(tx(l.place))}</span>
                  ${st === "selected" ? `<span class="qv-selected-mark" aria-hidden="true">${icons.check("size-4")}</span>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="qv-footer">
          ${status !== "idle" ? `<p role="status" class="qv-feedback ${status === "correct" ? "is-correct" : "is-wrong"}">${esc(status === "correct" ? `${t("correct")} 🎉` : t("wrong"))}</p>` : ""}
          <div class="qv-action-row">
            ${status === "correct" ? `
              <button type="button" data-clue-solved class="cel-btn cel-btn--teal qv-cta-btn" autofocus><span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}</button>
            ` : status === "wrong" ? `
              <button type="button" data-clue-retry class="cel-btn cel-btn--purple qv-cta-btn" ${out ? "disabled" : ""}>${icons.rotateCcw("size-5")} <span>${esc(t("tryAgain"))}</span></button>
            ` : `
              <button type="button" data-clue-check class="cel-btn cel-btn--purple qv-cta-btn" ${selected === null ? "disabled" : ""}><span>${esc(t("check"))}</span></button>
            `}
          </div>
        </div>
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
