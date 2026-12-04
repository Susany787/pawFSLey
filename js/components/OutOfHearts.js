import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { MAX_HEARTS, formatCountdown } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { t } from "../data/i18n.js";
import { getHeartStatus } from "./HeartPill.js";
import { icons } from "./icons.js";

const RING_R = 63;
const RING_CIRC = +(2 * Math.PI * RING_R).toFixed(2);

function renderBandagedHeartRing({ out, cooldownProgress }) {
  const visualProgress = out ? Math.max(0.08, Math.min(0.98, cooldownProgress || 0.16)) : 1;
  const dashOffset = +(RING_CIRC * (1 - visualProgress)).toFixed(2);
  const trackStroke = out ? "#F9C8D7" : "#BCEEE0";
  const fillStroke = out ? "#FF567D" : "#22B883";

  return `
    <div class="ooh-ring-box" aria-hidden="true">
      <svg class="ooh-ring-svg" viewBox="0 0 160 160" fill="none">
        <!-- Soft white inner badge & blush/mint radial track -->
        <circle cx="80" cy="80" r="${RING_R}" fill="#FFFFFF" stroke="${trackStroke}" stroke-width="11" />
        <!-- Live animated radial progress arc -->
        <circle
          ${out ? `data-heart-ring data-ring-circ="${RING_CIRC}"` : ""}
          cx="80"
          cy="80"
          r="${RING_R}"
          fill="none"
          stroke="${fillStroke}"
          stroke-width="11"
          stroke-linecap="round"
          stroke-dasharray="${RING_CIRC}"
          stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 80 80)"
          class="ooh-ring-arc"
        />

        <!-- Matte 2-tone cel-shaded Smiling Heart character -->
        <g transform="translate(80 84)">
          <!-- Main plump heart fill -->
          <path
            d="M0 32 C-4 28 -36 8 -36 -13 C-36 -26 -26 -35 -14 -35 C-6 -35 -1 -30 0 -25 C1 -30 6 -35 14 -35 C26 -35 36 -26 36 -13 C36 8 4 28 0 32 Z"
            fill="${out ? "#FF6487" : "#FF5A80"}"
            stroke="#9B1D42"
            stroke-width="3.2"
            stroke-linejoin="round"
          />
          <!-- Lower 2-tone cel shadow rim -->
          <path
            d="M-31 -5 C-27 11 -5 25 0 29 C5 25 27 11 31 -5 C25 8 7 20 0 23 C-7 20 -25 8 -31 -5 Z"
            fill="#E5436A"
            opacity="0.55"
          />
          <!-- Soft matte specular arc on top-left lobe -->
          <path
            d="M-26 -14 C-26 -22 -20 -27 -13 -27"
            stroke="#FFB5C6"
            stroke-width="4.2"
            stroke-linecap="round"
          />
          <!-- Rosy cheeks -->
          <ellipse cx="-18" cy="-2" rx="4.6" ry="2.8" fill="#FF9BB2" opacity="0.85" />
          <ellipse cx="18" cy="-2" rx="4.6" ry="2.8" fill="#FF9BB2" opacity="0.85" />
          <!-- Happy curved eyes -->
          <path d="M-18 -9 C-16 -14 -10 -14 -8 -9" stroke="#361335" stroke-width="3.4" stroke-linecap="round" fill="none" />
          <path d="M8 -9 C10 -14 16 -14 18 -9" stroke="#361335" stroke-width="3.4" stroke-linecap="round" fill="none" />
          <!-- Cheerful open smile -->
          <path d="M-6 -2 Q0 0 6 -2 Q5 8 0 8 Q-5 8 -6 -2 Z" fill="#361335" />
          <path d="M-3 4 Q0 7.2 3 4 Q0 2.5 -3 4 Z" fill="#FF8FA8" />

          ${out ? `
            <!-- Warm cream adhesive bandage on bottom-right cheek -->
            <g transform="translate(18 9) rotate(-38)">
              <rect x="-15" y="-7.5" width="30" height="15" rx="7.5" fill="#FDE1A3" stroke="#9B1D42" stroke-width="2.5" />
              <rect x="-6.5" y="-5.5" width="13" height="11" rx="2.5" fill="#FFF6DE" stroke="#D79E3A" stroke-width="1.4" />
              <circle cx="-10.5" cy="-2" r="1.15" fill="#C98926" />
              <circle cx="-10.5" cy="2" r="1.15" fill="#C98926" />
              <circle cx="10.5" cy="-2" r="1.15" fill="#C98926" />
              <circle cx="10.5" cy="2" r="1.15" fill="#C98926" />
            </g>
          ` : `
            <!-- Ready green check badge -->
            <g transform="translate(23 18)">
              <circle cx="0" cy="0" r="14" fill="#22B883" stroke="#FFFFFF" stroke-width="3.2" />
              <path d="M-5.5 0.4 L-1.5 4.4 L6 -3.6" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
            </g>
          `}
        </g>
      </svg>
    </div>
  `;
}

