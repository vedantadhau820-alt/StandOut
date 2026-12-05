// Offline profile media. Custom clips are device-local.
export const INTRO_CLIPS=Object.freeze({welcome:'welcome.mp4'});
export const MAX_VIDEO_BYTES=30*1024*1024;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
export function loadMediaStyle(){
 if(document.getElementById('soProfileMediaStyle'))return;
 const link=make('link');link.id='soProfileMediaStyle';link.rel='stylesheet';
 link.href=new URL('../../../CSS/profile-media.css',import.meta.url).href;
 document.head.append(link);
}
export function normalizeIntro(raw) {
    return { introClip: 'none' };
}
function dbName(){return 'StandOutProfileVideo';}
function store(mode,work,id){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(dbName(id),1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('clips'))req.result.createObjectStore('clips');};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Close other StandOut tabs and retry.'));
  req.onsuccess=()=>{const db=req.result;let tx,r;try{tx=db.transaction('clips',mode);r=work(tx.objectStore('clips'));}catch(e){db.close();reject(e);return;}
   tx.oncomplete=()=>{db.close();resolve(r?.result);};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('Video storage unavailable.'));};
  };
 });
}
export function getLocalClip(){return store('readonly',s=>s.get('intro'));}
export async function saveLocalClip(file){
 if(!(file instanceof Blob)||!(['video/mp4','video/webm'].includes(file.type)||(!file.type&&/\.(mp4|webm)$/i.test(file.name||'')))||file.size===0||file.size>MAX_VIDEO_BYTES)throw new Error('Choose an MP4 or WebM video up to 30 MB.');
 // Confirm browser can decode metadata before replacing the saved clip.
 const url=URL.createObjectURL(file);
 try{await new Promise((resolve,reject)=>{
  const v=make('video');const timeout=setTimeout(()=>done(false),8000);
  function done(ok){clearTimeout(timeout);v.onloadedmetadata=null;v.onerror=null;v.removeAttribute('src');v.load();ok?resolve():reject(new Error('This video cannot be played on this device.'));}
  v.preload='metadata';v.onloadedmetadata=()=>done(Number.isFinite(v.duration)&&v.duration>0);v.onerror=()=>done(false);v.src=url;
 });}finally{URL.revokeObjectURL(url);}
 await store('readwrite',s=>s.put({blob:file,name:String(file.name||'Profile video').slice(0,120)},'intro'));
}
export function clearLocalClip(){return store('readwrite',s=>s.delete('intro'));}
export function deleteProfileVideoDB(id){return new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase(dbName(id));r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Close other StandOut tabs to remove local video.'));});}
let active=null;
export function stopProfileIntro(){active?.close();}
export function playProfileIntro(source,anchor,{objectURL=false}={}){
 if(!source||!anchor?.isConnected){if(objectURL)URL.revokeObjectURL(source);return;}
 stopProfileIntro();loadMediaStyle();
 const dlg=make('dialog','so-profile-intro-dialog');dlg.setAttribute('aria-label','Profile intro — touch anywhere to skip');
 const video=make('video','so-profile-intro-video');video.playsInline=true;video.controls=false;video.preload='auto';video.volume=.2;video.setAttribute('aria-hidden','true');
 const skip=make('button','so-profile-intro-hit');skip.type='button';skip.setAttribute('aria-label','Stop intro and open profile');
 const parent=anchor.closest('dialog');let timer,observer,closed=false;
 function cleanup(){if(closed)return;closed=true;clearTimeout(timer);observer?.disconnect();parent?.removeEventListener('close',close);video.pause();video.removeAttribute('src');video.load();if(objectURL)URL.revokeObjectURL(source);dlg.remove();if(active===dlg)active=null;}
 function close(){if(dlg.open)dlg.close();else cleanup();}
 const hint=make('span','so-profile-intro-skip-hint','Tap anywhere to skip');hint.setAttribute('aria-hidden','true');
 dlg.append(video,skip,hint);document.body.append(dlg);
 dlg.addEventListener('click',close);dlg.addEventListener('close',cleanup,{once:true});video.addEventListener('ended',close,{once:true});video.addEventListener('error',close,{once:true});
 video.addEventListener('playing',()=>{clearTimeout(timer);video.classList.add('is-playing');});
 parent?.addEventListener('close',close,{once:true});
 observer=new MutationObserver(()=>{if(!anchor.isConnected||(parent&&!parent.open))close();});observer.observe(document.body,{childList:true,subtree:true});
 try{
  dlg.showModal();active=dlg;video.src=objectURL?source:new URL('../../../'+source,import.meta.url).href;timer=setTimeout(close,12000);
  // Match welcome playback, with muted fallback for browser autoplay restrictions.
  video.play().catch(()=>{if(closed)return;video.muted=true;video.play().catch(close);});
 }catch{cleanup();}
}
export async function playSavedIntro(profile,anchor){
 const pref=normalizeIntro(profile);
 if(pref.introClip==='none')return;
 if(pref.introClip==='custom'){
  try{const clip=await getLocalClip();if(clip?.blob&&anchor.isConnected)playProfileIntro(URL.createObjectURL(clip.blob),anchor,{objectURL:true});}catch{}
 }else playProfileIntro(INTRO_CLIPS[pref.introClip],anchor);
}
