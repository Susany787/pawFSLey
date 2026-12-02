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
    modeTag: `${t("levelN", { n: level.id })} · ${tx(level.place)}`,
    bodyHtml: `<div class="gp-stage" data-lib-viewer></div>`,
  });

  mountLessonViewer(root.querySelector("[data-lib-viewer]"), { signs: level.signs, groups: level.libraryGroups, restrictNavigation: false }, signal);
}
