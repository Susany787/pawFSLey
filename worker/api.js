import { SECURITY_HEADERS } from "../js/core/security.js";
import { BADGES, LEVELS, PRACTICE_MODES } from "../js/data/content.js";
import { COMIC_PANELS } from "../js/data/comicPanels.js";
import { buildLevelQuiz, practiceQuestions } from "../js/core/questions.js";
import { carryIntoClue, loseHeart, settleHearts } from "../js/core/rules.js";

const cookieName = "__Host-paw_demo";
const recoveryCookieName = "__Host-paw_recovery";
const sessionSeconds = 4 * 60 * 60;
const windowMs = 15 * 60 * 1000;
const challengeMs = 5 * 60 * 1000;
const hex64 = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const codeAlphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const stickerIds = new Set(["mango","sun","butterfly","rainbow","star","flower","heart","paw"]);
const encoder = new TextEncoder();

class ApiError extends Error {
  constructor(status, code, headers = {}) {
    super(code);
    Object.assign(this, { status, headers });
  }
}
function response(status, body, headers = {}) {
  return new Response(body ? JSON.stringify(body) : null, { status, headers: {
    ...SECURITY_HEADERS, "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8", ...headers,
  } });
}
function recoveryCookie(token, age) {
  return recoveryCookieName + "=" + token + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" + age;
}
function exact(obj, keys) {
  if (!obj || Array.isArray(obj) || typeof obj !== "object" ||
      Object.keys(obj).length !== keys.length || !keys.every(k => Object.hasOwn(obj, k))) {
    throw new ApiError(422, "invalid_fields");
  }
}
async function readJson(request) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
    throw new ApiError(415, "json_required");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "invalid_json");
  const parts = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2048) {
      await reader.cancel();
      throw new ApiError(413, "body_too_large");
    }
    parts.push(value);
  }
  try { return JSON.parse(await new Blob(parts).text()); }
  catch { throw new ApiError(400, "invalid_json"); }
}
function hex(bytes) {
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}
function unhex(value) {
  return Uint8Array.from(value.match(/../g), pair => parseInt(pair, 16));
}
async function digest(token) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(token)));
}
async function mac(env, material) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.AUTH_PEPPER),
    {name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,encoder.encode(material)));
}
async function verifyMac(env, expected, material) {
  if (typeof expected !== "string" || !hex64.test(expected)) return false;
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.AUTH_PEPPER),
    {name:"HMAC",hash:"SHA-256"},false,["verify"]);
  return crypto.subtle.verify("HMAC",key,unhex(expected),encoder.encode(material));
}
function token(bytes = 32) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}
function generateRecoveryCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let buffer = 0, bits = 0, raw = "";
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      raw += codeAlphabet[(buffer >> bits) & 31];
      buffer &= (1 << bits) - 1;
    }
  }
  return "PAW-" + raw.match(/.{4}/g).join("-");
}
function normalizeRecoveryCode(value) {
  return typeof value === "string" ? value.toUpperCase().replace(/[\s-]/g, "") : "";
}
function validStickers(value) {
  return Array.isArray(value) && value.length === 3 && value.every(id => stickerIds.has(id));
}
function normalizeJwk(jwk) {
  if (!jwk || typeof jwk !== "object" || Array.isArray(jwk) || jwk.kty !== "EC" || jwk.crv !== "P-256" ||
      typeof jwk.x !== "string" || typeof jwk.y !== "string" || Object.hasOwn(jwk,"d")) {
    throw new ApiError(422,"invalid_device_key");
  }
  return JSON.stringify({kty:"EC",crv:"P-256",x:jwk.x,y:jwk.y,ext:true,key_ops:["verify"]});
}
async function verifyDeviceSignature(publicJwk, signature, message) {
  try {
    const key = await crypto.subtle.importKey("jwk",JSON.parse(publicJwk),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    if (typeof signature !== "string" || !/^[a-f0-9]{128}$/i.test(signature)) return false;
    return crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,unhex(signature),encoder.encode(message));
  } catch { return false; }
}
function getCookie(request,name) {
  return (request.headers.get("Cookie") || "").split(/;\s*/).find(v => v.startsWith(name+"="))?.slice(name.length+1);
}
function cookie(token, age) {
  return cookieName + "=" + token + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" + age;
}
async function reserve(db, subject, limit, now) {
  const slot = await db.prepare(`INSERT INTO auth_limits(subject,attempts,expires) VALUES (?,1,?)
    ON CONFLICT(subject) DO UPDATE SET
      attempts=CASE WHEN expires<=? THEN 1 ELSE attempts+1 END,
      expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
    WHERE expires<=? OR attempts<? RETURNING attempts`).bind(subject, now+windowMs, now, now, now, limit).first();
  if (!slot) throw new ApiError(429, "try_later", { "Retry-After": "900" });
}
async function authenticate(request, env, body, enroll, oldDigest) {
  const hasDevice=body && typeof body==="object" && !Array.isArray(body) &&
    Object.hasOwn(body,"deviceId") && Object.hasOwn(body,"devicePublicKey");
  exact(body, enroll ? ["username","pinProof","stickers","deviceId","devicePublicKey","enrollmentKey","recoveryCode"] :
    (hasDevice
      ? ["username","pinProof","deviceId","devicePublicKey"] : ["username","pinProof"]));
  const { username, pinProof } = body;
  if (typeof username !== "string" || !/^[A-Za-z0-9_-]{2,16}$/.test(username) ||
      typeof pinProof !== "string" || !hex64.test(pinProof)) throw new ApiError(422, "invalid_credentials_format");
  const db = env.DB;
  const name = username.toLowerCase();
  const now = Date.now();
  const source = request.headers.get("CF-Connecting-IP") || "local";
  await reserve(db, await mac(env,"source:"+source), 40, now);
  await db.batch([
    db.prepare("DELETE FROM auth_limits WHERE subject IN (SELECT subject FROM auth_limits WHERE expires<=? LIMIT 50)").bind(now),
    db.prepare("DELETE FROM sessions WHERE digest IN (SELECT digest FROM sessions WHERE expires<=? LIMIT 50)").bind(now),
  ]);
  const accountBucket = await mac(env,"login:"+name);
  const material = "pin:"+name+":"+pinProof;
  let id;
  let recoveryCode = null;
  const writes = [];
  if (enroll) {
    if (!validStickers(body.stickers) || !uuid.test(body.deviceId) ||
        typeof body.enrollmentKey !== "string" || !/^[a-f0-9]{64}$/.test(body.enrollmentKey) ||
        typeof body.recoveryCode !== "string" || !/^PAW-[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){3}$/.test(body.recoveryCode)) {
      throw new ApiError(422,"invalid_enrollment");
    }
    const publicJwk = normalizeJwk(body.devicePublicKey);
    id = crypto.randomUUID();
    recoveryCode = body.recoveryCode;
    const pinVerifier=await mac(env,material), enrollmentVerifier=await mac(env,"enrollment:"+name+":"+body.enrollmentKey);
    const existing=await db.prepare("SELECT id,verifier,enrollment_key_hash FROM accounts WHERE username=? COLLATE NOCASE").bind(username).first();
    if (existing) {
      if (existing.enrollment_key_hash !== enrollmentVerifier || existing.verifier !== pinVerifier) throw new ApiError(409,"username_taken");
      const retryToken=hex(crypto.getRandomValues(new Uint8Array(32)));
      await db.prepare("INSERT INTO sessions(digest,account_id,expires) VALUES (?,?,?)")
        .bind(await digest(retryToken),existing.id,now+sessionSeconds*1000).run();
      return response(200,{data:{username,replayed:true}}, {"Set-Cookie":cookie(retryToken,sessionSeconds)});
    }
    writes.push(db.prepare(`INSERT INTO accounts(id,username,verifier,sticker_verifier,recovery_verifier,enrollment_key_hash)
      VALUES (?,?,?,?,?,?) ON CONFLICT(username) DO NOTHING`)
      .bind(id, username, pinVerifier, await mac(env,"stickers:"+id+":"+body.stickers.join("|")),
        await mac(env,"recovery:"+id+":"+normalizeRecoveryCode(recoveryCode)), enrollmentVerifier));
    writes.push(db.prepare("INSERT INTO trusted_devices(account_id,device_id,public_jwk,created_at) SELECT id,?,?,? FROM accounts WHERE id=?")
      .bind(body.deviceId,publicJwk,now,id));
  } else {
    let loginDevice=null;
    if (Object.hasOwn(body,"deviceId") || Object.hasOwn(body,"devicePublicKey")) {
      if (!uuid.test(body.deviceId)) throw new ApiError(422,"invalid_device_key");
      loginDevice=normalizeJwk(body.devicePublicKey);
    }
    await reserve(db, accountBucket, 3, now);
    const row = await db.prepare("SELECT id,verifier FROM accounts WHERE username=?").bind(username).first();
    const ok = row ? await mac(env,material) === row.verifier : await mac(env,material) === "0".repeat(64);
    if (!row || !ok) throw new ApiError(401,"credentials_rejected");
    id = row.id;
    writes.push(db.prepare("DELETE FROM auth_limits WHERE subject=?").bind(accountBucket));
    if (loginDevice) writes.push(db.prepare(`INSERT INTO trusted_devices(account_id,device_id,public_jwk,created_at)
      VALUES (?,?,?,?) ON CONFLICT(account_id,device_id) DO UPDATE SET public_jwk=excluded.public_jwk,created_at=excluded.created_at,revoked_at=NULL`)
      .bind(id,body.deviceId,loginDevice,now));
  }
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  writes.push(db.prepare("INSERT INTO sessions SELECT ?,id,? FROM accounts WHERE id=?")
    .bind(await digest(token), now+sessionSeconds*1000, id));
  if (oldDigest) writes.push(db.prepare("DELETE FROM sessions WHERE digest=? AND EXISTS(SELECT 1 FROM accounts WHERE id=?)").bind(oldDigest,id));
  const result = await db.batch(writes);
  if (enroll && !result[0].meta.changes) throw new ApiError(409,"username_taken");
  return response(enroll ? 201 : 200, {data:{username,...(recoveryCode && {recoveryCode})}}, {"Set-Cookie":cookie(token,sessionSeconds)});
}

