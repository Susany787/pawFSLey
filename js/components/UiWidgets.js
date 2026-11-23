import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL, dayKey, visibleStreak } from "../core/rules.js";
import { getGame, questDoneToday } from "../core/store.js";
import { img } from "../data/assets.js";
import { ALL_SIGNS, DAILY_QUEST_MODES, LEVELS, TOTAL_SIGNS } from "../data/content.js";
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

export function renderBadgeMedal({ earned, emoji = "", maxW = "7rem" }) {
  return `
    <div style="position:relative;margin:0 auto;aspect-ratio:1.4;width:100%;max-width:${maxW}" aria-hidden="true">
      <svg viewBox="0 0 140 100" style="position:absolute;inset:0;width:100%;height:100%">
        <path
          d="M48 38 C20 20 6 30 4 44 C18 44 28 52 46 56 Z M92 38 C120 20 134 30 136 44 C122 44 112 52 94 56 Z"
          fill="${earned ? "var(--lavender)" : "var(--cloud)"}"
        />
        <path
          d="M70 4 C50 4 36 19 36 38 C36 60 70 96 70 96 C70 96 104 60 104 38 C104 19 90 4 70 4 Z"
          fill="${earned ? "var(--brand)" : "color-mix(in oklab, var(--muted-foreground) 40%, transparent)"}"
        />
      </svg>
      <div style="position:absolute;left:50%;top:14%;display:flex;width:38%;height:38%;transform:translateX(-50%);align-items:center;justify-content:center;color:var(--brand-foreground)">
        ${!earned ? icons.lock("size-5") : emoji ? `<span style="font-size:1.5rem;line-height:1">${emoji}</span>` : icons.star("size-5")}
      </div>
    </div>
  `;
}

export function renderSignsRing(compact = false) {
  const g = getGame();
  const tl = currentLang() === "tl";
  const n = g.learnedSigns.length;
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = n / TOTAL_SIGNS;
  const size = compact ? "4rem" : "6rem";

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:0.35rem;border-radius:1rem;border:2px solid color-mix(in oklab, var(--snow) 35%, transparent);background:var(--teal);padding:0.75rem;color:var(--teal-foreground);box-shadow:var(--shadow-chunky-sm)">
      <svg viewBox="0 0 90 90" style="width:${size};height:${size}" role="img" aria-label="${n} / ${TOTAL_SIGNS}">
        <circle cx="45" cy="45" r="${r}" stroke-width="12" fill="none" stroke="color-mix(in oklab, var(--surface) 65%, transparent)" />
        <circle cx="45" cy="45" r="${r}" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${c * pct} ${c}" transform="rotate(-90 45 45)" stroke="var(--butter)" style="transition:all 0.7s ease" />
        <circle cx="45" cy="45" r="24" fill="color-mix(in oklab, var(--surface) 95%, transparent)" />
        <text x="45" y="53" text-anchor="middle" fill="var(--ink)" class="font-display" style="font-size:24px;font-weight:800">${n}</text>
      </svg>
      <span style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em">
        ${tl ? `sa ${TOTAL_SIGNS} senyas` : `of ${TOTAL_SIGNS} signs`}
      </span>
    </div>
  `;
}

export function getQuestSummary() {
  const g = getGame();
  const done = questDoneToday(g).filter((m) => DAILY_QUEST_MODES.includes(m));
  const streak = visibleStreak(g.streak, dayKey(new Date()));
  const next = DAILY_QUEST_MODES.find((m) => !done.includes(m));
  return { done, streak, next, count: Math.min(done.length, DAILY_QUEST_GOAL) };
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
  const { done, next } = getQuestSummary();
  return `
    <ul style="display:flex;flex-direction:column;gap:0.75rem">
      ${DAILY_QUEST_MODES.map((m) => {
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
