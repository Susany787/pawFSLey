import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { bindHttpStatusLab, renderHttpStatusLab } from "../components/HttpStatusLab.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { currentLang, t } from "../data/i18n.js";

const ITEMS = [
  {
    icon: "map",
    en: ["Follow the trail", "Each level is a place in town: watch the story, learn 5 signs, pass the quiz, then find the clue to the next place."],
    tl: ["Sundan ang bakas", "Bawat antas ay isang lugar: panoorin ang kuwento, alamin ang 5 senyas, pumasa sa quiz, at hanapin ang clue sa susunod na lugar."],
  },
  {
    icon: "heart",
    en: ["Hearts", "You have 5 hearts. A wrong answer in a quiz or clue costs 1. Run out and they refill after 3 minutes."],
    tl: ["Puso", "May 5 puso ka. Bawas 1 sa bawat maling sagot sa quiz o clue. Kapag naubos, babalik ito pagkalipas ng 3 minuto."],
  },
  {
    icon: "video",
    en: ["Watch the signs", "Use Replay and Slow to watch a sign again, as many times as you like."],
    tl: ["Panoorin ang senyas", "Gamitin ang Ulitin at Mabagal para panoorin ulit ang senyas kahit ilang beses."],
  },
  {
    icon: "target",
    en: ["Practice & Daily Quest", "Practice never costs hearts. Finish 3 activities a day for your Daily Quest and keep your streak going."],
    tl: ["Pagsasanay at Quest", "Walang bawas na puso sa pagsasanay. Tapusin ang 3 gawain bawat araw para sa Quest at streak mo."],
  },
  {
    icon: "bookOpen",
    en: ["Library", "Every level you finish adds a book of signs you can review any time."],
    tl: ["Aklatan", "Bawat antas na matapos mo ay may aklat ng senyas na mababalikan mo anumang oras."],
  },
];

const KEYS = [
  ["1 – 4", { en: "Pick an answer", tl: "Pumili ng sagot" }],
  ["Enter", { en: "Check / Next", tl: "Suriin / Susunod" }],
  ["R", { en: "Replay the sign", tl: "Ulitin ang senyas" }],
  ["S", { en: "Slow motion", tl: "Mabagal" }],
  ["Space", { en: "Play / Pause", tl: "I-play / I-pause" }],
  ["← →", { en: "Previous / next sign in lessons", tl: "Nakaraan / susunod na senyas" }],
];

export function mountHelpPage(root) {
  const labState = { loadingCode: null, result: null, fetchError: null };

  const paint = () => {
    const lang = currentLang();
    const bodyHtml = `
      <div class="help-grid">
        ${ITEMS.map(
          (it) => `
          <section class="card-surface" style="display:flex;gap:1rem">
            <span style="display:flex;width:3rem;height:3rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:1rem;border:1px solid var(--border);background:var(--butter);color:var(--ink)">
              ${icons[it.icon]("size-6")}
            </span>
            <div>
              <h2 class="font-display" style="font-size:1.35rem;font-weight:700;color:var(--ink)">${esc(it[lang][0])}</h2>
              <p style="margin-top:0.25rem;font-size:0.95rem;line-height:1.55;color:var(--ink-soft)">${esc(it[lang][1])}</p>
            </div>
          </section>
        `,
        ).join("")}

        <section class="card-lavender help-col-span-2">
          <h2 class="font-display" style="display:flex;align-items:center;gap:0.5rem;font-size:1.5rem;font-weight:700;color:var(--ink)">
            ${icons.keyboard("size-6")} ${lang === "tl" ? "Mga shortcut sa keyboard" : "Keyboard shortcuts"}
          </h2>
          <dl style="margin-top:0.75rem;display:grid;gap:0.5rem;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr))">
            ${KEYS.map(
              ([k, d]) => `
              <div style="display:flex;align-items:center;gap:0.75rem">
                <dt><kbd class="font-display" style="border-radius:0.5rem;border:2px solid var(--lavender);border-bottom-width:4px;background:var(--surface);padding:0.25rem 0.625rem;font-weight:700;color:var(--ink)">${esc(k)}</kbd></dt>
                <dd style="color:var(--ink)">${esc(d[lang])}</dd>
              </div>
            `,
            ).join("")}
          </dl>
        </section>

        ${renderHttpStatusLab(labState)}
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/help",
      title: esc(t("helpTitle")),
      bodyHtml,
    });
    bindAppShell(root, paint);
    bindHttpStatusLab(root, labState, paint);
  };

  paint();
}
