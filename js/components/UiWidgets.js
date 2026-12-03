import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL, dayKey, reconcileTodayStreak, visibleStreak } from "../core/rules.js";
import { dailyQuestModesFor, getGame, questDoneToday } from "../core/store.js";
import { img } from "../data/assets.js";
import { ALL_SIGNS, LEVELS, TOTAL_SIGNS } from "../data/content.js";
import { currentLang, t, tx } from "../data/i18n.js";
import { icons } from "./icons.js";

export const MODE_LABEL = {
  "name-the-sign": "modeNameTheSign",
  "sign-selection": "modeSignSelection",
  "match-pairs": "modeMatchPairs",
  "build-conversation": "modeBuildConversation",
};

export function renderPlayerAvatar(genderOverride, style = "") {
  const g = genderOverride || getGame().profile?.gender || "girl";
  const src = g === "girl" ? img.playerGirl : img.playerBoy;
  return `<img src="${src}" alt="" style="object-fit:contain;${style}" draggable="false" />`;
}

const BADGE_ART = {
  "level-1": { wing: "#BFA9F8", pin: "#5E4AD4", icon: `<path d="M58 37 70 27l12 10v11a2 2 0 0 1-2 2H60a2 2 0 0 1-2-2z" fill="#FFE066" stroke="#352768" stroke-width="2.2"/><rect x="67" y="40" width="6" height="9" rx="1.2" fill="#F57E97" stroke="#352768" stroke-width="1.6"/>` },
  "level-2": { wing: "#9CE0DA", pin: "#359E96", icon: `<polygon points="70 24 73.8 33 83 34 76 40 78 49 70 44.5 62 49 64 40 57 34 66.2 33" fill="#FFE066" stroke="#352768" stroke-width="2"/>` },
  "level-3": { wing: "#FFD199", pin: "#E67E22", icon: `<circle cx="70" cy="36" r="8" fill="#FFE066" stroke="#352768" stroke-width="2"/><path d="M57 46q13-6 26 0" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>` },
  "level-4": { wing: "#F9B8C6", pin: "#D94F70", icon: `<path d="M59 38h22a11 11 0 0 1-22 0Z" fill="#FFFFFF" stroke="#352768" stroke-width="2"/><path d="M62 38c2-5 14-5 16 0" fill="#FFE066" stroke="#352768" stroke-width="1.8"/><path d="M65 28v4M70 26v6M75 28v4" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>` },
  "level-5": { wing: "#9CE0DA", pin: "#2D8A68", icon: `<path d="M58 43c2-9 22-9 24 0-4 4-20 4-24 0Z" fill="#FFD199" stroke="#352768" stroke-width="2"/><path d="M64 36v7M70 34v9M76 36v7" stroke="#352768" stroke-width="1.6"/>` },
  "level-6": { wing: "#A3D8F4", pin: "#3B82B6", icon: `<ellipse cx="70" cy="42" rx="6.5" ry="5" fill="#FFE066" stroke="#352768" stroke-width="2"/><circle cx="61.5" cy="34.5" r="2.6" fill="#FFE066" stroke="#352768" stroke-width="1.6"/><circle cx="67" cy="30.5" r="2.7" fill="#FFE066" stroke="#352768" stroke-width="1.6"/><circle cx="73.5" cy="30.5" r="2.7" fill="#FFE066" stroke="#352768" stroke-width="1.6"/><circle cx="78.5" cy="34.5" r="2.6" fill="#FFE066" stroke="#352768" stroke-width="1.6"/>` },
  "level-7": { wing: "#E7CFA9", pin: "#9C6B30", icon: `<path d="M70 49V27" stroke="#FFE066" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="65" cy="33" rx="3.2" ry="1.8" transform="rotate(-30 65 33)" fill="#FFE066" stroke="#352768" stroke-width="1.4"/><ellipse cx="75" cy="36" rx="3.2" ry="1.8" transform="rotate(30 75 36)" fill="#FFE066" stroke="#352768" stroke-width="1.4"/><ellipse cx="65" cy="40" rx="3.2" ry="1.8" transform="rotate(-30 65 40)" fill="#FFE066" stroke="#352768" stroke-width="1.4"/>` },
  "level-8": { wing: "#A3D8F4", pin: "#3B82B6", icon: `<rect x="66.5" y="27.5" width="7" height="20" rx="2" fill="#FFFFFF" stroke="#352768" stroke-width="1.8"/><rect x="60" y="34" width="20" height="7" rx="2" fill="#FFFFFF" stroke="#352768" stroke-width="1.8"/>` },
  "level-9": { wing: "#F9B8C6", pin: "#D9434F", icon: `<polygon points="70 25 73.2 33 81 34 75.5 39.5 77 47 70 43.2 63 47 64.5 39.5 59 34 66.8 33" fill="#FFE066" stroke="#352768" stroke-width="2"/><circle cx="70" cy="37" r="3" fill="#F57E97"/>` },
  "level-10": { wing: "#FFE066", pin: "#D94F70", icon: `<polygon points="70 24 80 41 60 41" fill="#45C486" stroke="#352768" stroke-width="1.8"/><polygon points="70 31 82 47 58 47" fill="#45C486" stroke="#352768" stroke-width="1.8"/><circle cx="70" cy="23" r="2.6" fill="#FFE066"/>` },
  "found-parsley": { wing: "#FFE066", pin: "#DF7A38", icon: "" },
  "new-friends": { wing: "#9CE0DA", pin: "#359E96", icon: "" },
  "community": { wing: "#BFA9F8", pin: "#5E4AD4", icon: "" },
};