export function renderOutOfHearts(hasRetry = true, options = {}) {
  const { hearts, out, msLeft, cooldownProgress } = getHeartStatus();
  const formatted = formatCountdown(msLeft);
  const full = hearts >= MAX_HEARTS;
  const { dismissible = false, continueHref = "", continueLabel = "", dismissLabel = "" } = options;

  const readyAction = continueHref
    ? `<a href="${esc(continueHref)}" data-ooh-nav class="cel-btn cel-btn--purple ooh-primary-btn"><span>${esc(continueLabel || t("start"))}</span></a>`
    : hasRetry
      ? `<button type="button" data-out-retry class="cel-btn cel-btn--teal ooh-primary-btn">
           ${icons.rotateCcw("size-5")} <span>${esc(t("restartQuiz"))}</span>
         </button>`
      : "";

  const secondaryText = dismissLabel || t("backToMap");
  const secondaryAction = dismissible
    ? `<button type="button" data-ooh-close class="ooh-map-link">${esc(secondaryText)}</button>`
    : `<a href="${hrefFor("/map")}" class="ooh-map-link">${esc(secondaryText)}</a>`;

  return `
    <div class="ooh-backdrop" role="presentation" ${dismissible ? "data-ooh-backdrop" : ""}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ooh-modal-title"
        class="ooh-modal ${out ? "is-out" : "is-ready"} animate-pop"
      >
        <div class="ooh-left-panel">
          ${renderBandagedHeartRing({ out, cooldownProgress })}
          ${out ? `
            <div class="ooh-timer-pill tabular-nums" data-heart-countdown aria-live="polite">${esc(formatted)}</div>
          ` : `
            <div class="ooh-timer-pill is-ready tabular-nums">${hearts} / ${MAX_HEARTS}</div>
          `}
        </div>

        <div class="ooh-right-panel">
          <div class="ooh-right-copy">
            <h2 id="ooh-modal-title" class="ooh-title">${esc(out ? t("outTitle") : full ? t("heartsReadyTitle") : t("heartRestoredTitle"))}</h2>
            <p class="ooh-sub">${esc(out ? t("outBody") : full ? t("heartsReadyBody") : t("heartRestoredBody"))}</p>
          </div>

          ${out ? `
            <div class="ooh-tip-panel">
              <span class="ooh-tip-ico" aria-hidden="true">${icons.sparkles("size-4")}</span>
              <span>${esc(t("outTip"))}</span>
            </div>
          ` : ""}

          <div class="ooh-actions">
            ${out ? `
              <a href="${hrefFor("/practice")}" data-ooh-nav class="cel-btn cel-btn--teal ooh-primary-btn">
                <span>${esc(t("practiceFreeBtn"))}</span>
              </a>
            ` : readyAction}
            ${secondaryAction}
          </div>
        </div>
      </section>
    </div>
  `;
}

const PORTAL_ID = "pawfsley-ooh-portal";
let activePortalOpts = null;
let prevBodyOverflow = "";

function onPortalKeyDown(e) {
  if (e.key === "Escape") closeOutOfHeartsModal();
}

function mountPortalMarkup(opts) {
  let portal = document.getElementById(PORTAL_ID);
  if (!portal) {
    portal = document.createElement("div");
    portal.id = PORTAL_ID;
    document.body.appendChild(portal);
  }

  portal.innerHTML = renderOutOfHearts(false, { ...opts, dismissible: true });

  portal.querySelector("[data-ooh-close]")?.addEventListener("click", () => {
    sfx.select();
    closeOutOfHeartsModal();
  });
  portal.querySelector("[data-ooh-backdrop]")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeOutOfHeartsModal();
  });
  portal.querySelectorAll("[data-ooh-nav]").forEach((el) => {
    el.addEventListener("click", () => closeOutOfHeartsModal());
  });
}

export function openOutOfHeartsModal(options = {}) {
  if (!activePortalOpts) {
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onPortalKeyDown);
  }
  activePortalOpts = options;
  mountPortalMarkup(options);
}

export function refreshOutOfHeartsModal() {
  if (!activePortalOpts) return;
  mountPortalMarkup(activePortalOpts);
}

export function closeOutOfHeartsModal() {
  if (!activePortalOpts && !document.getElementById(PORTAL_ID)) return;
  activePortalOpts = null;
  window.removeEventListener("keydown", onPortalKeyDown);
  document.body.style.overflow = prevBodyOverflow;
  document.getElementById(PORTAL_ID)?.remove();
}
