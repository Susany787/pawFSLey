export const cloudTest = new URLSearchParams(globalThis.location?.search).get("cloud-test") === "1";

export async function api(path, method = "GET", body, username) {
  const res = await fetch("/api/v1" + path, {
    signal: path.startsWith("/me/levels/") || path.startsWith("/me/progress") ? AbortSignal.timeout(15000) : undefined,
    method, credentials: "same-origin", cache: "no-store",
    headers: {...(body && {"Content-Type": "application/json"}), ...(username && {"X-Paw-User": username})},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const result = await res.json();
  if (!res.ok) {
    const error = new Error(result.error?.code || "unavailable");
    error.status = res.status;
    throw error;
  }
  return result.data;
}

function openDeviceDatabase() {
  return new Promise((resolve,reject) => {
    const req=indexedDB.open("pawfsley-cloud-demo-device",3);
    req.onupgradeneeded=() => {
      if (!req.result.objectStoreNames.contains("keys")) req.result.createObjectStore("keys");
      if (!req.result.objectStoreNames.contains("vaults")) req.result.createObjectStore("vaults");
      if (!req.result.objectStoreNames.contains("progress-events")) req.result.createObjectStore("progress-events");
    };
    req.onsuccess=() => resolve(req.result);
    req.onerror=() => reject(req.error);
  });
}
const cloudAccountKey=username=>String(username??"").trim().toLowerCase();
export async function savePendingProgressEvent(username,event,createdAt=Date.now()) {
  const db=await openDeviceDatabase(), account=cloudAccountKey(username), key=account+":"+event.eventId;
  try { await new Promise((resolve,reject)=>{
    const tx=db.transaction("progress-events","readwrite");
    tx.objectStore("progress-events").put({account,event,createdAt},key);
    tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
  }); } finally { db.close(); }
}
export async function listPendingProgressEvents(username) {
  const db=await openDeviceDatabase(), account=cloudAccountKey(username);
  try { return await new Promise((resolve,reject)=>{
    const req=db.transaction("progress-events","readonly").objectStore("progress-events").getAll();
    req.onsuccess=()=>resolve(req.result.filter(row=>row.account===account).sort((a,b)=>a.createdAt-b.createdAt));
    req.onerror=()=>reject(req.error);
  }); } finally { db.close(); }
}
export async function removePendingProgressEvents(username,eventIds) {
  const db=await openDeviceDatabase(), prefix=cloudAccountKey(username)+":";
  try { await new Promise((resolve,reject)=>{
    const tx=db.transaction("progress-events","readwrite"); for (const id of eventIds) tx.objectStore("progress-events").delete(prefix+id);
    tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
  }); } finally { db.close(); }
}
async function deviceKey(enroll) {
  const db=await openDeviceDatabase();
  try {
    const fresh = enroll ? await crypto.subtle.generateKey({name:"HMAC",hash:"SHA-256"},false,["sign"]) : null;
    return await new Promise((resolve,reject) => {
      const tx = db.transaction("keys",enroll ? "readwrite" : "readonly");
      const store = tx.objectStore("keys");
      const get = store.get("device");
      let key;
      get.onsuccess = () => {
        key = get.result || fresh;
        if (!get.result && fresh) store.add(fresh,"device");
      };
      tx.oncomplete = () => resolve(key);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
export async function authenticate(username, pin, enroll, stickers, pending) {
  const key = await deviceKey(enroll);
  if (!key) throw new Error("device_missing");
  const material = "pawfsley-demo-v1:"+username.toLowerCase()+":"+pin;
  const signed = await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(material));
  const pinProof = Array.from(new Uint8Array(signed), b => b.toString(16).padStart(2,"0")).join("");
  const device=await getDeviceCredential(username,true);
  if (!enroll) return api("/sessions","POST",{username,pinProof,deviceId:device.deviceId,devicePublicKey:device.publicKey});
  return api("/accounts","POST",{username,pinProof,stickers,deviceId:device.deviceId,devicePublicKey:device.publicKey,
    enrollmentKey:pending.enrollmentKey,recoveryCode:pending.recoveryCode});
}

const encoder=new TextEncoder();
function accountKey(username) { return String(username).trim().toLowerCase(); }
function toHex(bytes) { return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join(""); }
async function getDeviceCredential(username,create=false,fresh=false) {
  const db=await openDeviceDatabase(), id="ecdsa:"+accountKey(username);
  try {
    const existing=await new Promise((resolve,reject)=>{
      const req=db.transaction("keys","readonly").objectStore("keys").get(id);
      req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
    });
    if (existing && !fresh) return existing;
    if (!create) return null;
    const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    const credential={deviceId:crypto.randomUUID(),privateKey:pair.privateKey,publicKey:await crypto.subtle.exportKey("jwk",pair.publicKey)};
    await new Promise((resolve,reject)=>{
      const tx=db.transaction("keys","readwrite"); tx.objectStore("keys").put(credential,id);
      tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
    });
    return credential;
  } finally { db.close(); }
}
export async function signDeviceChallenge(username,action,challengeId,nonce,create=false,fresh=false) {
  const device=await getDeviceCredential(username,create,fresh);
  if (!device) throw new Error("device_missing");
  const message=`pawfsley-v1:${action}:${challengeId}:${nonce}`;
  const signature=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},device.privateKey,encoder.encode(message));
  return {deviceId:device.deviceId,signature:toHex(signature)};
}
export async function startRecovery(username,createDevice=true) {
  const device=await getDeviceCredential(username,createDevice);
  if (!device) throw new Error("device_missing");
  const challenge=await api("/recovery/challenges","POST",{username,deviceId:device.deviceId});
  return {...challenge,...await signDeviceChallenge(username,"recovery",challenge.challengeId,challenge.nonce)};
}
export async function startReauthentication(username) {
  const device=await getDeviceCredential(username);
  if (!device) throw new Error("device_missing");
  const challenge=await api("/me/reauth/challenges","POST",{deviceId:device.deviceId},username);
  return {...challenge,...await signDeviceChallenge(username,"reauth",challenge.challengeId,challenge.nonce)};
}
export async function verifyReauthentication(username,pin,challenge,stickers) {
  const key=await deviceKey(false);
  if (!key) throw new Error("device_missing");
  const proof=toHex(await crypto.subtle.sign("HMAC",key,encoder.encode("pawfsley-demo-v1:"+accountKey(username)+":"+pin)));
  const body={challengeId:challenge.challengeId,nonce:challenge.nonce,signature:challenge.signature,pinProof:proof};
  if (stickers) body.stickers=stickers;
  const result=await api(stickers?"/me/recovery-code":"/me/reauth","POST",body,username);
  if (stickers && result.recoveryCode) {
    try { await saveCardVault(username,{stickers,recoveryCode:result.recoveryCode}); } catch {}
  }
  return result;
}
export async function verifyRecoveryProof(username,challenge,method,proof) {
  return api("/recovery/verify","POST",{challengeId:challenge.challengeId,nonce:challenge.nonce,method,
    proof:method==="stickers" ? {stickers:proof,signature:challenge.signature} : proof});
}
export async function resetRecoveredAccount(username,pin,stickers) {
  const hmacKey=await deviceKey(true);
  const pinSignature=await crypto.subtle.sign("HMAC",hmacKey,encoder.encode("pawfsley-demo-v1:"+accountKey(username)+":"+pin));
  const device=await getDeviceCredential(username,true,true);
  const result=await api("/recovery/reset","POST",{pinProof:toHex(pinSignature),stickers,deviceId:device.deviceId,devicePublicKey:device.publicKey});
  try { await saveCardVault(username,{stickers,recoveryCode:result.recoveryCode}); } catch {}
  return result;
}
export async function enrollCloudAccount(username,pin,stickers) {
  const previous=await getCardVault(username);
  let pending=previous?.pendingEnrollment;
  if (pending && JSON.stringify(pending.stickers)!==JSON.stringify(stickers)) throw new Error("enrollment_retry_stickers");
  if (!pending) {
    const bytes=crypto.getRandomValues(new Uint8Array(10)); let buffer=0,bits=0,raw="";
    for (const byte of bytes) { buffer=(buffer<<8)|byte; bits+=8; while(bits>=5){bits-=5;raw+="0123456789ABCDEFGHJKMNPQRSTVWXYZ"[(buffer>>bits)&31];buffer&=(1<<bits)-1;} }
    pending={enrollmentKey:toHex(crypto.getRandomValues(new Uint8Array(32))),
      recoveryCode:"PAW-"+raw.match(/.{4}/g).join("-"),stickers:[...stickers]};
    await saveCardVault(username,{...(previous||{}),pendingEnrollment:pending});
  }
  const data=await authenticate(username,pin,true,stickers,pending);
  const recoveryCode=data.recoveryCode || pending.recoveryCode;
  await saveCardVault(username,{stickers:[...stickers],recoveryCode});
  return {...data,recoveryCode};
}

export function checkCloudUsername(username) {
  return api("/accounts/availability","POST",{username});
}
export async function getCardVault(username) {
  const db=await openDeviceDatabase(), name=accountKey(username);
  try {
    const [key,record]=await Promise.all([
      new Promise((resolve,reject)=>{const q=db.transaction("keys").objectStore("keys").get("aes:"+name);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);}),
      new Promise((resolve,reject)=>{const q=db.transaction("vaults").objectStore("vaults").get(name);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);}),
    ]);
    if (!key || !record) return null;
    const clear=await crypto.subtle.decrypt({name:"AES-GCM",iv:record.iv},key,record.ciphertext);
    return JSON.parse(new TextDecoder().decode(clear));
  } catch { return null; }
  finally { db.close(); }
}
export async function saveCardVault(username,payload) {
  const db=await openDeviceDatabase(), name=accountKey(username), keyId="aes:"+name;
  try {
    let key=await new Promise((resolve,reject)=>{const q=db.transaction("keys").objectStore("keys").get(keyId);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
    if (!key) key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,encoder.encode(JSON.stringify(payload)));
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(["keys","vaults"],"readwrite");
      tx.objectStore("keys").put(key,keyId); tx.objectStore("vaults").put({iv,ciphertext},name);
      tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
    });
  } finally { db.close(); }
}
