import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { getHeartStatus } from "../components/HeartPill.js";
import { closeOutOfHeartsModal, openOutOfHeartsModal, refreshOutOfHeartsModal } from "../components/OutOfHearts.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { LESSON_LEVELS } from "../data/content.js";
import { currentLang, t, tx } from "../data/i18n.js";

const PAGE_SIZE = 5;

export function mountLibraryIndexPage(root) {
  const gInit = getGame();
  const nextIdx = LESSON_LEVELS.findIndex((l) => !gInit.completedLevels.includes(l.id));
  let page = nextIdx >= PAGE_SIZE ? 1 : 0;
  let slideDir = "";

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const doneCount = LESSON_LEVELS.filter((l) => g.completedLevels.includes(l.id)).length;
    const totalPages = Math.ceil(LESSON_LEVELS.length / PAGE_SIZE);
    const slice = LESSON_LEVELS.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

    const stampsHtml = LESSON_LEVELS.map((l, idx) => {
      const done = g.completedLevels.includes(l.id);
      const src = done
        ? idx % 2 === 0
          ? img.library.stampGold
          : img.library.stampPurple
        : img.library.stampEmpty;
      return `<img class="library-stamp-icon" src="${esc(src)}" alt="" draggable="false" loading="lazy" decoding="async" />`;
    }).join("");

    const formatPlateText = (l, done, isNext) =>
    `${t("levelN", { n: l.id })}`;

    const booksHtml = slice
      .map((l) => {
        const done = g.completedLevels.includes(l.id);
        const open = isLevelUnlocked(l.id, g.completedLevels);
        const isNext = !done && open;
        const label = `${t("levelN", { n: l.id })}: ${done || open ? tx(l.topic) : t("mystery")}`;
        const coverSrc = done || open ? l.cover : img.coverLocked;
        const plateText = formatPlateText(l, done, isNext);
        const href = done ? hrefFor(`/library/${l.id}`) : isNext ? hrefFor(`/level/${l.id}`) : "";

        const coverMarkup = `
          ${done ? `<img class="shelf-bookmark-ribbon" src="${esc(img.library.bookmarkDone)}" alt="${esc(t("completed"))}" draggable="false" loading="lazy" decoding="async" />` : ""}
          ${isNext ? `<img class="shelf-next-tag" src="${esc(img.library.tagNext)}" alt="${esc(t("next"))}" draggable="false" loading="lazy" decoding="async" />` : ""}
          <img class="shelf-book-cover" src="${esc(coverSrc)}" alt="" draggable="false" loading="lazy" decoding="async" />
        `;

        return `
          <div class="shelf-book-slot ${isNext ? "is-next" : done ? "is-done" : "is-locked"}">
            ${
              href
                ? `<a href="${href}" ${isNext ? `data-library-next-level="${l.id}"` : ""} class="shelf-book-link" aria-label="${esc(label)}" data-sfx="${isNext ? "primary" : "select"}">${coverMarkup}</a>`
                : `<div class="shelf-book-link" aria-label="${esc(label)}">${coverMarkup}</div>`
            }
            <div class="library-mobile-plate">
              <div class="cel-bookplate ${isNext ? "is-purple" : ""}">
                <span>${esc(plateText)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    const platesHtml = slice
      .map((l) => {
        const done = g.completedLevels.includes(l.id);
        const open = isLevelUnlocked(l.id, g.completedLevels);
        const isNext = !done && open;
        const plateText = formatPlateText(l, done, isNext);
        return `
          <div class="cel-bookplate ${isNext ? "is-purple" : ""}">
            <span>${esc(plateText)}</span>
          </div>
        `;
      })
      .join("");

    const bodyHtml = `
      <div class="library-page-wrap">
        <div class="library-wood-header">
          <div class="library-wood-header-inner">
            <div class="library-header-left">
              <img class="library-header-book-icon" src="${esc(img.library.iconOpenBook)}" alt="" draggable="false" />
              <span class="library-header-divider" aria-hidden="true"></span>
              <span class="library-header-count tabular-nums">
                ${doneCount} / ${LESSON_LEVELS.length} ${lang === "tl" ? "MGA LIBRO" : "STORYBOOKS"}
              </span>
            </div>
            <div class="library-stamps-row" aria-hidden="true">${stampsHtml}</div>
          </div>
        </div>

        <section class="library-shelf-stage ${slice.length === 4 ? "is-four" : ""}" aria-label="Storybook shelf">
          <div class="library-shelf-books-row ${slideDir ? `is-slide-${slideDir}` : ""}">
            ${booksHtml}
          </div>

          <div class="library-plank-wrap">
            <img class="library-prop library-prop--plant" src="${esc(img.library.propPlant)}" alt="" draggable="false" />
            <img class="library-prop library-prop--lamp" src="${esc(img.library.propLamp)}" alt="" draggable="false" />
            <img class="library-plank-img" src="${esc(img.library.woodShelf)}" alt="" draggable="false" />
            <div class="library-bookplates-row ${slideDir ? `is-slide-${slideDir}` : ""}">${platesHtml}</div>
          </div>

          <div class="library-nav-dock">
            <button
              type="button"
              class="cel-arrow-btn"
              data-shelf-prev
              data-sfx="select"
              aria-label="Previous books"
              ${page <= 0 ? "disabled" : ""}
            >${icons.chevronLeft("size-5")}</button>

            <div class="library-dots-pill" role="tablist" aria-label="Bookshelf pages">
              ${Array.from(
                { length: totalPages },
                (_, i) => `
                  <button
                    type="button"
                    class="library-dot-btn ${page === i ? "is-active" : ""}"
                    data-shelf-page="${i}"
                    aria-label="Shelf page ${i + 1}"
                    aria-selected="${page === i}"
                  ></button>
                `,
              ).join("")}
            </div>

            <button
              type="button"
              class="cel-arrow-btn"
              data-shelf-next
              data-sfx="select"
              aria-label="Next books"
              ${page >= totalPages - 1 ? "disabled" : ""}
            >${icons.chevronRight("size-5")}</button>
          </div>
        </section>
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/library",
      title: esc(t("libraryTitle")),
      subtitle: t("librarySub"),
      bodyHtml,
    });
    bindAppShell(root, () => {
      refreshOutOfHeartsModal();
      paint();
    });

    root.querySelectorAll("[data-library-next-level]").forEach((link) => {
      link.addEventListener("click", (e) => {
        if (getHeartStatus().out) {
          e.preventDefault();
          sfx.wrong();
          const levelId = link.getAttribute("data-library-next-level");
          openOutOfHeartsModal({
            continueHref: hrefFor(`/level/${levelId}`),
            continueLabel: t("start"),
            dismissLabel: t("back"),
          });
        }
      });
    });

    slideDir = "";

    root.querySelector("[data-shelf-prev]")?.addEventListener("click", () => {
      if (page > 0) {
        page -= 1;
        slideDir = "prev";
        paint();
      }
    });
    root.querySelector("[data-shelf-next]")?.addEventListener("click", () => {
      if (page < totalPages - 1) {
        page += 1;
        slideDir = "next";
        paint();
      }
    });
    root.querySelectorAll("[data-shelf-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-shelf-page"));
        if (target === page) return;
        slideDir = target > page ? "next" : "prev";
        page = target;
        paint();
      });
    });
  };
  paint();

  return () => {
    closeOutOfHeartsModal();
  };
}
