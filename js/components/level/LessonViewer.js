import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { getGame } from "../../core/store.js";
import { fill, neighborName } from "../../data/content.js";
import { currentLang, t, tx } from "../../data/i18n.js";
import { mountSignVideo } from "../SignVideo.js";
import { icons } from "../icons.js";

export function mountLessonViewer(container, { signs, finishHtml = "", onFinish, restrictNavigation = false }, signal) {
  let i = 0;
  let furthestVisited = 0;
  let videoAc = null;

  const paint = () => {
    furthestVisited = Math.max(furthestVisited, i);

    videoAc?.abort();
    videoAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, videoAc.signal]) : videoAc.signal;

    const sign = signs[i];
    const last = i === signs.length - 1;
    const lang = currentLang();
    const other = lang === "en" ? sign.word.tl : sign.word.en;
    const { profile } = getGame();
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(profile?.gender ?? "girl") };

    container.innerHTML = `
      <section class="gp-docked-phase">
        <div class="gp-split-wrap">
          <div class="gp-split gp-split--lesson">
            <div class="gp-lesson-video" data-lv-video></div>

            <article class="gp-cream-card gp-lesson-card gp-lesson-card--docked">
              <div class="gp-card-top gp-card-top--center">
                <p class="gp-eyebrow">${esc(t("signOf", { i: i + 1, n: signs.length }))}</p>
                <h2 class="gp-sign-title animate-pop">${esc(tx(sign.word))}</h2>
                <span class="gp-trans-pill">${esc(other)}</span>

                <div class="gp-tip-box">
                  <span class="gp-tip-emoji" aria-hidden="true">${esc(sign.emoji)}</span>
                  <span class="gp-tip-divider" aria-hidden="true"></span>
                  <p class="gp-tip-text">${esc(fill(tx(sign.example), vars))}</p>
                </div>
              </div>
            </article>
          </div>
        </div>

        <footer class="qv-dock-bar is-idle">
          <div class="qv-dock-inner qv-dock-inner--3col">
            <div class="qv-dock-left">
              <button type="button" data-lv-prev class="qv-btn-secondary gp-dock-back" ${i === 0 ? "disabled" : ""}>
                ${icons.chevronLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
            </div>

            <div class="qv-dock-center">
              <div class="gp-dots gp-dots--center" aria-hidden="true">
                ${signs
                  .map(
                    (_, k) =>
                      `<button type="button" data-lv-dot="${k}" tabindex="-1"
                        ${restrictNavigation && k > furthestVisited ? "disabled" : ""}
                        class="gp-dot is-btn ${k === i ? "is-active" : k <= furthestVisited ? "is-done" : ""}">
                      </button>`,
                  )
                  .join("")}
              </div>
              <span class="gp-dock-page-lbl tabular-nums">${esc(t("signOf", { i: i + 1, n: signs.length }))}</span>
            </div>

            <div class="qv-dock-right">
              ${
                last && finishHtml
                  ? finishHtml
                  : `
                <button type="button" data-lv-next class="cel-btn cel-btn--purple qv-dock-cta" ${last ? "disabled" : ""}>
                  <span>${esc(t("next"))}</span>
                  ${icons.chevronRight("size-5")}
                </button>
              `
              }
            </div>
          </div>
        </footer>
      </section>
    `;

    mountSignVideo(container.querySelector("[data-lv-video]"), { sign, hotkeys: true }, mergedSignal);

    container.querySelectorAll("[data-lv-dot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-lv-dot"));

        if (!Number.isInteger(target) || target < 0 || target >= signs.length) return;
        if (restrictNavigation && target > furthestVisited) return;

        sfx.tap();
        i = target;
        paint();
      });
    });
    container.querySelector("[data-lv-prev]")?.addEventListener("click", () => {
      if (i > 0) {
        sfx.tap();
        i -= 1;
        paint();
      }
    });
    container.querySelector("[data-lv-next]")?.addEventListener("click", () => {
      if (i < signs.length - 1) {
        sfx.tap();
        i += 1;
        paint();
      }
    });
    container.querySelector("[data-lv-finish]")?.addEventListener("click", () => {
      sfx.tap();
      videoAc?.abort();
      onFinish?.();
    });
  };

  paint();

  if (typeof window !== "undefined") {
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "ArrowRight" && i < signs.length - 1) {
          i += 1;
          paint();
        }
        if (e.key === "ArrowLeft" && i > 0) {
          i -= 1;
          paint();
        }
      },
      { signal },
    );
  }

  signal?.addEventListener("abort", () => videoAc?.abort());
}