const methods = {"/me/practice":"POST","/me/practice/complete":"POST","/me/activity":"GET","/me/settings":"PATCH","/accounts":"POST","/accounts/availability":"POST","/sessions":"POST","/sessions/current":"DELETE","/me":"GET","/me/profile":"PATCH","/me/runs":"POST",
  "/me/progress":"GET","/me/progress/events":"POST","/me/hearts":"GET",
  "/recovery/challenges":"POST","/recovery/verify":"POST","/recovery/reset":"POST",
  "/me/reauth/challenges":"POST","/me/reauth":"POST","/me/recovery-code":"POST"};

function requestSource(request) { return request.headers.get("CF-Connecting-IP") || "local"; }
async function createRecoveryChallenge(request, env, body, actor = null) {
  exact(body,actor ? ["deviceId"] : ["username","deviceId"]);
  const username = actor?.username || body.username;
  if (typeof username !== "string" || !/^[A-Za-z0-9_-]{2,16}$/.test(username) || !uuid.test(body.deviceId)) {
    throw new ApiError(422,"invalid_challenge");
  }
  const now = Date.now();
  const sourceKey = await mac(env,"recovery-source:"+requestSource(request));
  await reserve(env.DB,sourceKey,30,now);
  const usernameKey = await mac(env,"recovery-user:"+username.toLowerCase());
  await reserve(env.DB,await mac(env,(actor ? "reauth-start:" : "recovery-start:")+usernameKey),10,now);
  const account = actor || await env.DB.prepare("SELECT id,username FROM accounts WHERE username=?").bind(username).first();
  const id = crypto.randomUUID(), nonce = token();
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM auth_challenges WHERE id IN (SELECT id FROM auth_challenges WHERE expires<=? LIMIT 50)`).bind(now),
    env.DB.prepare(`DELETE FROM recovery_grants WHERE token_digest IN (SELECT token_digest FROM recovery_grants WHERE expires<=? LIMIT 50)`).bind(now),
    env.DB.prepare(`INSERT INTO auth_challenges(id,account_id,username_key,device_id,nonce_hash,source_key,action,expires)
      VALUES (?,?,?,?,?,?,?,?)`).bind(id,account?.id || null,usernameKey,body.deviceId,await digest(nonce),sourceKey,
        actor ? "reauth" : "recovery",now+challengeMs),
  ]);
  return response(200,{data:{challengeId:id,nonce}});
}
async function checkChallengeSignature(env, challenge, nonce, signature) {
  if (!challenge.account_id || !challenge.device_id) return false;
  const device = await env.DB.prepare(`SELECT public_jwk FROM trusted_devices
    WHERE account_id=? AND device_id=? AND revoked_at IS NULL`).bind(challenge.account_id,challenge.device_id).first();
  if (!device) return false;
  const message = `pawfsley-v1:${challenge.action}:${challenge.id}:${nonce}`;
  return verifyDeviceSignature(device.public_jwk,signature,message);
}
async function verifyRecovery(request, env, body) {
  exact(body,["challengeId","nonce","method","proof"]);
  if (!uuid.test(body.challengeId) || typeof body.nonce !== "string" || !hex64.test(body.nonce) ||
      !["code","stickers"].includes(body.method)) throw new ApiError(422,"invalid_recovery_proof");
  const now = Date.now(), db = env.DB;
  const source = await mac(env,"recovery-source:"+requestSource(request));
  await reserve(db,source,30,now);
  const challenge = await db.prepare(`SELECT * FROM auth_challenges WHERE id=? AND action='recovery'
    AND nonce_hash=? AND expires>? AND consumed_at IS NULL`).bind(body.challengeId,await digest(body.nonce),now).first();
  if (challenge) await reserve(db,await mac(env,"recovery-attempt:"+challenge.username_key),5,now);
  const account = challenge?.account_id && await db.prepare("SELECT id,username,recovery_verifier,sticker_verifier FROM accounts WHERE id=?").bind(challenge.account_id).first();
  let valid = false, codeVerifier = null;
  if (account && body.method === "code" && typeof body.proof === "string") {
    const normalized = normalizeRecoveryCode(body.proof);
    if (/^PAW[0-9A-HJKMNP-TV-Z]{16}$/.test(normalized) && account.recovery_verifier &&
        await verifyMac(env,account.recovery_verifier,"recovery:"+account.id+":"+normalized)) {
      valid = true;
      codeVerifier = account.recovery_verifier;
    }
  } else if (account && body.method === "stickers" && body.proof && typeof body.proof === "object") {
    exact(body.proof,["stickers","signature"]);
    if (validStickers(body.proof.stickers) && account.sticker_verifier &&
        await verifyMac(env,account.sticker_verifier,"stickers:"+account.id+":"+body.proof.stickers.join("|")) &&
        await checkChallengeSignature(env,challenge,body.nonce,body.proof.signature)) valid = true;
  }
  if (!valid || !challenge) throw new ApiError(401,"recovery_rejected");
  const grant = token(), grantDigest = await digest(grant), expires = now+challengeMs;
  const writes = await db.batch([
    db.prepare(`INSERT INTO recovery_grants(token_digest,account_id,recovery_verifier,expires,created_at,auth_revision)
      SELECT ?,c.account_id,?,?,?,a.auth_revision FROM auth_challenges c JOIN accounts a ON a.id=c.account_id
      WHERE c.id=? AND c.nonce_hash=? AND c.expires>? AND c.consumed_at IS NULL`)
      .bind(grantDigest,codeVerifier,expires,now,challenge.id,challenge.nonce_hash,now),
    db.prepare(`UPDATE auth_challenges SET consumed_at=? WHERE id=? AND nonce_hash=? AND expires>?
      AND consumed_at IS NULL AND account_id IS NOT NULL`).bind(now,challenge.id,challenge.nonce_hash,now),
    db.prepare("DELETE FROM auth_limits WHERE subject=?").bind(await mac(env,"recovery-attempt:"+challenge.username_key)),
  ]);
  if (!writes[0].meta.changes) throw new ApiError(401,"recovery_rejected");
  return response(200,{data:{username:account.username}}, {"Set-Cookie":recoveryCookie(grant,challengeMs/1000)});
}
async function resetRecovery(request, env, body) {
  exact(body,["pinProof","stickers","deviceId","devicePublicKey"]);
  if (typeof body.pinProof !== "string" || !hex64.test(body.pinProof) || !validStickers(body.stickers) || !uuid.test(body.deviceId)) {
    throw new ApiError(422,"invalid_reset");
  }
  const publicJwk = normalizeJwk(body.devicePublicKey);
  const grantToken = getCookie(request,recoveryCookieName);
  if (!grantToken || !hex64.test(grantToken)) throw new ApiError(401,"recovery_rejected");
  const db = env.DB, now = Date.now(), grantDigest = await digest(grantToken);
  const sourceKey = await mac(env,"recovery-source:"+requestSource(request));
  await reserve(db,sourceKey,30,now);
  const grant = await db.prepare(`SELECT g.account_id,g.recovery_verifier,g.auth_revision,a.username FROM recovery_grants g
    JOIN accounts a ON a.id=g.account_id AND a.auth_revision=g.auth_revision
    WHERE g.token_digest=? AND g.expires>? AND g.consumed_by IS NULL`)
    .bind(grantDigest,now).first();
  if (!grant) throw new ApiError(401,"recovery_rejected");
  const resetId = token(), recoveryCode = generateRecoveryCode();
  const name = grant.username.toLowerCase();
  const writes = await db.batch([
    db.prepare(`UPDATE recovery_grants SET consumed_by=? WHERE token_digest=? AND expires>? AND consumed_by IS NULL`)
      .bind(resetId,grantDigest,now),
    db.prepare(`UPDATE accounts SET verifier=?,sticker_verifier=?,recovery_verifier=?,auth_revision=auth_revision+1
      WHERE id=(SELECT g.account_id FROM recovery_grants g JOIN accounts a ON a.id=g.account_id
        WHERE g.token_digest=? AND g.consumed_by=? AND g.auth_revision=a.auth_revision)
      AND ((SELECT recovery_verifier FROM recovery_grants WHERE token_digest=? AND consumed_by=?) IS NULL
        OR recovery_verifier=(SELECT recovery_verifier FROM recovery_grants WHERE token_digest=? AND consumed_by=?))`)
      .bind(await mac(env,"pin:"+name+":"+body.pinProof),await mac(env,"stickers:"+grant.account_id+":"+body.stickers.join("|")),
        await mac(env,"recovery:"+grant.account_id+":"+normalizeRecoveryCode(recoveryCode)),
        grantDigest,resetId,grantDigest,resetId,grantDigest,resetId),
    db.prepare(`UPDATE trusted_devices SET revoked_at=? WHERE account_id=(SELECT account_id FROM recovery_grants
      WHERE token_digest=? AND consumed_by=?) AND EXISTS(SELECT 1 FROM accounts WHERE id=(SELECT account_id
      FROM recovery_grants WHERE token_digest=? AND consumed_by=?) AND recovery_verifier=?)`)
      .bind(now,grantDigest,resetId,grantDigest,resetId,await mac(env,"recovery:"+grant.account_id+":"+normalizeRecoveryCode(recoveryCode))),
    db.prepare(`INSERT INTO trusted_devices(account_id,device_id,public_jwk,created_at)
      SELECT account_id,?,?,? FROM recovery_grants g JOIN accounts a ON a.id=g.account_id
      WHERE g.token_digest=? AND g.consumed_by=? AND a.recovery_verifier=?`)
      .bind(body.deviceId,publicJwk,now,grantDigest,resetId,await mac(env,"recovery:"+grant.account_id+":"+normalizeRecoveryCode(recoveryCode))),
    db.prepare(`DELETE FROM sessions WHERE account_id=(SELECT account_id FROM recovery_grants g JOIN accounts a
      ON a.id=g.account_id WHERE g.token_digest=? AND g.consumed_by=? AND a.recovery_verifier=?)`)
      .bind(grantDigest,resetId,await mac(env,"recovery:"+grant.account_id+":"+normalizeRecoveryCode(recoveryCode))),
  ]);
  if (!writes[1].meta.changes || !writes[3].meta.changes) throw new ApiError(401,"recovery_rejected");
  return response(200,{data:{username:grant.username,recoveryCode}}, {"Set-Cookie":recoveryCookie("",0)});
}
async function reauthenticate(request,env,body,actor,rotateCode) {
  exact(body,rotateCode ? ["challengeId","nonce","signature","pinProof","stickers"] : ["challengeId","nonce","signature","pinProof"]);
  if (!uuid.test(body.challengeId) || typeof body.nonce!=="string" || !hex64.test(body.nonce) ||
      typeof body.pinProof!=="string" || !hex64.test(body.pinProof) || (rotateCode && !validStickers(body.stickers))) {
    throw new ApiError(422,"invalid_reauthentication");
  }
  const db=env.DB, now=Date.now();
  const challenge=await db.prepare(`SELECT * FROM auth_challenges WHERE id=? AND account_id=? AND action='reauth'
    AND nonce_hash=? AND expires>? AND consumed_at IS NULL`).bind(body.challengeId,actor.id,await digest(body.nonce),now).first();
  const attemptBucket=await mac(env,(rotateCode ? "recovery-rotate:" : "reauth-attempt:")+actor.id);
  await reserve(db,attemptBucket,rotateCode ? 5 : 20,now);
  const validPin=await verifyMac(env,actor.verifier,"pin:"+actor.username.toLowerCase()+":"+body.pinProof);
  if (!challenge || !validPin || !await checkChallengeSignature(env,challenge,body.nonce,body.signature)) {
    throw new ApiError(401,"credentials_rejected");
  }
  const marker=token();
  if (!rotateCode) {
    const result=await db.prepare(`UPDATE auth_challenges SET consumed_at=?,consumed_by=? WHERE id=? AND account_id=?
      AND consumed_at IS NULL AND expires>?`).bind(now,marker,challenge.id,actor.id,now).run();
    if (!result.meta.changes) throw new ApiError(401,"credentials_rejected");
    await db.prepare("DELETE FROM auth_limits WHERE subject=?").bind(attemptBucket).run();
    return response(200,{data:{username:actor.username}});
  }
  const recoveryCode=generateRecoveryCode();
  const codeVerifier=await mac(env,"recovery:"+actor.id+":"+normalizeRecoveryCode(recoveryCode));
  const result=await db.batch([
    db.prepare(`UPDATE auth_challenges SET consumed_at=?,consumed_by=? WHERE id=? AND account_id=?
      AND consumed_at IS NULL AND expires>?`).bind(now,marker,challenge.id,actor.id,now),
    db.prepare(`UPDATE accounts SET recovery_verifier=?,sticker_verifier=?,auth_revision=auth_revision+1
      WHERE id=? AND verifier=? AND EXISTS(SELECT 1 FROM auth_challenges WHERE id=? AND consumed_by=?)`)
      .bind(codeVerifier,await mac(env,"stickers:"+actor.id+":"+body.stickers.join("|")),actor.id,actor.verifier,challenge.id,marker),
  ]);
  if (!result[0].meta.changes || !result[1].meta.changes) throw new ApiError(401,"credentials_rejected");
  await db.prepare("DELETE FROM auth_limits WHERE subject=?").bind(attemptBucket).run();
  return response(200,{data:{username:actor.username,recoveryCode}});
}
async function checkUsernameAvailability(request,env,body) {
  exact(body,["username"]);
  if (typeof body.username!=="string" || !/^[A-Za-z0-9_-]{2,16}$/.test(body.username)) throw new ApiError(422,"invalid_username");
  const now=Date.now(), source=request.headers.get("CF-Connecting-IP") || "local";
  await reserve(env.DB,await mac(env,"availability-source:"+source),60,now);
  const account=await env.DB.prepare("SELECT 1 AS found FROM accounts WHERE username=? COLLATE NOCASE").bind(body.username).first();
  return response(200,{data:{username:body.username,available:!account}});
}
const checkpointFields = ["phaseIndex","highestStepIndex","storyPage","storyFurthest","lessonIndex","lessonFurthest"];
function levelFlow(level) {
  return level.flow ?? [{type:"story"},...(level.signs.length?[{type:"lesson"},{type:"quiz"},...(level.clue?[{type:"clue"}]:[])]:[]),{type:"done"}];
}
function maxStoryPage(level, gender) {
  const flows = levelFlow(level).filter(step=>step.type==="story");
  let max = 0;
  for (const step of flows) for (const slide of step.slides ?? level.story ?? []) {
    const src = slide.images?.[gender] ?? slide.image ?? "";
    const match = /assets\/comics\/(.+)\.[a-z0-9]+$/i.exec(src.replace(/\\/g,"/"));
    const panels = match && COMIC_PANELS[match[1]];
    max += Array.isArray(panels) && panels.length ? panels.length : 1;
  }
  return Math.max(0,max-1);
}
async function readProgress(db, accountId) {
  const [states, checkpoints, completed, learned, attempts] = (await db.batch([
    db.prepare("SELECT revision FROM gameplay_state WHERE account_id=?").bind(accountId),
    db.prepare("SELECT level_id,phase_index,highest_step_index,story_page,story_furthest,lesson_index,lesson_furthest,updated_at FROM level_checkpoints WHERE account_id=? ORDER BY level_id").bind(accountId),
    db.prepare("SELECT level_id FROM level_completions WHERE account_id=? ORDER BY level_id").bind(accountId),
    db.prepare("SELECT sign_id FROM learned_signs WHERE account_id=?").bind(accountId),
    db.prepare("SELECT level_id,clue_hint,clue_solved FROM quiz_attempts WHERE account_id=? AND archived=0 AND status='passed'").bind(accountId),
  ])).map(row=>row.results);
  const [state]=states;
  const levelProgress = {};
  for (const row of checkpoints) levelProgress[String(row.level_id)] = {
    phaseIndex:row.phase_index, highestStepIndex:row.highest_step_index, storyPage:row.story_page,
    storyFurthest:row.story_furthest, lessonIndex:row.lesson_index, lessonFurthest:row.lesson_furthest, updatedAt:row.updated_at,
  };
  const completedLevels=completed.map(row=>row.level_id);
  const signs=new Set(learned.map(row=>row.sign_id));
  for (const id of completedLevels) for (const sign of LEVELS[id-1].signs) signs.add(sign.id);
  for(const row of attempts) for(const sign of LEVELS[row.level_id-1].signs) signs.add(sign.id);
  const badges=BADGES.filter(b=>b.kind==="level" ? completedLevels.includes(Number(b.id.slice(6))) : completedLevels.includes(LEVELS.length));
  const clues=Object.fromEntries(attempts.map(a=>[a.level_id,{hint:Boolean(a.clue_hint),solved:Boolean(a.clue_solved)}]));
  return {revision:state?.revision ?? 0,levelProgress,completedLevels,learnedSigns:[...signs],badges:badges.map(b=>b.id),clues};
}
function levelState(db,id,levelId) {
  return db.prepare(`SELECT COALESCE(g.revision,0) AS revision,p.gender,g.hearts,g.heart_revision,g.heart_restore_at,
    c.phase_index AS phaseIndex,c.highest_step_index AS highestStepIndex,
    c.story_furthest AS storyFurthest,c.lesson_furthest AS lessonFurthest,
    EXISTS(SELECT 1 FROM level_completions WHERE account_id=a.id AND level_id=?-1) AS previousComplete,
    EXISTS(SELECT 1 FROM level_completions WHERE account_id=a.id AND level_id=?) AS completed,
    (SELECT MAX(clue_solved) FROM quiz_attempts WHERE account_id=a.id AND level_id=? AND archived=0 AND status='passed') AS solved
    FROM accounts a LEFT JOIN profiles p ON p.account_id=a.id LEFT JOIN gameplay_state g ON g.account_id=a.id
    LEFT JOIN level_checkpoints c ON c.account_id=a.id AND c.level_id=? WHERE a.id=?`)
    .bind(levelId,levelId,levelId,levelId,id);
}
function validCheckpointShape(value) {
  return value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === checkpointFields.length && checkpointFields.every(key=>Number.isSafeInteger(value[key]) && value[key]>=0);
}
async function saveCheckpoint(env, actor, body) {
  exact(body,["eventId","revision","type","levelId","checkpoint"]);
  if (!uuid.test(body.eventId) || body.type!=="checkpoint" || !Number.isSafeInteger(body.revision) || body.revision<0 ||
      !Number.isInteger(body.levelId) || body.levelId<1 || body.levelId>LEVELS.length || !validCheckpointShape(body.checkpoint)) {
    throw new ApiError(422,"invalid_event");
  }
  const db=env.DB, now=Date.now(), id=actor.id, level=LEVELS[body.levelId-1], cp=body.checkpoint;
  const [receipt,state]=await db.batch([
    db.prepare("SELECT revision FROM gameplay_events WHERE account_id=? AND event_id=?").bind(id,body.eventId),
    levelState(db,id,body.levelId),
  ]);
  if (receipt.results.length) return response(200,{data:{...(await readProgress(db,id)),replayed:true}});
  const current=state.results[0], currentCp=current.phaseIndex==null
    ? {phaseIndex:0,highestStepIndex:0,storyFurthest:0,lessonFurthest:0} : current;
  if (current.revision!==body.revision) throw new ApiError(409,"stale_checkpoint");
  if (body.levelId>1 && !current.previousComplete) throw new ApiError(403,"level_locked");
  const flow=levelFlow(level), maxStep=Math.max(0,flow.length-2), c=cp, p=currentCp;
  if (body.levelId===1 && !current.completed && p.phaseIndex===0 &&
      p.storyFurthest===0 && c.storyFurthest>1) {
    const run=await db.prepare("SELECT page FROM story_runs WHERE account_id=?").bind(id).first();
    if (run?.page===1) p.storyFurthest=1;
  }
  const maxStory=maxStoryPage(level,current.gender ?? "girl"), maxLesson=Math.max(0,level.signs.length-1);
  if (c.phaseIndex>maxStep || c.highestStepIndex>maxStep || c.highestStepIndex<c.phaseIndex ||
      c.highestStepIndex>p.highestStepIndex+1 || c.phaseIndex>p.highestStepIndex+1 ||
      c.storyPage>maxStory || c.storyFurthest>maxStory || c.storyFurthest<p.storyFurthest ||
      c.storyFurthest>p.storyFurthest+1 || c.storyPage>c.storyFurthest ||
      c.lessonIndex>maxLesson || c.lessonFurthest>maxLesson || c.lessonFurthest<p.lessonFurthest ||
      c.lessonFurthest>p.lessonFurthest+1 || c.lessonIndex>c.lessonFurthest) throw new ApiError(422,"invalid_checkpoint");
  const clueIndex=flow.findIndex(step=>step.type==="clue");
  if(clueIndex>=0 && c.phaseIndex>clueIndex && !current.solved) throw new ApiError(409,"clue_required");
  const oldType=flow[p.phaseIndex]?.type, crossedQuiz=flow.slice(p.phaseIndex,c.phaseIndex).some(step=>step.type==="quiz");
  if ((oldType==="quiz" && c.phaseIndex>p.phaseIndex) || crossedQuiz) {
    if (current.solved==null) throw new ApiError(409,"quiz_validation_required");
  }
  const nextRevision=current.revision+1;
  const heartState=await readHearts(db,id,now,current.hearts==null ? null : current);
  const entersClue=flow[c.phaseIndex]?.type==="clue" && c.phaseIndex>p.highestStepIndex;
  const checkpointHearts=entersClue ? carryIntoClue(heartState,now) : heartState;
  const heartRevisionDelta=checkpointHearts.hearts!==heartState.hearts || checkpointHearts.restoreAt!==heartState.restoreAt ? 1 : 0;
  const segment=flow[c.phaseIndex];
  const sign=segment.type==="lesson" && (segment.signIds ?? level.signs.map(s=>s.id))[c.lessonIndex];
  const result=await db.batch([
    db.prepare(`INSERT INTO gameplay_state(account_id,revision,updated_at,hearts,heart_restore_at,heart_revision)
      VALUES (?,1,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET revision=gameplay_state.revision+1,updated_at=excluded.updated_at,last_event=?,
        hearts=excluded.hearts,heart_restore_at=excluded.heart_restore_at,heart_revision=gameplay_state.heart_revision+?
      WHERE gameplay_state.revision=? AND gameplay_state.heart_revision=?`)
      .bind(id,now,checkpointHearts.hearts,checkpointHearts.restoreAt,heartState.revision+heartRevisionDelta,body.eventId,heartRevisionDelta,current.revision,heartState.revision),
    db.prepare(`INSERT INTO level_checkpoints(account_id,level_id,phase_index,highest_step_index,story_page,story_furthest,lesson_index,lesson_furthest,revision,updated_at)
      SELECT ?,?,?,?,?,?,?,?, ?,? WHERE EXISTS(SELECT 1 FROM gameplay_state WHERE account_id=? AND revision=? AND last_event=?)
      ON CONFLICT(account_id,level_id) DO UPDATE SET phase_index=excluded.phase_index,highest_step_index=excluded.highest_step_index,
        story_page=excluded.story_page,story_furthest=excluded.story_furthest,lesson_index=excluded.lesson_index,
        lesson_furthest=excluded.lesson_furthest,revision=excluded.revision,updated_at=excluded.updated_at`)
      .bind(id,body.levelId,c.phaseIndex,c.highestStepIndex,c.storyPage,c.storyFurthest,c.lessonIndex,c.lessonFurthest,nextRevision,now,id,nextRevision,body.eventId),
    db.prepare(`INSERT INTO gameplay_events(account_id,event_id,event_type,revision,created_at)
      SELECT ?,?,'checkpoint',?,? WHERE EXISTS(SELECT 1 FROM gameplay_state WHERE account_id=? AND revision=? AND last_event=?)
      ON CONFLICT(account_id,event_id) DO NOTHING`).bind(id,body.eventId,nextRevision,now,id,nextRevision,body.eventId),
    ...(sign?[db.prepare("INSERT OR IGNORE INTO learned_signs SELECT ?,? WHERE EXISTS(SELECT 1 FROM gameplay_state WHERE account_id=? AND last_event=?)").bind(id,sign,id,body.eventId)]:[]),
  ]);
  if (!result[0].meta.changes) {
    const replay=await db.prepare("SELECT revision FROM gameplay_events WHERE account_id=? AND event_id=?").bind(id,body.eventId).first();
    if (replay) return response(200,{data:{...(await readProgress(db,id)),replayed:true}});
    throw new ApiError(409,"stale_checkpoint");
  }
  return response(200,{data:{revision:nextRevision,levelId:body.levelId,checkpoint:{...cp,updatedAt:now},...(sign && {learnedSign:sign}),...(entersClue && {hearts:checkpointHearts})}});
}

async function readHearts(db,accountId,now=Date.now(),initialRow,attempt=0) {
  let row=initialRow===undefined ? await db.prepare("SELECT hearts,heart_restore_at,heart_revision FROM gameplay_state WHERE account_id=?").bind(accountId).first() : initialRow;
  if (!row) {
    await db.prepare("INSERT INTO gameplay_state(account_id,revision,updated_at,hearts,heart_restore_at,heart_revision) VALUES (?,0,?,5,NULL,0) ON CONFLICT(account_id) DO NOTHING")
      .bind(accountId,now).run();
    row=await db.prepare("SELECT hearts,heart_restore_at,heart_revision FROM gameplay_state WHERE account_id=?").bind(accountId).first();
  }
  const settled=settleHearts({hearts:row.hearts,restoreAt:row.heart_restore_at},now);
  if (settled.hearts!==row.hearts || settled.restoreAt!==row.heart_restore_at) {
    const saved=await db.prepare(`UPDATE gameplay_state SET hearts=?,heart_restore_at=?,heart_revision=heart_revision+1,updated_at=?
      WHERE account_id=? AND heart_revision=? AND hearts=? AND heart_restore_at IS ?`)
      .bind(settled.hearts,settled.restoreAt,now,accountId,row.heart_revision,row.hearts,row.heart_restore_at).run();
    if (!saved.meta.changes && attempt<2) return readHearts(db,accountId,now,undefined,attempt+1);
    row={hearts:settled.hearts,heart_restore_at:settled.restoreAt,heart_revision:row.heart_revision+(saved.meta.changes?1:0)};
  }
  return {hearts:row.hearts,restoreAt:row.heart_restore_at,revision:row.heart_revision,serverNow:now};
}
function quizFlow(level) { return levelFlow(level); }
function safeQuizQuestions(questions) { return questions.map(({target:_target,...question})=>question); }
async function quizSnapshot(db,accountId,attempt) {
  const questions=safeQuizQuestions(JSON.parse(attempt.questions_json));
  if (questions[attempt.current_index]?.kind==="match-pairs") questions[attempt.current_index].matchedIds=JSON.parse(attempt.matched_json);
  return {attemptId:attempt.id,levelId:attempt.level_id,status:attempt.status,revision:attempt.revision,
    questionIndex:attempt.current_index,questions,matchedIds:JSON.parse(attempt.matched_json),hearts:await readHearts(db,accountId)};
}
async function startQuiz(env,actor,levelId,body) {
  exact(body,["eventId"]);
  if (!uuid.test(body.eventId) || !Number.isInteger(levelId) || levelId<1 || levelId>LEVELS.length) throw new ApiError(422,"invalid_quiz_start");
  const db=env.DB, level=LEVELS[levelId-1], id=actor.id;
  const [prior,checkpoint,existing]=(await db.batch([
    db.prepare("SELECT * FROM quiz_attempts WHERE account_id=? AND start_event_id=?").bind(id,body.eventId),
    levelState(db,id,levelId),
    db.prepare(`SELECT * FROM quiz_attempts WHERE account_id=? AND level_id=? AND
      (status='active' OR (archived=0 AND status='passed'))
      ORDER BY (status='active') DESC,updated_at DESC LIMIT 1`).bind(id,levelId),
  ])).map(r=>r.results[0]);
  if (prior && (prior.level_id!==levelId || prior.archived)) throw new ApiError(409,"quiz_not_active");
  if (prior) return response(200,{data:await quizSnapshot(db,id,prior)});
  if (levelId>1 && !checkpoint.previousComplete) throw new ApiError(403,"level_locked");
  if (!checkpoint.gender) throw new ApiError(409,"profile_required");
  const flow=quizFlow(level), quizIndex=flow.findIndex(step=>step.type==="quiz");
  const maxLesson=Math.max(0,...flow.slice(0,quizIndex).filter(step=>step.type==="lesson")
    .map(step=>(step.signIds ?? level.signs).length-1));
  if (quizIndex<0 || !checkpoint || checkpoint.phaseIndex!==quizIndex || checkpoint.highestStepIndex<quizIndex ||
      checkpoint.lessonFurthest<maxLesson) throw new ApiError(409,"lesson_required");
  if (existing) {
    if (existing.level_id!==levelId) throw new ApiError(409,"quiz_in_progress");
    return response(200,{data:await quizSnapshot(db,id,existing)});
  }
  const hearts=await readHearts(db,id,Date.now(),checkpoint.hearts==null ? null : checkpoint);
  if (hearts.hearts<=0) throw new ApiError(409,"out_of_hearts");
  const generated=buildLevelQuiz(level);
  if (generated.length!==5 || new Set(generated.map(q=>q.target)).size!==5) throw new ApiError(503,"quiz_content_invalid");
  const attemptId=crypto.randomUUID(), now=Date.now();
  const [inserted]=await db.batch([
    db.prepare(`INSERT INTO quiz_attempts(id,account_id,level_id,start_event_id,questions_json,current_index,matched_json,status,revision,created_at,updated_at)
      SELECT ?,?,?,?,?,0,'[]','active',0,?,? WHERE EXISTS(SELECT 1 FROM gameplay_state WHERE account_id=? AND revision=? AND heart_revision=? AND hearts>0)
      ON CONFLICT DO NOTHING`).bind(attemptId,id,levelId,body.eventId,JSON.stringify(generated),now,now,id,checkpoint.revision,hearts.revision),
    db.prepare("UPDATE quiz_attempts SET status='restarted',updated_at=? WHERE account_id=? AND level_id=? AND status='failed' AND EXISTS(SELECT 1 FROM quiz_attempts WHERE id=?)").bind(now,id,levelId,attemptId),
  ]);
  if (inserted.meta.changes) {
    const questions=safeQuizQuestions(generated);
    if (questions[0].kind==="match-pairs") questions[0].matchedIds=[];
    return response(201,{data:{attemptId,levelId,status:"active",revision:0,questionIndex:0,questions,matchedIds:[],hearts}});
  }
  const created=await db.prepare("SELECT * FROM quiz_attempts WHERE account_id=? AND start_event_id=?").bind(id,body.eventId).first() ||
    await db.prepare("SELECT * FROM quiz_attempts WHERE account_id=? AND level_id=? AND status='active'").bind(id,levelId).first();
  if (!created || created.level_id!==levelId || created.archived) throw new ApiError(409,"quiz_start_conflict");
  return response(created.id===attemptId?201:200,{data:await quizSnapshot(db,id,created)});
}
function validQuizAnswer(question,answer) {
  if (!answer || typeof answer!=="object" || Array.isArray(answer)) return {valid:false,correct:false,matched:[]};
  if (question.kind==="name-the-sign" || question.kind==="sign-selection") {
    if (Object.keys(answer).length!==2 || answer.type!=="choice" || typeof answer.value!=="string") return {valid:false,correct:false,matched:[]};
    return {valid:question.options.some(x=>x.id===answer.value),correct:answer.value===question.sign.id,matched:[]};
  }
  if (question.kind==="match-pairs") {
    if (Object.keys(answer).length!==3 || answer.type!=="match" || typeof answer.signId!=="string" || typeof answer.wordId!=="string") return {valid:false,correct:false,matched:[]};
    const ids=question.pairs.map(x=>x.id);
    if (!ids.includes(answer.signId) || !ids.includes(answer.wordId)) return {valid:false,correct:false,matched:[]};
    return {valid:true,correct:answer.signId===answer.wordId,matched:[]};
  }
  if (question.kind==="build-conversation") {
    if (Object.keys(answer).length!==2 || answer.type!=="sequence" || !Array.isArray(answer.value) || answer.value.length!==question.sequence.length || answer.value.some(x=>typeof x!=="string")) return {valid:false,correct:false,matched:[]};
    return {valid:true,correct:answer.value.every((x,i)=>x===question.sequence[i].id),matched:[]};
  }
  return {valid:false,correct:false,matched:[]};
}
async function answerQuiz(env,actor,levelId,body) {
  exact(body,["eventId","attemptId","revision","heartRevision","questionIndex","answer"]);
  if (!uuid.test(body.eventId) || !uuid.test(body.attemptId) || !Number.isSafeInteger(body.revision) || body.revision<0 ||
      !Number.isSafeInteger(body.heartRevision) || body.heartRevision<0 || !Number.isInteger(body.questionIndex) || body.questionIndex<0 || body.questionIndex>4) {
    throw new ApiError(422,"invalid_quiz_answer");
  }
  const db=env.DB,id=actor.id,now=Date.now();
  const [existing,attempt,heartRow]=(await db.batch([
    db.prepare("SELECT result_json FROM quiz_submissions WHERE account_id=? AND event_id=?").bind(id,body.eventId),
    db.prepare("SELECT * FROM quiz_attempts WHERE id=? AND account_id=? AND level_id=?").bind(body.attemptId,id,levelId),
    db.prepare("SELECT hearts,heart_restore_at,heart_revision FROM gameplay_state WHERE account_id=?").bind(id),
  ])).map(r=>r.results[0]);
  if (existing) return response(200,{data:{...JSON.parse(existing.result_json),replayed:true}});
  if (!attempt || attempt.status!=="active") throw new ApiError(409,"quiz_not_active");
  if (attempt.revision!==body.revision || attempt.current_index!==body.questionIndex) throw new ApiError(409,"stale_quiz");
  const hearts=await readHearts(db,id,now,heartRow ?? null);
  if (hearts.revision!==body.heartRevision) throw new ApiError(409,"stale_quiz");
  const currentQuestion=JSON.parse(attempt.questions_json)[attempt.current_index];
  const graded=validQuizAnswer(currentQuestion,body.answer);
  if (!graded.valid) throw new ApiError(422,"invalid_quiz_answer");
  if (hearts.hearts<=0) throw new ApiError(409,"out_of_hearts");
  let nextHearts=hearts, matched=JSON.parse(attempt.matched_json), nextIndex=attempt.current_index, status=attempt.status;
  if (currentQuestion.kind==="match-pairs" && graded.correct) {
    matched=Array.from(new Set([...matched,body.answer.signId]));
    if (matched.length===currentQuestion.pairs.length) { matched=[]; nextIndex+=1; }
  } else if (graded.correct) nextIndex+=1;
  else nextHearts=loseHeart(hearts,now);
  if (nextIndex>=5) { nextIndex=4; status="passed"; matched=[]; }
  else if (!graded.correct && nextHearts.hearts===0) status="failed";
  const nextAttemptRevision=attempt.revision+1, submissionId=crypto.randomUUID(), nextHeartRevision=hearts.revision+1;
  const result={correct:graded.correct,attemptId:attempt.id,levelId,questionIndex:attempt.current_index,questionIndexNext:nextIndex,
    status,revision:nextAttemptRevision,heartRevision:nextHeartRevision,matchedIds:matched,
    hearts:{hearts:nextHearts.hearts,restoreAt:nextHearts.restoreAt,revision:nextHeartRevision,serverNow:now}};
  const writes=await db.batch([
    db.prepare(`INSERT INTO quiz_submissions(account_id,event_id,submission_id,attempt_id,question_index,attempt_revision,heart_revision,answer_json,result_json,created_at)
      SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM quiz_attempts WHERE id=? AND account_id=? AND status='active' AND revision=? AND current_index=?)
      AND EXISTS(SELECT 1 FROM gameplay_state WHERE account_id=? AND heart_revision=? AND hearts=? AND heart_restore_at IS ?)
      ON CONFLICT(account_id,event_id) DO NOTHING`)
      .bind(id,body.eventId,submissionId,attempt.id,attempt.current_index,attempt.revision,hearts.revision,JSON.stringify(body.answer),JSON.stringify(result),now,
        attempt.id,id,attempt.revision,attempt.current_index,id,hearts.revision,hearts.hearts,hearts.restoreAt),
    db.prepare(`UPDATE quiz_attempts SET current_index=?,matched_json=?,status=?,revision=revision+1,updated_at=?
      WHERE id=? AND account_id=? AND status='active' AND revision=? AND current_index=?
      AND EXISTS(SELECT 1 FROM quiz_submissions WHERE submission_id=?)`)
      .bind(nextIndex,JSON.stringify(matched),status,now,attempt.id,id,attempt.revision,attempt.current_index,submissionId),
    db.prepare(`UPDATE gameplay_state SET hearts=?,heart_restore_at=?,heart_revision=heart_revision+1,updated_at=?
      WHERE account_id=? AND heart_revision=? AND hearts=? AND heart_restore_at IS ?
      AND EXISTS(SELECT 1 FROM quiz_submissions WHERE submission_id=?)`)
      .bind(nextHearts.hearts,nextHearts.restoreAt,now,id,hearts.revision,hearts.hearts,hearts.restoreAt,submissionId),
  ]);
  if (!writes[0].meta.changes) {
    const replay=await db.prepare("SELECT result_json FROM quiz_submissions WHERE account_id=? AND event_id=?").bind(id,body.eventId).first();
    if (replay) return response(200,{data:{...JSON.parse(replay.result_json),replayed:true}});
    throw new ApiError(409,"stale_quiz");
  }
  return response(200,{data:result});
}
const DAY_MS=86400000;
const manilaDay=now=>new Date(now+8*3600000).toISOString().slice(0,10);

async function activitySnapshot(db,id){
  const now=Date.now(), day=manilaDay(now);
  const [quest,history,run]=await db.batch([
    db.prepare("SELECT kind FROM daily_activity WHERE account_id=? AND day=? AND kind!='level' ORDER BY kind").bind(id,day),
    db.prepare("SELECT DISTINCT day FROM daily_activity WHERE account_id=? ORDER BY day DESC LIMIT 30").bind(id),
    db.prepare(`WITH days AS (SELECT DISTINCT day FROM daily_activity WHERE account_id=?),
      numbered AS (SELECT day,julianday(day)-row_number() OVER(ORDER BY day) AS grp FROM days)
      SELECT max(day) AS lastDate,count(*) AS count FROM numbered GROUP BY grp ORDER BY lastDate DESC LIMIT 1`).bind(id)
  ]);
  const {lastDate=null,count=0}=run.results[0] ?? {};
  return {quest:{date:day,done:quest.results.map(r=>r.kind)},streak:{lastDate,count,activeDays:history.results.map(r=>r.day).reverse()},
    visibleStreak:lastDate===day || lastDate===manilaDay(now-DAY_MS)?count:0,
    serverNow:now,nextDayAt:Date.parse(day+"T00:00:00+08:00")+DAY_MS};
}

async function readSettings(db,id){
  const row=await db.prepare("SELECT lang,sound,revision FROM account_settings WHERE account_id=?").bind(id).first();
  return row?{...row,sound:Boolean(row.sound)}:{lang:"en",sound:true,revision:0};
}
async function saveSettings(db,id,body){
  exact(body,["revision","key","value"]);
  const {key,value,revision}=body;
  if(!Number.isSafeInteger(revision)||revision<0 ||
     !(key==="lang" && ["en","tl"].includes(value) || key==="sound" && typeof value==="boolean"))
    throw new ApiError(422,"invalid_settings");
  const current=await readSettings(db,id);
  if(current[key]===value) return response(200,{data:current});
  if(current.revision!==revision) throw new ApiError(409,"stale_settings");
  const next={...current,[key]:value};
  const write=await db.prepare(`INSERT INTO account_settings VALUES (?,?,?,1)
    ON CONFLICT(account_id) DO UPDATE SET lang=excluded.lang,sound=excluded.sound,revision=revision+1
    WHERE revision=?`).bind(id,next.lang,Number(next.sound),revision).run();
  const saved=await readSettings(db,id);
  if(!write.meta.changes && saved[key]!==value) throw new ApiError(409,"stale_settings");
  return response(200,{data:saved});
}

async function practice(db,id,body,finish){
  exact(body,finish?["id","answers"]:["id","mode"]);
  if(typeof body.id!=="string" || !uuid.test(body.id)) throw new ApiError(422,"invalid_event");
  const lookup=()=>db.prepare("SELECT mode,questions,completed_day FROM practice_sessions WHERE account_id=? AND id=?").bind(id,body.id).first();
  let row=await lookup();
  if(!finish){
    if(!PRACTICE_MODES.includes(body.mode)) throw new ApiError(422,"invalid_mode");
    if(!row){
      const progress=await readProgress(db,id);
      if(!progress.completedLevels.includes(1)) throw new ApiError(403,"practice_locked");
      const questions=practiceQuestions(body.mode,progress);
      if(!questions.length) throw new ApiError(403,"practice_locked");
      await db.prepare("INSERT OR IGNORE INTO practice_sessions(account_id,id,mode,questions) VALUES (?,?,?,?)")
        .bind(id,body.id,body.mode,JSON.stringify(questions)).run();
      row=await lookup();
    }
    if(row.mode!==body.mode || row.completed_day) throw new ApiError(409,"practice_changed");
    return response(200,{data:{id:body.id,questions:safeQuizQuestions(JSON.parse(row.questions))}});
  }
  if(!row) throw new ApiError(404,"unknown_practice");
  const questions=JSON.parse(row.questions), answers=body.answers;
  if(!Array.isArray(answers) || answers.length!==questions.length || !questions.every((q,i)=>{
    const a=answers[i];
    if(q.kind==="match-pairs") return a?.type==="matches" && Array.isArray(a.value) &&
      a.value.length===q.pairs.length && q.pairs.every(pair=>a.value.includes(pair.id));
    const result=validQuizAnswer(q,a);
    return result.valid && result.correct;
  })) throw new ApiError(422,"incomplete_practice");
  await db.batch([
    db.prepare("UPDATE practice_sessions SET completed_day=? WHERE account_id=? AND id=? AND completed_day IS NULL").bind(manilaDay(Date.now()),id,body.id),
    db.prepare("INSERT OR IGNORE INTO daily_activity SELECT account_id,completed_day,mode FROM practice_sessions WHERE account_id=? AND id=?").bind(id,body.id)
  ]);
  return response(200,{data:await activitySnapshot(db,id)});
}

async function adventureAction(db,actor,levelId,action,body) {
  const isClue=action==="clue";
  exact(body,isClue?["eventId","revision","choice"]:["eventId","revision"]);
  const level=LEVELS[levelId-1], id=actor.id, now=Date.now();
  if (!level || !uuid.test(body.eventId) || !Number.isSafeInteger(body.revision) || body.revision<0)
    throw new ApiError(422,"invalid_event");
  const choice=body.choice;
  if (isClue && (!level.clue || (choice!=="hint" && !level.clue.options.includes(choice))))
    throw new ApiError(422,"invalid_clue");
  const operation=JSON.stringify([levelId,action,choice]);
  const receipt=()=>db.prepare("SELECT operation FROM adventure_events WHERE account_id=? AND event_id=?").bind(id,body.eventId).first();
  const snapshot=async()=>response(200,{data:{activity:await activitySnapshot(db,id),progress:await readProgress(db,id),hearts:await readHearts(db,id),
    correct:isClue && choice===level.clue.answer}});
  const replay=async row=>{
    if (row.operation!==operation) throw new ApiError(409,"event_conflict");
    return snapshot();
  };
  const previous=await receipt();
  if(previous) return replay(previous);
  const progress=await readProgress(db,id), cp=progress.levelProgress[levelId], flow=levelFlow(level);
  if(progress.revision!==body.revision) throw new ApiError(409,"stale_checkpoint");
  if(levelId>1 && !progress.completedLevels.includes(levelId-1)) throw new ApiError(403,"level_locked");
  const heart=await readHearts(db,id,now);
  const marker=crypto.randomUUID();
  const gate="EXISTS(SELECT 1 FROM adventure_events WHERE marker=?)";
  const writes=[db.prepare("INSERT OR IGNORE INTO adventure_events SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM gameplay_state WHERE account_id=? AND revision=? AND heart_revision=?)")
    .bind(id,body.eventId,operation,marker,id,body.revision,heart.revision)];
  let nextHeart=heart;
  if(action==="reset"){
    if(levelId!==LEVELS.length || progress.completedLevels.length!==LEVELS.length) throw new ApiError(409,"reset_locked");
    for(const table of ["level_checkpoints","level_completions","learned_signs","story_runs","practice_sessions","daily_activity"])
      writes.push(db.prepare("DELETE FROM "+table+" WHERE account_id=? AND "+gate).bind(id,marker));
    writes.push(db.prepare("UPDATE quiz_attempts SET archived=1,status=CASE WHEN status='active' THEN 'restarted' ELSE status END WHERE account_id=? AND "+gate).bind(id,marker));
    nextHeart={hearts:5,restoreAt:null};
  } else {
    const expected=isClue?"clue":flow.at(-2).type;
    if (!cp || flow[cp.phaseIndex]?.type!==expected || (!isClue && cp.phaseIndex!==flow.length-2))
      throw new ApiError(409,"checkpoint_required");
    const passed=progress.clues[levelId];
    if(flow.some(step=>step.type==="quiz") && !passed) throw new ApiError(409,"quiz_validation_required");
    if(isClue){
      const hint=choice==="hint", correct=choice===level.clue.answer;
      if(passed.solved || (hint && passed.hint)) throw new ApiError(409,"clue_changed");
      if(heart.hearts<(hint?2:1)) throw new ApiError(409,"out_of_hearts");
      if(!correct) nextHeart=loseHeart(heart,now);
      writes.push(db.prepare("UPDATE quiz_attempts SET clue_hint=max(clue_hint,?),clue_solved=max(clue_solved,?) WHERE account_id=? AND level_id=? AND status='passed' AND archived=0 AND "+gate)
        .bind(Number(hint),Number(correct),id,levelId,marker));
    } else {
      if(flow.some(step=>step.type==="clue") && !passed?.solved) throw new ApiError(409,"clue_required");
      if(expected==="story"){
        const profile=await db.prepare("SELECT gender FROM profiles WHERE account_id=?").bind(id).first();
        if(!profile || cp.storyPage!==maxStoryPage({...level,flow:[flow.at(-2)]},profile.gender) || !LEVELS.slice(0,levelId-1).every(l=>progress.completedLevels.includes(l.id)))
          throw new ApiError(409,"story_required");
      }
      writes.push(db.prepare("INSERT OR IGNORE INTO daily_activity SELECT ?,?,'level' WHERE "+gate).bind(id,manilaDay(now),marker),
        db.prepare("INSERT OR IGNORE INTO level_completions SELECT ?,?,? WHERE "+gate).bind(id,levelId,now,marker),
        db.prepare("DELETE FROM level_checkpoints WHERE account_id=? AND level_id=? AND "+gate).bind(id,levelId,marker),
        db.prepare("UPDATE quiz_attempts SET archived=1 WHERE account_id=? AND level_id=? AND "+gate).bind(id,levelId,marker));
    }
  }
  writes.push(db.prepare("UPDATE gameplay_state SET revision=revision+1,hearts=?,heart_restore_at=?,heart_revision=heart_revision+1,last_event=?,updated_at=? WHERE account_id=? AND "+gate)
    .bind(nextHeart.hearts,nextHeart.restoreAt,body.eventId,now,id,marker));
  const result=await db.batch(writes);
  if(!result[0].meta.changes){
    const prior=await receipt();
    if(prior) return replay(prior);
    throw new ApiError(409,"stale_checkpoint");
  }
  return snapshot();
}

async function dispatch(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.slice("/api/v1".length);
  const event = /^\/me\/runs\/([a-f0-9-]{36})\/events$/.exec(path);
  const quizAnswer = /^\/me\/levels\/(\d+)\/quiz\/answers$/.exec(path);
  const quizStart = /^\/me\/levels\/(\d+)\/quiz$/.exec(path);
  const adventure=/^\/me\/levels\/(\d+)\/(clue|complete|reset)$/.exec(path);
  const method = adventure || event || quizAnswer || quizStart ? "POST" : Object.hasOwn(methods,path) ? methods[path] : null;
  if (!url.pathname.startsWith("/api/v1/") || !method) throw new ApiError(404,"unknown_route");
  if (method !== request.method) throw new ApiError(405,"method_not_allowed",{Allow:method});
  if (!env.DB || !env.AUTH_PEPPER || env.AUTH_PEPPER.length < 32) throw new ApiError(503,"unavailable");
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new ApiError(403,"https_required");
  if (method !== "GET" && request.headers.get("Origin") !== url.origin) throw new ApiError(403,"origin_rejected");
  const db = env.DB;
  const token = getCookie(request,cookieName);
  const hash = token && hex64.test(token) ? await digest(token) : null;
  if (path === "/accounts/availability") return checkUsernameAvailability(request,env,await readJson(request));
  if (path === "/accounts" || path === "/sessions") {
    return authenticate(request, env, await readJson(request), path === "/accounts", hash);
  }
  if (path === "/recovery/challenges") return createRecoveryChallenge(request,env,await readJson(request));
  if (path === "/recovery/verify") return verifyRecovery(request,env,await readJson(request));
  if (path === "/recovery/reset") return resetRecovery(request,env,await readJson(request));
  if (method === "DELETE" && !request.headers.has("X-Paw-User")) {
    if (hash) await db.prepare("DELETE FROM sessions WHERE digest=?").bind(hash).run();
    return response(204,null,{"Set-Cookie":cookie("",0)});
  }
  const actor = hash && await db.prepare(`SELECT a.id,a.username,a.verifier,a.sticker_verifier,a.recovery_verifier,a.auth_revision
    FROM sessions s JOIN accounts a ON a.id=s.account_id
    WHERE s.digest=? AND s.expires>?`).bind(hash,Date.now()).first();
  if (!actor) throw new ApiError(401,"sign_in_required");
  const expectedUser = request.headers.get("X-Paw-User");
  if (expectedUser && expectedUser.toLowerCase() !== actor.username.toLowerCase()) throw new ApiError(409,"session_changed");
  if (path === "/me/reauth/challenges") return createRecoveryChallenge(request,env,await readJson(request),actor);
  if (path === "/me/reauth") return reauthenticate(request,env,await readJson(request),actor,false);
  if (path === "/me/recovery-code") return reauthenticate(request,env,await readJson(request),actor,true);
  if (method === "DELETE") {
    await db.prepare("DELETE FROM sessions WHERE digest=?").bind(hash).run();
    return response(204,null,{"Set-Cookie":cookie("",0)});
  }
  const profile = db.prepare("SELECT nickname,gender FROM profiles WHERE account_id=?").bind(actor.id);
  const run = db.prepare("SELECT id,page,revision FROM story_runs WHERE account_id=?").bind(actor.id);
  if (path === "/me") return response(200,{data:{username:actor.username,settings:await readSettings(db,actor.id),activity:await activitySnapshot(db,actor.id),profile:await profile.first(),run:await run.first(),
    progress:await readProgress(db,actor.id),hearts:await readHearts(db,actor.id),recoveryReady:Boolean(actor.sticker_verifier && actor.recovery_verifier)}});
  if (path === "/me/progress") return response(200,{data:await readProgress(db,actor.id)});
  if(path==="/me/activity") return response(200,{data:await activitySnapshot(db,actor.id)});
  if (path === "/me/hearts") return response(200,{data:await readHearts(db,actor.id)});
  const body = await readJson(request);
  if(path==="/me/settings") return saveSettings(db,actor.id,body);
  if(path==="/me/practice" || path==="/me/practice/complete") return practice(db,actor.id,body,path.endsWith("/complete"));
  if (adventure) return adventureAction(db,actor,Number(adventure[1]),adventure[2],body);
  if (quizStart) return startQuiz(env,actor,Number(quizStart[1]),body);
  if (quizAnswer) return answerQuiz(env,actor,Number(quizAnswer[1]),body);
  if (path === "/me/progress/events") return saveCheckpoint(env,actor,body);
  if (path === "/me/profile") {
    exact(body,["nickname","gender"]);
    if (typeof body.nickname !== "string" || !body.nickname.trim() || body.nickname.length>16 ||
        /[\u0000-\u001f\u007f<>]/.test(body.nickname) || !["girl","boy"].includes(body.gender)) throw new ApiError(422,"invalid_profile");
    await db.prepare(`INSERT INTO profiles VALUES (?,?,?) ON CONFLICT(account_id) DO UPDATE SET
      nickname=excluded.nickname,gender=excluded.gender`).bind(actor.id,body.nickname.trim(),body.gender).run();
    return response(200,{data:await profile.first()});
  }
  if (path === "/me/runs") {
    exact(body,["kind","levelId"]);
    if (body.kind !== "level" || body.levelId !== 1) throw new ApiError(422,"unsupported_level");
    if (!await profile.first()) throw new ApiError(409,"profile_required");
    const created = await db.prepare("INSERT INTO story_runs(id,account_id) VALUES (?,?) ON CONFLICT(account_id) DO NOTHING")
      .bind(crypto.randomUUID(),actor.id).run();
    return response(created.meta.changes ? 201 : 200,{data:await run.first()});
  }
  exact(body,["eventId","revision","type"]);
  if (typeof body.eventId !== "string" || !uuid.test(body.eventId) || body.type !== "advanceStory" ||
      !Number.isSafeInteger(body.revision) || body.revision < 0) throw new ApiError(422,"invalid_event");
  const result = await db.batch([
    db.prepare(`UPDATE story_runs SET page=1,revision=1,event_id=?
      WHERE id=? AND account_id=? AND page=0 AND revision=?`).bind(body.eventId,event[1],actor.id,body.revision),
    db.prepare("SELECT id,page,revision,event_id FROM story_runs WHERE id=? AND account_id=?").bind(event[1],actor.id),
  ]);
  const saved = result[1].results[0];
  if (!saved) throw new ApiError(404,"unknown_run");
  if (saved.event_id !== body.eventId || body.revision !== 0) throw new ApiError(409,"stale_checkpoint");
  return response(200,{data:{id:saved.id,page:saved.page,revision:saved.revision}});
}
export async function handleApi(request, env) {
  try { return await dispatch(request,env); }
  catch (err) {
    if (err instanceof ApiError) return response(err.status,{error:{code:err.message}},err.headers);
    return response(503,{error:{code:"unavailable"}});
  }
}
