import { validateUsernameFormat } from "./pawpass.js";

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const EMAIL_RE = /^[^\s@<>]{1,64}@[^\s@<>]{1,120}\.[^\s@<>]{2,24}$/;

const ALLOWED_GENDERS = new Set(["girl", "boy"]);
const ALLOWED_MODES = new Set(["together", "solo"]);
const ALLOWED_AUTH_METHODS = new Set(["email", "pawpass", "guest"]);
const ALLOWED_LANGS = new Set(["en", "tl"]);
const ALLOWED_PRACTICE_MODES = new Set([
  "name-the-sign",
  "sign-selection",
  "match-pairs",
  "build-conversation",
]);

const BLOCKED_TOP_FILES = new Set([
  "server.js",
  "package.json",
  "package-lock.json",
  "readme.md",
  "security.md",
  "_headers",
  "netlify.toml",
  "wrangler.jsonc",
  "wrangler.phase2a.jsonc",
  "wrangler.phase2a.local.jsonc",
]);

const BLOCKED_TOP_DIRS = new Set(["tests", "node_modules", "dist", "scripts", "worker", "migrations"]);

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export const SECURITY_HEADERS = Object.freeze({
  "content-security-policy": CONTENT_SECURITY_POLICY,
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
  "x-permitted-cross-domain-policies": "none",
});

export function sanitizeText(value, maxLength = 64) {
  if (typeof value !== "string") return "";
  return value.replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function sanitizeEmail(value) {
  const clean = sanitizeText(value, 180).toLowerCase();
  if (!clean) return undefined;
  return EMAIL_RE.test(clean) ? clean : undefined;
}

export function sanitizeProfile(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const nickname = sanitizeText(raw.nickname, 16);
  const gender = ALLOWED_GENDERS.has(raw.gender) ? raw.gender : null;
  if (!nickname || !gender) return null;

  const profile = {
    mode: ALLOWED_MODES.has(raw.mode) ? raw.mode : "together",
    gender,
    nickname,
  };
  const username = validateUsernameFormat(raw.username);
  if (username.valid) profile.username = username.clean;
  const email = sanitizeEmail(raw.email);
  if (email) profile.email = email;
  if (ALLOWED_AUTH_METHODS.has(raw.authMethod)) {
    profile.authMethod = raw.authMethod;
  }
  return profile;
}

export function sanitizeSettings(raw, fallback = { sound: true, lang: "en" }) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    sound: typeof src.sound === "boolean" ? src.sound : fallback.sound,
    lang: ALLOWED_LANGS.has(src.lang) ? src.lang : fallback.lang,
  };
}

