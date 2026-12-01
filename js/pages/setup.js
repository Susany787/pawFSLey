import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor, navigate } from "../core/router.js";
import { sfx } from "../core/sound.js";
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

const STARTER_NAMES = ["Pip", "Mochi", "Bituin", "Sunny"];

function cameraTransform(cx, cy, zoom, wideView) {
  if (wideView || zoom <= 1) return "translate(0%, 0%) scale(1)";
  const limit = (zoom - 1) * 50;
  const tx = Math.max(-limit, Math.min(limit, (50 - cx) * zoom));
  const ty = Math.max(-limit, Math.min(limit, (50 - cy) * zoom));
  return `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${zoom})`;
}

function renderOnboardingStepper(step, shotIdx) {
  const tl = currentLang() === "tl";
  const items = [
    { key: "reminder", label: tl ? "Paalala" : "Reminder", ico: `<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>` },
    { key: "explorer", label: tl ? "Explorer" : "Explorer", ico: `<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>` },
    { key: "story", label: t("story"), ico: icons.bookOpen("size-4"), sub: step === 2 ? `${shotIdx + 1}/${PROLOGUE_SHOTS.length}` : "" },
    { key: "nickname", label: tl ? "Palayaw" : "Nickname", ico: `<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>` },
  ];
  const doneAll = step >= 4;

  return `
    <nav class="gp-stepper ob-stepper" aria-label="Onboarding progress">
      ${items
        .map((item, idx) => {
          const isDone = doneAll || idx < step;
          const isActive = !doneAll && idx === step;
          const cls = isActive ? "is-active" : isDone ? "is-done" : "is-upcoming";
          const subHtml = isActive && item.sub ? `<span class="gp-step-sub">${esc(item.sub)}</span>` : "";
          const checkHtml = isDone ? `<span class="gp-step-check" aria-hidden="true">${icons.check("size-3")}</span>` : "";
          const linkHtml =
            idx < items.length - 1
              ? `<span class="gp-step-link ${isDone ? "is-done" : ""}" aria-hidden="true"></span>`
              : "";
          return `
            <span class="gp-step-pill ${cls}" ${isActive ? 'aria-current="step"' : ""}>
              ${!isDone ? `<span class="gp-step-ico" aria-hidden="true">${item.ico}</span>` : ""}
              <span class="gp-step-lbl">${esc(item.label)}</span>
              ${subHtml}
              ${checkHtml}
            </span>
            ${linkHtml}
          `;
        })
        .join("")}
    </nav>
  `;
}

const ReminderPawsArt = `
  <svg class="ob-rem-art" viewBox="0 0 220 118" fill="none" aria-hidden="true">
    <!-- Soft curved sandy trail -->
    <path d="M12 102 C65 72, 145 72, 208 98" stroke="#FCE7BD" stroke-width="26" stroke-linecap="round" />
    <!-- Big purple paw (Parent / Teacher) -->
    <g transform="translate(82 62) rotate(-14)">
      <ellipse cx="0" cy="11" rx="20" ry="16" fill="#7D54D6" />
      <circle cx="-21" cy="-8" r="8.2" fill="#7D54D6" />
      <circle cx="-7" cy="-19" r="9" fill="#7D54D6" />
      <circle cx="9" cy="-19" r="9" fill="#7D54D6" />
      <circle cx="22" cy="-7" r="8.2" fill="#7D54D6" />
    </g>
    <!-- Little coral paw (Kid aged 7-11) -->
    <g transform="translate(148 69) rotate(12)">
      <ellipse cx="0" cy="8" rx="14" ry="11.5" fill="#FF6687" />
      <circle cx="-15" cy="-6" r="5.8" fill="#FF6687" />
      <circle cx="-5" cy="-14" r="6.4" fill="#FF6687" />
      <circle cx="6" cy="-14" r="6.4" fill="#FF6687" />
      <circle cx="16" cy="-5" r="5.8" fill="#FF6687" />
    </g>
  </svg>
`;

