import { renderGameFrame } from "../components/GameFrame.js";
import { renderHttpErrorCard } from "../components/HttpErrorCard.js";
import { mountLessonViewer } from "../components/level/LessonViewer.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { getGame } from "../core/store.js";
import { getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

export function mountLibraryBookPage(root, levelIdParam, signal) {
  const g = getGame();
  const level = getLevel(Number(levelIdParam));
  const open = level && g.completedLevels.includes(level.id) && level.signs.length > 0;

  if (!open) {
    const card = renderHttpErrorCard({
      code: !level ? 404 : 403,
      path: `/library/${levelIdParam}`,
      detail: !level
        ? `Sign book for level ID "${levelIdParam}" was not found.`
        : `Level ${level.id} must be completed before opening "${tx(level.place)}".`,
      extraActionHtml: `<a href="${hrefFor("/library")}" class="btn btn-brand btn-lg">${esc(t("back"))}</a>`,
    });
    root.innerHTML = renderGameFrame({
      closeTo: "/library",
      showHearts: false,
      bodyHtml: `<div style="padding:1.5rem 0">${card}</div>`,
    });
    return;
  }

  root.innerHTML = renderGameFrame({
    closeTo: "/library",
    showHearts: false,
    bodyHtml: `
      <div style="margin:0 auto 1.25rem;max-width:72rem">
        <p style="font-size:0.875rem;font-weight:700;text-transform:uppercase;color:var(--heart-ink)">${esc(t("levelN", { n: level.id }))}</p>
        <h1 class="font-display" style="font-size:2rem;font-weight:800;color:var(--ink)">${esc(tx(level.place))} · ${esc(tx(level.topic))}</h1>
      </div>
      <div data-lib-viewer></div>
    `,
  });

  mountLessonViewer(root.querySelector("[data-lib-viewer]"), { signs: level.signs }, signal);
}
