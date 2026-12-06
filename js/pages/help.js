import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { esc } from "../core/html.js";
import { sfx } from "../core/sound.js";
import { img } from "../data/assets.js";
import { currentLang, t } from "../data/i18n.js";

const TRAIL_STEPS = [
  {
    art: img.map.compass,
    en: ["Follow the Paw Trail", "Each stop in town has a comic story, new FSL signs to learn, a quick quiz, and a clue to the next place."],
    tl: ["Sundan ang Paw Trail", "Bawat lugar sa bayan ay may komiks, bagong senyas sa FSL, mabilis na quiz, at clue sa susunod na hintuan."],
  },
  {
    art: img.home.signVideoIcon,
    en: ["Watch & Slow Down", "Use Replay or Slow motion on any sign video to study every handshape at your own pace."],
    tl: ["Panoorin at Bagalan", "Gamitin ang Ulitin o Mabagal sa kahit anong video para masundan ang bawat galaw ng kamay."],
  },
  {
    art: img.practice.targetIcon,
    en: ["5 Hearts & Free Practice", "Wrong quiz or clue answers use 1 heart (1 heart refills every 3 minutes until full). Practice is always free and grows your daily streak."],
    tl: ["5 Puso at Libreng Practice", "Bawas 1 puso sa maling sagot sa quiz (1 puso ang bumabalik bawat 3 minuto hanggang mapuno). Laging libre ang Practice para sa streak mo."],
  },
  {
    art: img.helpBooksBadges,
    en: ["Unlock Books & Badges", "Finishing a level unlocks its sign book in your Library and earns Place Pins and Story Honors in Badges."],
    tl: ["Magbukas ng Libro at Badge", "Bawat natapos na antas ay nagbubukas ng aklat sa Library at nagbibigay ng Place Pins at Story Honors."],
  },
];

const KEY_INFO = {
  "1": { badge: "1 – 4", tone: "purple", en: "Pick answer choice 1, 2, 3, or 4 in a quiz", tl: "Pumili ng sagot 1, 2, 3, o 4 sa quiz" },
  "2": { badge: "1 – 4", tone: "purple", en: "Pick answer choice 1, 2, 3, or 4 in a quiz", tl: "Pumili ng sagot 1, 2, 3, o 4 sa quiz" },
  "3": { badge: "1 – 4", tone: "purple", en: "Pick answer choice 1, 2, 3, or 4 in a quiz", tl: "Pumili ng sagot 1, 2, 3, o 4 sa quiz" },
  "4": { badge: "1 – 4", tone: "purple", en: "Pick answer choice 1, 2, 3, or 4 in a quiz", tl: "Pumili ng sagot 1, 2, 3, o 4 sa quiz" },
  r: { badge: "R", tone: "coral", en: "Replay the sign video from the start", tl: "Ulitin ang video ng senyas mula sa simula" },
  s: { badge: "S", tone: "teal", en: "Toggle Slow motion for easier handshape viewing", tl: "I-toggle ang Mabagal para mas malinaw ang senyas" },
  enter: { badge: "Enter ↵", tone: "mint", en: "Check your answer or go to the next step", tl: "Suriin ang sagot o pumunta sa susunod" },
  " ": { badge: "Space", tone: "amber", en: "Play or pause the current sign video", tl: "I-play o i-pause ang video ng senyas" },
  arrowleft: { badge: "← →", tone: "sky", en: "Move to the previous or next sign in lessons", tl: "Lumipat sa nakaraan o susunod na senyas" },
  arrowright: { badge: "← →", tone: "sky", en: "Move to the previous or next sign in lessons", tl: "Lumipat sa nakaraan o susunod na senyas" },
};

const LEGEND_ITEMS = [
  { key: "1–4", tone: "purple", en: "Pick answer", tl: "Pumili ng sagot" },
  { key: "Space", tone: "amber", en: "Play / Pause", tl: "I-play / I-pause" },
  { key: "Enter", tone: "mint", en: "Check / Next", tl: "Suriin / Susunod" },
  { key: "R", tone: "coral", en: "Replay sign", tl: "Ulitin ang senyas" },
  { key: "← →", tone: "sky", en: "Prev / Next sign", tl: "Nakaraan / Susunod" },
  { key: "S", tone: "teal", en: "Slow motion", tl: "Mabagal" },
];

function renderKey(match, label, tone, extraCls = "") {
  return `<button type="button" class="help-kb-key help-kb-key--${tone} ${extraCls}" data-kb-key="${esc(match)}">${esc(label)}</button>`;
}

function renderBlanks(count) {
  return Array.from({ length: count }, () => `<span class="help-kb-blank" aria-hidden="true"></span>`).join("");
}

