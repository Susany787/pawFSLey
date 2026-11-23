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
              <li>
                <a href="${hrefFor(`/library/${l.id}`)}" aria-label="${esc(label)}" style="display:block">
                  <div style="position:relative;overflow:hidden;border-radius:1rem;border:2px solid var(--border);box-shadow:var(--shadow-soft)">
                    <img src="${l.cover}" alt="" style="aspect-ratio:2/3;width:100%;object-fit:cover" loading="lazy" />
                    <span style="position:absolute;right:0.5rem;top:0.5rem;display:flex;align-items:center;gap:0.25rem;border-radius:9999px;background:var(--success);padding:0.15rem 0.65rem;font-size:0.75rem;font-weight:700;color:var(--success-foreground)">
                      ${icons.check("size-3")} ${esc(t("completed"))}
                    </span>
                  </div>
                  <p style="margin-top:0.625rem;text-align:center;font-size:0.875rem;font-weight:700;color:var(--ink)">
                    ${esc(t("levelN", { n: l.id }))} · ${esc(t("materials", { n: l.signs.length }))}
                  </p>
                </a>
              </li>
            `;
          }

          if (open) {
            return `
              <li>
                <a href="${hrefFor(`/level/${l.id}`)}" aria-label="${esc(label)}" style="display:block">
                  <div style="position:relative;overflow:hidden;border-radius:1rem;border:4px solid var(--brand);box-shadow:0 0 0 4px color-mix(in oklab,var(--butter) 85%,transparent),var(--shadow-chunky)">
                    <img src="${l.cover}" alt="" style="aspect-ratio:2/3;width:100%;object-fit:cover" loading="lazy" />
                    <span style="position:absolute;right:0.5rem;top:0.5rem;border-radius:9999px;background:var(--butter);padding:0.125rem 0.65rem;font-size:0.7rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("next"))}</span>
                    <span class="font-display" style="position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:0.5rem;background:var(--brand);padding:0.5rem;font-size:1rem;font-weight:800;color:var(--brand-foreground)">
                      ${icons.play("size-4", true)} ${esc(t("start"))}
                    </span>
                  </div>
                  <p style="margin-top:0.625rem;text-align:center;font-size:0.875rem;font-weight:800;color:var(--ink)">
                    ${esc(t("levelN", { n: l.id }))} · ${esc(tx(l.place))}
                  </p>
                </a>
              </li>
            `;
          }

          return `
            <li style="opacity:0.7" aria-label="${esc(label)}">
              <div style="position:relative;overflow:hidden;border-radius:1rem;border:2px solid var(--border);background:var(--lavender-soft)">
                <img src="${img.coverLocked}" alt="" style="aspect-ratio:2/3;width:100%;object-fit:cover;opacity:0.75" loading="lazy" />
                <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">
                  <span style="display:flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--border);background:color-mix(in oklab,var(--surface) 95%,transparent);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:700;color:var(--ink)">
                    ${icons.lock("size-3")} ${esc(t("locked"))}
                  </span>
                </span>
              </div>
              <p style="margin-top:0.625rem;text-align:center;font-size:0.875rem;font-weight:600;color:var(--ink-soft)">
                ${esc(t("levelN", { n: l.id }))} · ${esc(t("mystery"))}
              </p>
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
  };
  paint();
}
