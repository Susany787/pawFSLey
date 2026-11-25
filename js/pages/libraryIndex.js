import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { LESSON_LEVELS } from "../data/content.js";
import { currentLang, t, tx } from "../data/i18n.js";

export function mountLibraryIndexPage(root) {
  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const doneCount = LESSON_LEVELS.filter((l) => g.completedLevels.includes(l.id)).length;
    const pct = Math.round((doneCount / LESSON_LEVELS.length) * 100);

    const bodyHtml = `
      <div class="card-surface" style="margin-bottom:1.5rem;display:flex;flex-wrap:wrap;align-items:center;gap:1rem">
        <span class="font-display" style="font-size:1rem;font-weight:700;color:var(--ink)">
          ${lang === "tl" ? `${doneCount} sa ${LESSON_LEVELS.length} libro tapos na` : `${doneCount} of ${LESSON_LEVELS.length} books completed`}
        </span>
        <div style="height:0.875rem;min-width:9rem;flex:1;overflow:hidden;border-radius:9999px;background:var(--lavender-soft)" aria-hidden="true">
          <div style="height:100%;border-radius:9999px;background:var(--brand);width:${pct}%;transition:width 0.5s ease"></div>
        </div>
        <span class="tabular-nums" style="border-radius:9999px;background:var(--lavender-soft);padding:0.15rem 0.75rem;font-size:0.75rem;font-weight:800;color:var(--ink)">${pct}%</span>
      </div>

      <ul class="library-grid">
        ${LESSON_LEVELS.map((l) => {
          const done = g.completedLevels.includes(l.id);
          const open = isLevelUnlocked(l.id, g.completedLevels);
          const label = `${t("levelN", { n: l.id })}: ${done || open ? tx(l.topic) : t("mystery")}`;

          if (done) {
            return `
              <li class="library-book-card">
                <div class="library-book-top">
                  <span class="library-status-pill is-done">${icons.check("size-3")} ${esc(t("completed"))}</span>
                </div>
                <a href="${hrefFor(`/library/${l.id}`)}" aria-label="${esc(label)}" class="library-book-link" data-sfx="select">
                  <div class="library-book-art">
                    <img src="${l.cover}" alt="" loading="lazy" draggable="false" />
                  </div>
                </a>
                <div class="library-book-footer">
                  <div class="library-plaque is-done">
                    <img src="${esc(img.ui.labelDone)}" alt="" draggable="false" />
                    <span class="library-plaque-text">${esc(t("levelN", { n: l.id }))} · ${esc(t("materials", { n: l.signs.length }))}</span>
                  </div>
                </div>
              </li>
            `;
          }

          if (open) {
            return `
              <li class="library-book-card">
                <div class="library-book-top">
                  <span class="library-status-pill is-next">${icons.sparkles("size-3")} ${esc(t("next"))}</span>
                </div>
                <a href="${hrefFor(`/level/${l.id}`)}" aria-label="${esc(label)}" class="library-book-link" data-sfx="primary">
                  <div class="library-book-art is-next">
                    <img src="${l.cover}" alt="" loading="lazy" draggable="false" />
                  </div>
                </a>
                <div class="library-book-footer">
                  <div class="library-plaque is-open">
                    <img src="${esc(img.ui.labelOpen)}" alt="" draggable="false" />
                    <span class="library-plaque-text">${esc(t("levelN", { n: l.id }))} · ${esc(tx(l.place))}</span>
                  </div>
                  <a href="${hrefFor(`/level/${l.id}`)}" class="library-start-pill" data-library-start data-sfx="primary">
                    <img class="start-img-rest" src="${esc(img.ui.btnStart)}" alt="" draggable="false" />
                    <img class="start-img-press" src="${esc(img.ui.btnStartPressed)}" alt="" draggable="false" />
                    <span class="library-start-text">${icons.play("size-4", true)} ${esc(t("start"))}</span>
                  </a>
                </div>
              </li>
            `;
          }

          return `
            <li class="library-book-card is-locked" aria-label="${esc(label)}">
              <div class="library-book-top">
                <span class="library-status-pill is-locked">${icons.lock("size-3")} ${esc(t("locked"))}</span>
              </div>
              <div class="library-book-art is-locked" style="width:100%">
                <img src="${img.coverLocked}" alt="" loading="lazy" draggable="false" />
              </div>
              <div class="library-book-footer">
                <div class="library-plaque is-locked">
                  <img src="${esc(img.ui.labelLocked)}" alt="" draggable="false" />
                  <span class="library-plaque-text">${esc(t("levelN", { n: l.id }))} · ${esc(t("mystery"))}</span>
                </div>
              </div>
            </li>
          `;
        }).join("")}
      </ul>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/library",
      title: esc(t("libraryTitle")),
      subtitle: t("librarySub"),
      bodyHtml,
    });
    bindAppShell(root, paint);

    root.querySelectorAll("[data-library-start]").forEach((btn) => {
      btn.addEventListener("pointerdown", () => btn.classList.add("is-pressed"));
      const release = () => btn.classList.remove("is-pressed");
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("pointercancel", release);
    });
  };
  paint();
}