export function sanitizeStoredState(raw, defaults, limits = {}) {
  const base = structuredClone(defaults);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

  const maxLevels = Number.isInteger(limits.maxLevels) ? limits.maxLevels : 10;
  const maxHearts = Number.isInteger(limits.maxHearts) ? limits.maxHearts : 5;
  const validBadgeIds = limits.validBadgeIds instanceof Set ? limits.validBadgeIds : null;
  const validSignIds = limits.validSignIds instanceof Set ? limits.validSignIds : null;
  const maxSigns =
    Number.isInteger(limits.maxSigns) && limits.maxSigns > 0
      ? limits.maxSigns
      : validSignIds
        ? validSignIds.size
        : 500;

  const completedLevels = Array.isArray(raw.completedLevels)
    ? Array.from(
        new Set(
          raw.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= maxLevels),
        ),
      ).sort((a, b) => a - b)
    : [];

  const learnedSigns = Array.isArray(raw.learnedSigns)
    ? Array.from(
        new Set(
          raw.learnedSigns
            .map((id) => sanitizeText(id, 48))
            .filter((id) => (validSignIds ? validSignIds.has(id) : /^[a-z0-9_-]+$/i.test(id))),
        ),
      ).slice(0, maxSigns)
    : [];

  const badges = Array.isArray(raw.badges)
    ? Array.from(
        new Set(
          raw.badges
            .map((id) => sanitizeText(id, 48))
            .filter((id) => (validBadgeIds ? validBadgeIds.has(id) : /^[a-z0-9_-]+$/i.test(id))),
        ),
      )
    : [];

  const rawHearts = Number(raw.hearts);
  const hearts = Number.isInteger(rawHearts)
    ? Math.max(0, Math.min(maxHearts, rawHearts))
    : maxHearts;

  const restoreAt =
    typeof raw.restoreAt === "number" && Number.isFinite(raw.restoreAt) && raw.restoreAt > 0
      ? raw.restoreAt
      : null;

  const rawStreak = raw.streak && typeof raw.streak === "object" ? raw.streak : {};
  const isoDayRe = /^\d{4}-\d{2}-\d{2}$/;
  const streakCount =
    Number.isInteger(rawStreak.count) && rawStreak.count >= 0 ? Math.min(rawStreak.count, 3650) : 0;
  const lastDate =
    typeof rawStreak.lastDate === "string" && isoDayRe.test(rawStreak.lastDate)
      ? rawStreak.lastDate
      : null;
  const activeDays = Array.isArray(rawStreak.activeDays)
    ? Array.from(
        new Set(rawStreak.activeDays.filter((d) => typeof d === "string" && isoDayRe.test(d))),
      ).slice(-60)
    : [];

  const rawQuest = raw.quest && typeof raw.quest === "object" ? raw.quest : {};
  const questDate =
    typeof rawQuest.date === "string" && isoDayRe.test(rawQuest.date) ? rawQuest.date : "";
  const questDone = Array.isArray(rawQuest.done)
    ? Array.from(new Set(rawQuest.done.filter((m) => ALLOWED_PRACTICE_MODES.has(m))))
    : [];

  const levelProgress = {};
  const rawProgress =
    raw.levelProgress && typeof raw.levelProgress === "object" && !Array.isArray(raw.levelProgress)
      ? raw.levelProgress
      : {};
  const clampInt = (v, max = 100) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 ? Math.min(n, max) : 0;
  };
  for (const [key, entry] of Object.entries(rawProgress)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id < 1 || id > maxLevels || String(id) !== key) continue;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const phaseIndex = clampInt(entry.phaseIndex, 20);
    const highestStepIndex = Math.max(phaseIndex, clampInt(entry.highestStepIndex, 20));
    const storyPage = clampInt(entry.storyPage, 50);
    const storyFurthest = Math.max(storyPage, clampInt(entry.storyFurthest, 50));
    const lessonIndex = clampInt(entry.lessonIndex, 100);
    const lessonFurthest = Math.max(lessonIndex, clampInt(entry.lessonFurthest, 100));
    const updatedAt =
      typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt) && entry.updatedAt > 0
        ? entry.updatedAt
        : 0;
    levelProgress[key] = {
      phaseIndex,
      highestStepIndex,
      storyPage,
      storyFurthest,
      lessonIndex,
      lessonFurthest,
      updatedAt,
    };
  }

  return {
    ...base,
    profile: sanitizeProfile(raw.profile),
    completedLevels,
    learnedSigns,
    badges,
    hearts,
    restoreAt,
    streak: { count: streakCount, lastDate, activeDays },
    quest: { date: questDate, done: questDone },
    levelProgress,
    settings: sanitizeSettings(raw.settings, base.settings),
  };
}

export function safeExternalUrl(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.replace(CONTROL_CHARS_RE, "").trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") || trimmed.startsWith("./") || trimmed.startsWith("#")) {
    return trimmed.startsWith("//") ? null : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isPublicAssetPath(pathname) {
  return pathname === "/" || pathname === "/index.html" || pathname === "/favicon.ico" ||
    /^\/js\/.+\.js$/i.test(pathname) || /^\/css\/.+\.css$/i.test(pathname) ||
    /^\/assets\/.+\.(?:png|jpe?g|svg|mp4|webm|gif|webp)$/i.test(pathname);
}

export function isBlockedPath(pathname) {
  if (typeof pathname !== "string") return true;
  if (pathname.includes("\0") || pathname.includes("\\")) return true;

  const segments = pathname.split("/").filter(Boolean);
  for (const seg of segments) {
    if (seg.startsWith(".") || seg.includes(":") || /[. ]$/.test(seg)) {
      return true;
    }
  }
  if (segments.length === 0) return false;

  const first = segments[0].toLowerCase();
  if (BLOCKED_TOP_DIRS.has(first)) return true;
  if (segments.length === 1 && BLOCKED_TOP_FILES.has(first)) return true;
  return pathname.includes(".") && !isPublicAssetPath(pathname);
}

export function createRateLimiter({ windowMs = 60_000, maxRequests = 60 } = {}) {
  const buckets = new Map();

  return function checkLimit(key, now = Date.now()) {
    const id = String(key || "unknown");
    let bucket = buckets.get(id);
    if (!bucket || now - bucket.start >= windowMs) {
      bucket = { count: 0, start: now };
      buckets.set(id, bucket);
    }
    bucket.count += 1;

    if (buckets.size > 1000) {
      for (const [k, b] of buckets.entries()) {
        if (now - b.start >= windowMs) buckets.delete(k);
      }
    }

    const allowed = bucket.count <= maxRequests;
    const remaining = Math.max(0, maxRequests - bucket.count);
    const retryAfterSec = Math.max(1, Math.ceil((bucket.start + windowMs - now) / 1000));
    return { allowed, remaining, retryAfterSec };
  };
}
