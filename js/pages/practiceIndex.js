import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { MODE_LABEL, getQuestSummary, renderQuestBar, renderQuestList } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL, dayKey } from "../core/rules.js";
import { getGame } from "../core/store.js";
import { PRACTICE_MODES } from "../data/content.js";
import { currentLang, t } from "../data/i18n.js";

const MODE_STYLE = {
  "name-the-sign": { icon: "eye", tone: "var(--teal)", desc: "modeNameTheSignDesc" },
  "sign-selection": { icon: "squarePlay", tone: "var(--orange)", desc: "modeSignSelectionDesc" },
  "match-pairs": { icon: "puzzle", tone: "var(--heart)", desc: "modeMatchPairsDesc" },
  "build-conversation": { icon: "arrowUpDown", tone: "var(--sky)", desc: "modeBuildConversationDesc" },
};

const WEEK = { en: ["M", "T", "W", "TH", "F", "S", "S"], tl: ["L", "M", "M", "H", "B", "S", "L"] };

export function mountPracticeIndexPage(root) {
  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const { count, streak, next } = getQuestSummary();
    const unlocked = g.completedLevels.length > 0;

    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = dayKey(d);
      return {
        key,
        active: g.streak.activeDays.includes(key),
        future: d > today && key !== dayKey(today),
        isToday: key === dayKey(today),
      };
    });

    const bodyHtml = `
      ${!unlocked ? `<p class="font-display" role="status" style="margin-bottom:1.25rem;border-radius:1rem;background:var(--butter);padding:0.75rem 1.25rem;font-size:1.2rem;font-weight:700;color:var(--ink)">🔒 ${esc(t("needLevel1"))}</p>` : ""}

      <div class="practice-grid">
        <section class="card-mint" aria-labelledby="quest">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
              <h2 id="quest" class="font-display" style="display:flex;align-items:center;gap:0.5rem;font-size:1.75rem;font-weight:700;color:var(--forest)">
                <span style="color:var(--teal-deep);display:flex">${icons.target("size-7")}</span> ${esc(t("dailyQuest"))}
              </h2>
              <span class="font-display tabular-nums" style="border-radius:9999px;border:1px solid var(--border);background:var(--surface);padding:0.15rem 0.75rem;font-size:0.875rem;font-weight:800;color:var(--ink)">
                ${count} / ${DAILY_QUEST_GOAL}
              </span>
            </div>
            <div style="margin-top:1rem">${renderQuestList()}</div>
          </div>
          <div style="margin-top:1rem">
            <div style="display:flex;align-items:center;gap:0.75rem">${renderQuestBar(count)}</div>
            ${unlocked ? (
              next
                ? `<a href="${hrefFor(`/practice/${next}`)}" class="btn btn-brand btn-xl w-full" style="margin-top:1.25rem">${esc(t("continueBtn"))}: ${esc(t(MODE_LABEL[next]))}</a>`
                : `<p class="font-display" role="status" style="margin-top:1.25rem;border-radius:1rem;border:1px solid var(--border);background:var(--surface);padding:0.75rem 1.25rem;text-align:center;font-size:1.125rem;font-weight:700;color:var(--forest)">✓ ${esc(t("completed"))}</p>`
            ) : ""}
          </div>
        </section>

        <section class="card-cream" style="text-align:center;align-items:center" aria-labelledby="streak">
          <div style="display:flex;width:100%;align-items:center;justify-content:space-between">
            <h2 id="streak" class="font-display" style="font-size:1.25rem;font-weight:700;color:var(--brown)">${esc(t("myStreak"))}</h2>
            <span style="border-radius:9999px;background:color-mix(in oklab,var(--flame) 15%,transparent);padding:0.15rem 0.625rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--flame)">
              ${lang === "tl" ? "Lingguhan" : "Weekly"}
            </span>
          </div>
          <div style="margin:0.75rem 0;display:flex;flex-direction:column;align-items:center">
            <span style="display:flex;width:5rem;height:5rem;align-items:center;justify-content:center;border-radius:9999px;border:4px solid var(--surface);background:var(--flame);color:var(--flame-foreground);box-shadow:var(--shadow-chunky-sm)">
              ${icons.flame("size-9")}
            </span>
            <p class="font-display" style="margin-top:0.5rem;font-size:3.5rem;font-weight:800;line-height:1;color:var(--brown)">${streak}</p>
            <p class="font-display" style="font-size:1.125rem;font-weight:700;color:var(--flame)">${lang === "tl" ? "ARAW" : streak === 1 ? "DAY" : "DAYS"}</p>
          </div>
          <div style="width:100%;border-radius:1rem;border:1px solid var(--border);background:color-mix(in oklab,var(--surface) 85%,transparent);padding:0.75rem">
            <ol style="display:flex;justify-content:space-between;gap:0.375rem" aria-label="This week">
              ${week
                .map(
                  (d, i) => `
                <li style="display:flex;flex-direction:column;align-items:center;gap:0.25rem">
                  <span style="width:1.75rem;height:1.75rem;border-radius:9999px;border:2px ${d.future ? "dashed" : "solid"} ${d.active ? "var(--flame)" : "var(--border)"};background:${d.active ? "var(--flame)" : "var(--cream)"};${d.isToday ? "box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--orange)" : ""}" aria-label="${WEEK.en[i]}: ${d.active ? "played" : "not played"}"></span>
                  <span style="font-size:0.75rem;font-weight:700;color:var(--ink-soft)">${WEEK[lang][i]}</span>
                </li>
              `,
                )
                .join("")}
            </ol>
          </div>
          <p style="margin-top:0.75rem;font-size:0.75rem;font-weight:600;color:var(--ink-soft)">${esc(streak > 0 ? t("keepStreak") : t("noStreak"))}</p>
        </section>
      </div>

      <h2 class="font-display" style="margin-top:2rem;font-size:1.5rem;font-weight:700;color:var(--ink)">${lang === "tl" ? "Iba pang paraan!" : "More ways to practice!"}</h2>
      <div class="practice-modes-grid">
        ${PRACTICE_MODES.map((m) => {
          const st = MODE_STYLE[m];
          const inner = `
            <span style="display:flex;width:3rem;height:3rem;align-items:center;justify-content:center;border-radius:1rem;background:${st.tone};color:var(--snow);box-shadow:0 2px 6px rgba(0,0,0,0.12)">
              ${icons[st.icon]("size-6")}
            </span>
            <div>
              <span class="font-display" style="display:block;font-size:1.125rem;font-weight:700;color:var(--ink)">${esc(t(MODE_LABEL[m]))}</span>
              <span style="margin-top:0.15rem;display:block;font-size:0.75rem;font-weight:500;color:var(--ink-soft)">${esc(t(st.desc))}</span>
            </div>
          `;
          return unlocked
            ? `<a href="${hrefFor(`/practice/${m}`)}" class="card-surface" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;text-align:left">${inner}</a>`
            : `<div class="card-surface" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;opacity:0.55" aria-disabled="true">${inner}</div>`;
        }).join("")}
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/practice",
      title: esc(t("practiceTitle")),
      subtitle: t("practiceSub"),
      bodyHtml,
    });
    bindAppShell(root, paint);
  };
  paint();
}
