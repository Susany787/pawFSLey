import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { img } from "../data/assets.js";
import { t } from "../data/i18n.js";
import { bindHeartPill, renderHeartPill } from "./HeartPill.js";
import { renderSignsRing } from "./UiWidgets.js";
import { icons } from "./icons.js";

const NAV = [
  { to: "/home", label: "navHome", icon: "home", mobile: true },
  { to: "/map", label: "navMap", icon: "map", mobile: true },
  { to: "/practice", label: "navPractice", icon: "target", mobile: true },
  { to: "/library", label: "navLibrary", icon: "bookOpen", mobile: true },
  { to: "/badges", label: "navBadges", icon: "award", mobile: false },
  { to: "/settings", label: "navSettings", icon: "settings", mobile: true },
  { to: "/help", label: "navHelp", icon: "help", mobile: false },
];

export function renderAppShell({ activeRoute, title, subtitle = "", leadingHtml = "", bodyHtml }) {
  return `
    <div class="app-shell">
      <aside class="app-sidebar">
        <a href="${hrefFor("/home")}" class="sidebar-logo" aria-label="PawFSLey home">
          <img src="${img.logo}" alt="PawFSLey" />
        </a>
        <nav class="sidebar-nav" aria-label="Main">
          ${NAV.map((n) => {
            const active = activeRoute === n.to || activeRoute.startsWith(`${n.to}/`);
            return `
              <a href="${hrefFor(n.to)}" class="sidebar-link ${active ? "is-active" : ""}" ${active ? 'aria-current="page"' : ""}>
                ${icons[n.icon]("size-5")}
                <span style="flex:1">${esc(t(n.label))}</span>
                <span class="sidebar-dot" aria-hidden="true"></span>
              </a>
            `;
          }).join("")}
        </nav>
        <div class="sidebar-footer">${renderSignsRing()}</div>
      </aside>

      <main class="app-main paw-pattern">
        <header class="app-header">
          <a href="${hrefFor("/home")}" class="mobile-brand-logo" aria-label="PawFSLey home">
            <img src="${img.logo}" alt="" />
          </a>
          ${leadingHtml}
          <div class="app-header-text">
            <h1 class="app-title">${title}</h1>
            ${subtitle ? `<p class="app-subtitle">${esc(subtitle)}</p>` : ""}
          </div>
          ${renderHeartPill("md")}
        </header>
        <div data-shell-body>${bodyHtml}</div>
      </main>

      <nav class="mobile-nav" aria-label="Main">
        ${NAV.filter((n) => n.mobile)
          .map((n) => {
            const active = activeRoute === n.to || activeRoute.startsWith(`${n.to}/`);
            return `
              <a href="${hrefFor(n.to)}" class="mobile-nav-link ${active ? "is-active" : ""}" ${active ? 'aria-current="page"' : ""}>
                ${icons[n.icon]("size-5")}
                <span>${esc(t(n.label))}</span>
              </a>
            `;
          })
          .join("")}
      </nav>
    </div>
  `;
}

export function bindAppShell(root, rerender) {
  bindHeartPill(root, rerender);
}
