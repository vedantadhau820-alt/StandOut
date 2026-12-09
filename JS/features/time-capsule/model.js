// Private, device-local capsules. The time seal is an app rule, not encryption.
const DB = 'standout_time_capsules_v1', STORE = 'capsules';
export const MAX_IMAGES=6, MAX_IMAGE_BYTES=1024*1024, MAX_AUDIO_BYTES=10*1024*1024, MAX_SECONDS=120;
let connection;
function db(){if(!connection)connection=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();connection=null;};resolve(d);};r.onerror=()=>{connection=null;reject(r.error);};r.onblocked=()=>{connection=null;reject(Error('Close other StandOut tabs and retry.'));};});return connection;}
async function transaction(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(STORE,mode),s=tx.objectStore(STORE);let result;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('Storage operation cancelled.'));tx.onerror=()=>{};try{fn(s,v=>result=v);}catch(e){tx.abort();reject(e);}});}
const all=()=>transaction('readonly',(s,set)=>{const r=s.getAll();r.onsuccess=()=>set(r.result);});
const get=id=>transaction('readonly',(s,set)=>{const r=s.get(id);r.onsuccess=()=>set(r.result);});
export function dateTimestamp(day){if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return NaN;const [y,m,d]=day.split('-').map(Number),v=new Date(y,m-1,d);return v.getFullYear()===y&&v.getMonth()===m-1&&v.getDate()===d?v.getTime():NaN;}
export function dayString(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
export const ready=(c,now=Date.now())=>Number.isFinite(c?.unlockAt)&&now>=c.unlockAt;
const metadata=c=>({id:c.id,title:c.title,createdAt:c.createdAt,unlockAt:c.unlockAt,day:c.day,openedAt:c.openedAt||null});
export async function listCapsules(){return (await all()).map(metadata).sort((a,b)=>b.createdAt-a.createdAt);}
const validImage=b=>b instanceof Blob&&['image/jpeg','image/png','image/webp'].includes(b.type)&&b.size>0&&b.size<=MAX_IMAGE_BYTES;
const validAudio=b=>b instanceof Blob&&/^audio\/[\w.+-]+(?:;.*)?$/i.test(b.type)&&b.size>0&&b.size<=MAX_AUDIO_BYTES;
function checkContent(c){if(typeof c.title!=='string'||!c.title.trim()||c.title.length>80||typeof c.text!=='string'||c.text.length>20000||!Array.isArray(c.images)||c.images.length>MAX_IMAGES||!c.images.every(validImage)||(c.audio!==null&&!validAudio(c.audio))||(!c.text.trim()&&!c.images.length&&!c.audio))throw Error('Invalid capsule content.');}
export async function sealCapsule({title,text='',day,images=[],audio=null}){const createdAt=Date.now(),unlockAt=dateTimestamp(day);const c={id:crypto.randomUUID?.()||`${createdAt}-${Math.random().toString(36).slice(2)}`,title:title.trim(),text,day,createdAt,unlockAt,openedAt:null,images,audio};if(!Number.isFinite(unlockAt)||unlockAt<=createdAt)throw Error('Choose a future date.');checkContent(c);await transaction('readwrite',s=>s.add(c));return metadata(c);}
// Read inside a write transaction so a deleted capsule is never resurrected.
export async function openCapsule(id){return transaction('readwrite',(s,set)=>{const r=s.get(id);r.onsuccess=()=>{const c=r.result;if(!c||!ready(c)){set(null);return;}if(!c.openedAt){c.openedAt=Date.now();s.put(c);}set(c);};});}
export async function deleteCapsule(id){await transaction('readwrite',s=>s.delete(id));}
const toData=b=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(b);});
function fromData(v,max){if(typeof v!=='string'||v.length>Math.ceil(max/3)*4+200)throw Error('Invalid capsule attachment.');const m=v.match(/^data:([^,]+);base64,([A-Za-z0-9+/]*={0,2})$/);if(!m)throw Error('Invalid capsule attachment.');const bytes=Uint8Array.from(atob(m[2]),x=>x.charCodeAt(0));if(bytes.length>max)throw Error('Capsule attachment too large.');return new Blob([bytes],{type:m[1]});}
export async function exportCapsules(){return Promise.all((await all()).map(async c=>({...c,images:await Promise.all(c.images.map(toData)),audio:c.audio?await toData(c.audio):null})));}
export function decodeCapsules(value){if(!Array.isArray(value))throw Error('Invalid Time Capsule backup.');const ids=new Set();return value.map(raw=>{if(!raw||typeof raw.id!=='string'||!raw.id||ids.has(raw.id)||!Number.isFinite(raw.createdAt)||!Number.isFinite(raw.unlockAt)||raw.unlockAt<=raw.createdAt||!Number.isFinite(dateTimestamp(raw.day))||!Array.isArray(raw.images)||raw.images.length>MAX_IMAGES)throw Error('Invalid Time Capsule record.');ids.add(raw.id);const c={id:raw.id,title:raw.title,text:raw.text,createdAt:raw.createdAt,unlockAt:raw.unlockAt,day:raw.day,openedAt:Number.isFinite(raw.openedAt)&&raw.openedAt>=raw.unlockAt?raw.openedAt:null,images:raw.images.map(v=>fromData(v,MAX_IMAGE_BYTES)),audio:raw.audio==null?null:fromData(raw.audio,MAX_AUDIO_BYTES)};checkContent(c);return c;});}
export async function replaceCapsules(records){await transaction('readwrite',s=>{s.clear();for(const c of records)s.add(c);});}
export async function clearCapsules(){await replaceCapsules([]);}
