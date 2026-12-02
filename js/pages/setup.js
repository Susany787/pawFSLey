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

const GIRL_PROLOGUE_SHOTS = [
  { page: 1, mediaType: "image", src: img.comics.prologue.girl.p1, aspect: "2 / 1", ar: 2, panelLabel: "Panel 1", cx: 40.5, cy: 28.5, zoom: 2.08 },
  { page: 1, mediaType: "image", src: img.comics.prologue.girl.p1, aspect: "2 / 1", ar: 2, panelLabel: "Panel 2", cx: 68.5, cy: 28, zoom: 2.05 },
  { page: 1, mediaType: "image", src: img.comics.prologue.girl.p1, aspect: "2 / 1", ar: 2, panelLabel: "Panel 3", cx: 32.8, cy: 72, zoom: 2.08 },
  { page: 1, mediaType: "image", src: img.comics.prologue.girl.p1, aspect: "2 / 1", ar: 2, panelLabel: "Panel 4", cx: 59.5, cy: 72, zoom: 2.08 },
  { page: 2, mediaType: "image", src: img.comics.prologue.girl.p2, aspect: "2 / 1", ar: 2, panelLabel: "Panel 5", cx: 34.2, cy: 29, zoom: 2.08 },
  { page: 2, mediaType: "image", src: img.comics.prologue.girl.p2, aspect: "2 / 1", ar: 2, panelLabel: "Panel 6", cx: 63.5, cy: 28, zoom: 2.04 },
  { page: 2, mediaType: "image", src: img.comics.prologue.girl.p2, aspect: "2 / 1", ar: 2, panelLabel: "Panel 7", cx: 36, cy: 71, zoom: 2.08 },
  { page: 2, mediaType: "image", src: img.comics.prologue.girl.p2, aspect: "2 / 1", ar: 2, panelLabel: "Panel 8", cx: 66, cy: 64.8, zoom: 1.76 },
  { page: 3, mediaType: "image", src: img.comics.prologue.girl.p3, aspect: "2 / 1", ar: 2, panelLabel: "Panel 9", cx: 50, cy: 47, zoom: 1.38 },
];

