import { esc } from "../../core/html.js";
import { hrefFor } from "../../core/router.js";
import { sfx } from "../../core/sound.js";
import { actions } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { BADGES, LEVELS } from "../../data/content.js";
import { currentLang, t, tx } from "../../data/i18n.js";
import { renderBadgeMedal, renderConfetti } from "../UiWidgets.js";
import { icons } from "../icons.js";

export function mountDonePhase(container, level) {
  actions.completeLevel(level.id);
  sfx.win();

  const finale = level.id === LEVELS.length;
  const next = LEVELS.find((l) => l.id === level.id + 1);
  const rewards = BADGES.filter((b) => b.kind === "reward");
  const tl = currentLang() === "tl";

  container.innerHTML = `
    <section class="gp-done-wrap">
      ${renderConfetti(36)}
      <div class="gp-done-card animate-pop">
        <div class="gp-done-hero">
          ${finale ? `
            <img src="${img.parsley}" alt="Parsley" class="gp-done-parsley animate-bob" draggable="false" />
          ` : `
            ${renderBadgeMedal({ id: `level-${level.id}`, earned: true, maxW: "11.5rem" })}
          `}
        </div>

        <h2 class="gp-done-title">${esc(t("levelDone", { n: level.id }))}</h2>
        <p class="gp-done-sub">${esc(finale ? t("finaleBadges") : t("newBadge"))}</p>

        ${level.signs.length > 0 ? `
          <div class="gp-done-chips">
            <span class="gp-done-chip gp-done-chip--mint">+${level.signs.length} ${esc(tl ? "Bagong Senyas" : "Signs Learned")}</span>
            <span class="gp-done-chip gp-done-chip--butter">${esc(tx(level.place))}</span>
          </div>
        ` : ""}

        ${finale ? `
          <div class="gp-finale-badges">
            ${rewards
              .map(
                (b) => `
              <div class="gp-finale-item">
                ${renderBadgeMedal({ id: b.id, earned: true, maxW: "6.5rem" })}
                <span>${esc(tx(b.label))}</span>
              </div>
            `,
              )
              .join("")}
          </div>
        ` : ""}

        <div class="gp-done-actions">
          <a href="${hrefFor("/map")}" class="qv-btn-secondary gp-done-sec">${icons.map("size-4")} <span>${esc(t("backToMap"))}</span></a>
          ${next ? `
            <a href="${hrefFor(`/level/${next.id}`)}" class="cel-btn cel-btn--purple qv-cta-btn"><span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}</a>
          ` : `
            <a href="${hrefFor("/home")}" class="cel-btn cel-btn--purple qv-cta-btn"><span>${esc(t("goHome"))}</span> ${icons.arrowRight("size-5")}</a>
          `}
        </div>
      </div>
    </section>
  `;
}
