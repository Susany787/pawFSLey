import { esc } from "../../core/html.js";
import { hrefFor } from "../../core/router.js";
import { sfx } from "../../core/sound.js";
import { actions } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { BADGES, LEVELS } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { renderBadgeMedal, renderConfetti } from "../UiWidgets.js";

export function mountDonePhase(container, level) {
  actions.completeLevel(level.id);
  sfx.win();

  const finale = level.id === LEVELS.length;
  const next = LEVELS.find((l) => l.id === level.id + 1);
  const rewards = BADGES.filter((b) => b.kind === "reward");

  container.innerHTML = `
    <div class="bg-celebrate" style="position:relative;margin:-1rem;display:flex;min-height:80vh;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;padding:2.5rem 1.5rem;text-align:center">
      ${renderConfetti(40)}
      <div class="animate-pop" style="position:relative;display:flex;flex-direction:column;align-items:center">
        ${finale ? `
          <img src="${img.parsley}" alt="Parsley" class="animate-bob" style="width:14rem" />
        ` : `
          <div style="width:14rem">
            ${renderBadgeMedal({ id: `level-${level.id}`, earned: true, maxW: "14rem" })}
          </div>
        `}
        <h2 class="font-display" style="margin-top:1rem;font-size:2.75rem;font-weight:800;color:var(--ink)">${esc(t("levelDone", { n: level.id }))}</h2>
        <p class="font-display" style="margin-top:0.5rem;font-size:1.35rem;font-weight:700;color:var(--brand)">
          ${esc(finale ? t("finaleBadges") : t("newBadge"))}
        </p>
        ${finale ? `
          <div style="margin-top:1.5rem;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem">
            ${rewards
              .map(
                (b) => `
              <div style="width:7rem">
                ${renderBadgeMedal({ id: b.id, earned: true, emoji: b.emoji })}
                <p style="margin-top:0.25rem;font-size:0.875rem;font-weight:700;color:var(--ink)">${esc(tx(b.label))}</p>
              </div>
            `,
              )
              .join("")}
          </div>
        ` : ""}
        <div style="margin-top:2rem;display:flex;width:100%;max-width:32rem;flex-wrap:wrap;gap:0.75rem">
          <a href="${hrefFor("/map")}" class="btn btn-soft btn-xl flex-1">${esc(t("backToMap"))}</a>
          ${next ? `
            <a href="${hrefFor(`/level/${next.id}`)}" class="btn btn-brand btn-xl flex-1">${esc(t("continueBtn"))}</a>
          ` : `
            <a href="${hrefFor("/home")}" class="btn btn-brand btn-xl flex-1">${esc(t("goHome"))}</a>
          `}
        </div>
      </div>
    </div>
  `;
}
