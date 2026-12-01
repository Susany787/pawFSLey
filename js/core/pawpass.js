// Security-hardened Paw Pass account, salted SHA-256 secret hashing,
// 3-Secret-Sticker + Backup-Code recovery, lockout protection, and PNG Pass Card export.

const ACCOUNTS_KEY = "pawfsley:accounts-v1";
const LOCKOUT_KEY = "pawfsley:auth-lockout-v1";

export const STICKER_REQUIRED_COUNT = 3;
export const MAX_AUTH_ATTEMPTS = 3;
export const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const USERNAME_RE = /^[a-zA-Z0-9_-]{2,16}$/;
const PIN_RE = /^\d{4}$/;
const BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const SECRET_STICKERS = [
  {
    id: "mango",
    labelEn: "Mango",
    labelTl: "Mangga",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M40 16 C48 11 55 15 56 23 C49 24 44 22 40 16 Z" fill="#63C754" stroke="#5E3822" stroke-width="3.2" stroke-linejoin="round"/><path d="M36 16 C22 18 14 31 15 44 C16 53 26 56 36 51 C47 45 50 32 45 21 C43 17 40 15.5 36 16 Z" fill="#FFB22C" stroke="#5E3822" stroke-width="3.4" stroke-linejoin="round"/><path d="M24 27 C20 33 20 40 22 44" stroke="#FFE17D" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  },
  {
    id: "sun",
    labelEn: "Sun",
    labelTl: "Araw",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke="#FF9B1A" stroke-width="4" stroke-linecap="round"><path d="M32 6 V12 M32 52 V58 M6 32 H12 M52 32 H58 M13.5 13.5 L18 18 M46 46 L50.5 50.5 M50.5 13.5 L46 18 M18 46 L13.5 50.5"/></g><circle cx="32" cy="32" r="15.5" fill="#FFD93D" stroke="#5E3822" stroke-width="3.2"/><circle cx="26.5" cy="30.5" r="2.2" fill="#5E3822"/><circle cx="37.5" cy="30.5" r="2.2" fill="#5E3822"/><path d="M28 36 C29.5 38.5 34.5 38.5 36 36" stroke="#5E3822" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="22.5" cy="34.5" rx="2.6" ry="1.6" fill="#FF9EB0"/><ellipse cx="41.5" cy="34.5" rx="2.6" ry="1.6" fill="#FF9EB0"/></svg>`,
  },
  {
    id: "butterfly",
    labelEn: "Butterfly",
    labelTl: "Paruparo",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M31 30 C23 14 8 15 9 29 C10 37 19 39 27 36 C19 40 13 48 20 53 C26 57 31 49 31 40 Z" fill="#FF6FA5" stroke="#5E3822" stroke-width="3.2" stroke-linejoin="round"/><path d="M33 30 C41 14 56 15 55 29 C54 37 45 39 37 36 C45 40 51 48 44 53 C38 57 33 49 33 40 Z" fill="#FF6FA5" stroke="#5E3822" stroke-width="3.2" stroke-linejoin="round"/><circle cx="18" cy="27" r="4.5" fill="#FFE066"/><circle cx="46" cy="27" r="4.5" fill="#FFE066"/><rect x="29" y="21" width="6" height="25" rx="3" fill="#7D54D6" stroke="#5E3822" stroke-width="2.8"/><path d="M30 21 C27 14 23 12 20 13 M34 21 C37 14 41 12 44 13" stroke="#5E3822" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  },
  {
    id: "rainbow",
    labelEn: "Rainbow",
    labelTl: "Bahaghari",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 44 A20 20 0 0 1 52 44" stroke="#FF647C" stroke-width="6.5" stroke-linecap="round"/><path d="M18 44 A14 14 0 0 1 46 44" stroke="#FFD646" stroke-width="6" stroke-linecap="round"/><path d="M24 44 A8 8 0 0 1 40 44" stroke="#45C8F5" stroke-width="5.5" stroke-linecap="round"/><path d="M12 44 A20 20 0 0 1 52 44" stroke="#5E3822" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/><path d="M8 46 C6 41 11 38 15 40 C17 36 24 37 25 42 C28 43 28 49 23 49 H11 C8 49 7 47.5 8 46 Z" fill="#FFFDF8" stroke="#5E3822" stroke-width="2.8" stroke-linejoin="round"/><path d="M39 46 C37 41 42 38 46 40 C48 36 55 37 56 42 C59 43 59 49 54 49 H42 C39 49 38 47.5 39 46 Z" fill="#FFFDF8" stroke="#5E3822" stroke-width="2.8" stroke-linejoin="round"/></svg>`,
  },
  {
    id: "star",
    labelEn: "Star",
    labelTl: "Bituin",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 9 L38.5 22.5 L53.5 24.5 L42.5 35 L45.2 50 L32 42.8 L18.8 50 L21.5 35 L10.5 24.5 L25.5 22.5 Z" fill="#FFE047" stroke="#5E3822" stroke-width="3.4" stroke-linejoin="round"/><circle cx="27" cy="31.5" r="2.2" fill="#5E3822"/><circle cx="37" cy="31.5" r="2.2" fill="#5E3822"/><path d="M29 36.2 C30.5 38.2 33.5 38.2 35 36.2" stroke="#5E3822" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  },
  {
    id: "heart",
    labelEn: "Heart",
    labelTl: "Puso",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 53 C32 53 11 40 11 25 C11 17 17 12 24 12 C28.2 12 31 14.5 32 17.5 C33 14.5 35.8 12 40 12 C47 12 53 17 53 25 C53 40 32 53 32 53 Z" fill="#FF6680" stroke="#5E3822" stroke-width="3.4" stroke-linejoin="round"/><path d="M18.5 22 C19.5 18.5 22.5 17 25 17.5" stroke="#FFB6C4" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  },
  {
    id: "flower",
    labelEn: "Flower",
    labelTl: "Bulaklak",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 36 V56" stroke="#4EB856" stroke-width="4.5" stroke-linecap="round"/><path d="M32 49 C24 48 18 45 17 41 C23 40 28 43 32 49 Z" fill="#63C754" stroke="#5E3822" stroke-width="2.8" stroke-linejoin="round"/><path d="M32 49 C40 48 46 45 47 41 C41 40 36 43 32 49 Z" fill="#63C754" stroke="#5E3822" stroke-width="2.8" stroke-linejoin="round"/><g fill="#B388FF" stroke="#5E3822" stroke-width="3"><circle cx="32" cy="16" r="8"/><circle cx="43" cy="24" r="8"/><circle cx="39" cy="36" r="8"/><circle cx="25" cy="36" r="8"/><circle cx="21" cy="24" r="8"/></g><circle cx="32" cy="27" r="7.5" fill="#FFD93D" stroke="#5E3822" stroke-width="3"/></svg>`,
  },
  {
    id: "paw",
    labelEn: "Paw Print",
    labelTl: "Bakas ng Paa",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="41" rx="14.5" ry="11.5" fill="#F6B99B" stroke="#5E3822" stroke-width="3.4"/><circle cx="15.5" cy="27" r="6" fill="#F6B99B" stroke="#5E3822" stroke-width="3.2"/><circle cx="26.5" cy="18" r="6.5" fill="#F6B99B" stroke="#5E3822" stroke-width="3.2"/><circle cx="38.5" cy="18" r="6.5" fill="#F6B99B" stroke="#5E3822" stroke-width="3.2"/><circle cx="49" cy="27" r="6" fill="#F6B99B" stroke="#5E3822" stroke-width="3.2"/></svg>`,
  },
];

const VALID_STICKER_IDS = new Set(SECRET_STICKERS.map((s) => s.id));

export function getStickerById(id) {
  return SECRET_STICKERS.find((s) => s.id === id) || null;
}

function getStorage(customStorage) {
  if (customStorage) return customStorage;
  if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  return null;
}

function readJson(key, fallback, customStorage) {
  const store = getStorage(customStorage);
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value, customStorage) {
  const store = getStorage(customStorage);
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
}

function randomBytes(length) {
  const arr = new Uint8Array(length);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return arr;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashSecret(salt, domain, value) {
  const payload = `${salt}:${domain}:${String(value)}`;
  const data = new TextEncoder().encode(payload);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeUsername(raw) {
  return String(raw ?? "").trim().replace(/\s+/g, "");
}

export function validateUsernameFormat(raw) {
  const clean = normalizeUsername(raw);
  if (!clean) return { valid: false, clean, reason: "empty" };
  if (clean.length < 2) return { valid: false, clean, reason: "short" };
  if (clean.length > 16) return { valid: false, clean, reason: "long" };
  if (!USERNAME_RE.test(clean)) return { valid: false, clean, reason: "chars" };
  return { valid: true, clean, reason: null };
}

export function generateBackupCode() {
  const bytes = randomBytes(3);
  let suffix = "";
  for (let i = 0; i < 3; i++) {
    suffix += BACKUP_ALPHABET[bytes[i] % BACKUP_ALPHABET.length];
  }
  return `PAW-${suffix}`;
}

export function checkUsernameAvailability(raw, customStorage) {
  const check = validateUsernameFormat(raw);
  if (!check.valid) {
    return { valid: false, available: false, clean: check.clean, reason: check.reason, suggestions: [] };
  }
  const accounts = readJson(ACCOUNTS_KEY, {}, customStorage);
  const key = check.clean.toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(accounts, key)) {
    return { valid: true, available: true, clean: check.clean, reason: null, suggestions: [] };
  }

  const base = check.clean.slice(0, 11);
  const candidates = [`${base}7`, `${base}Star`, `${base}Paw`, `${base}24`, `Sunny${base.slice(0, 10)}`, `${base}99`];
  const suggestions = [];
  for (const cand of candidates) {
    const trimmed = cand.slice(0, 16);
    if (USERNAME_RE.test(trimmed) && !Object.prototype.hasOwnProperty.call(accounts, trimmed.toLowerCase())) {
      suggestions.push(trimmed);
      if (suggestions.length === 3) break;
    }
  }
  return { valid: true, available: false, clean: check.clean, reason: "taken", suggestions };
}

function getLockState(bucket, key, now, customStorage) {
  const all = readJson(LOCKOUT_KEY, {}, customStorage);
  const id = `${bucket}:${key}`;
  const entry = all[id] || { fails: 0, lockedUntil: 0 };
  if (entry.lockedUntil > now) {
    return {
      locked: true,
      remainingMs: entry.lockedUntil - now,
      remainingMin: Math.max(1, Math.ceil((entry.lockedUntil - now) / 60000)),
      fails: entry.fails,
    };
  }
  if (entry.lockedUntil && entry.lockedUntil <= now) {
    entry.fails = 0;
    entry.lockedUntil = 0;
    all[id] = entry;
    writeJson(LOCKOUT_KEY, all, customStorage);
  }
  return { locked: false, remainingMs: 0, remainingMin: 0, fails: entry.fails };
}

function recordFailure(bucket, key, now, customStorage) {
  const all = readJson(LOCKOUT_KEY, {}, customStorage);
  const id = `${bucket}:${key}`;
  const entry = all[id] || { fails: 0, lockedUntil: 0 };
  entry.fails = (entry.fails || 0) + 1;
  if (entry.fails >= MAX_AUTH_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
  }
  all[id] = entry;
  writeJson(LOCKOUT_KEY, all, customStorage);
  return {
    locked: entry.lockedUntil > now,
    attemptsLeft: Math.max(0, MAX_AUTH_ATTEMPTS - entry.fails),
    remainingMin: entry.lockedUntil > now ? Math.ceil(LOCKOUT_MS / 60000) : 0,
  };
}

function clearFailures(bucket, key, customStorage) {
  const all = readJson(LOCKOUT_KEY, {}, customStorage);
  const id = `${bucket}:${key}`;
  if (all[id]) {
    delete all[id];
    writeJson(LOCKOUT_KEY, all, customStorage);
  }
}

export async function createPawPassAccount({ username, pin, stickers }, { storage, now = Date.now() } = {}) {
  const avail = checkUsernameAvailability(username, storage);
  if (!avail.valid) return { ok: false, error: avail.reason };
  if (!avail.available) return { ok: false, error: "taken", suggestions: avail.suggestions };
  if (!PIN_RE.test(String(pin ?? ""))) return { ok: false, error: "invalid_pin" };
  if (!Array.isArray(stickers) || stickers.length !== STICKER_REQUIRED_COUNT || !stickers.every((id) => VALID_STICKER_IDS.has(id))) {
    return { ok: false, error: "invalid_stickers" };
  }

  const salt = bytesToHex(randomBytes(16));
  const backupCode = generateBackupCode();
  const [pinHash, stickerHash, backupHash] = await Promise.all([
    hashSecret(salt, "pin", String(pin)),
    hashSecret(salt, "stickers", stickers.join("|")),
    hashSecret(salt, "backup", backupCode.toUpperCase()),
  ]);

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const key = avail.clean.toLowerCase();
  accounts[key] = {
    username: avail.clean,
    salt,
    pinHash,
    stickerHash,
    backupHash,
    createdAt: now,
    updatedAt: now,
  };
  writeJson(ACCOUNTS_KEY, accounts, storage);

  return {
    ok: true,
    username: avail.clean,
    backupCode,
  };
}

export async function loginPawPass({ username, pin }, { storage, now = Date.now() } = {}) {
  const clean = normalizeUsername(username);
  const key = clean.toLowerCase();
  if (!clean || !PIN_RE.test(String(pin ?? ""))) {
    return { ok: false, error: "mismatch" };
  }

  const lock = getLockState("login", key, now, storage);
  if (lock.locked) {
    return { ok: false, error: "locked", remainingMin: lock.remainingMin };
  }

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const record = Object.prototype.hasOwnProperty.call(accounts, key) ? accounts[key] : null;
  if (!record) {
    // Still compute a dummy hash to avoid obvious timing differences and enforce lockout cleanly
    await hashSecret("0000000000000000", "pin", String(pin));
    const res = recordFailure("login", key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  const candidateHash = await hashSecret(record.salt, "pin", String(pin));
  if (!safeEqual(candidateHash, record.pinHash)) {
    const res = recordFailure("login", key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  clearFailures("login", key, storage);
  return { ok: true, username: record.username };
}

export async function verifyRecovery({ username, stickers, backupCode }, { storage, now = Date.now() } = {}) {
  const clean = normalizeUsername(username);
  const key = clean.toLowerCase();
  if (!clean) return { ok: false, error: "mismatch" };

  const usingBackup = typeof backupCode === "string" && backupCode.trim().length > 0;
  if (!usingBackup) {
    if (!Array.isArray(stickers) || stickers.length !== STICKER_REQUIRED_COUNT || !stickers.every((id) => VALID_STICKER_IDS.has(id))) {
      return { ok: false, error: "mismatch" };
    }
    const lock = getLockState("recover", key, now, storage);
    if (lock.locked) {
      return { ok: false, error: "locked", remainingMin: lock.remainingMin };
    }
  }

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const record = Object.prototype.hasOwnProperty.call(accounts, key) ? accounts[key] : null;
  if (!record) {
    await hashSecret("0000000000000000", "stickers", "dummy");
    if (!usingBackup) {
      const res = recordFailure("recover", key, now, storage);
      return res.locked
        ? { ok: false, error: "locked", remainingMin: res.remainingMin }
        : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
    }
    return { ok: false, error: "mismatch" };
  }

  if (usingBackup) {
    const normalizedCode = backupCode.trim().toUpperCase();
    const candidateHash = await hashSecret(record.salt, "backup", normalizedCode);
    if (!safeEqual(candidateHash, record.backupHash)) {
      return { ok: false, error: "mismatch" };
    }
    clearFailures("recover", key, storage);
    clearFailures("login", key, storage);
    return { ok: true, username: record.username };
  }

  const candidateHash = await hashSecret(record.salt, "stickers", stickers.join("|"));
  if (!safeEqual(candidateHash, record.stickerHash)) {
    const res = recordFailure("recover", key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  clearFailures("recover", key, storage);
  clearFailures("login", key, storage);
  return { ok: true, username: record.username };
}

export async function resetPawPassPin({ username, newPin }, { storage, now = Date.now() } = {}) {
  const clean = normalizeUsername(username);
  const key = clean.toLowerCase();
  if (!clean || !PIN_RE.test(String(newPin ?? ""))) return { ok: false, error: "invalid_pin" };

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const record = Object.prototype.hasOwnProperty.call(accounts, key) ? accounts[key] : null;
  if (!record) return { ok: false, error: "not_found" };

  record.pinHash = await hashSecret(record.salt, "pin", String(newPin));
  record.updatedAt = now;
  accounts[key] = record;
  writeJson(ACCOUNTS_KEY, accounts, storage);
  clearFailures("login", key, storage);
  return { ok: true, username: record.username };
}

export function listSavedUsernames(customStorage) {
  const accounts = readJson(ACCOUNTS_KEY, {}, customStorage);
  return Object.values(accounts)
    .map((a) => a.username)
    .filter(Boolean);
}

function loadImage(src) {
  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function downloadPawPassPng({
  username,
  pin,
  stickers,
  backupCode,
  parsleySrc,
  logoSrc = "./assets/logo.png",
  stampSrc = "./assets/ui/library/stamp_gold.png",
}) {
  const W = 1200;
  const H = 640;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Soft blush backdrop
  ctx.fillStyle = "#FFF0F6";
  ctx.fillRect(0, 0, W, H);

  const tx = 56;
  const ty = 54;
  const tw = W - 112;
  const th = H - 108;
  const stubW = 318;
  const seamX = tx + tw - stubW;
  const headH = 104;

  // Flat-matte 2-tone outer drop lip
  roundRectPath(ctx, tx, ty + 10, tw, th, 38);
  ctx.fillStyle = "#D1A35D";
  ctx.fill();

  // Clip inside main ticket shell
  ctx.save();
  roundRectPath(ctx, tx, ty, tw, th, 38);
  ctx.clip();

  // Main paper + golden stub paper
  ctx.fillStyle = "#FFFDF6";
  ctx.fillRect(tx, ty, tw - stubW, th);
  ctx.fillStyle = "#FFF6D8";
  ctx.fillRect(seamX, ty, stubW, th);

  // Header bands (royal purple main + golden stub)
  ctx.fillStyle = "#6A42C8";
  ctx.fillRect(tx, ty, tw - stubW, headH);
  ctx.fillStyle = "#4D2BA3";
  ctx.fillRect(tx, ty + headH - 7, tw - stubW, 7);

  ctx.fillStyle = "#F3BA3F";
  ctx.fillRect(seamX, ty, stubW, headH);
  ctx.fillStyle = "#D4961A";
  ctx.fillRect(seamX, ty + headH - 7, stubW, 7);

  // Subtle diagonal stripes on header bands
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 10;
  for (let sx = tx - headH; sx < tx + tw + headH; sx += 28) {
    ctx.beginPath();
    ctx.moveTo(sx, ty + headH);
    ctx.lineTo(sx + headH, ty);
    ctx.stroke();
  }
  ctx.restore();

  // Vertical dashed perforation seam
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#D8B272";
  ctx.beginPath();
  ctx.moveTo(seamX, ty + 20);
  ctx.lineTo(seamX, ty + th - 20);
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end clip

  // Outer warm tan border
  roundRectPath(ctx, tx, ty, tw, th, 38);
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#E2BC84";
  ctx.stroke();

  // Top & Bottom semicircular perforation notches
  const drawNotch = (cx, cy, startA, endA) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 22, startA, endA);
    ctx.fillStyle = "#FFF0F6";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#E2BC84";
    ctx.stroke();
    ctx.restore();
  };
  drawNotch(seamX, ty, 0, Math.PI);
  drawNotch(seamX, ty + th, Math.PI, Math.PI * 2);

  // Load images in parallel
  const [parsleyImg, logoImg, stampImg, ...stickerImgs] = await Promise.all([
    loadImage(parsleySrc),
    loadImage(logoSrc),
    loadImage(stampSrc),
    ...(stickers || []).map(async (id) => {
      const item = getStickerById(id);
      if (!item) return null;
      return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`);
    }),
  ]);

  // Header Logo + Brand Title
  if (logoImg) {
    ctx.drawImage(logoImg, tx + 28, ty + 18, 66, 66);
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 30px Fredoka, Nunito, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("PAWFSLEY EXPLORER PASS", tx + 110, ty + 42);
  ctx.fillStyle = "#E3D6FF";
  ctx.font = "700 16px Fredoka, Nunito, sans-serif";
  ctx.fillText("FSL STORYBOOK • CLUB ID", tx + 110, ty + 73);

  // Verified pill in main header
  roundRectPath(ctx, seamX - 134, ty + 32, 108, 36, 18);
  ctx.fillStyle = "#1DB88F";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#FFFFFF";
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VERIFIED", seamX - 80, ty + 51);

  // Stub Header
  ctx.fillStyle = "#422500";
  ctx.font = "800 22px Fredoka, Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BACKUP STUB", seamX + stubW / 2, ty + 50);

  // Left Sky-Window Portrait Box
  const px = tx + 38;
  const py = ty + headH + 40;
  const pw = 232;
  const ph = 224;
  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 28);
  ctx.clip();
  ctx.fillStyle = "#D8F1FF";
  ctx.fillRect(px, py, pw, ph);
  // Soft clouds + sun + meadow hill
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(px + 52, py + 54, 34, 0, Math.PI * 2);
  ctx.arc(px + 86, py + 58, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFF4B8";
  ctx.beginPath();
  ctx.arc(px + 184, py + 46, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#B9E8A8";
  ctx.beginPath();
  ctx.ellipse(px + pw / 2, py + ph + 16, 130, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  if (parsleyImg) {
    const scale = Math.min((pw - 18) / parsleyImg.width, (ph - 16) / parsleyImg.height);
    const dw = parsleyImg.width * scale;
    const dh = parsleyImg.height * scale;
    ctx.drawImage(parsleyImg, px + (pw - dw) / 2, py + ph - dh + 4, dw, dh);
  }
  ctx.restore();

  roundRectPath(ctx, px, py, pw, ph, 28);
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#9AD3F5";
  ctx.stroke();

  // Portrait tag pill
  roundRectPath(ctx, px + 26, py + ph + 16, pw - 52, 34, 17);
  ctx.fillStyle = "#EEF9F4";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#96DFC3";
  ctx.stroke();
  ctx.fillStyle = "#137052";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PARSLEY'S BUDDY", px + pw / 2, py + ph + 34);

  // Main Pass Right Column — Typographic Hierarchy
  const rx = px + pw + 38;
  ctx.textAlign = "left";

  // 1. Explorer Name
  ctx.fillStyle = "#6B569E";
  ctx.font = "800 16px Fredoka, Nunito, sans-serif";
  ctx.fillText("EXPLORER NAME", rx, py + 12);
  ctx.fillStyle = "#24125F";
  ctx.font = "800 44px Fredoka, Nunito, sans-serif";
  ctx.fillText(String(username), rx, py + 56);

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "#DFD1F8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx, py + 92);
  ctx.lineTo(seamX - 36, py + 92);
  ctx.stroke();
  ctx.restore();

  // 2. 4-Digit Secret Code
  ctx.fillStyle = "#6B569E";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.fillText("4-DIGIT SECRET CODE", rx, py + 122);
  const digits = String(pin).padEnd(4, "•").slice(0, 4).split("");
  digits.forEach((d, idx) => {
    const dx = rx + idx * 78;
    const dy = py + 140;
    roundRectPath(ctx, dx, dy + 4, 64, 60, 16);
    ctx.fillStyle = "#D5C7F5";
    ctx.fill();
    roundRectPath(ctx, dx, dy, 64, 60, 16);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#BFAEF0";
    ctx.stroke();
    ctx.fillStyle = "#261569";
    ctx.font = "800 32px Fredoka, Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(d, dx + 32, dy + 32);
    ctx.textAlign = "left";
  });

  // 3. 3 Secret Stickers (Color-coded: #1 Purple, #2 Mint, #3 Sky-Blue)
  const pickPalette = [
    { border: "#7750D6", bg: "#F6F1FF", lip: "#5B37B5" },
    { border: "#1DB88F", bg: "#EEFCF7", lip: "#128C6C" },
    { border: "#36A8E8", bg: "#EEF8FF", lip: "#1D86C4" },
  ];
  ctx.fillStyle = "#6B569E";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.fillText("3 SECRET STICKERS", rx, py + 230);
  stickerImgs.forEach((sim, idx) => {
    const pal = pickPalette[idx % pickPalette.length];
    const sx = rx + idx * 106;
    const sy = py + 248;
    roundRectPath(ctx, sx, sy + 4, 72, 66, 18);
    ctx.fillStyle = pal.lip;
    ctx.fill();
    roundRectPath(ctx, sx, sy, 72, 66, 18);
    ctx.fillStyle = pal.bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.border;
    ctx.stroke();
    if (sim) ctx.drawImage(sim, sx + 13, sy + 10, 46, 46);
    // Number badge dot
    ctx.beginPath();
    ctx.arc(sx + 68, sy + 4, 14, 0, Math.PI * 2);
    ctx.fillStyle = pal.border;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 15px Fredoka, Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(idx + 1), sx + 68, sy + 5);
    ctx.textAlign = "left";
    if (idx < stickerImgs.length - 1) {
      ctx.fillStyle = "#8262CF";
      ctx.font = "800 26px Fredoka, Nunito, sans-serif";
      ctx.fillText("+", sx + 82, sy + 35);
    }
  });

  // Right Backup Stub Content
  const stubCx = seamX + stubW / 2;
  if (stampImg) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.translate(seamX + stubW - 58, ty + th - 148);
    ctx.rotate(-0.24);
    ctx.drawImage(stampImg, -48, -48, 96, 96);
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#7C5812";
  ctx.font = "800 16px Fredoka, Nunito, sans-serif";
  ctx.fillText("BACKUP CODE", stubCx, py + 46);

  const bx = seamX + 32;
  const by = py + 68;
  const bw = stubW - 64;
  roundRectPath(ctx, bx, by + 5, bw, 66, 18);
  ctx.fillStyle = "#DEB150";
  ctx.fill();
  roundRectPath(ctx, bx, by, bw, 66, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#E0AD38";
  ctx.stroke();
  ctx.fillStyle = "#261569";
  ctx.font = "800 30px Fredoka, Nunito, sans-serif";
  ctx.fillText(String(backupCode || ""), stubCx, by + 35);

  // Barcode decoration
  const bars = [6, 3, 9, 4, 7, 3, 10, 4, 6, 3, 8, 4, 9, 3, 7, 9, 4, 7, 3, 10];
  let barX = seamX + 54;
  const barY = by + 108;
  ctx.fillStyle = "rgba(58, 35, 120, 0.78)";
  bars.forEach((w) => {
    ctx.fillRect(barX, barY, w, 40);
    barX += w + 5;
  });
  ctx.fillStyle = "#6B5324";
  ctx.font = "800 14px Fredoka, Nunito, sans-serif";
  ctx.fillText("PAW • FSL • 001", stubCx, barY + 60);

  ctx.fillStyle = "#6A4D19";
  ctx.font = "700 17px Nunito, sans-serif";
  ctx.fillText("Keep safe with a grown-up!", stubCx, ty + th - 40);

  const link = document.createElement("a");
  link.download = `pawfsley-pass-${String(username).toLowerCase().replace(/[^a-z0-9_-]/g, "") || "explorer"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