const ReminderKindnessArt = `
  <svg class="ob-rem-art" viewBox="0 0 220 118" fill="none" aria-hidden="true">
    <!-- Sunny butter speech bubble (FSL waving hand) -->
    <g transform="translate(16 14)">
      <rect x="0" y="0" width="96" height="68" rx="22" fill="#FFE78C" stroke="#E0AD2B" stroke-width="3.2" />
      <path d="M26 68 L18 84 L42 68 Z" fill="#FFE78C" stroke="#E0AD2B" stroke-width="3.2" stroke-linejoin="round" />
      <rect x="20" y="64" width="24" height="6" fill="#FFE78C" />
      <!-- Friendly flat matte waving hand -->
      <g transform="translate(48 36)">
        <path d="M-12 6 V-11 C-12 -14 -8 -14 -8 -11 V-3 C-8 -16 -3 -16 -3 -12 V-4 C-3 -17 2 -17 2 -12 V-4 C2 -14 7 -14 7 -10 V3 C10 -1 15 0 14 5 C12 13 6 19 -2 19 C-10 19 -12 13 -12 6 Z" fill="#FFCCB0" stroke="#7A422E" stroke-width="2.6" stroke-linejoin="round" />
      </g>
    </g>
    <!-- Soft lavender speech bubble (Warm coral heart) -->
    <g transform="translate(110 26)">
      <rect x="0" y="0" width="94" height="66" rx="22" fill="#EFE8FF" stroke="#A68EEB" stroke-width="3.2" />
      <path d="M68 66 L76 82 L52 66 Z" fill="#EFE8FF" stroke="#A68EEB" stroke-width="3.2" stroke-linejoin="round" />
      <rect x="50" y="62" width="24" height="6" fill="#EFE8FF" />
      <path d="M47 49 C47 49 28 38 28 26 C28 19.5 33 15 39 15 C43 15 46 17.5 47 20 C48 17.5 51 15 55 15 C61 15 66 19.5 66 26 C66 38 47 49 47 49 Z" fill="#FF6184" stroke="#B6294B" stroke-width="2.6" stroke-linejoin="round" />
    </g>
  </svg>
`;

const InfoCircleIcon = `
  <span class="ob-info-ico" aria-hidden="true">i</span>
`;

