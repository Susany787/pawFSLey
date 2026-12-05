import assert from "node:assert/strict";
import test from "node:test";
import {
  LOCKOUT_MS,
  checkUsernameAvailability,
  createPawPassAccount,
  loginPawPass,
  resetPawPassPin,
  unlockPawPassVault,
  upgradePawPassVault,
  verifyRecovery,
} from "../js/core/pawpass.js";

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => Object.fromEntries(map.entries()),
  };
}

test("Paw Pass account creation enforces unique case-insensitive usernames and hashes all secrets", async () => {
  const storage = makeMemoryStorage();
  const created = await createPawPassAccount(
    { username: "Pip", pin: "2468", stickers: ["mango", "star", "paw"] },
    { storage, now: 1000 },
  );
  assert.equal(created.ok, true);
  assert.equal(created.username, "Pip");
  assert.match(created.backupCode, /^PAW-[A-Z2-9]{3}$/);

  // Stored JSON must NEVER contain plain-text PIN, stickers, or backup code
  const rawAccounts = storage.dump()["pawfsley:accounts-v1"];
  assert.equal(rawAccounts.includes("2468"), false);
  assert.equal(rawAccounts.includes("mango"), false);
  assert.equal(rawAccounts.includes(created.backupCode), false);

  // Case-insensitive uniqueness check + suggestions
  const dup = checkUsernameAvailability("pip", storage);
  assert.equal(dup.valid, true);
  assert.equal(dup.available, false);
  assert.equal(dup.suggestions.length, 3);
});

test("Paw Pass login enforces 3-try 15-minute lockout and succeeds with correct PIN", async () => {
  const storage = makeMemoryStorage();
  await createPawPassAccount(
    { username: "Bituin", pin: "1357", stickers: ["sun", "heart", "flower"] },
    { storage, now: 1000 },
  );

  const f1 = await loginPawPass({ username: "Bituin", pin: "0000" }, { storage, now: 2000 });
  assert.equal(f1.ok, false);
  assert.equal(f1.error, "mismatch");
  assert.equal(f1.attemptsLeft, 2);

  const f2 = await loginPawPass({ username: "Bituin", pin: "9999" }, { storage, now: 3000 });
  assert.equal(f2.attemptsLeft, 1);

  const f3 = await loginPawPass({ username: "Bituin", pin: "8888" }, { storage, now: 4000 });
  assert.equal(f3.error, "locked");

  // Still locked even with correct PIN during cooldown
  const duringLock = await loginPawPass({ username: "Bituin", pin: "1357" }, { storage, now: 5000 });
  assert.equal(duringLock.ok, false);
  assert.equal(duringLock.error, "locked");

  // Unlocks after 15 minutes
  const afterLock = await loginPawPass({ username: "Bituin", pin: "1357" }, { storage, now: 4000 + LOCKOUT_MS + 10 });
  assert.equal(afterLock.ok, true);
  assert.equal(afterLock.username, "Bituin");
});

test("3-Secret-Sticker recovery enforces lockout and Backup Code unlocks & resets PIN", async () => {
  const storage = makeMemoryStorage();
  const created = await createPawPassAccount(
    { username: "Mochi", pin: "4321", stickers: ["rainbow", "butterfly", "star"] },
    { storage, now: 1000 },
  );

  // Wrong sticker order fails
  const wrongOrder = await verifyRecovery(
    { username: "Mochi", stickers: ["star", "butterfly", "rainbow"] },
    { storage, now: 2000 },
  );
  assert.equal(wrongOrder.ok, false);
  assert.equal(wrongOrder.error, "mismatch");

  // Lock out sticker recovery after 3 wrong tries
  await verifyRecovery({ username: "Mochi", stickers: ["mango", "sun", "paw"] }, { storage, now: 3000 });
  const locked = await verifyRecovery({ username: "Mochi", stickers: ["mango", "sun", "heart"] }, { storage, now: 4000 });
  assert.equal(locked.error, "locked");

  // Backup Code still unlocks immediately for the real owner / parent
  const byBackup = await verifyRecovery(
    { username: "Mochi", backupCode: created.backupCode },
    { storage, now: 5000 },
  );
  assert.equal(byBackup.ok, true);

  // Reset PIN and log in with new PIN
  const reset = await resetPawPassPin({ username: "Mochi", newPin: "8642" }, { storage, now: 6000 });
  assert.equal(reset.ok, true);

  const loginNew = await loginPawPass({ username: "Mochi", pin: "8642" }, { storage, now: 7000 });
  assert.equal(loginNew.ok, true);
});

test("Backup Code recovery locks after 3 failures and blocks attempts until the cooldown ends", async () => {
  const storage = makeMemoryStorage();
  const created = await createPawPassAccount(
    { username: "BackupKid", pin: "4321", stickers: ["rainbow", "butterfly", "star"] },
    { storage, now: 1000 },
  );

  for (const [i, time] of [2000, 3000].entries()) {
    const failure = await verifyRecovery(
      { username: "BackupKid", backupCode: "PAW-XXX" },
      { storage, now: time },
    );
    assert.equal(failure.error, "mismatch");
    assert.equal(failure.attemptsLeft, 2 - i);
  }
  const third = await verifyRecovery(
    { username: "BackupKid", backupCode: "PAW-YYY" },
    { storage, now: 4000 },
  );
  assert.equal(third.error, "locked");

  const correctDuringLock = await verifyRecovery(
    { username: "BackupKid", backupCode: created.backupCode },
    { storage, now: 5000 },
  );
  assert.equal(correctDuringLock.error, "locked");

  const afterLock = await verifyRecovery(
    { username: "BackupKid", backupCode: created.backupCode },
    { storage, now: 4000 + LOCKOUT_MS + 10 },
  );
  assert.equal(afterLock.ok, true);
  assert.equal(afterLock.username, "BackupKid");
});

