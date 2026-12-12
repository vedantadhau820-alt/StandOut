import { SEASON_SONGS } from './music-disc/season-songs.js';
import { createMediaPriority } from './music-disc/audio-priority.js';
/* StandOut: welcome music and reward-only song collection. */
const THEME = {id:'welcome',title:'Welcome Theme',file:'Music/welcome-theme.mp3'};
// Future releases: add stable song IDs and files here, then call awardSong(id)
// from an earned reward handler. No purchase, price or shop integration.
const REWARD_SONGS = Object.freeze([]);
const PREF_KEY = 'standout_music_disc_v1';
const OWNED_KEY = 'standout_music_rewards_v1';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
function owned(){const v=read(OWNED_KEY,[]);return Array.isArray(v)?v:[];}
function allRewardSongs(){return [...REWARD_SONGS,...SEASON_SONGS].filter((s,i,a)=>a.findIndex(x=>x.id===s.id)===i);}
export function hasRewardSong(id){return owned().includes(id);}
function earnedSongs(){const ids=owned();return allRewardSongs().filter(s=>ids.includes(s.id));}
export function awardSong(id){if(!allRewardSongs().some(s=>s.id===id))return false;const ids=owned();if(ids.includes(id))return true;write(OWNED_KEY,[...ids,id]);window.dispatchEvent(new Event('standout:music-reward'));return owned().includes(id);}
function element(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function button(cls,text,fn){const el=element('button',cls,text);el.type='button';el.addEventListener('click',fn);return el;}
function installWelcomeMusic(){
  if(document.getElementById('so-welcome-disc'))return;
  const ready=document.getElementById('welcomeReadyBtn'),intro=document.getElementById('welcomeIntro');
  const focus=document.getElementById('timerScreen');
  let prefs=read(PREF_KEY,{});if(!prefs||typeof prefs!=='object')prefs={};
  let visible=prefs.visible!==false, entered=!intro, armed=false, wantsMusic=visible, unavailable=false, objectURL=null, generation=0;
  let track=earnedSongs().find(s=>s.id===prefs.song)||THEME;
  const audio=new Audio();audio.preload='auto';audio.loop=true;audio.volume=.35;
  let priority=null;const blocked=()=>!!priority?.isBlocked();
  const disc=element('button');disc.id='so-welcome-disc';disc.type='button';disc.hidden=true;
  disc.innerHTML='<span class="so-disc-record" aria-hidden="true"><span class="so-disc-label"><span></span></span></span><span class="so-disc-play" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg></span>';
  document.body.append(disc);
  const dialog=element('dialog','so-music-library');dialog.id='so-music-library';dialog.setAttribute('aria-labelledby','so-music-heading');
  const panel=element('div','so-music-panel');const heading=element('h2','','Music');heading.id='so-music-heading';
  const head=element('div','so-music-head');const close=button('so-music-close','×',()=>dialog.close());close.setAttribute('aria-label','Close music library');head.append(heading,close);
  const current=element('div','so-music-current');const record=element('span','so-disc-record');record.setAttribute('aria-hidden','true');record.innerHTML='<span class="so-disc-label"><span></span></span>';const trackInfo=element('div','so-music-track-info');const trackName=element('div','so-music-track-name');const now=element('div','so-music-now');trackInfo.append(trackName,now);current.append(record,trackInfo);const listTitle=element('h3','','Your songs');const list=element('div','so-music-list');
  const hide=button('so-music-hide','Hide music disc',()=>{setVisible(false);dialog.close();});
  hide.replaceChildren();const hideIcon=element('span');hideIcon.setAttribute('aria-hidden','true');hideIcon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.6 10.6 0 0 1 12 5c6 0 10 7 10 7a15 15 0 0 1-3 3.7M6.2 6.2C3.5 8.1 2 12 2 12s4 7 10 7a10.8 10.8 0 0 0 4.1-.8"/></svg>';hide.append(hideIcon,element('span','','Hide music disc'));panel.append(head,current,listTitle,list,hide);dialog.append(panel);document.body.append(dialog);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  const account=document.getElementById('account');let accountButton=null, accountStatus=null;
  if(account){
    const row=element('div','sound-setting-row so-music-account');row.id='so-music-account';
    const info=element('div','sound-setting-info');info.append(element('strong','','Music Disc'));
    accountStatus=element('span','','Floating music player');info.append(accountStatus);
    accountButton=button('so-music-account-button','',()=>setVisible(!visible));accountButton.setAttribute('aria-label','Toggle floating music disc');
    row.append(info,accountButton);const settings=account.querySelector('.sound-settings');if(settings)settings.append(row);else account.append(row);
  }
  const inFocus=()=>!!focus&&!focus.hidden&&getComputedStyle(focus).display!=='none';
  function save(){write(PREF_KEY,{visible,song:track.id});}
  function update(){
    const playing=entered&&visible&&!audio.paused&&!audio.ended&&!unavailable&&!inFocus()&&!blocked();
    disc.hidden=!entered||!visible||inFocus();disc.dataset.playing=String(playing);disc.dataset.unavailable=String(unavailable);
    const label=unavailable?'Music unavailable; hold to open library':blocked()&&wantsMusic?'Music paused for other audio; tap to cancel resume':playing?'Pause music; hold for library':'Play music; hold for library';disc.setAttribute('aria-label',label);disc.title=label;
    if(accountButton){accountButton.textContent=visible?'Hide':'Show';accountButton.setAttribute('aria-pressed',String(visible));accountStatus.textContent=visible?'Floating player is visible':'Floating player is hidden';}
    if(dialog.open){trackName.textContent=track.title;trackName.title=track.title;now.textContent=unavailable?'Unavailable':playing?'Playing':blocked()&&wantsMusic?'Waiting for other audio':'Paused';current.dataset.playing=String(playing);}
  }
  function play(){if(!entered||!visible||!wantsMusic||inFocus()||blocked()||unavailable)return;audio.muted=false;try{Promise.resolve(audio.play()).then(()=>{if(!visible||!wantsMusic||inFocus()||blocked())audio.pause();update();}).catch(update);}catch{update();}}
  function setVisible(value){visible=!!value;wantsMusic=false;audio.pause();save();update();}
  function loadTrack(next){
    const token=++generation;audio.pause();if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}track=next;unavailable=false;
    const url=new URL(next.file,document.baseURI).href;audio.src=url;audio.load();
    // Preload a complete response for offline playback when possible. Never
    // replace a source after a playback attempt or switch to a stale song.
    fetch(url).then(r=>{if(!r.ok||r.status===206)throw Error('Unavailable');return r.blob();}).then(blob=>{
      if(token!==generation||armed||entered||!blob.size||(blob.type&&!/^(audio\/|application\/octet-stream)/i.test(blob.type)))return;
      objectURL=URL.createObjectURL(blob);audio.src=objectURL;audio.load();
    }).catch(()=>{});
  }
  function choose(song){loadTrack(song);wantsMusic=true;save();play();renderLibrary();}
  function renderLibrary(){
    list.replaceChildren();const songs=earnedSongs();
    if(!songs.length){const empty=element('div','so-music-empty-state');const glyph=element('span','so-music-empty-icon');glyph.setAttribute('aria-hidden','true');glyph.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13M9 8l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/></svg>';empty.append(glyph,element('p','so-music-empty','No songs unlocked yet.'),element('p','so-music-note','Earn songs as rewards.'));list.append(empty);}
    else for(const song of songs){const item=button('so-music-song',song.title,()=>choose(song));if(track.id===song.id)item.setAttribute('aria-current','true');list.append(item);}
    if(track.id!==THEME.id){list.append(button('so-music-song so-music-theme','Return to Welcome Theme',()=>choose(THEME)));}
    update();
  }
  function openLibrary(){if(!visible||!entered||inFocus())return;renderLibrary();if(!dialog.open)dialog.showModal();update();}
  function syncFocus(){if(inFocus()){audio.pause();if(dialog.open)dialog.close();}else if(blocked()){audio.pause();}else if(entered&&visible&&wantsMusic&&!unavailable&&audio.paused)play();update();}
  priority=createMediaPriority(audio,{onInterrupt:()=>{audio.pause();update();},onClear:syncFocus});
  let observer;
  function enter(){if(!armed||entered||intro?.isConnected)return;entered=true;observer?.disconnect();try{audio.currentTime=0;}catch{}update();play();}
  if(intro){observer=new MutationObserver(enter);observer.observe(document.body,{childList:true,subtree:true});}
  loadTrack(track);
  if(ready)ready.addEventListener('click',()=>{
    if(ready.disabled||armed)return;armed=true;
    if(visible&&wantsMusic){audio.muted=true;try{Promise.resolve(audio.play()).then(()=>{if(!entered||!visible||!wantsMusic||inFocus()||blocked()){audio.pause();if(!entered)try{audio.currentTime=0;}catch{}}else play();}).catch(update);}catch{}}
    enter();
  },{capture:true});
  // Tap toggles playback; holding for 550ms opens the library. Do not let
  // the synthetic click after a hold also toggle the audio.
  let press=null,holdTimer=null,suppressClick=false;
  function clearPress(){clearTimeout(holdTimer);holdTimer=null;press=null;}
  disc.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;clearPress();suppressClick=false;press={id:e.pointerId,x:e.clientX,y:e.clientY};try{disc.setPointerCapture(e.pointerId);}catch{}holdTimer=setTimeout(()=>{if(!press)return;suppressClick=true;clearPress();openLibrary();},550);});
  disc.addEventListener('pointermove',e=>{if(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){suppressClick=true;clearPress();}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])disc.addEventListener(event,clearPress);
  disc.addEventListener('contextmenu',e=>{e.preventDefault();suppressClick=true;clearPress();openLibrary();});
  disc.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||e.key==='F2'||(e.shiftKey&&e.key==='F10')){e.preventDefault();openLibrary();}});
  disc.addEventListener('click',e=>{
    if(suppressClick&&e.detail!==0){suppressClick=false;return;}suppressClick=false;
    if(!entered||!visible||dialog.open)return;
    if(unavailable){unavailable=false;audio.load();wantsMusic=true;play();}
    else if(!audio.paused||(blocked()&&wantsMusic)){wantsMusic=false;audio.pause();}else{wantsMusic=true;play();}update();
  });
  for(const ev of ['play','playing','pause','ended','waiting','canplay'])audio.addEventListener(ev,update);
  audio.addEventListener('error',()=>{unavailable=true;update();});audio.addEventListener('canplay',()=>{unavailable=false;update();});
  if(focus)new MutationObserver(syncFocus).observe(focus,{attributes:true,attributeFilter:['hidden','style','class']});
  window.addEventListener('standout:music-reward',()=>{if(dialog.open)renderLibrary();});
  window.addEventListener('pagehide',e=>{audio.pause();if(!e.persisted&&objectURL)URL.revokeObjectURL(objectURL);});
  window.addEventListener('pageshow',e=>{if(e.persisted)syncFocus();});
  update();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installWelcomeMusic,{once:true});else installWelcomeMusic();
