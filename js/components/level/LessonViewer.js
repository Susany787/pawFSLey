import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { getGame } from "../../core/store.js";
import { fill, neighborName } from "../../data/content.js";
import { currentLang, t, tx } from "../../data/i18n.js";
import { mountSignVideo } from "../SignVideo.js";
import { icons } from "../icons.js";

export function mountLessonViewer(
  container,
  {
    signs,
    groups = null,
    finishHtml = "",
    onFinish,
    restrictNavigation = false,
    initialIndex = 0,
    initialFurthest = 0,
    onIndexChange = null,
    onLearnSign = null,
  },
  signal,
) {
  const maxIndex = Math.max(0, (signs?.length ?? 1) - 1);
  let i = Number.isInteger(initialIndex) ? Math.max(0, Math.min(maxIndex, initialIndex)) : 0;
  let furthestVisited = Math.max(
    i,
    Number.isInteger(initialFurthest) ? Math.max(0, Math.min(maxIndex, initialFurthest)) : 0,
  );
  let videoAc = null;

  const paint = () => {
    furthestVisited = Math.max(furthestVisited, i);
    onIndexChange?.(i, furthestVisited);

    videoAc?.abort();
    videoAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, videoAc.signal]) : videoAc.signal;
    const sign = signs[i];
    if (sign?.id) onLearnSign?.(sign.id);
    const last = i === signs.length - 1;
    const groupIndex = groups ? groups.findIndex((group) => i >= group.start && i <= group.end) : -1;
    const currentGroup = groupIndex >= 0 ? groups[groupIndex] : null;
    const dotStart = currentGroup ? currentGroup.start : 0;
    const dotEnd = currentGroup ? currentGroup.end : signs.length - 1;
    const visibleDots = Array.from({ length: dotEnd - dotStart + 1 }, (_, index) => dotStart + index,);
    const lang = currentLang();
    const other = lang === "en" ? sign.word.tl : sign.word.en;
    const { profile } = getGame();
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(profile?.gender ?? "girl") };

    container.innerHTML = `
      <section class="gp-docked-phase">
        <div class="gp-split-wrap"
          ${currentGroup ? 'style="flex-direction: column; gap: 20px;"' : ""}>

          ${currentGroup ? `
            <nav
              aria-label="${lang === "en" ? "Alphabet groups" : "Mga grupo ng alpabeto"}"
              style="
                display: flex;
                justify-content: center;
                align-items: center;
                flex-wrap: wrap;
                gap: 10px;
              "
            >
              ${groups.map((group, k) => {
                const active = k === groupIndex;
                const completed = furthestVisited > group.end;
                const locked = restrictNavigation && group.start > furthestVisited;

                return `
                  <button
                    type="button"
                    data-lv-group="${k}"
                    class="gp-trans-pill"
                    ${locked ? "disabled" : ""}
                    ${active ? 'aria-current="step"' : ""}
                    style="
                      min-width: 78px;
                      padding: 10px 16px;
                      font-weight: 800;
                      background: ${active ? "#7043C4" : "#FFFFFF"};
                      color: ${active ? "#FFFFFF" : "#58339A"};
                      border: 2px solid ${completed ? "#35BB99" : active ? "#7043C4" : "#CDBBED"};
                      border-radius: 14px;
                      cursor: ${locked ? "not-allowed" : "pointer"};
                      opacity: 1;
                      display: inline-flex;
                      align-items: center;
                      justify-content: center;
                      gap: 6px;
                    "
                  >
                    ${esc(group.label)}
                    ${completed && !active ? `
                      <span style="color: #20BA91;">✓</span>
                    ` : ""}
                  </button>
                `;
              }).join("")}
            </nav>
          ` : ""}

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
                ${visibleDots
                  .map(
                    (k) =>
                      `<button type="button" data-lv-dot="${k}" tabindex="-1"
                        ${restrictNavigation && k > furthestVisited ? "disabled" : ""}
                        class="gp-dot is-btn ${k === i ? "is-active" : k <= furthestVisited ? "is-done" : ""}">
                      </button>`,
                  )
                  .join("")}
              </div>
              <span class="gp-dock-page-lbl tabular-nums">${currentGroup ? `${i - currentGroup.start + 1}/${currentGroup.end - currentGroup.start + 1} · ${esc(currentGroup.label)}` : esc(t("signOf", { i: i + 1, n: signs.length }))}</span>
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

    container.querySelectorAll("[data-lv-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-lv-group"));

        if (!groups || !Number.isInteger(target)) return;
        if (target < 0 || target >= groups.length) return;

        const targetGroup = groups[target];

        if (restrictNavigation && targetGroup.start > furthestVisited) return;

        sfx.tap();
        i = targetGroup.start;
        paint();
      });
    });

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
