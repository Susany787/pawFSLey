import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor, navigate } from "../core/router.js";
import { actions, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { neighborName } from "../data/content.js";
import { currentLang, t } from "../data/i18n.js";

function readDraftAuth() {
  try {
    const raw = window.sessionStorage.getItem("pawfsley:draftAuth");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const cloudShape = (style, cls) => `
  <svg viewBox="0 0 260 150" style="position:absolute;${style}" class="${cls}" aria-hidden="true">
    <path d="M44 128 C18 128 4 110 8 88 C12 70 28 60 44 62 C52 34 80 18 112 24 C132 10 168 12 186 36 C214 34 242 54 246 82 C254 106 236 128 210 128 Z" fill="currentColor" />
  </svg>
`;

const prologueImage = (gender, page) => `./assets/comics/prologue/${gender}/p${page}.png`;

const PROLOGUE_SHOTS = [
  { page: 1, src: img.prologueP1, aspect: "637 / 503", panelLabel: "Panel 1", cx: 35, cy: 27, zoom: 1.56 },
  { page: 1, src: img.prologueP1, aspect: "637 / 503", panelLabel: "Panel 2", cx: 81, cy: 27, zoom: 2.15 },
  { page: 1, src: img.prologueP1, aspect: "637 / 503", panelLabel: "Panel 3", cx: 20, cy: 73, zoom: 2.15 },
  { page: 1, src: img.prologueP1, aspect: "637 / 503", panelLabel: "Panel 4", cx: 65, cy: 73, zoom: 1.58 },
  { page: 2, src: img.prologueP2, aspect: "638 / 511", panelLabel: "Panel 5", cx: 21, cy: 27, zoom: 2.15 },
  { page: 2, src: img.prologueP2, aspect: "638 / 511", panelLabel: "Panel 6", cx: 66, cy: 27, zoom: 1.66 },
  { page: 2, src: img.prologueP2, aspect: "638 / 511", panelLabel: "Panel 7", cx: 29, cy: 73, zoom: 1.88 },
  { page: 2, src: img.prologueP2, aspect: "638 / 511", panelLabel: "Panel 8", cx: 74, cy: 73, zoom: 2.05 },
  { page: 3, src: img.prologueP3, aspect: "640 / 492", panelLabel: "Panel 9", cx: 52, cy: 36, zoom: 1.18 },
];

function cameraTransform(cx, cy, zoom, wideView) {
  if (wideView || zoom <= 1) return "translate(0%, 0%) scale(1)";
  const limit = (zoom - 1) * 50;
  const tx = Math.max(-limit, Math.min(limit, (50 - cx) * zoom));
  const ty = Math.max(-limit, Math.min(limit, (50 - cy) * zoom));
  return `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${zoom})`;
}

const STARTER_NAMES = ["Pip", "Mochi", "Bituin", "Sunny"];

export function mountSetupPage(root, signal) {
  let step = 0;
  let gender = null;
  let shotIdx = 0;
  let furthestVisited = 0;
  let wideView = false;
  let nickname = "";
  let cloudPhase = "idle";
  let timerId = 0;

  const triggerCloudTransition = () => {
    window.clearTimeout(timerId);
    cloudPhase = "in";
    paintCloud();
    timerId = window.setTimeout(() => {
      if (signal.aborted) return;
      cloudPhase = "hold";
      paintCloud();
      timerId = window.setTimeout(() => {
        if (signal.aborted) return;
        shotIdx = 0;
        furthestVisited = 0;
        wideView = true;
        step = 2;
        cloudPhase = "out";
        paint();
        timerId = window.setTimeout(() => {
          if (signal.aborted) return;
          cloudPhase = "idle";
          wideView = false;
          const comicImg = root.querySelector("[data-comic-img]");
          const shot = PROLOGUE_SHOTS[shotIdx];
          if (comicImg && shot) {
            comicImg.style.transform = cameraTransform(shot.cx, shot.cy, shot.zoom, false);
          }
          paintCloud();
        }, 780);
      }, 1200);
    }, 760);
  };

  const paintCloud = () => {
    const slot = root.querySelector("[data-cloud-slot]");
    if (!slot) return;
    if (cloudPhase === "idle") {
      slot.innerHTML = "";
      return;
    }
    const tl = currentLang() === "tl";
    slot.innerHTML = `
      <div class="cloud-overlay" role="status" aria-live="polite">
        <div class="cloud-half left ${cloudPhase === "in" ? "cloud-in-left" : cloudPhase === "out" ? "cloud-out-left" : ""}">
          ${cloudShape("left:-2.5rem;top:6%;width:85%;color:var(--snow)", "")}
          ${cloudShape("left:10%;top:28%;width:95%;color:var(--lavender-soft)", "")}
          ${cloudShape("left:-1.5rem;bottom:8%;width:90%;color:var(--snow)", "")}
        </div>
        <div class="cloud-half right ${cloudPhase === "in" ? "cloud-in-right" : cloudPhase === "out" ? "cloud-out-right" : ""}">
          ${cloudShape("right:-2.5rem;top:10%;width:85%;color:var(--snow)", "")}
          ${cloudShape("right:10%;top:30%;width:95%;color:var(--cream)", "")}
          ${cloudShape("right:-1.5rem;bottom:6%;width:90%;color:var(--snow)", "")}
        </div>
        <div class="cloud-card" style="transform:scale(${cloudPhase === "hold" ? 1 : 0.9});opacity:${cloudPhase === "hold" ? 1 : 0}">
          <img src="${img.logo}" alt="" class="animate-bob" style="width:5rem;height:5rem;border-radius:9999px;background:var(--butter);padding:0.5rem" />
          <p class="font-display" style="font-size:1.5rem;font-weight:800;color:var(--ink)">${tl ? "Naglo-load..." : "Loading..."}</p>
          <p style="font-size:0.875rem;font-weight:600;color:var(--ink-soft)">${esc(t("cloudLoading"))}</p>
          <div style="display:flex;gap:0.5rem">
            <span style="width:0.625rem;height:0.625rem;border-radius:9999px;background:var(--brand);animation:bounceDot 1s infinite 0ms"></span>
            <span style="width:0.625rem;height:0.625rem;border-radius:9999px;background:var(--heart);animation:bounceDot 1s infinite 150ms"></span>
            <span style="width:0.625rem;height:0.625rem;border-radius:9999px;background:var(--teal);animation:bounceDot 1s infinite 300ms"></span>
          </div>
        </div>
      </div>
    `;
  };

  const commitProfileAndGo = (dest) => {
    const clean = nickname.trim().slice(0, 16);
    if (!gender || !clean) return;
    const draft = readDraftAuth();
    if (getGame().profile) actions.resetAll();
    actions.setProfile({
      mode: "together",
      gender,
      nickname: clean,
      email: draft.email,
      authMethod: draft.authMethod,
    });
    navigate(dest);
  };

  const paint = () => {
    if (step === 2) {
      furthestVisited = Math.max(furthestVisited, shotIdx);
    }

    const tl = currentLang() === "tl";
    const clean = nickname.trim().slice(0, 16);
    const chosenGender = gender ?? "girl";
    const neighbor = neighborName(chosenGender);
    const neighborAvatar = chosenGender === "girl" ? img.kuyaLeo : img.ateMina;
    const shot = PROLOGUE_SHOTS[shotIdx];

    root.innerHTML = `
      <main class="setup-main paw-pattern">
        <div class="setup-topbar">
          ${step === 0 ? `
            <a href="${hrefFor("/")}" style="display:flex;width:2.75rem;height:2.75rem;align-items:center;justify-content:center;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);color:var(--ink);box-shadow:var(--shadow-chunky-sm)" aria-label="${esc(t("back"))}">
              ${icons.arrowLeft("size-5")}
            </a>
          ` : `
            <button type="button" data-setup-back style="display:flex;width:2.75rem;height:2.75rem;align-items:center;justify-content:center;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);color:var(--ink);box-shadow:var(--shadow-chunky-sm);cursor:pointer" aria-label="${esc(t("back"))}">
              ${icons.arrowLeft("size-5")}
            </button>
          `}

          <img src="${img.logo}" alt="PawFSLey" style="width:3.25rem;height:3.25rem;border-radius:9999px;border:2px solid var(--snow);background:var(--butter);padding:0.25rem;box-shadow:var(--shadow-chunky-sm)" />

          <div style="display:flex;align-items:center;gap:0.375rem" aria-label="Step ${step + 1} of 5">
            ${[0, 1, 2, 3, 4]
              .map(
                (i) =>
                  `<span style="height:0.625rem;border-radius:9999px;transition:all 0.2s ease;width:${i === step ? "2rem" : i < step ? "0.75rem" : "0.625rem"};background:${i === step ? "var(--brand)" : i < step ? "var(--teal)" : "var(--cloud)"}"></span>`,
              )
              .join("")}
          </div>
        </div>

        <section class="setup-stage animate-pop">
          ${step === 0 ? `
            <div class="card-hero" style="margin:0 auto;width:100%;max-width:36rem;padding:2rem;text-align:center">
              <div style="margin:0 auto;width:6rem;height:6rem;overflow:hidden;border-radius:9999px;border:4px solid var(--snow);background:var(--cream);box-shadow:var(--shadow-chunky-sm)">
                <img src="${img.parsleyWave}" alt="Parsley smiling" style="width:100%;height:100%;object-fit:cover" />
              </div>
              <span style="margin:1rem auto 0;display:inline-flex;align-items:center;gap:0.375rem;border-radius:9999px;background:var(--surface);padding:0.25rem 0.875rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--brown)">
                ${icons.users("size-3")} ${esc(t("reminderTag"))}
              </span>
              <h1 class="font-display" style="margin-top:0.75rem;font-size:2rem;font-weight:800;line-height:1.15;color:var(--ink)">${esc(t("reminderTitle"))}</h1>
              <p style="margin-top:0.75rem;font-size:1rem;font-weight:500;line-height:1.6;color:var(--ink)">${esc(t("reminderBody"))}</p>
              <p style="margin-top:1rem;border-top:1px solid color-mix(in oklab,var(--brown) 20%,transparent);padding-top:1rem;font-size:0.875rem;font-weight:600;color:var(--brown)">${esc(t("reminderRespect"))}</p>
              <button type="button" data-step0-next class="btn btn-brand btn-xl w-full" style="margin-top:1.5rem" autofocus>
                ${esc(t("continue"))} ${icons.arrowRight("size-5")}
              </button>
            </div>
          ` : ""}

          ${step === 1 ? `
            <div style="margin:0 auto;width:100%;max-width:42rem;text-align:center">
              <span style="display:inline-flex;align-items:center;gap:0.375rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.875rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                <span style="color:var(--brand);display:flex">${icons.sparkles("size-3")}</span> ${tl ? "Hakbang 2" : "Step 2"}
              </span>
              <h1 class="font-display" style="margin-top:0.5rem;font-size:2.5rem;font-weight:800;color:var(--ink)">${esc(t("selectGender"))}</h1>
              <p style="margin-top:0.35rem;font-size:0.95rem;font-weight:500;color:var(--ink-soft)">
                ${tl ? "Itatakda nito ang iyong karakter at ang iyong bagong kaibigang kapitbahay (Leo o Mia)." : "Sets your explorer character and your neighbor friend (Leo or Mia)."}
              </p>
              <div style="margin-top:1.75rem;display:grid;gap:1.25rem" class="gender-grid">
                ${[
                  { gd: "girl", guide: "Leo", border: "var(--heart)" },
                  { gd: "boy", guide: "Mia", border: "var(--sky)" },
                ]
                  .map(
                    ({ gd, guide, border }) => `
                  <button type="button" data-pick-gender="${gd}" aria-pressed="${gender === gd}" style="display:flex;flex-direction:column;align-items:center;gap:0.5rem;border-radius:1.5rem;border:4px solid ${border};background:var(--surface);padding:1.5rem;box-shadow:var(--shadow-chunky);cursor:pointer">
                    ${renderPlayerAvatar(gd, "width:9.5rem;height:9.5rem")}
                    <span class="font-display" style="margin-top:0.25rem;font-size:1.75rem;font-weight:800;color:var(--ink)">${esc(t(gd))}</span>
                    <span style="border-radius:9999px;background:var(--lavender-soft);padding:0.15rem 0.75rem;font-size:0.75rem;font-weight:700;color:var(--ink-soft)">
                      ${tl ? `Kaibigan: ${guide}` : `Friend: ${guide}`}
                    </span>
                  </button>
                `,
                  )
                  .join("")}
              </div>
              <style>@media(min-width:640px){.gender-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
            </div>
          ` : ""}

          ${step === 2 ? `
            <div style="margin:0 auto;width:100%;max-width:48rem;display:flex;flex-direction:column;gap:0.75rem">
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem">
                <div style="display:flex;align-items:center;gap:0.5rem">
                  <span style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                    <span style="color:var(--brand);display:flex">${icons.bookOpen("size-3")}</span> ${tl ? "Prologo Komiks" : "Prologue Comic"}
                  </span>
                  <span class="font-display" style="border-radius:9999px;background:var(--butter);padding:0.15rem 0.65rem;font-size:0.75rem;font-weight:800;color:var(--ink)">
                    ${shot.panelLabel} · ${shotIdx + 1} / ${PROLOGUE_SHOTS.length}
                  </span>
                </div>
                <button type="button" data-toggle-wide style="display:inline-flex;align-items:center;gap:0.25rem;border-radius:9999px;border:1px solid ${wideView ? "var(--brand)" : "var(--lavender)"};background:${wideView ? "var(--brand)" : "var(--surface)"};color:${wideView ? "var(--brand-foreground)" : "var(--ink)"};padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:700;cursor:pointer">
                  ${icons.maximize("size-3")} ${wideView ? (tl ? "I-zoom ang Kahon" : "Focus Panel") : tl ? "Buong Pahina" : "Full Page"}
                </button>
              </div>

              <div class="comic-viewport" style="aspect-ratio:${shot.aspect}">
                <img data-comic-img src="${esc(prologueImage(chosenGender, shot.page))}" alt="Prologue comic ${shot.panelLabel}" draggable="false" style="transform:${cameraTransform(shot.cx, shot.cy, shot.zoom, wideView)}" />
              </div>

              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;padding-top:0.25rem">
                <div style="display:flex;align-items:center;gap:0.375rem" aria-label="Comic panel progress">
                  ${PROLOGUE_SHOTS.map(
                    (p, idx) =>
                      `<button type="button" data-jump-shot="${idx}"
                        aria-label="Jump to ${p.panelLabel}"
                        ${idx > furthestVisited ? "disabled" : ""}
                        style="height:0.625rem;border:0;border-radius:9999px;cursor:${idx > furthestVisited ? "not-allowed" : "pointer"};width:${idx === shotIdx ? "1.75rem" : "0.625rem"};background:${idx === shotIdx ? "var(--brand)" : idx <= furthestVisited ? "var(--teal)" : "var(--cloud)"}"></button>`,
                  ).join("")}
                </div>
                <button type="button" data-next-shot class="btn btn-brand btn-xl" style="min-width:14rem" autofocus>
                  ${shotIdx === PROLOGUE_SHOTS.length - 1 ? (tl ? `Sagutin si ${neighbor}!` : `Answer ${neighbor}!`) : tl ? "Susunod na Kahon" : "Next Panel"}
                  ${icons.arrowRight("size-5")}
                </button>
              </div>
            </div>
          ` : ""}

          ${step === 3 ? `
            <div style="margin:0 auto;width:100%;max-width:42rem">
              <form data-nick-form style="border-radius:1.5rem;border:4px solid color-mix(in oklab,var(--ink) 85%,transparent);background:var(--cream);padding:1.75rem;box-shadow:var(--shadow-chunky)">
                <div style="display:flex;align-items:center;gap:0.875rem;border-radius:1rem;border:2px solid var(--border);background:var(--surface);padding:0.875rem">
                  <img src="${neighborAvatar}" alt="${esc(neighbor)}" style="width:4rem;height:4rem;flex-shrink:0;border-radius:9999px;border:2px solid var(--border);background:var(--butter);padding:0.15rem" />
                  <div style="text-align:left">
                    <span style="font-size:0.7rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--brand)">${esc(neighbor)}</span>
                    <p class="font-display" style="font-size:1.2rem;font-weight:700;line-height:1.3;color:var(--ink)">“Hindi pa pala kita natatanong, ano’ng pangalan mo?”</p>
                  </div>
                </div>

                <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;align-items:center;gap:1.25rem">
                  <div style="display:flex;flex-direction:column;align-items:center;margin:0 auto">
                    <div style="display:flex;width:7rem;height:7rem;align-items:center;justify-content:center;border-radius:9999px;border:4px solid var(--snow);background:var(--butter);padding:0.375rem;box-shadow:var(--shadow-chunky-sm)">
                      ${renderPlayerAvatar(chosenGender, "width:100%;height:100%")}
                    </div>
                    <span style="margin-top:0.5rem;border-radius:9999px;background:var(--surface);padding:0.15rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t(chosenGender))}</span>
                  </div>

                  <div style="flex:1;min-width:15rem;border-radius:1.5rem;border:3px solid color-mix(in oklab,var(--ink) 80%,transparent);background:var(--surface);padding:1.25rem;text-align:left;box-shadow:var(--shadow-chunky-sm)">
                    <label for="nickname" class="font-display" style="display:block;font-size:0.875rem;font-weight:800;text-transform:uppercase;color:var(--brown)">
                      ${tl ? "Ang Iyong Sagot sa Komiks" : "Your Comic Reply"}
                    </label>
                    <div style="margin-top:0.5rem;display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem">
                      <span class="font-display" style="font-size:1.75rem;font-weight:800;color:var(--ink)">“Ako si</span>
                      <input id="nickname" value="${esc(nickname)}" maxlength="16" autocomplete="off" autofocus placeholder="${esc(t("nicknamePlaceholder"))}" class="font-display" style="min-width:10rem;flex:1;border-radius:0.75rem;border:2px solid color-mix(in oklab,var(--brand) 60%,transparent);background:color-mix(in oklab,var(--lavender-soft) 60%,transparent);padding:0.5rem 0.875rem;font-size:1.6rem;font-weight:800;color:var(--ink);outline:none" />
                      <span class="font-display" style="font-size:1.75rem;font-weight:800;color:var(--ink)">!”</span>
                    </div>
                    <div style="margin-top:0.75rem;display:flex;flex-wrap:wrap;align-items:center;gap:0.375rem">
                      <span style="font-size:0.75rem;font-weight:600;color:var(--ink-soft)">${tl ? "Halimbawa:" : "Ideas:"}</span>
                      ${STARTER_NAMES.map(
                        (idea) =>
                          `<button type="button" data-nick-chip="${idea}" style="border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.15rem 0.65rem;font-size:0.75rem;font-weight:700;color:var(--ink);cursor:pointer">${idea}</button>`,
                      ).join("")}
                    </div>
                    <p style="margin-top:0.65rem;font-size:0.75rem;font-weight:500;color:var(--ink-soft)">${esc(t("nicknameHelp"))}</p>
                  </div>
                </div>

                <button type="submit" data-nick-submit class="btn btn-brand btn-xl w-full" style="margin-top:1.5rem" ${!clean ? "disabled" : ""}>
                  <span data-nick-btn-text>${tl ? `Sabihin: “Ako si ${esc(clean || "...")}!”` : `Reply: “Ako si ${esc(clean || "...")}!”`}</span> ${icons.arrowRight("size-5")}
                </button>
              </form>
            </div>
          ` : ""}

          ${step === 4 ? `
            <div style="margin:0 auto;width:100%;max-width:48rem;display:flex;flex-direction:column;gap:1rem">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <span style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                  <span style="color:var(--brand);display:flex">${icons.paw("size-3")}</span> ${tl ? "Prologo Komiks · Pagtatapos" : "Prologue Comic · Finale"}
                </span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--ink-soft)">Panel 10</span>
              </div>

              <div class="comic-viewport" style="aspect-ratio:615 / 425">
                <img src="${esc(prologueImage(chosenGender, 4))}" alt="Comic scene with ${esc(clean)} and ${esc(neighbor)}" draggable="false" />
                <div class="comic-overlay animate-pop" style="left:18.8%;top:6%;width:22.5%;height:21%;padding:0.25rem">
                  <p class="font-display" style="font-size:clamp(10px,1.9vw,18px);font-weight:800;line-height:1.15;color:#1F1A36">Ako si ${esc(clean)}!</p>
                </div>
                <div class="comic-overlay animate-pop" style="left:50%;top:21%;width:24.5%;height:21.5%;padding:0.35rem">
                  <p style="font-size:clamp(8px,1.38vw,13px);font-weight:700;line-height:1.3;color:#1F1A36">
                    Masaya akong makilala ka, ${esc(clean)}! Ako naman si ${esc(neighbor)}. Tara na!
                  </p>
                </div>
                <div class="comic-overlay" style="left:62%;top:78%;width:32.4%;height:9.4%;padding:0 0.5rem">
                  <p style="font-size:clamp(7.5px,1.2vw,11.5px);font-weight:800;line-height:1.2;color:#1F1A36">
                    Sa wakas, makikilala mo na ang pamilya ni ${esc(neighbor)}!
                  </p>
                </div>
              </div>

              <div class="card-surface" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem">
                <div style="text-align:left">
                  <p class="font-display" style="font-size:1.125rem;font-weight:800;color:var(--ink)">
                    ${tl ? `Handa na ang paglalakbay, ${esc(clean)}!` : `Your adventure starts now, ${esc(clean)}!`}
                  </p>
                  <p style="font-size:0.75rem;font-weight:500;color:var(--ink-soft)">
                    ${tl ? "Pumunta sa Homepage upang makita ang mapa, mga badge, at Antas 1." : "Go to your Homepage to explore the trail, badges, and Level 1."}
                  </p>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
                  <button type="button" data-go-level1 class="btn btn-soft btn-lg">${tl ? "Diretso sa Antas 1" : "Jump to Level 1"}</button>
                  <button type="button" data-go-home class="btn btn-brand btn-xl" autofocus>${icons.home("size-5")} ${esc(t("goToHome"))}</button>
                </div>
              </div>
            </div>
          ` : ""}
        </section>
        <div data-cloud-slot></div>
      </main>
    `;

    paintCloud();

    root.querySelector("[data-setup-back]")?.addEventListener("click", () => {
      if (step === 1) step = 0;
      else if (step === 2) {
        if (shotIdx > 0) {
          wideView = false;
          shotIdx -= 1;
        } else step = 1;
      } else if (step === 3) {
        shotIdx = PROLOGUE_SHOTS.length - 1;
        wideView = false;
        step = 2;
      } else if (step === 4) {
        step = 3;
      }
      paint();
    });
    root.querySelector("[data-step0-next]")?.addEventListener("click", () => {
      step = 1;
      paint();
    });
    root.querySelectorAll("[data-pick-gender]").forEach((btn) => {
      btn.addEventListener("click", () => {
        gender = btn.getAttribute("data-pick-gender");
        triggerCloudTransition();
      });
    });
    root.querySelector("[data-toggle-wide]")?.addEventListener("click", () => {
      wideView = !wideView;
      paint();
    });
    root.querySelectorAll("[data-jump-shot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-jump-shot"));

        if (!Number.isInteger(target) || target < 0 || target >= PROLOGUE_SHOTS.length) return;
        if (target > furthestVisited) return;

        wideView = false;
        shotIdx = target;
        paint();
      });
    });
    root.querySelector("[data-next-shot]")?.addEventListener("click", () => {
      wideView = false;
      if (shotIdx < PROLOGUE_SHOTS.length - 1) shotIdx += 1;
      else step = 3;
      paint();
    });

    const nickInput = root.querySelector("#nickname");
    nickInput?.addEventListener("input", (e) => {
      nickname = e.target.value;
      const curClean = nickname.trim().slice(0, 16);
      const submitBtn = root.querySelector("[data-nick-submit]");
      const submitText = root.querySelector("[data-nick-btn-text]");
      if (submitBtn) submitBtn.disabled = !curClean;
      if (submitText) {
        submitText.textContent = tl ? `Sabihin: “Ako si ${curClean || "..."}!”` : `Reply: “Ako si ${curClean || "..."}!”`;
      }
    });
    root.querySelectorAll("[data-nick-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        nickname = btn.getAttribute("data-nick-chip") || "";
        paint();
      });
    });
    root.querySelector("[data-nick-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (nickname.trim().slice(0, 16)) {
        step = 4;
        paint();
      }
    });
    root.querySelector("[data-go-level1]")?.addEventListener("click", () => commitProfileAndGo("/level/1"));
    root.querySelector("[data-go-home]")?.addEventListener("click", () => commitProfileAndGo("/home"));
  };

  paint();

  window.addEventListener(
    "keydown",
    (e) => {
      if (step !== 2 || cloudPhase !== "idle") return;
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        wideView = false;
        if (shotIdx < PROLOGUE_SHOTS.length - 1) shotIdx += 1;
        else step = 3;
        paint();
      } else if (e.key === "ArrowLeft" && shotIdx > 0) {
        e.preventDefault();
        wideView = false;
        shotIdx -= 1;
        paint();
      }
    },
    { signal },
  );

  signal.addEventListener("abort", () => window.clearTimeout(timerId));
}
