import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { esc } from "../core/html.js";
import { getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { BADGES, LEVELS } from "../data/content.js";
import { currentLang, t, tx } from "../data/i18n.js";

const HONOR_DESC = {
  "found-parsley": { en: "Reunite with your pup", tl: "Makasama muli ang iyong tuta" },
  "new-friends": { en: "Meet neighbors along the trail", tl: "Makilala ang mga kapitbahay sa daan" },
  community: { en: "Complete the town fiesta", tl: "Tapusin ang piyesta ng bayan" },
};

export function mountBadgesPage(root) {
  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const placeBadges = BADGES.filter((b) => b.kind === "level");
    const honorBadges = BADGES.filter((b) => b.kind === "reward");
    const earnedPlaces = placeBadges.filter((b) => g.badges.includes(b.id)).length;
    const earnedHonors = honorBadges.filter((b) => g.badges.includes(b.id)).length;

    const bodyHtml = `
      <div class="badges-split">
        <section class="badges-pins-card" aria-label="Place Pins">
          <div class="badges-card-head">
            <img class="badges-banner-img" src="${esc(img.badges.bannerPlacePins)}" alt="Place Pins" draggable="false" />
            <span class="ui-pill ui-pill--lavender tabular-nums">${earnedPlaces} / ${placeBadges.length}</span>
          </div>
          <ul class="place-pins-grid">
            ${LEVELS.map((l) => {
              const id = `level-${l.id}`;
              const has = g.badges.includes(id);
              const artSrc = has ? img.badges.byId[id] : img.badges.emptyById[id];
              return `
                <li class="place-pin-item ${has ? "is-earned" : "is-locked"}">
                  <div class="place-pin-medallion">
                    <img src="${esc(artSrc)}" alt="" draggable="false" loading="lazy" decoding="async" />
                    ${!has ? `<span class="place-pin-num">${l.id}</span>` : ""}
                  </div>
                  <span class="place-pin-label">${esc(has ? tx(l.place) : t("levelN", { n: l.id }))}</span>
                </li>
              `;
            }).join("")}
          </ul>
        </section>

        <section class="badges-honors-card" aria-label="Story Honors">
          <div class="badges-card-head">
            <img class="badges-banner-img" src="${esc(img.badges.bannerStoryHonors)}" alt="Story Honors" draggable="false" />
            <span class="ui-pill ui-pill--lavender tabular-nums">${earnedHonors} / ${honorBadges.length}</span>
          </div>
          <ul class="honors-stack">
            ${honorBadges
              .map((b) => {
                const has = g.badges.includes(b.id);
                const artSrc = has ? img.badges.byId[b.id] : img.badges.emptyById[b.id];
                const desc = HONOR_DESC[b.id]?.[lang] || HONOR_DESC[b.id]?.en || "";
                return `
                  <li class="honor-row ${has ? "is-earned" : "is-locked"}">
                    <div class="honor-medal-wrap">
                      <img class="honor-medal-img" src="${esc(artSrc)}" alt="" draggable="false" loading="lazy" decoding="async" />
                    </div>
                    <div class="honor-copy">
                      <p class="honor-title">${esc(tx(b.label))}</p>
                      <p class="honor-desc">${esc(desc)}</p>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>
        </section>
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/badges",
      title: esc(t("badgesTitle")),
      subtitle:
        lang === "tl"
          ? "Mangolekta ng Place Pins at Story Honors habang naglalakbay sa bayan."
          : "Collect Place Pins and Story Honors as you explore town.",
      bodyHtml,
    });
    bindAppShell(root, paint);
  };
  paint();
}