export function mountSetupPage(root, signal) {
  const initialDraft = readDraftAuth();
  let step = 0;
  let gender = "girl";
  let shotIdx = 0;
  let wideView = false;
  let nickname = initialDraft.username ? String(initialDraft.username).slice(0, 16) : "";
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
          const toggleBtn = root.querySelector("[data-toggle-wide]");
          if (toggleBtn) {
            toggleBtn.classList.remove("is-active");
            const labelSpan = toggleBtn.querySelector("span");
            if (labelSpan) labelSpan.textContent = currentLang() === "tl" ? "Buong Pahina" : "Full Page";
          }
          paintCloud();
        }, 760);
      }, 1150);
    }, 680);
  };

  const paintCloud = () => {
    const slot = root.querySelector("[data-cloud-slot]");
    if (!slot) return;
    if (cloudPhase === "idle") {
      slot.innerHTML = "";
      return;
    }

    slot.innerHTML = `
      <div class="ob-cloud-overlay is-${cloudPhase}" role="status" aria-live="polite">
        <svg class="ob-cloud-bg-svg" viewBox="0 0 1366 768" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <!-- Upper left drifting cloud -->
          <g class="ob-cloud-left">
            <path d="M-40 230 C10 155 110 140 165 185 C215 115 335 125 365 210 C420 220 435 280 390 315 L-40 315 Z" fill="#E6EBF9" />
            <path d="M-40 212 C15 135 115 120 170 168 C218 98 335 110 362 195 C415 205 425 262 382 292 L-40 292 Z" fill="#FFFDF8" />
          </g>
          <!-- Upper right drifting cloud -->
          <g class="ob-cloud-right">
            <path d="M1406 250 C1340 160 1220 150 1165 205 C1105 140 995 160 975 245 C930 260 925 320 975 340 L1406 340 Z" fill="#E6EBF9" />
            <path d="M1406 232 C1340 145 1225 136 1170 190 C1110 125 1002 145 982 230 C940 244 935 300 982 318 L1406 318 Z" fill="#FFFDF8" />
          </g>
          <!-- Lower sweeping storybook cloud banks -->
          <g class="ob-cloud-bottom">
            <path d="M-40 480 C30 430 135 455 165 530 C230 490 325 515 350 585 C425 555 515 585 545 655 C625 620 740 620 820 655 C850 585 940 555 1015 585 C1045 510 1155 480 1225 525 C1260 445 1355 430 1406 470 L1406 790 L-40 790 Z" fill="#DFE8FA" />
            <path d="M-40 510 C30 465 128 490 158 560 C225 522 315 548 342 615 C420 585 508 615 540 682 C622 650 744 650 826 682 C858 615 948 585 1022 615 C1055 542 1160 515 1228 558 C1265 482 1355 468 1406 502 L1406 790 L-40 790 Z" fill="#FFFDF8" />
            <!-- 3 cute brown paw prints tucked cleanly on the lower-right cloud rim -->
            <g fill="#C69C72" opacity="0.88">
              <g transform="translate(1110 685) rotate(-14) scale(0.78)">
                <ellipse cx="0" cy="10" rx="14" ry="11" />
                <circle cx="-15" cy="-5" r="5.5" /><circle cx="-5" cy="-12" r="6" /><circle cx="6" cy="-12" r="6" /><circle cx="15" cy="-4" r="5.5" />
              </g>
              <g transform="translate(1192 652) rotate(-10) scale(0.78)">
                <ellipse cx="0" cy="10" rx="14" ry="11" />
                <circle cx="-15" cy="-5" r="5.5" /><circle cx="-5" cy="-12" r="6" /><circle cx="6" cy="-12" r="6" /><circle cx="15" cy="-4" r="5.5" />
              </g>
              <g transform="translate(1272 622) rotate(-8) scale(0.78)">
                <ellipse cx="0" cy="10" rx="14" ry="11" />
                <circle cx="-15" cy="-5" r="5.5" /><circle cx="-5" cy="-12" r="6" /><circle cx="6" cy="-12" r="6" /><circle cx="15" cy="-4" r="5.5" />
              </g>
            </g>
          </g>
        </svg>

        <div class="ob-cloud-center">
          <img src="${img.logo}" alt="PawFSLey" class="ob-cloud-logo animate-bob" draggable="false" />
          <p class="ob-cloud-text">${esc(t("cloudLoading"))}</p>
          <div class="ob-cloud-dots" aria-hidden="true">
            <span class="ob-cloud-dot is-purple"></span>
            <span class="ob-cloud-dot is-coral"></span>
            <span class="ob-cloud-dot is-mint"></span>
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
      username: draft.username || clean,
      authMethod: draft.authMethod || "pawpass",
    });
    navigate(dest);
  };

  const paint = () => {
    const tl = currentLang() === "tl";
    const clean = nickname.trim().slice(0, 16);
    const chosenGender = gender ?? "girl";
    const neighbor = neighborName(chosenGender);
    const neighborAvatar = chosenGender === "girl" ? img.kuyaLeo : img.ateMina;
    const shot = PROLOGUE_SHOTS[shotIdx];
    const replyCtaLabel = tl
      ? `SABIHIN: “AKO SI ${(clean || "...").toUpperCase()}!”`
      : `SAY “AKO SI ${(clean || "...").toUpperCase()}!”`;

    root.innerHTML = `
      <main class="ob-shell">
        <div class="ob-panel paw-pattern">
          <div class="game-topbar ob-setup-topbar">
            ${step === 0 ? `
              <a href="${hrefFor("/")}" class="game-close-btn" aria-label="${esc(t("back"))}">
                ${icons.arrowLeft("size-5")}
              </a>
            ` : `
              <button type="button" data-setup-back class="game-close-btn" aria-label="${esc(t("back"))}">
                ${icons.arrowLeft("size-5")}
              </button>
            `}

            ${renderOnboardingStepper(step, shotIdx)}

            <img src="${img.logo}" alt="PawFSLey" class="ob-mini-logo" draggable="false" />
          </div>

          <div class="game-frame-body">
            ${step === 0 ? `
              <section class="gp-docked-phase animate-pop">
                <div class="ob-center-stage">
                  <header class="ob-head">
                    <h1 class="ob-title">${esc(t("reminderTitle"))}</h1>
                    <p class="ob-sub">${esc(t("reminderSub"))}</p>
                  </header>

                  <div class="ob-rem-grid">
                    <article class="ob-rem-card is-mint">
                      <div class="ob-rem-art-band">${ReminderPawsArt}</div>
                      <div class="ob-rem-copy">
                        <h2 class="ob-rem-card-title">${esc(t("reminderCard1Title"))}</h2>
                        <p class="ob-rem-card-body">${esc(t("reminderBody"))}</p>
                      </div>
                    </article>

                    <article class="ob-rem-card is-coral">
                      <div class="ob-rem-art-band">${ReminderKindnessArt}</div>
                      <div class="ob-rem-copy">
                        <h2 class="ob-rem-card-title">${esc(t("reminderCard2Title"))}</h2>
                        <p class="ob-rem-card-body">${esc(t("reminderRespect"))}</p>
                      </div>
                    </article>
                  </div>
                </div>

                <footer class="qv-dock-bar is-idle">
                  <div class="qv-dock-inner">
                    <div class="qv-dock-left">
                      <span class="qv-dock-hint">${tl ? "Hakbang 1 ng 4" : "Step 1 of 4"}</span>
                    </div>
                    <div class="qv-dock-right">
                      <button type="button" data-step0-next class="cel-btn cel-btn--purple qv-dock-cta" autofocus>
                        <span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}
                      </button>
                    </div>
                  </div>
                </footer>
              </section>
            ` : ""}

            ${step === 1 ? `
              <section class="gp-docked-phase animate-pop">
                <div class="ob-center-stage ob-explorer-stage">
                  <header class="ob-head">
                    <h1 class="ob-title ob-title--xl">${esc(t("areYouA"))}</h1>
                  </header>

                  <div class="ob-char-grid ${gender ? "has-selection" : ""}">
                    ${["girl", "boy"]
                      .map((gd) => {
                        const isSel = gender === gd;
                        const pickedLabel = tl ? "AKO 'TO!" : "THAT'S ME!";
                        const starSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.3l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 2.4z"/></svg>`;
                        const sparklesSvg = `<svg class="ob-char-sparkles" viewBox="0 0 260 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                          <path d="M34 42l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" fill="#FFC947"/>
                          <circle cx="48" cy="116" r="5" fill="#FF9EB5"/>
                          <path d="M226 36l3.5 8 8 3.5-8 3.5-3.5 8-3.5-8-8-3.5 8-3.5 3.5-8z" fill="#FFC947"/>
                          <circle cx="218" cy="122" r="5.5" fill="#7CE0C3"/>
                          <circle cx="26" cy="82" r="3.5" fill="#B99CF6"/>
                          <circle cx="236" cy="82" r="3.5" fill="#FFC947"/>
                        </svg>`;
                        return `
                          <button
                            type="button"
                            data-pick-gender="${gd}"
                            aria-pressed="${isSel}"
                            class="ob-char-card ob-char-card--${gd} ${isSel ? "is-selected" : ""}"
                          >
                            <span class="ob-char-picked-ribbon" aria-hidden="true">${starSvg} <span>${esc(pickedLabel)}</span></span>
                            <div class="ob-char-inner">
                              <div class="ob-char-art-area">
                                <span class="ob-char-arch" aria-hidden="true"></span>
                                ${sparklesSvg}
                                <span class="ob-char-avatar-wrap">
                                  ${renderPlayerAvatar(gd, "position:relative;z-index:2;width:100%;height:100%")}
                                </span>
                              </div>
                              <div class="ob-char-label-band">
                                <span class="ob-char-name">${esc(t(gd))}</span>
                              </div>
                            </div>
                          </button>
                        `;
                      })
                      .join("")}
                  </div>
                </div>

                <footer class="qv-dock-bar is-idle">
                  <div class="qv-dock-inner">
                    <div class="qv-dock-left">
                      <span class="ob-dock-info">${InfoCircleIcon} <span>${esc(t("tapCharacterHint"))}</span></span>
                    </div>
                    <div class="qv-dock-right">
                      <button type="button" data-start-story class="cel-btn cel-btn--teal qv-dock-cta" ${!gender ? "disabled" : ""} autofocus>
                        <span>${esc(t("startStoryBtn"))}</span> ${icons.arrowRight("size-5")}
                      </button>
                    </div>
                  </div>
                </footer>
              </section>
            ` : ""}

            ${step === 2 ? `
              <section class="gp-docked-phase">
                <div class="ob-comic-stage">
                  <div class="ob-comic-meta-bar">
                    <span class="gp-day-pill">
                      ${esc(tl ? `PROLOGO KOMIKS · KAHON ${shotIdx + 1} NG ${PROLOGUE_SHOTS.length}` : `PROLOGUE COMIC · PANEL ${shotIdx + 1} OF ${PROLOGUE_SHOTS.length}`)}
                    </span>
                    <button type="button" data-toggle-wide class="qv-btn-secondary ob-wide-toggle ${wideView ? "is-active" : ""}">
                      ${icons.maximize("size-4")}
                      <span>${esc(wideView ? (tl ? "I-zoom ang Kahon" : "Focus Panel") : tl ? "Buong Pahina" : "Full Page")}</span>
                    </button>
                  </div>

                  <div class="ob-prologue-frame">
                    <div class="comic-viewport ob-prologue-viewport" style="aspect-ratio:${shot.aspect}">
                      <img data-comic-img src="${shot.src}" alt="Prologue comic ${shot.panelLabel}" draggable="false" style="transform:${cameraTransform(shot.cx, shot.cy, shot.zoom, wideView)}" />
                    </div>
                  </div>
                </div>

                <footer class="qv-dock-bar is-idle">
                  <div class="qv-dock-inner qv-dock-inner--3col">
                    <div class="qv-dock-left">
                      <button type="button" data-prev-shot class="cel-btn cel-btn--purple qv-dock-cta ob-dock-back-btn" ${shotIdx === 0 ? "disabled" : ""}>
                        ${icons.arrowLeft("size-5")}
                        <span>${esc(t("back").toUpperCase())}</span>
                      </button>
                    </div>

                    <div class="qv-dock-center">
                      <div class="gp-dots gp-dots--center" aria-label="Comic panel progress">
                        ${PROLOGUE_SHOTS.map(
                          (p, idx) =>
                            `<button type="button" data-jump-shot="${idx}" aria-label="Jump to ${p.panelLabel}" class="gp-dot is-btn ${idx === shotIdx ? "is-active" : idx < shotIdx ? "is-done" : ""}"></button>`,
                        ).join("")}
                      </div>
                    </div>

                    <div class="qv-dock-right">
                      <button type="button" data-next-shot class="cel-btn cel-btn--purple qv-dock-cta" autofocus>
                        <span>${esc(shotIdx === PROLOGUE_SHOTS.length - 1 ? (tl ? `SAGUTIN SI ${neighbor.toUpperCase()}!` : `ANSWER ${neighbor.toUpperCase()}!`) : tl ? "SUSUNOD NA KAHON" : "NEXT PANEL")}</span>
                        ${icons.arrowRight("size-5")}
                      </button>
                    </div>
                  </div>
                </footer>
              </section>
            ` : ""}

            ${step === 3 ? `
              <form data-nick-form class="gp-docked-phase animate-pop">
                <div class="ob-center-stage ob-nick-stage">
                  <!-- Top Row: Neighbor Question Comic Bubble -->
                  <div class="ob-nick-row ob-nick-row--neighbor">
                    <div class="ob-nick-avatar ob-nick-avatar--sm">
                      <img src="${neighborAvatar}" alt="${esc(neighbor)}" draggable="false" />
                    </div>
                    <div class="ob-speech ob-speech--neighbor">
                      <span class="ob-speech-tag is-coral">${esc(tl ? `TANONG NI ${neighbor.toUpperCase()}` : `${neighbor.toUpperCase()} ASKS`)}</span>
                      <p class="ob-speech-quote">“Hindi pa pala kita natatanong, ano’ng pangalan mo?”</p>
                    </div>
                  </div>

                  <!-- Bottom Hero Row: Your Interactive Comic Reply Bubble -->
                  <div class="ob-nick-row ob-nick-row--player">
                    <div class="ob-nick-player-col">
                      <div class="ob-nick-avatar ob-nick-avatar--lg">
                        ${renderPlayerAvatar(chosenGender, "width:100%;height:100%")}
                      </div>
                      <span class="ob-nick-gender-tag ob-nick-gender-tag--${chosenGender}">${esc(t(chosenGender))}</span>
                    </div>

                    <div class="ob-speech ob-speech--reply">
                      <span class="ob-speech-tag is-lavender">${esc(tl ? "ANG IYONG SAGOT SA KOMIKS" : "YOUR COMIC REPLY")}</span>

                      <div class="ob-nick-sentence">
                        <span class="ob-nick-static">“Ako si</span>
                        <input
                          id="nickname"
                          value="${esc(nickname)}"
                          maxlength="16"
                          autocomplete="off"
                          autofocus
                          placeholder="${esc(t("nicknamePlaceholder"))}"
                          class="ob-nick-input"
                        />
                        <span class="ob-nick-static">!”</span>
                      </div>

                      <div class="ob-nick-chips" role="group" aria-label="${esc(tl ? "Halimbawa ng palayaw" : "Nickname ideas")}">
                        ${STARTER_NAMES.map(
                          (idea, idx) =>
                            `<button type="button" data-nick-chip="${idea}" class="ob-nick-chip ob-nick-chip--${idx} ${clean.toLowerCase() === idea.toLowerCase() ? "is-active" : ""}">${idea}</button>`,
                        ).join("")}
                      </div>

                      <p class="ob-nick-help">${esc(t("nicknameHelp"))}</p>
                    </div>
                  </div>
                </div>

                <footer class="qv-dock-bar is-idle">
                  <div class="qv-dock-inner">
                    <div class="qv-dock-left">
                      <span class="ob-dock-info">${InfoCircleIcon} <span>${esc(t("nickDockHint"))}</span></span>
                    </div>
                    <div class="qv-dock-right">
                      <button type="submit" data-nick-submit class="cel-btn cel-btn--teal qv-dock-cta ob-nick-cta" ${!clean ? "disabled" : ""}>
                        <span data-nick-btn-text>${esc(replyCtaLabel)}</span> ${icons.arrowRight("size-5")}
                      </button>
                    </div>
                  </div>
                </footer>
              </form>
            ` : ""}

            ${step === 4 ? `
              <section class="gp-docked-phase animate-pop">
                <div class="ob-comic-stage ob-finale-stage">
                  <div class="ob-finale-glow" aria-hidden="true"></div>
                  <span class="gp-day-pill ob-finale-pill">
                    ${esc(tl ? "PROLOGO KOMIKS · PAGTATAPOS (PANEL 10)" : "PROLOGUE FINALE · PANEL 10")}
                  </span>

                  <div class="ob-prologue-frame ob-finale-frame">
                    <div class="comic-viewport ob-prologue-viewport ob-finale-viewport" style="aspect-ratio:615 / 425">
                      <img src="${img.prologueP4}" alt="Comic scene with ${esc(clean)} and ${esc(neighbor)}" draggable="false" />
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
                  </div>
                </div>

                <footer class="qv-dock-bar is-idle ob-finale-dock">
                  <div class="qv-dock-inner">
                    <div class="qv-dock-left">
                      <div class="ob-finale-copy">
                        <strong class="ob-finale-title">
                          ${esc(tl ? `Handa na ang paglalakbay, ${clean}!` : `Your adventure starts now, ${clean}!`)}
                        </strong>
                        <span class="ob-finale-sub">
                          ${esc(tl ? "Tuklasin ang Paw Trail, mga badge, at Antas 1." : "Explore the Paw Trail, badges, and Level 1.")}
                        </span>
                      </div>
                    </div>
                    <div class="qv-dock-right ob-finale-actions">
                      <button type="button" data-go-level1 class="qv-btn-secondary">
                        <span>${esc(tl ? "Diretso sa Antas 1" : "Jump to Level 1")}</span>
                      </button>
                      <button type="button" data-go-home class="cel-btn cel-btn--purple qv-dock-cta" autofocus>
                        <span>${esc(t("goToHome"))}</span> ${icons.arrowRight("size-5")}
                      </button>
                    </div>
                  </div>
                </footer>
              </section>
            ` : ""}
          </div>
          <div data-cloud-slot></div>
        </div>
      </main>
    `;

    paintCloud();

    root.querySelector("[data-setup-back]")?.addEventListener("click", () => {
      sfx.tap();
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
      sfx.tap();
      step = 1;
      paint();
    });
    root.querySelectorAll("[data-pick-gender]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-pick-gender");
        if (!picked) return;
        sfx.tap();
        gender = picked;
        root.querySelectorAll("[data-pick-gender]").forEach((card) => {
          const active = card.getAttribute("data-pick-gender") === gender;
          card.classList.toggle("is-selected", active);
          card.setAttribute("aria-pressed", String(active));
        });
        const startBtn = root.querySelector("[data-start-story]");
        if (startBtn) startBtn.disabled = false;
      });
    });
    root.querySelector("[data-start-story]")?.addEventListener("click", () => {
      if (!gender) return;
      sfx.tap();
      triggerCloudTransition();
    });
    root.querySelector("[data-toggle-wide]")?.addEventListener("click", () => {
      sfx.tap();
      wideView = !wideView;
      const comicImg = root.querySelector("[data-comic-img]");
      const curShot = PROLOGUE_SHOTS[shotIdx];
      if (comicImg && curShot) {
        comicImg.style.transform = cameraTransform(curShot.cx, curShot.cy, curShot.zoom, wideView);
      }
      const toggleBtn = root.querySelector("[data-toggle-wide]");
      if (toggleBtn) {
        toggleBtn.classList.toggle("is-active", wideView);
        const labelSpan = toggleBtn.querySelector("span");
        if (labelSpan) {
          labelSpan.textContent = wideView ? (tl ? "I-zoom ang Kahon" : "Focus Panel") : tl ? "Buong Pahina" : "Full Page";
        }
      }
    });
    root.querySelector("[data-prev-shot]")?.addEventListener("click", () => {
      if (shotIdx > 0) {
        sfx.tap();
        wideView = false;
        shotIdx -= 1;
        paint();
      }
    });
    root.querySelectorAll("[data-jump-shot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.tap();
        wideView = false;
        shotIdx = Number(btn.getAttribute("data-jump-shot"));
        paint();
      });
    });
    root.querySelector("[data-next-shot]")?.addEventListener("click", () => {
      sfx.tap();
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
        submitText.textContent = tl
          ? `SABIHIN: “AKO SI ${(curClean || "...").toUpperCase()}!”`
          : `SAY “AKO SI ${(curClean || "...").toUpperCase()}!”`;
      }
      root.querySelectorAll("[data-nick-chip]").forEach((chip) => {
        chip.classList.toggle("is-active", curClean.toLowerCase() === (chip.getAttribute("data-nick-chip") || "").toLowerCase());
      });
    });
    root.querySelectorAll("[data-nick-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.tap();
        nickname = btn.getAttribute("data-nick-chip") || "";
        const curClean = nickname.trim().slice(0, 16);
        if (nickInput) nickInput.value = nickname;
        const submitBtn = root.querySelector("[data-nick-submit]");
        const submitText = root.querySelector("[data-nick-btn-text]");
        if (submitBtn) submitBtn.disabled = !curClean;
        if (submitText) {
          submitText.textContent = tl
            ? `SABIHIN: “AKO SI ${(curClean || "...").toUpperCase()}!”`
            : `SAY “AKO SI ${(curClean || "...").toUpperCase()}!”`;
        }
        root.querySelectorAll("[data-nick-chip]").forEach((chip) => {
          chip.classList.toggle("is-active", curClean.toLowerCase() === (chip.getAttribute("data-nick-chip") || "").toLowerCase());
        });
      });
    });
    root.querySelector("[data-nick-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (nickname.trim().slice(0, 16)) {
        sfx.correct();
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