export function renderBadgeMedal({ id = "", earned, maxW = "5.25rem" }) {
  const src = earned ? img.badges.byId[id] || img.badges.badgeEmpty : img.badges.badgeEmpty;
  return `
    <div class="badge-medal-art ${earned ? "is-earned" : "is-locked"}" style="width:100%;max-width:${maxW}" aria-hidden="true">
      <img src="${esc(src)}" alt="" draggable="false" />
    </div>
  `;
}

export function renderSpriteButton({ tag = "button", href = "", attrs = "", className = "", states, label, disabled = false }) {
  const isDisabled = disabled && states.disabled;
  const inner = isDisabled
    ? `<img class="sprite-img-rest" src="${esc(states.disabled)}" alt="" draggable="false" />`
    : `
      <img class="sprite-img-rest" src="${esc(states.default)}" alt="" draggable="false" />
      <img class="sprite-img-hover" src="${esc(states.hover || states.default)}" alt="" draggable="false" />
      <img class="sprite-img-press" src="${esc(states.pressed || states.hover || states.default)}" alt="" draggable="false" />
    `;
  const sr = label ? `<span class="sr-only">${esc(label)}</span>` : "";
  if (tag === "a" && !disabled) {
    return `<a href="${href}" class="sprite-btn ${className}" ${attrs}>${inner}${sr}</a>`;
  }
  return `<button type="button" class="sprite-btn ${className} ${disabled ? "is-disabled" : ""}" ${disabled ? "disabled" : ""} ${attrs}>${inner}${sr}</button>`;
}

export function bindSpritePressStates(root) {
  root.querySelectorAll(".sprite-btn:not([disabled])").forEach((el) => {
    el.addEventListener("pointerdown", () => el.classList.add("is-pressed"));
    const release = () => el.classList.remove("is-pressed");
    el.addEventListener("pointerup", release);
    el.addEventListener("pointerleave", release);
    el.addEventListener("pointercancel", release);
  });
}

