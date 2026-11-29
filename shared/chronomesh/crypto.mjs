// Browser/Node Web Crypto. Prototype protocol, not an independently audited AKE.
const subtle=crypto.subtle, enc=new TextEncoder(), dec=new TextDecoder();
export const bytes=s=>enc.encode(s), str=b=>dec.decode(b), rand=n=>crypto.getRandomValues(new Uint8Array(n));
export const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export function un64(s){if(typeof s!=='string'||! /^[A-Za-z0-9_-]*$/.test(s))throw Error('base64');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
export const digest=async b=>new Uint8Array(await subtle.digest('SHA-256',b));
export const token=()=>Array.from(rand(26),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v&31]).join('');
export const validToken=s=>typeof s==='string'&&/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{26}$/.test(s);
export const id=()=>b64(rand(16));
export const canonical=x=>{if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';};
async function derive(ikm,salt,info,n=256){const k=await subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);return new Uint8Array(await subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info:bytes(info)},k,n));}
export async function roomKeys(code){if(!validToken(code))throw Error('invalid invitation');const root=bytes(code),salt=bytes('mesh-game/v1');return {topic:b64(await derive(root,salt,'public-topic')),auth:await subtle.importKey('raw',await derive(root,salt,'admission-mac'),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']),psk:await derive(root,salt,'pair-salt')};}
export async function mac(k,x){return b64(await subtle.sign('HMAC',k,bytes(canonical(x))));}
export async function checkMac(k,x,m){try{return await subtle.verify('HMAC',k,un64(m),bytes(canonical(x)));}catch{return false;}}
export async function identity(){const sign=await subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);const dh=await subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);const pub={s:b64(await subtle.exportKey('raw',sign.publicKey)),d:b64(await subtle.exportKey('raw',dh.publicKey))};return {sign,dh,pub,id:await fingerprint(pub)};}
export const fingerprint=async p=>b64(await digest(un64(p.s)));
export const validPub=p=>p&&typeof p.s==='string'&&typeof p.d==='string'&&p.s.length===87&&p.d.length===87;
export async function signature(me,x){return b64(await subtle.sign({name:'ECDSA',hash:'SHA-256'},me.sign.privateKey,bytes(canonical(x))));}
export async function verify(p,x,s){try{if(!validPub(p))return false;const k=await subtle.importKey('raw',un64(p.s),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);return await subtle.verify({name:'ECDSA',hash:'SHA-256'},k,un64(s),bytes(canonical(x)));}catch{return false;}}
export async function pairKey(me,other,room,direction=""){if(!validPub(other))throw Error('bad key');const pub=await subtle.importKey('raw',un64(other.d),{name:'ECDH',namedCurve:'P-256'},false,[]);const secret=await subtle.deriveBits({name:'ECDH',public:pub},me.dh.privateKey,256);const ids=[me.id,await fingerprint(other)].sort().join('/');return subtle.importKey('raw',await derive(secret,room.psk,'pair/'+room.topic+'/'+ids+'/'+direction),'AES-GCM',false,['encrypt','decrypt']);}
export function sequenceIV(seq,domain){if(!Number.isSafeInteger(seq)||seq<1)throw Error("nonce sequence");const iv=new Uint8Array(12),v=new DataView(iv.buffer);v.setUint32(0,domain);v.setBigUint64(4,BigInt(seq));return iv;}
export async function seal(key,header,payload,iv=rand(12)){return {iv:b64(iv),ct:b64(await subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes(canonical(header))},key,bytes(JSON.stringify(payload))))};}
export async function open(key,header,box){return JSON.parse(str(await subtle.decrypt({name:'AES-GCM',iv:un64(box.iv),additionalData:bytes(canonical(header))},key,un64(box.ct))));}
export function invitation(code,host){return '#room='+code+'&host='+host;}
export function parseInvitation(s){const q=new URLSearchParams(s.includes('#')?s.slice(s.indexOf('#')+1):s);const code=q.get('room'),host=q.get('host');if(!validToken(code)||!host||! /^[A-Za-z0-9_-]{43}$/.test(host))throw Error('초대 링크 전체가 필요합니다.');return {code,host};}

// 128-bit invitation secret encoded as 26 Base32 characters internally; wire link = 48 bytes.
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function encodeSecret(raw){let acc=0,bits=0,out='';for(const b of raw){acc=(acc<<8)|b;bits+=8;while(bits>=5){bits-=5;out+=ALPH[(acc>>bits)&31];}}if(bits)out+=ALPH[(acc<<(5-bits))&31];return out;}
export function decodeSecret(code){if(!validToken(code))throw Error('invalid invitation');let acc=0,bits=0,out=[];for(const c of code){acc=(acc<<5)|ALPH.indexOf(c);bits+=5;if(bits>=8){bits-=8;out.push((acc>>bits)&255);}}const a=Uint8Array.from(out);if(encodeSecret(a)!==code)throw Error('invalid invitation padding');return a;}
export const secretToken=()=>encodeSecret(rand(16));
export function packInvite(code,host){const a=new Uint8Array(48);a.set(decodeSecret(code));const pin=un64(host);if(pin.length!==32)throw Error('invalid host fingerprint');a.set(pin,16);return b64(a);}
export function unpackInvite(value){const a=un64(value);if(value.length!==64||a.length!==48||b64(a)!==value)throw Error('invalid invitation');return {code:encodeSecret(a.slice(0,16)),host:b64(a.slice(16))};}
export async function pinnedRoomKeys(code,host){const root=decodeSecret(code),salt=un64(host);return {topic:host,auth:await subtle.importKey('raw',await derive(root,salt,'chronomesh/v2/admission'),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']),psk:await derive(root,salt,'chronomesh/v2/pair')};}
