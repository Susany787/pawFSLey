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
  const restImg = isStart ? img.ui.welcomeStart : img.ui.welcomeAccount;
  const pressImg = isStart ? img.ui.welcomeStartPressed : img.ui.welcomeAccountPressed;

  const lines = isStart
    ? label === "MAGSIMULA"
      ? ["MAGSIMULA"]
      : ["GET", "STARTED"]
    : label === "MAY ACCOUNT NA AKO"
      ? ["MAY ACCOUNT", "NA AKO"]
      : ["I ALREADY", "HAVE AN", "ACCOUNT"];

  const iconSvg = isStart
    ? `<svg class="paw-cta-icon" viewBox="0 0 28 28" aria-hidden="true"><polygon points="6,3 6,25 24,14" fill="#FFFFFF" stroke="#5313B8" stroke-width="2.5" stroke-linejoin="round" /></svg>`
    : `<svg class="paw-cta-icon" viewBox="0 0 32 30" aria-hidden="true"><circle cx="16" cy="9.5" r="5.5" fill="#FFFFFF" stroke="#4D1988" stroke-width="2.4" /><path d="M 5 26 C 5 18.5 27 18.5 27 26 Z" fill="#FFFFFF" stroke="#4D1988" stroke-width="2.4" stroke-linejoin="round" /></svg>`;

  const labelHtml = lines.map((ln) => `<span>${esc(ln)}</span>`).join("");

  return `
    <button
      type="button"
      ${actionAttr}
      data-sfx="${sfxCat}"
      class="paw-cta paw-cta--${kind} is-waiting"
      aria-label="${esc(label)}"
    >
      <span class="paw-cta-sprite">
        <img class="paw-cta-img-rest" src="${esc(restImg)}" alt="" draggable="false" />
        <img class="paw-cta-img-press" src="${esc(pressImg)}" alt="" draggable="false" />
        <span class="paw-cta-content">
          ${iconSvg}
          <span class="paw-cta-label ${lines.length === 3 ? "is-3line" : ""}">${labelHtml}</span>
        </span>
      </span>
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
      pawBtns.forEach((b) => {
        b.addEventListener("pointerdown", () => b.classList.add("is-pressed"));
        const release = () => b.classList.remove("is-pressed");
        b.addEventListener("pointerup", release);
        b.addEventListener("pointerleave", release);
        b.addEventListener("pointercancel", release);
      });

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
