const ACCOUNTS_KEY = "pawfsley:accounts-v1";
const LOCKOUT_KEY = "pawfsley:auth-lockout-v1";

export const STICKER_REQUIRED_COUNT = 3;
export const MAX_AUTH_ATTEMPTS = 3;
export const LOCKOUT_MS = 15 * 60 * 1000;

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
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 34 V56" stroke="#5E3822" stroke-width="7.5" stroke-linecap="round"/><path d="M32 34 V56" stroke="#4EB856" stroke-width="3.6" stroke-linecap="round"/><path d="M31 48 C23 47 17 43 16 38 C22 37 28 41 31 48 Z" fill="#63C754" stroke="#5E3822" stroke-width="2.8" stroke-linejoin="round"/><path d="M33 48 C41 47 47 43 48 38 C42 37 36 41 33 48 Z" fill="#63C754" stroke="#5E3822" stroke-width="2.8" stroke-linejoin="round"/><g fill="#B98EFF" stroke="#5E3822" stroke-width="6" stroke-linejoin="round" paint-order="stroke"><circle cx="32" cy="14" r="7.4"/><circle cx="43.5" cy="22.3" r="7.4"/><circle cx="39.1" cy="35.6" r="7.4"/><circle cx="24.9" cy="35.6" r="7.4"/><circle cx="20.5" cy="22.3" r="7.4"/></g><g fill="#B98EFF"><circle cx="32" cy="14" r="7.4"/><circle cx="43.5" cy="22.3" r="7.4"/><circle cx="39.1" cy="35.6" r="7.4"/><circle cx="24.9" cy="35.6" r="7.4"/><circle cx="20.5" cy="22.3" r="7.4"/></g><circle cx="32" cy="25.5" r="7.6" fill="#FFD93D" stroke="#5E3822" stroke-width="3"/><circle cx="29.6" cy="23.2" r="2" fill="#FFF3A8"/></svg>`,
  },
  {
    id: "paw",
    labelEn: "Paw Print",
    labelTl: "Bakas ng Paa",
    svg: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><g fill="#F6B99B" stroke="#5E3822" stroke-width="3.2" stroke-linejoin="round"><ellipse cx="12.5" cy="29" rx="5.2" ry="6.8" transform="rotate(-22 12.5 29)"/><ellipse cx="24.5" cy="18.5" rx="5.5" ry="7.2" transform="rotate(-8 24.5 18.5)"/><ellipse cx="39.5" cy="18.5" rx="5.5" ry="7.2" transform="rotate(8 39.5 18.5)"/><ellipse cx="51.5" cy="29" rx="5.2" ry="6.8" transform="rotate(22 51.5 29)"/><path d="M16.5 42.5 C16.5 34.5 23.2 29.2 32 29.2 C40.8 29.2 47.5 34.5 47.5 42.5 C47.5 48.2 42.8 51.8 37.6 51.8 C35 51.8 33.4 50.2 32 50.2 C30.6 50.2 29 51.8 26.4 51.8 C21.2 51.8 16.5 48.2 16.5 42.5 Z"/></g><path d="M24 38.5 C25.5 35.8 28.5 34.5 31.5 34.5" stroke="#FFE0CF" stroke-width="2.8" stroke-linecap="round"/></svg>`,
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

function hexToBytes(hex) {
  const clean = String(hex || "");
  if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(clean)) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function deriveVaultKey(salt, pin) {
  const raw = new TextEncoder().encode(`${salt}:vault-v1:${String(pin)}`);
  const keyBytes = await globalThis.crypto.subtle.digest("SHA-256", raw);
  return globalThis.crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptPassVault(salt, pin, payload) {
  const iv = randomBytes(12);
  const key = await deriveVaultKey(salt, pin);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  return {
    iv: bytesToHex(iv),
    ct: bytesToHex(new Uint8Array(cipherBuf)),
  };
}

async function decryptPassVault(salt, pin, vault) {
  if (!vault || typeof vault.iv !== "string" || typeof vault.ct !== "string") return null;
  const iv = hexToBytes(vault.iv);
  const ct = hexToBytes(vault.ct);
  if (!iv || !ct || iv.length !== 12) return null;
  try {
    const key = await deriveVaultKey(salt, pin);
    const plainBuf = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    if (!parsed || !Array.isArray(parsed.stickers) || typeof parsed.backupCode !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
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

export function formatPawPassRecoveryCode(value) {
  const code=String(value ?? "").trim().toUpperCase().replace(/\s/g,"");
  if (!code.startsWith("PAW-")) return code;
  const characters=code.slice(4).replace(/-/g,"");
  if (!/^[A-Z0-9]{16}$/.test(characters)) return code;
  return `PAW-${characters.slice(0,4)}-${characters.slice(4,8)}\n${characters.slice(8,12)}-${characters.slice(12,16)}`;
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

  const seen = new Set([key]);
  const suggestions = [];
  const tryAdd = (cand) => {
    const trimmed = cand.slice(0, 16);
    const lower = trimmed.toLowerCase();
    if (
      USERNAME_RE.test(trimmed) &&
      !seen.has(lower) &&
      !Object.prototype.hasOwnProperty.call(accounts, lower)
    ) {
      seen.add(lower);
      suggestions.push(trimmed);
      return true;
    }
    return false;
  };

  const withSuffix = (sfx) => `${check.clean.slice(0, Math.max(2, 16 - sfx.length))}${sfx}`;
  const withPrefix = (pfx) => `${pfx}${check.clean.slice(0, Math.max(2, 16 - pfx.length))}`;

  const themedCandidates = [
    withSuffix("7"),
    withSuffix("Star"),
    withSuffix("Paw"),
    withSuffix("24"),
    withPrefix("Sunny"),
    withSuffix("99"),
    withSuffix("Sun"),
    withSuffix("Sky"),
    withSuffix("Joy"),
    withSuffix("Spark"),
    withPrefix("Happy"),
    withSuffix("Buddy"),
  ];

  for (const cand of themedCandidates) {
    tryAdd(cand);
    if (suggestions.length === 3) break;
  }

  for (let n = 2; suggestions.length < 3 && n < 10000; n++) {
    tryAdd(withSuffix(String(n)));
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
  const [pinHash, stickerHash, backupHash, passVault] = await Promise.all([
    hashSecret(salt, "pin", String(pin)),
    hashSecret(salt, "stickers", stickers.join("|")),
    hashSecret(salt, "backup", backupCode.toUpperCase()),
    encryptPassVault(salt, String(pin), { stickers, backupCode }),
  ]);

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const key = avail.clean.toLowerCase();
  accounts[key] = {
    username: avail.clean,
    salt,
    pinHash,
    stickerHash,
    backupHash,
    passVault,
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

export async function unlockPawPassVault({ username, pin }, { storage, now = Date.now() } = {}) {
  const clean = normalizeUsername(username);
  const key = clean.toLowerCase();
  if (!clean || !PIN_RE.test(String(pin ?? ""))) {
    return { ok: false, error: "mismatch" };
  }

  const lock = getLockState("vault", key, now, storage);
  if (lock.locked) {
    return { ok: false, error: "locked", remainingMin: lock.remainingMin };
  }

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const record = Object.prototype.hasOwnProperty.call(accounts, key) ? accounts[key] : null;
  if (!record) {
    await hashSecret("0000000000000000", "pin", String(pin));
    const res = recordFailure("vault", key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  const candidateHash = await hashSecret(record.salt, "pin", String(pin));
  if (!safeEqual(candidateHash, record.pinHash)) {
    const res = recordFailure("vault", key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  clearFailures("vault", key, storage);
  if (!record.passVault) {
    return { ok: false, error: "no_vault", username: record.username };
  }

  const decrypted = await decryptPassVault(record.salt, String(pin), record.passVault);
  if (!decrypted) {
    return { ok: false, error: "no_vault", username: record.username };
  }

  return {
    ok: true,
    username: record.username,
    pin: String(pin),
    stickers: decrypted.stickers,
    backupCode: decrypted.backupCode,
  };
}

export async function upgradePawPassVault({ username, pin, stickers }, { storage, now = Date.now() } = {}) {
  const clean = normalizeUsername(username);
  const key = clean.toLowerCase();
  if (!clean || !PIN_RE.test(String(pin ?? ""))) {
    return { ok: false, error: "mismatch" };
  }
  if (
    !Array.isArray(stickers) ||
    stickers.length !== STICKER_REQUIRED_COUNT ||
    !stickers.every((id) => VALID_STICKER_IDS.has(id))
  ) {
    return { ok: false, error: "invalid_stickers" };
  }

  const lock = getLockState("vault", key, now, storage);
  if (lock.locked) {
    return { ok: false, error: "locked", remainingMin: lock.remainingMin };
  }

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const record = Object.prototype.hasOwnProperty.call(accounts, key) ? accounts[key] : null;
  if (!record) {
    return { ok: false, error: "mismatch" };
  }

  const candidateHash = await hashSecret(record.salt, "pin", String(pin));
  if (!safeEqual(candidateHash, record.pinHash)) {
    const res = recordFailure("vault", key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  clearFailures("vault", key, storage);
  const backupCode = generateBackupCode();
  const [stickerHash, backupHash, passVault] = await Promise.all([
    hashSecret(record.salt, "stickers", stickers.join("|")),
    hashSecret(record.salt, "backup", backupCode.toUpperCase()),
    encryptPassVault(record.salt, String(pin), { stickers, backupCode }),
  ]);

  accounts[key] = {
    ...record,
    stickerHash,
    backupHash,
    passVault,
    updatedAt: now,
  };
  writeJson(ACCOUNTS_KEY, accounts, storage);

  return {
    ok: true,
    username: record.username,
    pin: String(pin),
    stickers: [...stickers],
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
  const recoveryBucket = usingBackup ? "backup" : "recover";
  const lock = getLockState(recoveryBucket, key, now, storage);
  if (lock.locked) {
    return { ok: false, error: "locked", remainingMin: lock.remainingMin };
  }
  if (!usingBackup) {
    if (!Array.isArray(stickers) || stickers.length !== STICKER_REQUIRED_COUNT || !stickers.every((id) => VALID_STICKER_IDS.has(id))) {
      return { ok: false, error: "mismatch" };
    }
  }

  const accounts = readJson(ACCOUNTS_KEY, {}, storage);
  const record = Object.prototype.hasOwnProperty.call(accounts, key) ? accounts[key] : null;
  if (!record) {
    await hashSecret("0000000000000000", "stickers", "dummy");
    const res = recordFailure(recoveryBucket, key, now, storage);
    return res.locked
      ? { ok: false, error: "locked", remainingMin: res.remainingMin }
      : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
  }

  if (usingBackup) {
    const normalizedCode = backupCode.replace(/\s/g, "").toUpperCase();
    const candidateHash = await hashSecret(record.salt, "backup", normalizedCode);
    if (!safeEqual(candidateHash, record.backupHash)) {
      const res = recordFailure(recoveryBucket, key, now, storage);
      return res.locked
        ? { ok: false, error: "locked", remainingMin: res.remainingMin }
        : { ok: false, error: "mismatch", attemptsLeft: res.attemptsLeft };
    }
    clearFailures(recoveryBucket, key, storage);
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

function fitCanvasFont(ctx,text,family,weight,maxWidth,startSize,minSize=12) {
  for(let size=startSize;size>=minSize;size--){
    ctx.font=`${weight} ${size}px ${family}`;
    if(ctx.measureText(text).width<=maxWidth) return size;
  }
  return minSize;
}

function wrapCanvasText(ctx,text,maxWidth) {
  const words=String(text).split(/\s+/), lines=[];
  let line="";
  for(const word of words){
    const next=line ? line+" "+word : word;
    if(line && ctx.measureText(next).width>maxWidth){lines.push(line);line=word;}
    else line=next;
  }
  if(line) lines.push(line);
  return lines;
}

export async function downloadPawPassPng({
  username,
  pin,
  stickers,
  backupCode,
  bannerBgSrc = "./assets/ui/pawpass_name_banner_bg.jpg",
  stampSrc = "./assets/ui/pawpass_stamp.png",
  logoSrc = "./assets/logo.png",
  recoveryLabel = "CARD RECOVERY CODE",
  privacyReminder = "One-time code. Keep this card private with a grown-up.",
  pinPrivacyLine = "Your PIN is kept private.",
  pinRecoveryHint = "Forgot it? Use your recovery code.",
}) {
  const W = 1200;
  const H = 560;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.fillStyle = "#FFF0F6";
  ctx.fillRect(0, 0, W, H);

  const tx = 56;
  const ty = 52;
  const tw = W - 112;
  const th = H - 104;
  const stubW = 312;
  const seamX = tx + tw - stubW;
  const headH = 88;

  roundRectPath(ctx, tx, ty + 10, tw, th, 36);
  ctx.fillStyle = "#D1A35D";
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, tx, ty, tw, th, 36);
  ctx.clip();

  ctx.fillStyle = "#FFFDF7";
  ctx.fillRect(tx, ty, tw - stubW, th);
  ctx.fillStyle = "#FFF8DF";
  ctx.fillRect(seamX, ty, stubW, th);

  ctx.fillStyle = "#7750D6";
  ctx.fillRect(tx, ty, tw - stubW, headH);
  ctx.fillStyle = "#5B37B5";
  ctx.fillRect(tx, ty + headH - 6, tw - stubW, 6);

  ctx.fillStyle = "#F6D472";
  ctx.fillRect(seamX, ty, stubW, headH);
  ctx.fillStyle = "#DFAF3D";
  ctx.fillRect(seamX, ty + headH - 6, stubW, 6);

  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#D8B272";
  ctx.beginPath();
  ctx.moveTo(seamX, ty + 18);
  ctx.lineTo(seamX, ty + th - 18);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  roundRectPath(ctx, tx, ty, tw, th, 36);
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#E2BC84";
  ctx.stroke();

  const drawNotch = (cx, cy, startA, endA) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 20, startA, endA);
    ctx.fillStyle = "#FFF0F6";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#E2BC84";
    ctx.stroke();
    ctx.restore();
  };
  drawNotch(seamX, ty, 0, Math.PI);
  drawNotch(seamX, ty + th, Math.PI, Math.PI * 2);

  const [bannerBgImg, stampImg, logoImg, ...stickerImgs] = await Promise.all([
    loadImage(bannerBgSrc),
    loadImage(stampSrc),
    loadImage(logoSrc),
    ...(stickers || []).map(async (id) => {
      const item = getStickerById(id);
      if (!item) return null;
      return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`);
    }),
  ]);

  const coinCx = tx + 55;
  const coinCy = ty + 43;
  if (logoImg) {
    ctx.drawImage(logoImg, coinCx - 29, coinCy - 29, 58, 58);
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.arc(coinCx, coinCy, 25, 0, Math.PI * 2);
    ctx.fillStyle = "#FDE672";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#E0AD2B";
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 30px Fredoka, Nunito, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("PAWFSLEY EXPLORER PASS", tx + 98, ty + 43);

  roundRectPath(ctx, seamX - 152, ty + 25, 122, 36, 18);
  ctx.fillStyle = "#5B37B5";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.stroke();
  ctx.fillStyle = "#FFF4CC";
  ctx.font = "800 16px Fredoka, Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PASS #001", seamX - 91, ty + 44);

  ctx.fillStyle = "#4A2D00";
  ctx.font = "800 22px Fredoka, Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BACKUP STUB", seamX + stubW / 2, ty + 43);

  const bxMain = tx + 34;
  const byBanner = ty + headH + 28;
  const bwMain = seamX - tx - 68;
  const bhBanner = 114;

  ctx.save();
  roundRectPath(ctx, bxMain, byBanner, bwMain, bhBanner, 24);
  ctx.fillStyle = "#F6F2FF";
  ctx.fill();
  ctx.clip();
  if (bannerBgImg) {
    const scale = Math.max(bwMain / bannerBgImg.width, bhBanner / bannerBgImg.height);
    const dw = bannerBgImg.width * scale;
    const dh = bannerBgImg.height * scale;
    ctx.drawImage(bannerBgImg, bxMain + bwMain - dw, byBanner + (bhBanner - dh) / 2, dw, dh);
  }
  ctx.restore();

  roundRectPath(ctx, bxMain, byBanner, bwMain, bhBanner, 24);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#DDD0F7";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#7460A3";
  ctx.font = "800 16px Fredoka, Nunito, sans-serif";
  ctx.fillText("EXPLORER NAME", bxMain + 28, byBanner + 34);
  ctx.fillStyle = "#24125F";
  ctx.font = "800 42px Fredoka, Nunito, sans-serif";
  ctx.fillText(String(username), bxMain + 28, byBanner + 76);

  const trayY = byBanner + bhBanner + 22;
  const trayH = 166;
  const trayGap = 22;
  const leftTrayW = Math.round((bwMain - trayGap) * 0.54);
  const rightTrayW = bwMain - trayGap - leftTrayW;
  const rightTrayX = bxMain + leftTrayW + trayGap;

  roundRectPath(ctx, bxMain, trayY, leftTrayW, trayH, 24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#E6DCF8";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#7460A3";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.fillText("4-DIGIT SECRET CODE", bxMain + leftTrayW / 2, trayY + 34);

  const pinTrayCx=bxMain+leftTrayW/2;
  ctx.save();
  ctx.strokeStyle="#5B37B5";
  ctx.fillStyle="#5B37B5";
  ctx.lineWidth=4;
  ctx.lineCap="round";
  ctx.beginPath();
  ctx.arc(pinTrayCx,trayY+63,10,Math.PI,0);
  ctx.stroke();
  roundRectPath(ctx,pinTrayCx-15,trayY+63,30,23,5);
  ctx.fill();
  ctx.fillStyle="#FFFFFF";
  ctx.beginPath();
  ctx.arc(pinTrayCx,trayY+71,2.4,0,Math.PI*2);
  ctx.fill();
  ctx.fillRect(pinTrayCx-1.2,trayY+71,2.4,6);
  ctx.restore();

  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillStyle="#261569";
  for(const [line,y] of [[pinPrivacyLine,trayY+108],[pinRecoveryHint,trayY+135]]){
    const size=fitCanvasFont(ctx,line,"Fredoka, Nunito, sans-serif",700,leftTrayW-34,18,13);
    ctx.font=`700 ${size}px Fredoka, Nunito, sans-serif`;
    ctx.fillText(String(line),pinTrayCx,y);
  }

  roundRectPath(ctx, rightTrayX, trayY, rightTrayW, trayH, 24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#E6DCF8";
  ctx.stroke();

  ctx.fillStyle = "#7460A3";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.fillText("3 SECRET STICKERS", rightTrayX + rightTrayW / 2, trayY + 34);

  const pickPalette = [
    { border: "#7750D6", bg: "#F6F1FF", lip: "#5B37B5" },
    { border: "#1DB88F", bg: "#EEFCF7", lip: "#128C6C" },
    { border: "#36A8E8", bg: "#EEF8FF", lip: "#1D86C4" },
  ];
  const stStartX = rightTrayX + (rightTrayW - (3 * 62 + 2 * 16)) / 2;
  stickerImgs.forEach((sim, idx) => {
    const pal = pickPalette[idx % pickPalette.length];
    const sx = stStartX + idx * 78;
    const sy = trayY + 62;
    roundRectPath(ctx, sx, sy + 4, 62, 62, 16);
    ctx.fillStyle = pal.lip;
    ctx.fill();
    roundRectPath(ctx, sx, sy, 62, 62, 16);
    ctx.fillStyle = pal.bg;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = pal.border;
    ctx.stroke();
    if (sim) ctx.drawImage(sim, sx + 11, sy + 11, 40, 40);
    ctx.beginPath();
    ctx.arc(sx + 58, sy + 4, 12, 0, Math.PI * 2);
    ctx.fillStyle = pal.border;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 13px Fredoka, Nunito, sans-serif";
    ctx.fillText(String(idx + 1), sx + 58, sy + 5);
  });

  const stubCx = seamX + stubW / 2;
  if (stampImg) {
    ctx.save();
    ctx.translate(stubCx, ty + headH + 104);
    ctx.rotate(-0.105);
    ctx.drawImage(stampImg, -72, -72, 144, 144);
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#7C5812";
  ctx.font = "800 15px Fredoka, Nunito, sans-serif";
  ctx.fillText(String(recoveryLabel), stubCx, ty + headH + 206);

  const bx = seamX + 30;
  const by = ty + headH + 220;
  const bw = stubW - 60;
  const codeBoxH=76, codePadding=16;
  roundRectPath(ctx, bx, by + 5, bw, codeBoxH, 16);
  ctx.fillStyle = "#E2BA60";
  ctx.fill();
  roundRectPath(ctx, bx, by, bw, codeBoxH, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#E0AD38";
  ctx.stroke();
  ctx.fillStyle = "#261569";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  const codeLines=formatPawPassRecoveryCode(backupCode).split("\n");
  const codeFontSize=Math.min(...codeLines.map(line=>fitCanvasFont(ctx,line,"Fredoka, Nunito, sans-serif",800,bw-codePadding*2,24,14)));
  ctx.font=`800 ${codeFontSize}px Fredoka, Nunito, sans-serif`;
  const codeLineHeight=Math.min(27,codeFontSize*1.12);
  codeLines.forEach((line,index)=>ctx.fillText(line,stubCx,by+codeBoxH/2+(index-(codeLines.length-1)/2)*codeLineHeight));

  ctx.fillStyle = "#6A4D19";
  ctx.font = "700 14px Nunito, sans-serif";
  const reminderLines=wrapCanvasText(ctx,privacyReminder,bw-8);
  const reminderLineHeight=17, reminderCenterY=ty+th-27;
  reminderLines.forEach((line,index)=>ctx.fillText(line,stubCx,reminderCenterY+(index-(reminderLines.length-1)/2)*reminderLineHeight));

  const link = document.createElement("a");
  link.download = `pawfsley-pass-${String(username).toLowerCase().replace(/[^a-z0-9_-]/g, "") || "explorer"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
