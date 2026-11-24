import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderBadgeMedal } from "../components/UiWidgets.js";
import { esc } from "../core/html.js";
import { getGame } from "../core/store.js";
import { BADGES, getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

export function mountBadgesPage(root) {
  const paint = () => {
    const g = getGame();
    const bodyHtml = `
      <ul class="badges-grid">
        ${BADGES.map((b) => {
          const has = g.badges.includes(b.id);
          const lvl = b.kind === "level" ? getLevel(Number(b.id.split("-")[1])) : undefined;
          const cardCls = b.kind === "reward" ? "card-cream" : "card-lavender";
          return `
            <li class="${cardCls}" style="text-align:center;opacity:${has ? 1 : 0.65}">
              ${renderBadgeMedal({ id: b.id, earned: has, emoji: b.emoji })}
              <p class="font-display" style="margin-top:0.5rem;font-size:1.125rem;font-weight:700;color:var(--ink)">${esc(tx(b.label))}</p>
              <p style="font-size:0.875rem;color:var(--ink-soft)">${esc(has ? (lvl ? tx(lvl.place) : "★") : `${t("locked")} · ?`)}</p>
            </li>
          `;
        }).join("")}
      </ul>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/badges",
      title: esc(t("badgesTitle")),
      subtitle: t("badgesSub", { n: g.badges.length }),
      bodyHtml,
    });
    bindAppShell(root, paint);
  };
  paint();
}