export function mountHelpPage(root, signal) {
  const pulseTimers = new Map();

  const updateReadout = (key) => {
    const info = KEY_INFO[key];
    if (!info) return;
    const lang = currentLang();
    const badgeEl = root.querySelector("[data-kb-badge]");
    const textEl = root.querySelector("[data-kb-text]");
    if (badgeEl) {
      badgeEl.textContent = info.badge;
      badgeEl.className = `help-kb-readout-badge help-kb-readout-badge--${info.tone}`;
    }
    if (textEl) textEl.textContent = info[lang] || info.en;
  };

  const pressKeycap = (btn) => {
    if (!btn) return;
    const key = btn.getAttribute("data-kb-key");
    btn.classList.add("is-pressed");
    updateReadout(key);
    sfx.tap();

    const prev = pulseTimers.get(btn);
    if (prev) window.clearTimeout(prev);
    const tid = window.setTimeout(() => {
      btn.classList.remove("is-pressed");
      pulseTimers.delete(btn);
    }, 200);
    pulseTimers.set(btn, tid);
  };

  const onKeyDown = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const key = e.key.toLowerCase();
    const btn = Array.from(root.querySelectorAll("[data-kb-key]")).find(
      (el) => el.getAttribute("data-kb-key") === key,
    );
    if (btn) {
      if (key === " ") e.preventDefault();
      pressKeycap(btn);
    }
  };

  const paint = () => {
    const lang = currentLang();
    const isTl = lang === "tl";

    const bodyHtml = `
      <div class="help-book-wrap">
        <div class="help-book-cover">
          <span class="help-book-ribbon" aria-hidden="true"></span>

          <div class="help-book-spread">
            <section class="help-book-page help-book-page--left" aria-labelledby="help-guide-heading">
              <header class="help-page-head">
                <div>
                  <p class="help-page-kicker">${isTl ? "GABAY NG EXPLORER" : "EXPLORER FIELD GUIDE"}</p>
                  <h2 id="help-guide-heading" class="help-page-title">
                    ${isTl ? "Paano Hanapin si Parsley" : "How the Adventure Works"}
                  </h2>
                </div>
              </header>

              <ol class="help-trail-list">
                ${TRAIL_STEPS.map(
                  (step) => `
                    <li class="help-trail-step">
                      <span class="help-trail-art" aria-hidden="true">
                        <img src="${esc(step.art)}" alt="" draggable="false" loading="lazy" decoding="async" />
                      </span>
                      <div class="help-trail-copy">
                        <h3 class="help-trail-title">${esc(step[lang][0])}</h3>
                        <p class="help-trail-desc">${esc(step[lang][1])}</p>
                      </div>
                    </li>
                  `,
                ).join("")}
              </ol>
            </section>

            <section class="help-book-page help-book-page--right" aria-labelledby="help-kb-heading">
              <header class="help-page-head">
                <div>
                  <p class="help-page-kicker">${isTl ? "SUBUKAN SA KEYBOARD" : "TRY IT OUT"}</p>
                  <h2 id="help-kb-heading" class="help-page-title">
                    ${isTl ? "Mga Kontrol sa Keyboard" : "Keyboard Controls"}
                  </h2>
                </div>
              </header>

              <div class="help-kb-board" role="group" aria-label="Interactive keyboard shortcuts">
                <div class="help-kb-row">
                  ${renderKey("1", "1", "purple")}
                  ${renderKey("2", "2", "purple")}
                  ${renderKey("3", "3", "purple")}
                  ${renderKey("4", "4", "purple")}
                  ${renderBlanks(4)}
                </div>
                <div class="help-kb-row">
                  ${renderBlanks(1)}
                  ${renderKey("r", "R", "coral")}
                  ${renderKey("s", "S", "teal")}
                  ${renderBlanks(2)}
                  ${renderKey("enter", "Enter ↵", "mint", "help-kb-key--enter")}
                </div>
                <div class="help-kb-row">
                  ${renderBlanks(1)}
                  ${renderKey(" ", "Space", "amber", "help-kb-key--space")}
                  ${renderKey("arrowleft", "←", "sky")}
                  ${renderKey("arrowright", "→", "sky")}
                </div>
              </div>

              <div class="help-kb-readout" aria-live="polite">
                <span class="help-kb-readout-badge" data-kb-badge>${isTl ? "TIP" : "TRY A KEY"}</span>
                <p class="help-kb-readout-text" data-kb-text>
                  ${isTl ? "Pindutin ang makulay na key sa itaas o sa keyboard mo!" : "Tap any colored keycap above or press it on your keyboard!"}
                </p>
              </div>

              <ul class="help-kb-legend">
                ${LEGEND_ITEMS.map(
                  (item) => `
                    <li class="help-kb-legend-item">
                      <span class="help-kb-dot help-kb-dot--${item.tone}" aria-hidden="true"></span>
                      <span class="help-kb-legend-key">${esc(item.key)}</span>
                      <span>${esc(item[lang] || item.en)}</span>
                    </li>
                  `,
                ).join("")}
              </ul>
            </section>
          </div>
        </div>
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/help",
      title: esc(t("helpTitle")),
      subtitle: isTl
        ? "Mabilis na gabay sa laro at mga shortcut sa keyboard."
        : "A quick guide to the adventure and keyboard controls.",
      bodyHtml,
    });
    bindAppShell(root, paint);

    root.querySelectorAll("[data-kb-key]").forEach((btn) => {
      btn.addEventListener("click", () => pressKeycap(btn));
      btn.addEventListener("mouseenter", () => updateReadout(btn.getAttribute("data-kb-key")));
    });
  };

  paint();
  window.addEventListener("keydown", onKeyDown, signal ? { signal } : undefined);

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    pulseTimers.forEach((tid) => window.clearTimeout(tid));
    pulseTimers.clear();
  };
}
