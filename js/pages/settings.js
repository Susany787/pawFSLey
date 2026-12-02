import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor, navigate } from "../core/router.js";
import { canResetProgress } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { actions, getActiveAccount, getGame, logOutAccount } from "../core/store.js";
import { BADGES, LEVELS } from "../data/content.js";
import { currentLang, t } from "../data/i18n.js";

const LOGOUT_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

function renderSegmented({ label, value, options, attr }) {
  return `
    <div role="radiogroup" aria-label="${esc(label)}" style="display:flex;overflow:hidden;border-radius:1rem;border:3px solid var(--lavender)">
      ${options
        .map((o) => {
          const on = value === o.v;
          return `
            <button
              type="button"
              role="radio"
              aria-checked="${on}"
              ${attr}="${o.v}"
              class="font-display"
              style="display:flex;align-items:center;gap:0.4rem;border:0;padding:0.5rem 1rem;font-size:1.05rem;font-weight:700;cursor:pointer;background:${on ? "var(--brand)" : "var(--surface)"};color:${on ? "var(--brand-foreground)" : "var(--ink)"}"
            >
              ${o.icon || ""} ${esc(o.label)}
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderRow({ icon, title, note, controlHtml }) {
  return `
    <div class="card-surface" style="display:flex;flex-wrap:wrap;align-items:center;gap:0.875rem">
      <span style="display:flex;width:3rem;height:3rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:1rem;background:var(--butter);color:var(--ink)">${icon}</span>
      <div style="flex:1;min-width:12rem">
        <p class="font-display" style="font-size:1.35rem;font-weight:700;color:var(--ink)">${esc(title)}</p>
        ${note ? `<p style="font-size:0.875rem;color:var(--ink-soft)">${esc(note)}</p>` : ""}
      </div>
      ${controlHtml}
    </div>
  `;
}

function renderProfileCard(g) {
  if (!g.profile) return "";
  const username = g.profile.username || getActiveAccount() || "";
  const levelsText = t("levelsProgress", { done: g.completedLevels.length, total: LEVELS.length });
  const badgesText = t("badgesProgress", { done: g.badges.length, total: BADGES.length });

  return `
    <section class="settings-profile-card" aria-label="${esc(t("explorerAccount"))}">
      <div class="settings-profile-main">
        <div class="settings-avatar-wrap">${renderPlayerAvatar(undefined, "width:100%;height:100%")}</div>
        <div class="settings-profile-info">
          <p class="settings-profile-eyebrow">${esc(t("explorerAccount"))}</p>
          <div class="settings-profile-name-row">
            <h2 class="settings-profile-name">${esc(g.profile.nickname)}</h2>
            ${username ? `<span class="settings-profile-handle">@${esc(username)}</span>` : ""}
          </div>
          <div class="settings-profile-chips">
            <span class="settings-meta-chip settings-meta-chip--role">${esc(t(g.profile.gender))}</span>
            <span class="settings-meta-chip settings-meta-chip--levels tabular-nums">${esc(levelsText)}</span>
            <span class="settings-meta-chip settings-meta-chip--badges tabular-nums">${esc(badgesText)}</span>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderLogOutCard(g) {
  if (!g.profile) return "";
  return `
    <section class="settings-logout-card" aria-label="${esc(t("logOut"))}">
      <div class="settings-logout-copy-wrap">
        <span class="settings-logout-ico" aria-hidden="true">${LOGOUT_SVG}</span>
        <div class="settings-logout-copy">
          <p class="settings-logout-title">${esc(t("logOut"))}</p>
          <p class="settings-logout-note">${esc(t("logOutNote"))}</p>
        </div>
      </div>

      <button type="button" data-logout-btn class="settings-logout-btn">
        ${LOGOUT_SVG}
        <span>${esc(t("logOut"))}</span>
      </button>
    </section>
  `;
}

export function mountSettingsPage(root) {
  let confirm = false;

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const canReset = canResetProgress(g.completedLevels, LEVELS.length);

    const bodyHtml = `
      <div class="settings-stack">
        ${renderProfileCard(g)}

        ${renderRow({
          icon: g.settings.sound ? icons.volume2("size-6") : icons.volumeX("size-6"),
          title: t("sound"),
          controlHtml: renderSegmented({
            label: t("sound"),
            value: g.settings.sound ? "on" : "off",
            attr: "data-set-sound",
            options: [
              { v: "on", label: t("soundOn") },
              { v: "off", label: t("soundOff") },
            ],
          }),
        })}

        ${renderRow({
          icon: g.settings.theme === "dark" ? icons.moon("size-6") : icons.sun("size-6"),
          title: t("theme"),
          controlHtml: renderSegmented({
            label: t("theme"),
            value: g.settings.theme,
            attr: "data-set-theme",
            options: [
              { v: "light", label: t("light"), icon: icons.sun("size-4") },
              { v: "dark", label: t("dark"), icon: icons.moon("size-4") },
            ],
          }),
        })}

        ${renderRow({
          icon: icons.languages("size-6"),
          title: t("language"),
          note: t("languageNote"),
          controlHtml: renderSegmented({
            label: t("language"),
            value: lang,
            attr: "data-set-lang",
            options: [
              { v: "en", label: "ENG" },
              { v: "tl", label: "TAG" },
            ],
          }),
        })}

        ${renderRow({
          icon: icons.rotateCcw("size-6"),
          title: t("resetProgress"),
          note: canReset ? undefined : t("resetLocked"),
          controlHtml: `<button type="button" data-open-reset class="btn btn-flame btn-lg" ${!canReset ? "disabled" : ""}>${esc(t("resetProgress"))}</button>`,
        })}

        ${renderLogOutCard(g)}

        <a href="${hrefFor("/help")}" class="font-display" style="display:flex;align-items:center;justify-content:center;gap:0.5rem;padding:0.75rem;font-size:1.25rem;font-weight:700;color:var(--ink);text-decoration:underline">
          ${icons.help("size-5")} ${esc(t("helpTitle"))}
        </a>
      </div>

      ${confirm ? `
        <div class="dialog-backdrop" data-reset-backdrop>
          <div class="dialog-card" style="border-color:var(--flame);max-width:30rem" role="dialog" aria-modal="true">
            <h2 class="font-display" style="font-size:1.5rem;font-weight:800;color:var(--ink)">${esc(t("resetProgress"))}</h2>
            <p style="margin-top:0.5rem;font-size:1rem;color:var(--ink-soft)">${esc(t("resetConfirm"))}</p>
            <div style="margin-top:1.25rem;display:flex;justify-content:flex-end;gap:0.5rem">
              <button type="button" data-cancel-reset class="btn btn-soft btn-lg">${esc(t("cancel"))}</button>
              <button type="button" data-confirm-reset class="btn btn-flame btn-lg">${esc(t("yesReset"))}</button>
            </div>
          </div>
        </div>
      ` : ""}
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/settings",
      title: esc(t("settingsTitle")),
      bodyHtml,
    });
    bindAppShell(root, paint);

    root.querySelector("[data-logout-btn]")?.addEventListener("click", () => {
      sfx.select();
      logOutAccount();
      navigate("/");
    });
    root.querySelectorAll("[data-set-sound]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSound = btn.getAttribute("data-set-sound") === "on";
        actions.setSettings({ sound: nextSound });
        if (nextSound) sfx.toggle();
        paint();
      });
    });
    root.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        actions.setSettings({ theme: btn.getAttribute("data-set-theme") });
        paint();
      });
    });
    root.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        actions.setSettings({ lang: btn.getAttribute("data-set-lang") });
        paint();
      });
    });
    root.querySelector("[data-open-reset]")?.addEventListener("click", () => {
      confirm = true;
      paint();
    });
    root.querySelector("[data-cancel-reset]")?.addEventListener("click", () => {
      confirm = false;
      paint();
    });
    root.querySelector("[data-confirm-reset]")?.addEventListener("click", () => {
      actions.resetProgress();
      confirm = false;
      paint();
    });
    root.querySelector("[data-reset-backdrop]")?.addEventListener("click", (e) => {
      if (e.target.hasAttribute("data-reset-backdrop")) {
        confirm = false;
        paint();
      }
    });
  };

  paint();
}
