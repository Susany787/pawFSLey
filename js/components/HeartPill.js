import { hrefFor } from "../core/router.js";
import { COOLDOWN_MS, MAX_HEARTS, formatCountdown } from "../core/rules.js";
import { actions, gameNow, getGame } from "../core/store.js";
import { t } from "../data/i18n.js";
import { icons } from "./icons.js";

let popoverOpen = false;

export function getHeartStatus() {
  const g = getGame();
  const now = gameNow();
  const needsSettle =
    (g.restoreAt !== null && (now >= g.restoreAt || g.hearts >= MAX_HEARTS)) ||
    (g.hearts < MAX_HEARTS && g.restoreAt === null);
  if (needsSettle) {
    actions.settleHearts();
  }
  const latest = getGame();
  const hearts = latest.hearts;
  const msLeft =
    hearts < MAX_HEARTS && latest.restoreAt !== null && now < latest.restoreAt
      ? Math.max(0, latest.restoreAt - now)
      : 0;
  const out = hearts <= 0;
  const recharging = hearts < MAX_HEARTS && msLeft > 0;
  const cooldownProgress = recharging ? Math.max(0, Math.min(1, 1 - msLeft / COOLDOWN_MS)) : out ? 0 : 1;
  return { hearts, msLeft, out, recharging, cooldownProgress };
}

export function renderHeartMeter(hearts) {
  return `<div style="display:flex;align-items:center;justify-content:center;gap:0.375rem" aria-hidden="true">
    ${Array.from({ length: MAX_HEARTS }, (_, idx) => {
      const filled = idx < hearts;
      return `<span style="color:${filled ? "var(--heart)" : "color-mix(in oklab, var(--heart) 30%, transparent)"}">${icons.heart("size-5", filled)}</span>`;
    }).join("")}
  </div>`;
}

export function renderHeartPill(size = "md") {
  const { hearts, msLeft, out, recharging, cooldownProgress } = getHeartStatus();
  const formatted = formatCountdown(msLeft);
  const low = hearts === 1;
  const stateCls = out ? "is-out" : low ? "is-low" : "";
  const pct = Math.max(4, Math.round(cooldownProgress * 100));

  return `
    <div class="heart-pill-wrap" data-heart-pill>
      <button
        type="button"
        data-heart-toggle
        class="heart-pill-btn size-${size} ${stateCls}"
        aria-expanded="${popoverOpen}"
        aria-label="${recharging ? `${t("hearts")}: ${hearts} / ${MAX_HEARTS}. ${t("heartsBack", { time: formatted })}` : `${t("hearts")}: ${hearts} / ${MAX_HEARTS}`}"
        title="${recharging ? t("heartsBack", { time: formatted }) : t("hearts")}"
      >
        <span class="heart-pill-ico" aria-hidden="true">${out ? icons.heartCrack("size-5") : icons.heart("size-5", true)}</span>
        <span class="heart-pill-count tabular-nums">${hearts} <span class="heart-pill-sep">/</span> ${MAX_HEARTS}</span>
        ${recharging ? `<span class="heart-timer-badge tabular-nums" data-heart-countdown>${icons.timer("size-3")}<span>${formatted}</span></span>` : ""}
        ${recharging ? `<span class="heart-pill-bar" aria-hidden="true"><span class="heart-pill-bar-fill" data-heart-bar style="width:${pct}%"></span></span>` : ""}
      </button>

      ${popoverOpen ? `
        <div role="dialog" aria-label="${t("hearts")}" class="heart-popover">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
            <span class="font-display" style="font-size:0.875rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--ink)">
              ${recharging ? t("heartsRecharging") : t("hearts")}
            </span>
            <span class="font-display tabular-nums" style="border-radius:9999px;border:1px solid var(--border);background:var(--panel);padding:0.15rem 0.6rem;font-size:0.75rem;font-weight:700">
              ${hearts} / ${MAX_HEARTS}
            </span>
          </div>
          <div style="margin-top:0.75rem;border-radius:0.75rem;border:1px solid var(--border);background:var(--panel);padding:0.75rem;text-align:center">
            ${renderHeartMeter(hearts)}
            ${recharging ? `
              <div style="margin-top:0.65rem">
                <p class="font-display tabular-nums" data-heart-countdown style="font-size:1.875rem;font-weight:800;color:var(--heart-ink)">${formatted}</p>
                <div style="margin-top:0.5rem;height:0.5rem;width:100%;overflow:hidden;border-radius:9999px;background:var(--heart-soft)">
                  <div class="cooldown-fill" data-heart-bar style="width:${pct}%"></div>
                </div>
              </div>
            ` : ""}
          </div>
          <div class="heart-popover-copy">
            ${!out ? `
              <p class="heart-popover-status ${low ? "is-low" : ""}">
                ${low ? t("heartsLastTitle") : hearts >= MAX_HEARTS ? t("heartsFullStatus") : t("heartsMidStatus")}
              </p>
            ` : ""}
            <p class="heart-popover-note">
              ${out && msLeft > 0 ? t("heartsRefillToMax") : low ? t("heartsLastOne") : t("heartsRuleNote")}
            </p>
          </div>
          ${out ? `
            <a href="${hrefFor("/practice")}" data-close-heart-popover class="btn btn-teal btn-sm w-full" style="margin-top:0.75rem">
              ${icons.sparkles("size-4")} ${t("practiceFreeBtn")}
            </a>
          ` : ""}
        </div>
      ` : ""}
    </div>
  `;
}

