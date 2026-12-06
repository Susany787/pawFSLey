import assert from "node:assert/strict";
import test from "node:test";
import {
  LOCKOUT_MS,
  checkUsernameAvailability,
  createPawPassAccount,
  downloadPawPassPng,
  formatPawPassRecoveryCode,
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

test("Paw Pass recovery codes format into two complete centered lines and PNG text fits its container",async()=>{
  const code="PAW-ABCD-EFGH-JKLM-NPQR";
  assert.equal(formatPawPassRecoveryCode(code),"PAW-ABCD-EFGH\nJKLM-NPQR");
  assert.equal(formatPawPassRecoveryCode("PAW-ABC"),"PAW-ABC");
  const draws=[];
  const arcs=[];
  const ctx={font:"",measureText(text){const size=Number(this.font.match(/(\d+)px/)?.[1]||16);return {width:String(text).length*size*.62};},
    fillText(text,x,y,maxWidth){draws.push({text:String(text),x,y,font:this.font,maxWidth,textAlign:this.textAlign,textBaseline:this.textBaseline,measuredWidth:this.measureText(String(text)).width});},
    arc(...args){arcs.push(args);}};
  const context=new Proxy(ctx,{get(target,key){return key in target?target[key]:(()=>{});}});
  const canvas={width:0,height:0,getContext:()=>context,toDataURL:()=>"data:image/png;base64,test"};
  const previousDocument=globalThis.document,previousImage=globalThis.Image;
  globalThis.document={createElement(tag){return tag==="canvas"?canvas:{click(){}};}};
  globalThis.Image=class {set src(value){this.width=100;this.height=100;queueMicrotask(()=>this.onload?.());}};
  try {
    assert.equal(await downloadPawPassPng({username:"PawKid",pin:"7531",stickers:[],backupCode:code,
      recoveryLabel:"CARD RECOVERY CODE",privacyReminder:"One-time code. Keep this card private with a grown-up."}),true);
    const codeDraws=draws.filter(draw=>draw.text.startsWith("PAW-")||/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(draw.text));
    assert.deepEqual(codeDraws.map(draw=>draw.text),["PAW-ABCD-EFGH","JKLM-NPQR"]);
    assert.equal(codeDraws[0].x,codeDraws[1].x);
    assert.ok(codeDraws.every(draw=>draw.textAlign==="center"&&draw.textBaseline==="middle"));
    assert.ok(Math.abs((codeDraws[0].y+codeDraws[1].y)/2-398)<0.01);
    assert.ok(codeDraws.every(draw=>draw.measuredWidth<=220));
    assert.ok(draws.some(draw=>draw.text==="CARD RECOVERY CODE"));
    const reminderStart=draws.findIndex(draw=>draw.text.startsWith("One-time"));
    const reminder=draws.slice(reminderStart).map(draw=>draw.text).join(" ");
    assert.equal(reminder,"One-time code. Keep this card private with a grown-up.");
    const pinCopy=["Your PIN is kept private.","Forgot it? Use your recovery code."];
    const pinDraws=draws.filter(draw=>pinCopy.includes(draw.text));
    assert.deepEqual(pinDraws.map(draw=>draw.text),pinCopy);
    assert.ok(pinDraws.every(draw=>draw.x===275&&draw.textAlign==="center"&&draw.measuredWidth<=336));
    assert.deepEqual(pinDraws.map(draw=>draw.y),[412,439]);
    assert.ok(arcs.some(([x,y,r])=>x===275&&y===367&&r===10));
    assert.equal(draws.some(draw=>draw.text==="7531"),false);

    draws.length=0;
    assert.equal(await downloadPawPassPng({username:"PawKid",pin:"7531",stickers:[],backupCode:code,
      pinPrivacyLine:"Pribado ang iyong PIN.",pinRecoveryHint:"Nakalimutan? Gamitin ang recovery code."}),true);
    const tagPinDraws=draws.filter(draw=>draw.text==="Pribado ang iyong PIN."||draw.text==="Nakalimutan? Gamitin ang recovery code.");
    assert.deepEqual(tagPinDraws.map(draw=>draw.text),["Pribado ang iyong PIN.","Nakalimutan? Gamitin ang recovery code."]);
    assert.ok(tagPinDraws.every(draw=>draw.x===275&&draw.textAlign==="center"&&draw.measuredWidth<=336));
    assert.equal(draws.some(draw=>draw.text==="7531"),false);
  } finally {
    if(previousDocument===undefined) delete globalThis.document; else globalThis.document=previousDocument;
    if(previousImage===undefined) delete globalThis.Image; else globalThis.Image=previousImage;
  }
});

test("Paw Pass account creation enforces unique case-insensitive usernames and hashes all secrets", async () => {
  const storage = makeMemoryStorage();
  const created = await createPawPassAccount(
    { username: "Pip", pin: "2468", stickers: ["mango", "star", "paw"] },
    { storage, now: 1000 },
  );
  assert.equal(created.ok, true);
  assert.equal(created.username, "Pip");
  assert.match(created.backupCode, /^PAW-[A-Z2-9]{3}$/);

  const rawAccounts = storage.dump()["pawfsley:accounts-v1"];
  assert.equal(rawAccounts.includes("2468"), false);
  assert.equal(rawAccounts.includes("mango"), false);
  assert.equal(rawAccounts.includes(created.backupCode), false);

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

  const duringLock = await loginPawPass({ username: "Bituin", pin: "1357" }, { storage, now: 5000 });
  assert.equal(duringLock.ok, false);
  assert.equal(duringLock.error, "locked");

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

  const wrongOrder = await verifyRecovery(
    { username: "Mochi", stickers: ["star", "butterfly", "rainbow"] },
    { storage, now: 2000 },
  );
  assert.equal(wrongOrder.ok, false);
  assert.equal(wrongOrder.error, "mismatch");

  await verifyRecovery({ username: "Mochi", stickers: ["mango", "sun", "paw"] }, { storage, now: 3000 });
  const locked = await verifyRecovery({ username: "Mochi", stickers: ["mango", "sun", "heart"] }, { storage, now: 4000 });
  assert.equal(locked.error, "locked");

  const byBackup = await verifyRecovery(
    { username: "Mochi", backupCode: created.backupCode.replace("-", "-\n ") },
    { storage, now: 5000 },
  );
  assert.equal(byBackup.ok, true);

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
  const invalidBackupCodes = ["A", "B", "C"].map((suffix) =>
    created.backupCode.slice(0, -1) + (created.backupCode.endsWith(suffix) ? "D" : suffix),
  );

  for (const [i, time] of [2000, 3000].entries()) {
    const failure = await verifyRecovery(
      { username: "BackupKid", backupCode: invalidBackupCodes[i] },
      { storage, now: time },
    );
    assert.equal(failure.error, "mismatch");
    assert.equal(failure.attemptsLeft, 2 - i);
  }
  const third = await verifyRecovery(
    { username: "BackupKid", backupCode: invalidBackupCodes[2] },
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
  const storedAccount=JSON.parse(rawAccounts).tala;
  assert.equal(Object.hasOwn(storedAccount,"pin"),false);
  assert.equal(rawAccounts.includes('"pin":"7531"'),false);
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