const BOY_PROLOGUE_SHOTS = [
  { page: 1, mediaType: "image", src: img.comics.prologue.boy.p1, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 1", cx: 34, cy: 27.5, zoom: 2.08 },
  { page: 1, mediaType: "image", src: img.comics.prologue.boy.p1, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 2", cx: 80, cy: 27, zoom: 2.04 },
  { page: 1, mediaType: "image", src: img.comics.prologue.boy.p1, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 3", cx: 20.5, cy: 72, zoom: 2.08 },
  { page: 1, mediaType: "image", src: img.comics.prologue.boy.p1, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 4", cx: 66, cy: 72, zoom: 2.08 },
  { page: 2, mediaType: "image", src: img.comics.prologue.boy.p2, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 5", cx: 25, cy: 28.5, zoom: 2.08 },
  { page: 2, mediaType: "image", src: img.comics.prologue.boy.p2, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 6", cx: 70, cy: 27, zoom: 2.02 },
  { page: 2, mediaType: "image", src: img.comics.prologue.boy.p2, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 7", cx: 28.5, cy: 71.5, zoom: 2.08 },
  { page: 2, mediaType: "image", src: img.comics.prologue.boy.p2, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 8", cx: 75, cy: 66.5, zoom: 1.76 },
  { page: 3, mediaType: "image", src: img.comics.prologue.boy.p3, aspect: "1024 / 819", ar: 1024 / 819, panelLabel: "Panel 9", cx: 50, cy: 46.5, zoom: 1.35 },
];

function getPrologueShots(chosenGender) {
  return chosenGender === "girl" ? GIRL_PROLOGUE_SHOTS : BOY_PROLOGUE_SHOTS;
}

const PROLOGUE_SHOT_COUNT = GIRL_PROLOGUE_SHOTS.length;

const STARTER_NAMES = ["Sam", "Alex", "Kai", "Gab"];

function cameraTransform(cx, cy, zoom, wideView, zoomOffset = 0, panX = 0, panY = 0) {
  const base = wideView ? 1 : zoom;
  const eff = Math.max(1, Math.min(3.2, base + zoomOffset));
  if (eff <= 1.01) return "translate(0%, 0%) scale(1)";
  const vLimit = (eff - 1) * 50;
  const tx = (wideView ? 0 : (50 - cx) * eff) + panX;
  const ty = Math.max(-vLimit, Math.min(vLimit, (wideView ? 0 : (50 - cy) * eff) + panY));
  return `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${eff.toFixed(2)})`;
}

function renderOnboardingStepper(step, shotIdx) {
  const tl = currentLang() === "tl";
  const items = [
    { key: "reminder", label: tl ? "Paalala" : "Reminder", ico: `<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>` },
    { key: "explorer", label: tl ? "Explorer" : "Explorer", ico: `<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>` },
    { key: "story", label: t("story"), ico: icons.bookOpen("size-4"), sub: step === 2 ? `${shotIdx + 1}/${PROLOGUE_SHOT_COUNT}` : "" },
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
  let gender = null;
  let shotIdx = 0;
  let wideView = false;
  let zoomOffset = 0;
  let panX = 0;
  let panY = 0;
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
          zoomOffset = 0;
          panX = 0;
          panY = 0;
          const comicMedia = root.querySelector("[data-comic-media]");
          const shot = getPrologueShots(gender ?? "girl")[shotIdx];
          if (comicMedia && shot) {
            comicMedia.style.transform = cameraTransform(shot.cx, shot.cy, shot.zoom, false);
          }
          const readout = root.querySelector("[data-zoom-readout]");
          if (readout && shot) readout.textContent = `${Math.round(shot.zoom * 100)}%`;
          const outBtn = root.querySelector("[data-zoom-out]");
          if (outBtn) outBtn.disabled = false;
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

    const existing = slot.querySelector(".ob-cloud-overlay");
    if (existing) {
      existing.className = `ob-cloud-overlay is-${cloudPhase}`;
      return;
    }

    const renderLoadingPaw = (colorClass) => `
      <span class="ob-cloud-paw ${colorClass}">
        <svg viewBox="0 0 56 52" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g fill="currentColor" stroke="#FFFFFF" stroke-width="5.5" stroke-linejoin="round" paint-order="stroke">
            <ellipse cx="10.5" cy="21" rx="5.2" ry="6.8" transform="rotate(-22 10.5 21)" />
            <ellipse cx="21.5" cy="12" rx="5.6" ry="7.4" transform="rotate(-7 21.5 12)" />
            <ellipse cx="34.5" cy="12" rx="5.6" ry="7.4" transform="rotate(7 34.5 12)" />
            <ellipse cx="45.5" cy="21" rx="5.2" ry="6.8" transform="rotate(22 45.5 21)" />
            <path d="M13 35.8C13 28.5 19.6 22.8 28 22.8C36.4 22.8 43 28.5 43 35.8C43 41.2 38.6 44.6 33.8 44.6C31.2 44.6 29.6 43.3 28 43.3C26.4 43.3 24.8 44.6 22.2 44.6C17.4 44.6 13 41.2 13 35.8Z" />
          </g>
        </svg>
      </span>
    `;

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
          </g>
        </svg>

        <div class="ob-cloud-center">
          <img src="${img.logo}" alt="PawFSLey" class="ob-cloud-logo animate-bob" draggable="false" />
          <p class="ob-cloud-text">${esc(t("cloudLoading"))}</p>
          <div class="ob-cloud-dots" aria-hidden="true">
            ${renderLoadingPaw("is-purple")}
            ${renderLoadingPaw("is-coral")}
            ${renderLoadingPaw("is-mint")}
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
    const neighborAvatar = chosenGender === "girl" ? img.leoAvatar : img.miaAvatar;
    const shots = getPrologueShots(chosenGender);
    const shot = shots[shotIdx];
    const isGirlComic = chosenGender === "girl";
    const finaleSrc = isGirlComic ? img.comics.prologue.girl.p4 : img.comics.prologue.boy.p4;
    const finaleAspect = isGirlComic ? "2 / 1" : "1024 / 819";
    const finaleAr = isGirlComic ? 2 : 1024 / 819;
    const finaleOverlays = isGirlComic
      ? {
          reply: "left:31.5%;top:12.5%;width:13.2%;height:15.5%;padding:0.12rem",
          replyText: "font-size:clamp(9px,1.2vw,13px);font-weight:800;line-height:1.12;color:#1F1A36",
          neighbor: "left:49.5%;top:25.2%;width:14.6%;height:15.5%;padding:0.14rem",
          neighborText: "font-size:clamp(6.8px,0.82vw,9.2px);font-weight:700;line-height:1.18;color:#1F1A36",
          caption: "left:56.8%;top:70.6%;width:19.2%;height:7.2%;padding:0 0.25rem",
          captionText: "font-size:clamp(6.8px,0.82vw,9.2px);font-weight:800;line-height:1.14;color:#1F1A36",
        }
      : {
          reply: "left:20.5%;top:12.5%;width:21%;height:15%;padding:0.15rem",
          replyText: "font-size:clamp(9px,1.28vw,13.5px);font-weight:800;line-height:1.12;color:#1F1A36",
          neighbor: "left:49.6%;top:25.2%;width:23.2%;height:15.5%;padding:0.16rem",
          neighborText: "font-size:clamp(6.8px,0.85vw,9.4px);font-weight:700;line-height:1.18;color:#1F1A36",
          caption: "left:61%;top:71.2%;width:31%;height:6.8%;padding:0 0.35rem",
          captionText: "font-size:clamp(7px,0.88vw,9.5px);font-weight:800;line-height:1.14;color:#1F1A36",
        };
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
                      <div class="ob-rem-art-band">
                        <img src="${img.reminderTogether}" alt="Playing together with family and Parsley" class="ob-rem-art-img" draggable="false" />
                      </div>
                      <div class="ob-rem-copy">
                        <h2 class="ob-rem-card-title">${esc(t("reminderCard1Title"))}</h2>
                        <p class="ob-rem-card-body">${esc(t("reminderBody"))}</p>
                      </div>
                    </article>

                    <article class="ob-rem-card is-coral">
                      <div class="ob-rem-art-band">
                        <img src="${img.reminderKindness}" alt="Deaf, hearing, and non-speaking friends signing kindly together" class="ob-rem-art-img" draggable="false" />
                      </div>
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
                      <button type="button" data-step0-next class="cel-btn cel-btn--purple qv-dock-cta">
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
                        return `
                          <button
                            type="button"
                            data-pick-gender="${gd}"
                            aria-pressed="${isSel}"
                            class="ob-char-card ob-char-card--${gd} ${isSel ? "is-selected" : ""}"
                          >
                            <div class="ob-char-inner">
                              <div class="ob-char-art-area">
                                <span class="ob-char-sunburst" aria-hidden="true"></span>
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
                      <button type="button" data-start-story class="cel-btn cel-btn--teal qv-dock-cta" ${!gender ? "disabled" : ""}>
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
                    <span class="gp-day-pill" data-story-pill>
                      ${esc(tl ? `PROLOGO KOMIKS · KAHON ${shotIdx + 1} NG ${shots.length}` : `PROLOGUE COMIC · PANEL ${shotIdx + 1} OF ${shots.length}`)}
                    </span>
                    <div class="ob-comic-tools">
                      <div class="ob-zoom-group" role="group" aria-label="${esc(tl ? "I-zoom ang komiks" : "Zoom comic")}">
                        <button type="button" data-zoom-out class="ob-zoom-btn" aria-label="${esc(tl ? "I-zoom out" : "Zoom out")}">−</button>
                        <span data-zoom-readout class="ob-zoom-readout">${Math.round(Math.max(1, Math.min(3.2, (wideView ? 1 : shot.zoom) + zoomOffset)) * 100)}%</span>
                        <button type="button" data-zoom-in class="ob-zoom-btn" aria-label="${esc(tl ? "I-zoom in" : "Zoom in")}">+</button>
                      </div>
                      <button type="button" data-toggle-wide class="qv-btn-secondary ob-wide-toggle ${wideView ? "is-active" : ""}">
                        ${icons.maximize("size-4")}
                        <span>${esc(wideView ? (tl ? "I-zoom ang Kahon" : "Focus Panel") : tl ? "Buong Pahina" : "Full Page")}</span>
                      </button>
                    </div>
                  </div>

                  <div class="ob-prologue-frame">
                    <div class="comic-viewport ob-prologue-viewport" data-comic-viewport>
                      ${
                        shot.mediaType === "video"
                          ? `<video data-comic-media src="${shot.src}" autoplay loop muted playsinline preload="auto" aria-label="Prologue comic ${shot.panelLabel}" style="aspect-ratio:${shot.aspect};transform:${cameraTransform(shot.cx, shot.cy, shot.zoom, wideView, zoomOffset, panX, panY)}"></video>`
                          : `<img data-comic-media src="${shot.src}" alt="Prologue comic ${shot.panelLabel}" draggable="false" style="aspect-ratio:${shot.aspect};transform:${cameraTransform(shot.cx, shot.cy, shot.zoom, wideView, zoomOffset, panX, panY)}" />`
                      }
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
                        ${shots
                          .map(
                            (p, idx) =>
                              `<button type="button" data-jump-shot="${idx}" aria-label="Jump to ${p.panelLabel}" class="gp-dot is-btn ${idx === shotIdx ? "is-active" : idx < shotIdx ? "is-done" : ""}"></button>`,
                          )
                          .join("")}
                      </div>
                    </div>

                    <div class="qv-dock-right">
                      <button type="button" data-next-shot class="cel-btn cel-btn--purple qv-dock-cta">
                        <span data-next-shot-label>${esc(shotIdx === shots.length - 1 ? (tl ? `SAGUTIN SI ${neighbor.toUpperCase()}!` : `ANSWER ${neighbor.toUpperCase()}!`) : tl ? "SUSUNOD NA KAHON" : "NEXT PANEL")}</span>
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
                  <!-- Top Row: Neighbor Question Comic Bubble (Left -> Right) -->
                  <div class="ob-nick-row ob-nick-row--neighbor">
                    <div class="ob-nick-speaker-col">
                      <div class="ob-nick-avatar">
                        <img src="${neighborAvatar}" alt="${esc(neighbor)}" draggable="false" />
                      </div>
                      <span class="ob-nick-gender-tag ob-nick-gender-tag--neighbor">${esc(neighbor)}</span>
                    </div>
                    <div class="ob-speech ob-speech--neighbor">
                      <span class="ob-speech-tag is-coral">${esc(tl ? `TANONG NI ${neighbor.toUpperCase()}` : `${neighbor.toUpperCase()} ASKS`)}</span>
                      <p class="ob-speech-quote">“Hindi pa pala kita natatanong, ano’ng pangalan mo?”</p>
                    </div>
                  </div>

                  <!-- Bottom Hero Row: Your Interactive Comic Reply Bubble (Right -> Left) -->
                  <div class="ob-nick-row ob-nick-row--player">
                    <div class="ob-speech ob-speech--reply">
                      <div class="ob-speech-head-row">
                        <span class="ob-speech-tag is-lavender">${esc(tl ? "ANG IYONG SAGOT SA KOMIKS" : "YOUR COMIC REPLY")}</span>
                        <span class="ob-nick-help">${esc(t("nicknameHelp"))}</span>
                      </div>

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

                      <div class="ob-nick-ideas-row">
                        <span class="ob-nick-ideas-label">${esc(tl ? "Subukan:" : "Quick ideas:")}</span>
                        <div class="ob-nick-chips" role="group" aria-label="${esc(tl ? "Halimbawa ng palayaw" : "Nickname ideas")}">
                          ${STARTER_NAMES.map(
                            (idea, idx) =>
                              `<button type="button" data-nick-chip="${idea}" class="ob-nick-chip ob-nick-chip--${idx} ${clean.toLowerCase() === idea.toLowerCase() ? "is-active" : ""}">${idea}</button>`,
                          ).join("")}
                        </div>
                      </div>
                    </div>

                    <div class="ob-nick-speaker-col">
                      <div class="ob-nick-avatar">
                        ${renderPlayerAvatar(chosenGender, "width:100%;height:100%")}
                      </div>
                      <span class="ob-nick-gender-tag ob-nick-gender-tag--${chosenGender}">${esc(t(chosenGender))}</span>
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
                    <div class="comic-viewport ob-prologue-viewport ob-finale-viewport">
                      <div class="ob-finale-canvas" style="aspect-ratio:${finaleAspect};transform:translateY(3.5%) scale(1.26)">
                        <img src="${finaleSrc}" alt="Comic scene with ${esc(clean)} and ${esc(neighbor)}" draggable="false" />
                        <div class="comic-overlay animate-pop" style="${finaleOverlays.reply}">
                          <p class="font-display" style="${finaleOverlays.replyText}">Ako si ${esc(clean)}!</p>
                        </div>
                        <div class="comic-overlay animate-pop" style="${finaleOverlays.neighbor}">
                          <p style="${finaleOverlays.neighborText}">
                            Masaya akong makilala ka, ${esc(clean)}! Ako naman si ${esc(neighbor)}. Tara na!
                          </p>
                        </div>
                        <div class="comic-overlay" style="${finaleOverlays.caption}">
                          <p style="${finaleOverlays.captionText}">
                            Sa wakas, makikilala mo na ang pamilya ni ${esc(neighbor)}!
                          </p>
                        </div>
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
                      <button type="button" data-go-home class="cel-btn cel-btn--purple qv-dock-cta">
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

    const syncComicCamera = () => {
      const curShot = shots[shotIdx];
      if (!curShot) return;
      const base = wideView ? 1 : curShot.zoom;
      const eff = Math.max(1, Math.min(3.2, base + zoomOffset));
      zoomOffset = eff - base;
      if (eff <= 1.01) {
        panX = 0;
        panY = 0;
      }
      const comicMedia = root.querySelector("[data-comic-media]");
      if (comicMedia) {
        comicMedia.style.transform = cameraTransform(curShot.cx, curShot.cy, curShot.zoom, wideView, zoomOffset, panX, panY);
      }
      const readout = root.querySelector("[data-zoom-readout]");
      if (readout) readout.textContent = `${Math.round(eff * 100)}%`;
      const outBtn = root.querySelector("[data-zoom-out]");
      const inBtn = root.querySelector("[data-zoom-in]");
      if (outBtn) outBtn.disabled = eff <= 1.02;
      if (inBtn) inBtn.disabled = eff >= 3.18;
    };

    const goToShot = (nextIdx) => {
      const prevShot = shots[shotIdx];
      const nextShot = shots[nextIdx];
      shotIdx = nextIdx;
      wideView = false;
      zoomOffset = 0;
      panX = 0;
      panY = 0;

      // Smoothly pan in-place when staying on the same comic page (zero reload/flicker)
      if (step === 2 && prevShot && nextShot && prevShot.src === nextShot.src) {
        syncComicCamera();
        const pill = root.querySelector("[data-story-pill]");
        if (pill) {
          pill.textContent = tl
            ? `PROLOGO KOMIKS · KAHON ${shotIdx + 1} NG ${shots.length}`
            : `PROLOGUE COMIC · PANEL ${shotIdx + 1} OF ${shots.length}`;
        }
        const stepSub = root.querySelector(".gp-step-pill.is-active .gp-step-sub");
        if (stepSub) stepSub.textContent = `${shotIdx + 1}/${shots.length}`;
        const toggleBtn = root.querySelector("[data-toggle-wide]");
        if (toggleBtn) {
          toggleBtn.classList.remove("is-active");
          const labelSpan = toggleBtn.querySelector("span");
          if (labelSpan) labelSpan.textContent = tl ? "Buong Pahina" : "Full Page";
        }
        const prevBtn = root.querySelector("[data-prev-shot]");
        if (prevBtn) prevBtn.disabled = shotIdx === 0;
        const nextLabel = root.querySelector("[data-next-shot-label]");
        if (nextLabel) {
          nextLabel.textContent =
            shotIdx === shots.length - 1
              ? tl
                ? `SAGUTIN SI ${neighbor.toUpperCase()}!`
                : `ANSWER ${neighbor.toUpperCase()}!`
              : tl
                ? "SUSUNOD NA KAHON"
                : "NEXT PANEL";
        }
        root.querySelectorAll("[data-jump-shot]").forEach((dot) => {
          const idx = Number(dot.getAttribute("data-jump-shot"));
          dot.classList.toggle("is-active", idx === shotIdx);
          dot.classList.toggle("is-done", idx < shotIdx);
        });
        return;
      }

      paint();
    };

    root.querySelector("[data-setup-back]")?.addEventListener("click", () => {
      sfx.tap();
      if (step === 1) step = 0;
      else if (step === 2) {
        if (shotIdx > 0) {
          goToShot(shotIdx - 1);
          return;
        } else step = 1;
      } else if (step === 3) {
        shotIdx = shots.length - 1;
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
      zoomOffset = 0;
      panX = 0;
      panY = 0;
      syncComicCamera();
      const toggleBtn = root.querySelector("[data-toggle-wide]");
      if (toggleBtn) {
        toggleBtn.classList.toggle("is-active", wideView);
        const labelSpan = toggleBtn.querySelector("span");
        if (labelSpan) {
          labelSpan.textContent = wideView ? (tl ? "I-zoom ang Kahon" : "Focus Panel") : tl ? "Buong Pahina" : "Full Page";
        }
      }
    });
    root.querySelector("[data-zoom-in]")?.addEventListener("click", () => {
      sfx.tap();
      zoomOffset += 0.35;
      syncComicCamera();
    });
    root.querySelector("[data-zoom-out]")?.addEventListener("click", () => {
      sfx.tap();
      zoomOffset -= 0.35;
      syncComicCamera();
    });
    const comicViewport = root.querySelector("[data-comic-viewport]");
    if (comicViewport) {
      syncComicCamera();
      comicViewport.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          zoomOffset += e.deltaY < 0 ? 0.22 : -0.22;
          syncComicCamera();
        },
        { passive: false },
      );
      let dragStart = null;
      comicViewport.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        comicViewport.setPointerCapture(e.pointerId);
        comicViewport.classList.add("is-dragging");
        dragStart = { x: e.clientX, y: e.clientY, startPanX: panX, startPanY: panY };
      });
      comicViewport.addEventListener("pointermove", (e) => {
        if (!dragStart) return;
        const rect = comicViewport.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        panX = dragStart.startPanX + ((e.clientX - dragStart.x) / rect.width) * 140;
        panY = dragStart.startPanY + ((e.clientY - dragStart.y) / rect.height) * 140;
        syncComicCamera();
      });
      const endDrag = () => {
        dragStart = null;
        comicViewport.classList.remove("is-dragging");
      };
      comicViewport.addEventListener("pointerup", endDrag);
      comicViewport.addEventListener("pointercancel", endDrag);
    }
    root.querySelector("[data-prev-shot]")?.addEventListener("click", () => {
      if (shotIdx > 0) {
        sfx.tap();
        goToShot(shotIdx - 1);
      }
    });
    root.querySelectorAll("[data-jump-shot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.tap();
        goToShot(Number(btn.getAttribute("data-jump-shot")));
      });
    });
    root.querySelector("[data-next-shot]")?.addEventListener("click", () => {
      sfx.tap();
      if (shotIdx < shots.length - 1) goToShot(shotIdx + 1);
      else {
        wideView = false;
        step = 3;
        paint();
      }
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
        if (shotIdx < PROLOGUE_SHOT_COUNT - 1) shotIdx += 1;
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