test("Username suggestions never run out even when all themed variants are already taken", async () => {
  const storage = makeMemoryStorage();
  const takenNames = [
    "Susan",
    "Susan7",
    "SusanStar",
    "SusanPaw",
    "Susan24",
    "SunnySusan",
    "Susan99",
    "SusanSun",
    "SusanSky",
    "SusanJoy",
    "SusanSpark",
    "HappySusan",
    "SusanBuddy",
    "Susan2",
    "Susan3",
  ];
  for (let i = 0; i < takenNames.length; i++) {
    const res = await createPawPassAccount(
      { username: takenNames[i], pin: "1234", stickers: ["mango", "sun", "star"] },
      { storage, now: 1000 + i },
    );
    assert.equal(res.ok, true, `Failed to seed ${takenNames[i]}`);
  }

  const avail = checkUsernameAvailability("Susan", storage);
  assert.equal(avail.valid, true);
  assert.equal(avail.available, false);
  assert.equal(avail.suggestions.length, 3);
  assert.equal(new Set(avail.suggestions.map((s) => s.toLowerCase())).size, 3);
  for (const s of avail.suggestions) {
    assert.equal(s.length <= 16, true);
    assert.equal(checkUsernameAvailability(s, storage).available, true);
  }
});

test("Paw Pass vault encrypts recovery secrets and unlocks only with the verified 4-digit PIN", async () => {
  const storage = makeMemoryStorage();
  const created = await createPawPassAccount(
    { username: "Tala", pin: "7531", stickers: ["sun", "mango", "star"] },
    { storage, now: 1000 },
  );
  assert.equal(created.ok, true);

  const rawAccounts = storage.dump()["pawfsley:accounts-v1"];
  assert.equal(rawAccounts.includes("7531"), false);
  assert.equal(rawAccounts.includes("mango"), false);
  assert.equal(rawAccounts.includes(created.backupCode), false);

  const wrong1 = await unlockPawPassVault({ username: "Tala", pin: "0000" }, { storage, now: 2000 });
  assert.equal(wrong1.ok, false);
  assert.equal(wrong1.error, "mismatch");
  assert.equal(wrong1.attemptsLeft, 2);

  await unlockPawPassVault({ username: "Tala", pin: "1111" }, { storage, now: 3000 });
  const locked = await unlockPawPassVault({ username: "Tala", pin: "2222" }, { storage, now: 4000 });
  assert.equal(locked.ok, false);
  assert.equal(locked.error, "locked");

  const blockedEvenCorrect = await unlockPawPassVault({ username: "Tala", pin: "7531" }, { storage, now: 5000 });
  assert.equal(blockedEvenCorrect.ok, false);
  assert.equal(blockedEvenCorrect.error, "locked");

  const unlocked = await unlockPawPassVault(
    { username: "Tala", pin: "7531" },
    { storage, now: 4000 + LOCKOUT_MS + 10 },
  );
  assert.equal(unlocked.ok, true);
  assert.equal(unlocked.username, "Tala");
  assert.equal(unlocked.pin, "7531");
  assert.deepEqual(unlocked.stickers, ["sun", "mango", "star"]);
  assert.equal(unlocked.backupCode, created.backupCode);
});

test("Older Paw Pass accounts without passVault can upgrade cleanly after verifying their 4-digit PIN", async () => {
  const storage = makeMemoryStorage();
  await createPawPassAccount(
    { username: "LegacyKid", pin: "2580", stickers: ["heart", "paw", "sun"] },
    { storage, now: 1000 },
  );

  const accounts = JSON.parse(storage.getItem("pawfsley:accounts-v1"));
  delete accounts.legacykid.passVault;
  storage.setItem("pawfsley:accounts-v1", JSON.stringify(accounts));

  const firstTry = await unlockPawPassVault({ username: "LegacyKid", pin: "2580" }, { storage, now: 2000 });
  assert.equal(firstTry.ok, false);
  assert.equal(firstTry.error, "no_vault");

  const upgraded = await upgradePawPassVault(
    { username: "LegacyKid", pin: "2580", stickers: ["rainbow", "star", "flower"] },
    { storage, now: 3000 },
  );
  assert.equal(upgraded.ok, true);
  assert.deepEqual(upgraded.stickers, ["rainbow", "star", "flower"]);
  assert.match(upgraded.backupCode, /^PAW-[A-Z2-9]{3}$/);

  const unlocked = await unlockPawPassVault({ username: "LegacyKid", pin: "2580" }, { storage, now: 4000 });
  assert.equal(unlocked.ok, true);
  assert.deepEqual(unlocked.stickers, ["rainbow", "star", "flower"]);
  assert.equal(unlocked.backupCode, upgraded.backupCode);
});