export function renderSignsRing(compact = false) {
  const g = getGame();
  const tl = currentLang() === "tl";
  const n = g.learnedSigns.length;
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, n / TOTAL_SIGNS);
  const progress = c * pct;
  const segment = progress / 3;
  const size = compact ? "4rem" : "6rem";

  const colors = ["#F472B6", "#FB7185", "#FCD34D"];
  const effectiveOverlap = Math.min(6, segment * 0.45);

  const ringSegments =
    n <= 0
      ? ""
      : [2, 1, 0]
          .map((i) => {
            const color = colors[i];
            const offset = i * segment;
            const segLen = segment + (i < 2 ? effectiveOverlap : 0);
            const length = Math.max(0, Math.min(segLen, progress - offset));

            return `
              <circle
                cx="45"
                cy="45"
                r="${r}"
                fill="none"
                stroke="${color}"
                stroke-width="12"
                stroke-linecap="round"
                stroke-dasharray="${length} ${c}"
                stroke-dashoffset="${-offset}"
                transform="translate(90 0) scale(-1 1) rotate(-90 45 45)"
              />
            `;
          })
          .join("");

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:0.35rem;border-radius:1rem;border:none;background:#69DFC7;padding:0.75rem;color:#1C5B4E;box-shadow:0 5px 0 #3DB8A0">
      <svg viewBox="0 0 90 90" style="width:${size};height:${size}" role="img" aria-label="${n} / ${TOTAL_SIGNS}">
        <circle cx="45" cy="45" r="${r}" stroke-width="12" fill="none" stroke="rgba(255,255,255,0.35)" />
        ${ringSegments}
        <circle cx="45" cy="45" r="24" fill="#69DFC7" />
        <text x="45" y="53" text-anchor="middle" fill="#FFFFFF" class="font-display" style="font-size:24px;font-weight:800">${n}</text>
      </svg>
      <span style="font-family:Nunito,sans-serif;font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#1C5B4E">
        ${tl ? `sa ${TOTAL_SIGNS} senyas` : `of ${TOTAL_SIGNS} signs`}
      </span>
    </div>
  `;
}

export function getQuestSummary() {
  const g = getGame();
  const todayKey = dayKey(new Date());
  const modes = dailyQuestModesFor(g, todayKey);
  const done = questDoneToday(g).filter((m) => modes.includes(m));
  const streakState = reconcileTodayStreak(g.streak, todayKey, done.length > 0);
  const streak = visibleStreak(streakState, todayKey);
  const next = modes.find((m) => !done.includes(m));
  return { modes, done, streak, streakState, next, count: Math.min(done.length, modes.length) };
}

export function renderQuestBar(count) {
  return `
    <div style="height:1.25rem;flex:1;overflow:hidden;border-radius:9999px;background:var(--mint-bar)" aria-hidden="true">
      <div style="height:100%;border-radius:9999px;background:var(--teal);width:${(count / DAILY_QUEST_GOAL) * 100}%;transition:width 0.4s ease"></div>
    </div>
  `;
}

export function renderStreakChip(n) {
  return `
    <span class="font-display" style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:2px solid var(--flame);background:var(--flame);padding:0.25rem 0.75rem;font-size:1rem;font-weight:700;color:var(--flame-foreground);box-shadow:var(--shadow-chunky-sm)">
      ${icons.flame("size-4")} ${esc(t("dayStreak", { n }))}
    </span>
  `;
}

export function renderQuestList() {
  const { modes, done, next } = getQuestSummary();
  return `
    <ul style="display:flex;flex-direction:column;gap:0.75rem">
      ${modes.map((m) => {
        const isDone = done.includes(m);
        return `
          <li style="display:flex;align-items:center;gap:0.75rem;border-radius:1rem;border:3px solid ${isDone ? "var(--forest)" : "var(--mint-bar)"};background:var(--surface);padding:0.75rem 1rem">
            <span style="display:flex;width:2.25rem;height:2.25rem;align-items:center;justify-content:center;border-radius:9999px;border:3px solid ${isDone ? "var(--forest)" : "var(--teal)"};background:${isDone ? "var(--forest)" : "transparent"};color:var(--surface)">
              ${isDone ? icons.check("size-4") : ""}
            </span>
            <span class="font-display" style="flex:1;font-size:1.2rem;font-weight:700;color:${isDone ? "var(--forest)" : "var(--teal-deep)"}">${esc(t(MODE_LABEL[m]))}</span>
            <span style="font-size:0.875rem;font-weight:600;color:var(--forest)">${isDone ? esc(t("completed")) : m === next ? esc(t("next")) : ""}</span>
          </li>
        `;
      }).join("")}
    </ul>
  `;
}

export function getSignOfDay() {
  const { learnedSigns } = getGame();
  const pool = learnedSigns.length > 0 ? ALL_SIGNS.filter((s) => learnedSigns.includes(s.id)) : LEVELS[0].signs;
  const day = Math.floor(Date.now() / 86_400_000);
  return pool[day % pool.length];
}

export function renderSignOfDayCard() {
  const sign = getSignOfDay();
  return `
    <button type="button" data-open-sotd class="card-cream" style="width:100%;text-align:left;cursor:pointer">
      <span class="font-display" style="display:flex;align-items:center;gap:0.5rem;font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--brown)">
        <span style="color:var(--orange);display:flex">${icons.sparkles("size-4")}</span> ${esc(t("signOfDay"))}
      </span>
      <span style="margin-top:0.75rem;display:flex;align-items:center;gap:1rem">
        <span style="display:flex;width:4rem;height:4rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:1rem;border:2px solid color-mix(in oklab,var(--brown) 20%,transparent);background:var(--surface);color:var(--brown)">
          ${icons.squarePlay("size-8")}
        </span>
        <span style="min-width:0">
          <span class="font-display" style="display:block;font-size:1.6rem;font-weight:800;line-height:1.1;color:var(--ink)">${esc(tx(sign.word))}</span>
          <span style="margin-top:0.25rem;display:inline-block;border-radius:9999px;background:color-mix(in oklab,var(--surface) 80%,transparent);border:1px solid var(--border);padding:0.125rem 0.625rem;font-size:0.75rem;font-weight:700;color:var(--ink-soft)">
            ${esc(t("tapToSee"))}
          </span>
        </span>
      </span>
    </button>
  `;
}

export function renderOptionButton({ index, state, label, disabled, attr }) {
  const i = index % 4;
  const chipCls = state === "idle" ? `chip-${i}` : "";
  const stateCls =
    state === "selected"
      ? `is-selected chip-${i}`
      : state === "correct"
        ? "is-correct animate-pop"
        : state === "wrong"
          ? "is-wrong animate-shake"
          : "";

  return `
    <button type="button" ${attr} ${disabled ? "disabled" : ""} aria-pressed="${state === "selected"}" class="option-btn ${stateCls}">
      <span class="${chipCls}" style="display:flex;width:2rem;height:2rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:0.375rem;font-size:1.05rem;color:var(--snow);background:${state === "idle" ? "" : "rgba(255,255,255,0.22)"}" aria-hidden="true">
        ${state === "correct" ? icons.check("size-4") : state === "wrong" ? icons.x("size-4") : index + 1}
      </span>
      <span style="min-width:0;flex:1">${esc(label)}</span>
    </button>
  `;
}

export function renderConfetti(count = 40) {
  const colors = ["var(--butter)", "var(--heart)", "var(--teal)", "var(--orange)", "var(--brand)", "var(--sky)"];
  return `
    <div style="pointer-events:none;position:absolute;inset:0;overflow:hidden" aria-hidden="true">
      ${Array.from({ length: count }, (_, i) => {
        const left = (i * 37) % 100;
        const delay = (i % 10) * 0.28;
        const dur = 2.4 + ((i * 7) % 10) / 6;
        const color = colors[i % colors.length];
        const size = 6 + ((i * 3) % 8);
        return `<span class="animate-confetti" style="position:absolute;top:0;left:${left}%;width:${size}px;height:${size * 1.6}px;border-radius:2px;background:${color};animation-delay:${delay}s;animation-duration:${dur}s;animation-fill-mode:backwards"></span>`;
      }).join("")}
    </div>
  `;
}