export function renderHeartCooldownBanner(compact = false, extraStyle = "") {
  const { out, msLeft, cooldownProgress } = getHeartStatus();
  if (!out || msLeft <= 0) return "";
  const formatted = formatCountdown(msLeft);
  const pct = Math.max(4, Math.round(cooldownProgress * 100));

  return `
    <section role="status" aria-live="polite" class="cooldown-banner" style="${extraStyle}">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem">
        <div style="display:flex;align-items:flex-start;gap:0.75rem;flex:1;min-width:14rem">
          <div style="display:flex;width:2.5rem;height:2.5rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:0.75rem;border:1px solid color-mix(in oklab,var(--heart) 40%,transparent);background:var(--surface);color:var(--heart)">
            ${icons.timer("size-5")}
          </div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem">
              <span class="font-display" style="font-size:0.875rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--ink)">${t("cooldownBadge")}</span>
              <span class="font-display tabular-nums" data-heart-countdown style="border-radius:9999px;background:var(--surface);border:1px solid var(--border);padding:0.125rem 0.65rem;font-size:0.875rem;font-weight:800;color:var(--heart-ink)">${formatted}</span>
            </div>
            <p style="margin-top:0.15rem;font-size:0.75rem;font-weight:500;color:var(--ink-soft)">${t("heartsRefillToMax")}</p>
            <div class="cooldown-track" style="margin-top:0.5rem;max-width:20rem">
              <div class="cooldown-fill" data-heart-bar style="width:${pct}%"></div>
            </div>
          </div>
        </div>
        <a href="${hrefFor("/practice")}" class="btn btn-teal ${compact ? "btn-sm w-full" : "btn-default"}">
          ${icons.sparkles("size-4")} ${t("practiceFreeBtn")}
        </a>
      </div>
    </section>
  `;
}

export function bindHeartPill(root, onToggle) {
  const wrap = root.querySelector("[data-heart-pill]");
  if (!wrap) return;
  const toggleBtn = wrap.querySelector("[data-heart-toggle]");
  toggleBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    popoverOpen = !popoverOpen;
    onToggle();
  });
  wrap.querySelectorAll("[data-close-heart-popover]").forEach((el) => {
    el.addEventListener("click", () => {
      popoverOpen = false;
    });
  });
}

export function closeHeartPopoverOnOutsideClick(target) {
  if (!popoverOpen) return;
  const wrap = document.querySelector("[data-heart-pill]");
  if (wrap && !wrap.contains(target)) {
    popoverOpen = false;
    wrap.querySelector("[data-heart-toggle]")?.setAttribute("aria-expanded", "false");
    wrap.querySelector(".heart-popover")?.remove();
  }
}

export function updateHeartCountdownInDom() {
  const g = getGame();
  const now = gameNow();
  if (g.hearts < MAX_HEARTS && g.restoreAt === null) {
    actions.settleHearts();
    return true;
  }
  if (g.restoreAt === null) return false;
  if (g.hearts >= MAX_HEARTS || now >= g.restoreAt) {
    actions.settleHearts();
    return true;
  }
  const msLeft = Math.max(0, g.restoreAt - now);
  const formatted = formatCountdown(msLeft);
  const ratio = Math.max(0, Math.min(1, 1 - msLeft / COOLDOWN_MS));
  const pct = Math.max(4, Math.round(ratio * 100));

  document.querySelectorAll("[data-heart-countdown]").forEach((el) => {
    const innerSpan = el.querySelector("span");
    if (innerSpan) innerSpan.textContent = formatted;
    else el.textContent = formatted;
  });
  document.querySelectorAll("[data-heart-bar]").forEach((el) => {
    el.style.width = `${pct}%`;
  });
  document.querySelectorAll("[data-heart-ring]").forEach((el) => {
    const circ = Number(el.getAttribute("data-ring-circ")) || 395.84;
    const visualProgress = Math.max(0.06, ratio);
    el.style.strokeDashoffset = String(circ * (1 - visualProgress));
  });
  return false;
}
