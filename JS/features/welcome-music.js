/* StandOut: welcome music, independent of timer and notification audio. */
const TRACK = 'Music/welcome-theme.mp3';
function installWelcomeMusic(){
  const ready = document.getElementById('welcomeReadyBtn');
  const intro = document.getElementById('welcomeIntro');
  if (!ready || !intro || document.getElementById('so-welcome-disc')) return;
  const audio = new Audio();
  audio.preload = 'auto'; audio.loop = true; audio.volume = .35;
  audio.src = new URL(TRACK, document.baseURI).href;
  let armed = false, entered = false, wantsMusic = true, unavailable = false;
  let objectURL = null;
  const disc = document.createElement('button');
  disc.id = 'so-welcome-disc'; disc.type = 'button'; disc.hidden = true;
  disc.innerHTML = '<span class="so-disc-record" aria-hidden="true"><span class="so-disc-label"><span></span></span></span><span class="so-disc-play" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg></span>';
  document.body.append(disc);
  const focus = document.getElementById('timerScreen');
  const inFocus = () => !!focus && !focus.hidden && getComputedStyle(focus).display !== 'none';
  function update(){
    const playing = entered && !audio.paused && !audio.ended && !unavailable;
    disc.hidden = !entered || inFocus();
    disc.dataset.playing = String(playing);
    disc.dataset.unavailable = String(unavailable);
    const label = unavailable ? 'Welcome music unavailable; tap to retry' : playing ? 'Pause welcome music' : 'Play welcome music';
    disc.setAttribute('aria-label',label); disc.title = label;
  }
  function play(){
    if (!entered || !wantsMusic || inFocus()) return;
    audio.muted = false;
    try { Promise.resolve(audio.play()).catch(()=>update()); } catch { update(); }
  }
  function syncFocus(){
    if (inFocus()) audio.pause();
    else if (entered && wantsMusic && !unavailable && audio.paused) play();
    update();
  }
  // Fetch the complete track while the intro loads. A cached full response can
  // be used offline as a Blob without relying on media Range requests.
  fetch(audio.src).then(r=>{
    if (!r.ok || r.status === 206) throw Error('Music unavailable');
    return r.blob();
  }).then(blob=>{
    if (armed || !blob.size || (blob.type && !/^(audio\/|application\/octet-stream)/i.test(blob.type))) return;
    objectURL = URL.createObjectURL(blob); audio.src = objectURL; audio.load();
  }).catch(()=>{});
  function enter(){
    if (!armed || entered || intro.isConnected) return;
    entered = true; observer.disconnect();
    try { audio.currentTime = 0; } catch {}
    update(); play();
  }
  const observer = new MutationObserver(enter);
  observer.observe(document.body,{childList:true,subtree:true});
  ready.addEventListener('click',()=>{
    if (ready.disabled || armed) return;
    armed = true;
    // Use the Ready gesture to unlock the media element where possible.
    // Keep it muted until the welcome video is fully dismissed.
    audio.muted = true;
    try { Promise.resolve(audio.play()).then(()=>{

      if (!entered) { audio.pause(); try {audio.currentTime=0;}catch{} }
      else if (!wantsMusic || inFocus()) audio.pause();
      else play();
    }).catch(()=>{if(entered)update();}); } catch {}
    enter();
  }, {capture:true});
  disc.addEventListener('click',()=>{
    if (!entered) return;
    if (unavailable) { unavailable = false; audio.load(); wantsMusic=true; play(); }
    else if (!audio.paused) { wantsMusic=false; audio.pause(); }
    else { wantsMusic=true; play(); }
    update();
  });
  for(const ev of ['play','playing','pause','ended','waiting','canplay']) audio.addEventListener(ev,update);
  audio.addEventListener('error',()=>{unavailable=true;update();});
  if (focus) new MutationObserver(syncFocus).observe(focus,{attributes:true,attributeFilter:['hidden','style','class']});
  window.addEventListener('pagehide',()=>{audio.pause(); if(objectURL)URL.revokeObjectURL(objectURL);});
  update();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',installWelcomeMusic,{once:true}); else installWelcomeMusic();
