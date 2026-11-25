import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { navigate } from "../core/router.js";
import { sfx } from "../core/sound.js";
import { actions, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { currentLang, t } from "../data/i18n.js";

const INTRO_REVEAL_SECONDS = 8.3;

function renderPawCtaButton({ kind, actionAttr, sfxCat, label }) {
  const isStart = kind === "start";
  const gradId = isStart ? "pawStartGrad" : "pawAcctGrad";
  const rimId = isStart ? "pawStartRim" : "pawAcctRim";
  const fillTop = isStart ? "#9D5BFF" : "#EAD8FF";
  const fillBot = isStart ? "#6F21E8" : "#C59BFF";
  const rimFill = isStart ? "#5313B8" : "#9E6EE6";
  const strokeCol = "#4D1988";
  const textCol = isStart ? "#FFFFFF" : "#4A1880";

  const lines = isStart
    ? label === "MAGSIMULA"
      ? ["MAGSIMULA"]
      : ["GET", "STARTED"]
    : label === "MAY ACCOUNT NA AKO"
      ? ["MAY ACCOUNT", "NA AKO"]
      : ["I ALREADY", "HAVE AN", "ACCOUNT"];

  const startY = lines.length === 1 ? 168 : lines.length === 2 ? 156 : 149;
  const lineGap = lines.length === 3 ? 17.5 : 21;
  const fontSize = lines.length === 3 ? 15.5 : 19;

  const textSvg = lines
    .map(
      (ln, idx) =>
        `<text x="130" y="${startY + idx * lineGap}" text-anchor="middle" font-family="'Fredoka','Nunito',sans-serif" font-weight="700" font-size="${fontSize}" letter-spacing="0.4" fill="${textCol}">${esc(ln)}</text>`,
    )
    .join("");

  const raysLeft = isStart
    ? `
      <rect x="-18" y="88" width="22" height="8" rx="4" transform="rotate(24 -7 92)" fill="#FFE047" stroke="#FFF9D6" stroke-width="2" />
      <rect x="-24" y="114" width="24" height="8" rx="4" transform="rotate(2 -12 118)" fill="#FFE047" stroke="#FFF9D6" stroke-width="2" />
      <rect x="-17" y="140" width="22" height="8" rx="4" transform="rotate(-22 -6 144)" fill="#FFE047" stroke="#FFF9D6" stroke-width="2" />
    `
    : "";

  const raysRight = !isStart
    ? `
      <rect x="256" y="88" width="22" height="8" rx="4" transform="rotate(-24 267 92)" fill="#FFE047" stroke="#FFF9D6" stroke-width="2" />
      <rect x="260" y="114" width="24" height="8" rx="4" transform="rotate(-2 272 118)" fill="#FFE047" stroke="#FFF9D6" stroke-width="2" />
      <rect x="255" y="140" width="22" height="8" rx="4" transform="rotate(22 266 144)" fill="#FFE047" stroke="#FFF9D6" stroke-width="2" />
    `
    : "";

  const iconSvg = isStart
    ? `<polygon points="122,107 122,131 144,119" fill="#FFFFFF" stroke="#5313B8" stroke-width="2.5" stroke-linejoin="round" />`
    : `
      <g>
        <circle cx="130" cy="111" r="7.5" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="2.4" />
        <path d="M 116 130 C 116 121.5 144 121.5 144 130 Z" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="2.4" stroke-linejoin="round" />
      </g>
    `;

  return `
    <button
      type="button"
      ${actionAttr}
      data-sfx="${sfxCat}"
      class="paw-cta paw-cta--${kind} is-waiting"
      aria-label="${esc(label)}"
    >
      <svg viewBox="-26 0 312 216" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${fillTop}" />
            <stop offset="100%" stop-color="${fillBot}" />
          </linearGradient>
          <linearGradient id="${rimId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${rimFill}" />
            <stop offset="100%" stop-color="${rimFill}" />
          </linearGradient>
        </defs>

        <g class="paw-cta-rays">
          ${raysLeft}
          ${raysRight}
        </g>

        <!-- Cozy UI chunky 3D bottom ledge -->
        <ellipse cx="130" cy="154" rx="94" ry="52" fill="${rimFill}" />

        <!-- Symmetrical connected 4-toe paw silhouette -->
        <g stroke="${strokeCol}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" fill="${strokeCol}">
          <ellipse cx="52" cy="73" rx="23" ry="27" transform="rotate(-14 52 73)" />
          <ellipse cx="97" cy="48" rx="24" ry="28" transform="rotate(-5 97 48)" />
          <ellipse cx="163" cy="48" rx="24" ry="28" transform="rotate(5 163 48)" />
          <ellipse cx="208" cy="73" rx="23" ry="27" transform="rotate(14 208 73)" />
          <path d="M 38 138 C 38 94 74 75 130 75 C 186 75 222 94 222 138 C 222 180 183 200 130 200 C 77 200 38 180 38 138 Z" />
        </g>

        <!-- Seamless unified gradient fill across toes + palm -->
        <g fill="url(#${gradId})">
          <ellipse cx="52" cy="73" rx="23" ry="27" transform="rotate(-14 52 73)" />
          <ellipse cx="97" cy="48" rx="24" ry="28" transform="rotate(-5 97 48)" />
          <ellipse cx="163" cy="48" rx="24" ry="28" transform="rotate(5 163 48)" />
          <ellipse cx="208" cy="73" rx="23" ry="27" transform="rotate(14 208 73)" />
          <path d="M 38 138 C 38 94 74 75 130 75 C 186 75 222 94 222 138 C 222 180 183 200 130 200 C 77 200 38 180 38 138 Z" />
        </g>

        <!-- Cozy UI inner bottom shade + soft glossy top highlights -->
        <path d="M 46 155 C 62 185 198 185 214 155 C 211 180 178 197 130 197 C 82 197 49 180 46 155 Z" fill="${rimFill}" opacity="0.45" />
        <ellipse cx="44" cy="60" rx="6.5" ry="11" transform="rotate(-24 44 60)" fill="#FFFFFF" opacity="0.45" />
        <ellipse cx="89" cy="34" rx="7" ry="11.5" transform="rotate(-14 89 34)" fill="#FFFFFF" opacity="0.48" />
        <ellipse cx="155" cy="34" rx="7" ry="11.5" transform="rotate(-8 155 34)" fill="#FFFFFF" opacity="0.48" />
        <ellipse cx="202" cy="59" rx="6.5" ry="11" transform="rotate(14 202 59)" fill="#FFFFFF" opacity="0.42" />
        <path d="M 55 123 C 62 100 88 90 124 89" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.4" />

        ${iconSvg}
        ${textSvg}
      </svg>
    </button>
  `;
}

const GoogleLogo = `
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    <path fill="#4285F4" d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.2 3.2l3.4 2.6c2-1.8 2.7-4.6 2.7-8.1z" />
    <path fill="#FBBC05" d="M6 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L2.6 7.1C1.9 8.6 1.5 10.2 1.5 12s.4 3.4 1.1 4.9L6 14.3z" />
    <path fill="#34A853" d="M12 21.8c2.6 0 4.9-.9 6.5-2.4l-3.4-2.6c-.9.6-2 1-3.1 1-2.4 0-4.4-1.6-5.1-3.8L3.5 16.6c1.6 3.1 4.8 5.2 8.5 5.2z" />
  </svg>
`;

function savePendingAuth(email, authMethod) {
  try {
    window.sessionStorage.setItem("pawfsley:draftAuth", JSON.stringify({ email, authMethod }));
  } catch {
    /* ignore storage limits */
  }
}

export function mountWelcomePage(root, signal) {
  let view = "welcome";
  let email = "";
  let password = "";
  let introRevealed =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let videoMuted = true;
  let revealTimer = 0;

  const paintDog = () => {
    const slot = root.querySelector("[data-dog-slot]");
    if (slot) slot.innerHTML = "";
  };

  const startSignup = (chosenEmail, method) => {
    savePendingAuth(chosenEmail, method);
    navigate("/setup");
  };

  const finishLogin = (chosenEmail, method) => {
    const g = getGame();
    if (!g.profile) {
      const fallback = chosenEmail.split("@")[0]?.slice(0, 14) || "Explorer";
      actions.setProfile({ mode: "together", gender: "girl", nickname: fallback, email: chosenEmail, authMethod: method });
    } else {
      actions.setProfile({ ...g.profile, email: chosenEmail || g.profile.email, authMethod: method });
    }
    navigate("/home");
  };

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const returning = g.hydrated && !!g.profile;

    root.innerHTML = `
      <main class="landing-main paw-pattern ${view === "welcome" ? "is-welcome-stage" : ""}">
        ${view === "welcome" ? `
          <div class="welcome-hero-shell animate-pop">
            <div class="welcome-topbar">
              <span class="welcome-pill-tag">
                🐾 Ages 7–11 · Filipino Sign Language
              </span>
              <div class="welcome-topbar-actions">
                ${returning && g.profile ? `
                  <button type="button" data-go-returning style="display:inline-flex;align-items:center;gap:0.4rem;border-radius:9999px;border:2px solid var(--lavender);background:var(--lavender-soft);padding:0.32rem 0.85rem;font-size:0.8125rem;font-weight:700;color:var(--ink);cursor:pointer;box-shadow:var(--shadow-chunky-sm)">
                    <span style="color:var(--brand);display:flex">${icons.sparkles("size-4")}</span>
                    ${esc(t("welcomeBack", { name: g.profile.nickname }))} · <span style="font-weight:800;color:var(--brand);text-decoration:underline">${esc(t("continue"))}</span>
                  </button>
                ` : ""}
                <button type="button" data-welcome-mute data-sfx="toggle" class="welcome-ctrl-btn">
                  ${videoMuted ? (lang === "tl" ? "🔇 Naka-mute" : "🔇 Muted") : lang === "tl" ? "🔊 May Tunog" : "🔊 Sound On"}
                </button>
                <button type="button" data-welcome-skip data-sfx="nav" class="welcome-ctrl-btn" ${introRevealed ? 'style="display:none"' : ""}>
                  ${esc(t("skipStory"))}
                </button>
                <button type="button" data-welcome-replay data-sfx="toggle" class="welcome-ctrl-btn" ${introRevealed ? "" : 'style="display:none"'}>
                  ↻ ${esc(t("replay"))}
                </button>
                <button type="button" data-lang-toggle class="lang-toggle" aria-label="Language">
                  <span class="${lang === "en" ? "is-on" : ""}">ENG</span>
                  <span class="${lang === "tl" ? "is-on" : ""}">TAG</span>
                </button>
              </div>
            </div>

            <section class="welcome-stage-wrap" aria-label="PawFSLey Welcome">
              <div class="welcome-stage">
                <video
                  data-welcome-video
                  class="welcome-video"
                  src="${img.welcomeVideo}"
                  autoplay
                  ${videoMuted ? "muted" : ""}
                  playsinline
                  preload="auto"
                ></video>

                <div class="welcome-paw-layer">
                  ${renderPawCtaButton({
                    kind: "start",
                    actionAttr: "data-go-signup",
                    sfxCat: "primary",
                    label: t("getStarted"),
                  })}
                  ${renderPawCtaButton({
                    kind: "account",
                    actionAttr: "data-go-login",
                    sfxCat: "select",
                    label: t("haveAccount"),
                  })}
                </div>
              </div>
            </section>
          </div>
        ` : `
          <button type="button" data-lang-toggle class="lang-toggle" aria-label="Language">
            <span class="${lang === "en" ? "is-on" : ""}">ENG</span>
            <span class="${lang === "tl" ? "is-on" : ""}">TAG</span>
          </button>
        `}

        ${view === "signup" ? `
          <section class="auth-card animate-pop">
            <div style="margin-bottom:1rem;display:flex;align-items:center;justify-content:space-between">
              <button type="button" data-go-welcome style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.75rem;font-size:0.875rem;font-weight:700;color:var(--ink);cursor:pointer">
                ${icons.arrowLeft("size-4")} ${esc(t("back"))}
              </button>
              <span style="display:inline-flex;align-items:center;gap:0.25rem;border-radius:9999px;background:var(--butter);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                ${icons.userPlus("size-3")} ${esc(t("getStarted"))}
              </span>
            </div>
            <h1 class="font-display" style="font-size:1.75rem;font-weight:800;color:var(--ink)">${esc(t("signUpTitle"))}</h1>
            <p style="margin-top:0.25rem;font-size:0.875rem;color:var(--ink-soft)">${esc(t("signUpSub"))}</p>

            <button type="button" data-google-signup class="btn btn-outline btn-lg w-full" style="margin-top:1.25rem">
              ${GoogleLogo} ${esc(t("continueGoogle"))}
            </button>
            <div style="margin:1rem 0;display:flex;align-items:center;gap:0.75rem;font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--ink-soft)">
              <span style="height:1px;flex:1;background:var(--border)"></span>${esc(t("orWithEmail"))}<span style="height:1px;flex:1;background:var(--border)"></span>
            </div>

            <form data-signup-form style="display:flex;flex-direction:column;gap:0.75rem">
              <div>
                <label for="su-email" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("emailLabel"))}</label>
                <input id="su-email" type="email" required value="${esc(email)}" placeholder="name@example.com" class="auth-input" />
              </div>
              <div>
                <label for="su-pass" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("passwordLabel"))}</label>
                <input id="su-pass" type="password" required minlength="4" value="${esc(password)}" placeholder="••••••" class="auth-input" />
              </div>
              <button type="submit" class="btn btn-brand btn-xl w-full" style="margin-top:0.5rem">
                ${icons.mail("size-5")} ${esc(t("createPassBtn"))}
              </button>
            </form>
          </section>
        ` : ""}

        ${view === "login" ? `
          <section class="auth-card animate-pop">
            <div style="margin-bottom:1rem;display:flex;align-items:center;justify-content:space-between">
              <button type="button" data-go-welcome style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.75rem;font-size:0.875rem;font-weight:700;color:var(--ink);cursor:pointer">
                ${icons.arrowLeft("size-4")} ${esc(t("back"))}
              </button>
              <span style="border-radius:9999px;background:var(--mint);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--forest)">
                ${esc(t("haveAccount"))}
              </span>
            </div>
            <h1 class="font-display" style="font-size:1.75rem;font-weight:800;color:var(--ink)">${esc(t("logInTitle"))}</h1>
            <p style="margin-top:0.25rem;font-size:0.875rem;color:var(--ink-soft)">${esc(t("logInSub"))}</p>

            ${returning && g.profile ? `
              <button type="button" data-quick-login style="margin-top:1rem;display:flex;width:100%;align-items:center;gap:0.75rem;border-radius:1rem;border:2px solid color-mix(in oklab,var(--orange) 45%,transparent);background:var(--butter);padding:0.75rem;text-align:left;box-shadow:var(--shadow-chunky-sm);cursor:pointer">
                <div style="width:3rem;height:3rem;flex-shrink:0;border-radius:9999px;border:2px solid var(--snow);background:var(--surface);overflow:hidden">
                  ${renderPlayerAvatar(undefined, "width:100%;height:100%")}
                </div>
                <div style="min-width:0;flex:1">
                  <p class="font-display" style="font-size:1.125rem;font-weight:800;color:var(--ink)">${esc(g.profile.nickname)}</p>
                  <p style="font-size:0.75rem;font-weight:600;color:var(--brown)">${esc(g.profile.email || t("welcomeBack", { name: g.profile.nickname }))}</p>
                </div>
                <span style="border-radius:0.75rem;background:var(--brand);padding:0.375rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--brand-foreground)">${esc(t("continue"))}</span>
              </button>
            ` : ""}

            <button type="button" data-google-login class="btn btn-outline btn-lg w-full" style="margin-top:1rem">
              ${GoogleLogo} ${esc(t("continueGoogle"))}
            </button>
            <div style="margin:1rem 0;display:flex;align-items:center;gap:0.75rem;font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--ink-soft)">
              <span style="height:1px;flex:1;background:var(--border)"></span>${esc(t("orWithEmail"))}<span style="height:1px;flex:1;background:var(--border)"></span>
            </div>

            <form data-login-form style="display:flex;flex-direction:column;gap:0.75rem">
              <div>
                <label for="li-email" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("emailLabel"))}</label>
                <input id="li-email" type="email" required value="${esc(email)}" placeholder="name@example.com" class="auth-input" />
              </div>
              <div>
                <label for="li-pass" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("passwordLabel"))}</label>
                <input id="li-pass" type="password" required minlength="4" value="${esc(password)}" placeholder="••••••" class="auth-input" />
              </div>
              <button type="submit" class="btn btn-brand btn-xl w-full" style="margin-top:0.5rem">
                ${icons.play("size-5", true)} ${esc(t("logInBtn"))}
              </button>
            </form>
          </section>
        ` : ""}

        <div data-dog-slot></div>
      </main>
    `;

    root.querySelector("[data-lang-toggle]")?.addEventListener("click", () => {
      actions.setSettings({ lang: lang === "en" ? "tl" : "en" });
      paint();
    });
    root.querySelector("[data-go-signup]")?.addEventListener("click", () => {
      view = "signup";
      paint();
    });
    root.querySelector("[data-go-login]")?.addEventListener("click", () => {
      if (g.profile?.email) email = g.profile.email;
      view = "login";
      paint();
    });
    root.querySelector("[data-go-welcome]")?.addEventListener("click", () => {
      view = "welcome";
      paint();
    });
    root.querySelector("[data-go-returning]")?.addEventListener("click", () => navigate("/home"));
    root.querySelector("[data-quick-login]")?.addEventListener("click", () => navigate("/home"));

    root.querySelector("[data-google-signup]")?.addEventListener("click", () => startSignup("explorer@gmail.com", "google"));
    root.querySelector("[data-google-login]")?.addEventListener("click", () => finishLogin("explorer@gmail.com", "google"));

    root.querySelector("#su-email")?.addEventListener("input", (e) => {
      email = e.target.value;
    });
    root.querySelector("#su-pass")?.addEventListener("input", (e) => {
      password = e.target.value;
    });
    root.querySelector("#li-email")?.addEventListener("input", (e) => {
      email = e.target.value;
    });
    root.querySelector("#li-pass")?.addEventListener("input", (e) => {
      password = e.target.value;
    });

    root.querySelector("[data-signup-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      startSignup(email.trim(), "email");
    });
    root.querySelector("[data-login-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      finishLogin(email.trim(), "email");
    });

    paintDog();

    if (view === "welcome") {
      window.clearTimeout(revealTimer);
      const vid = root.querySelector("[data-welcome-video]");
      const skipBtn = root.querySelector("[data-welcome-skip]");
      const replayBtn = root.querySelector("[data-welcome-replay]");
      const muteBtn = root.querySelector("[data-welcome-mute]");
      const pawBtns = root.querySelectorAll(".paw-cta");

      const showButtons = (withSound = false) => {
        window.clearTimeout(revealTimer);
        if (!introRevealed && withSound) sfx.peek();
        introRevealed = true;
        pawBtns.forEach((b) => {
          b.classList.remove("is-waiting");
          b.classList.add("is-revealed");
        });
        if (skipBtn) skipBtn.style.display = "none";
        if (replayBtn) replayBtn.style.display = "inline-flex";
      };

      if (introRevealed) {
        showButtons(false);
        const jumpToEnd = () => {
          if (!vid || !Number.isFinite(vid.duration)) return;
          vid.currentTime = Math.max(0, vid.duration - 0.1);
          vid.pause();
        };
        if (vid && vid.readyState >= 1) jumpToEnd();
        else vid?.addEventListener("loadedmetadata", jumpToEnd, { once: true });
      } else {
        // Fallback timer if browser pauses autoplay cleanly
        revealTimer = window.setTimeout(() => showButtons(false), (INTRO_REVEAL_SECONDS + 1.2) * 1000);
        vid?.play?.().catch(() => showButtons(false));
      }

      if (vid) {
        vid.muted = videoMuted;
        vid.addEventListener("timeupdate", () => {
          if (!introRevealed && vid.currentTime >= INTRO_REVEAL_SECONDS) {
            showButtons(true);
          }
        });
        vid.addEventListener("ended", () => showButtons(true));
        vid.addEventListener("error", () => showButtons(false));
        vid.addEventListener("click", () => {
          if (!introRevealed) {
            if (vid.readyState >= 1) vid.currentTime = INTRO_REVEAL_SECONDS + 0.15;
            showButtons(true);
          }
        });
      }

      muteBtn?.addEventListener("click", () => {
        videoMuted = !videoMuted;
        if (vid) vid.muted = videoMuted;
        muteBtn.textContent = videoMuted
          ? lang === "tl" ? "🔇 Naka-mute" : "🔇 Muted"
          : lang === "tl" ? "🔊 May Tunog" : "🔊 Sound On";
      });

      skipBtn?.addEventListener("click", () => {
        if (vid && vid.readyState >= 1) {
          vid.currentTime = Number.isFinite(vid.duration) ? Math.max(0, vid.duration - 0.1) : INTRO_REVEAL_SECONDS + 0.2;
        }
        showButtons(true);
      });

      replayBtn?.addEventListener("click", () => {
        introRevealed = false;
        pawBtns.forEach((b) => {
          b.classList.remove("is-revealed");
          b.classList.add("is-waiting");
        });
        if (skipBtn) skipBtn.style.display = "inline-flex";
        if (replayBtn) replayBtn.style.display = "none";
        window.clearTimeout(revealTimer);
        revealTimer = window.setTimeout(() => showButtons(false), (INTRO_REVEAL_SECONDS + 1.2) * 1000);
        if (vid) {
          vid.currentTime = 0;
          vid.play?.().catch(() => showButtons(false));
        }
      });
    }
  };

  paint();
  signal.addEventListener("abort", () => {
    window.clearTimeout(revealTimer);
  });
}
