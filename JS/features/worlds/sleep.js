// Sleep Timer: local preset tracks, generated ambience, or a local folder.
export const AMBIENCE=[['rain','Rain'],['firecracker','Firecracker · soft crackle'],['forest','Silent Forest']];
export const FALLBACK_PRESETS=[['Music/m1.mp3','Inception'],['Music/m2.mp3','Namami Shamishan'],['Music/m3.mp3','Interstellar'],['Music/m4.mp3','Oppenheimer'],['Music/m5.mp3','Lofi'],['Music/m6.mp3','Demon Slayer']];
export function focusPresets(){const options=Array.from(document.querySelectorAll('#musicSelect option')).filter(o=>o.value&&/^Music\//i.test(o.value)).map(o=>[o.value,o.textContent.trim()]);return options.length?options:FALLBACK_PRESETS;}
export const DURATIONS=[5,10,15,20,30,45,60,90,120];
export function normalizeSleep(raw={}){const n=Number(raw.minutes),v=Number(raw.volume);return {source:typeof raw.source==='string'&&[...AMBIENCE,...focusPresets(),['folder','']].some(([s])=>s===raw.source)?raw.source:'rain',minutes:DURATIONS.includes(n)?n:30,volume:raw.volume!=null&&Number.isFinite(v)?Math.max(0,Math.min(100,v)):30};}
export function audioFiles(files){return Array.from(files||[]).filter(f=>f.type?.startsWith('audio/')||/\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|webm)$/i.test(f.name)).sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,undefined,{numeric:true}));}
// Generate quiet, seamless mono WAV loops. Firecracker is a soft fireplace-like crackle.
export function ambientWave(kind){const rate=22050,seconds=16,n=rate*seconds,buffer=new ArrayBuffer(44+n*2),d=new DataView(buffer);const str=(p,s)=>{for(let i=0;i<s.length;i++)d.setUint8(p+i,s.charCodeAt(i));};str(0,'RIFF');d.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,n*2,true);let low=0,slow=0,crackle=0;for(let i=0;i<n;i++){const t=i/rate,w=Math.random()*2-1;low=.94*low+.06*w;slow=.998*slow+.002*w;let v=0;if(kind==='rain')v=(w*.13+low*.57)*(.86+.14*Math.sin(t*Math.PI/8));else if(kind==='firecracker'){crackle=.87*crackle+(Math.random()<.00045?w*.35:0);v=low*.18+slow*.4+crackle;}else{v=low*(.32+.16*Math.sin(t*Math.PI/8))+slow*.38;for(const at of [2.2,6.7,11.8]){const x=t-at;if(x>=0&&x<.34)v+=Math.sin(2*Math.PI*(1700*x+430*x*x))*Math.sin(Math.PI*x/.34)**2*.025;}}const edge=Math.min(1,i/(rate*.08),(n-1-i)/(rate*.08));d.setInt16(44+i*2,Math.round(Math.max(-.55,Math.min(.55,v))*edge*32767),true);}return new Blob([buffer],{type:'audio/wav'});}
export class SleepTimer{
 constructor(onChange){
  this.onChange=onChange;this.audio=new Audio();this.audio.preload='auto';this.files=[];this.index=0;
  this.active=false;this.loading=false;this.switching=false;this.deadline=0;this.token=0;this.timer=null;this.tick=null;
  this.url=null;this.waves=new Map();this.status='Ready';this.track='';this.settings=normalizeSleep();
  this.lastPosition=0;this.lastProgress=0;this.recoveryUsed=false;
  this.audio.addEventListener('ended',()=>{if(this.audio.ended)this.advance();});
  this.audio.addEventListener('error',()=>{if(!this.active||this.switching||!this.audio.error)return;if(this.settings.source==='folder')this.advance();else this.stop('Audio unavailable. Choose another sound.');});
 }
 notify(){this.onChange?.();}
 remaining(){return this.deadline?Math.max(0,Math.ceil((this.deadline-Date.now())/1000)):this.settings.minutes*60;}
 setFiles(files){if(this.active||this.loading)return this.files.length;this.files=audioFiles(files);this.index=0;return this.files.length;}
 clearAudio(){this.audio.pause();this.audio.removeAttribute('src');this.audio.load();if(this.url){URL.revokeObjectURL(this.url);this.url=null;}}
 stop(message='Ready'){
  this.token++;this.active=false;this.loading=false;this.switching=false;this.deadline=0;clearTimeout(this.timer);clearInterval(this.tick);
  this.timer=null;this.tick=null;this.clearAudio();this.status=message;this.track='';this.notify();
 }
 markProgress(){this.lastPosition=Number(this.audio.currentTime)||0;this.lastProgress=Date.now();}
 check(){
  if(!this.active)return this.notify();
  if(Date.now()>=this.deadline){this.stop('Sleep timer complete');return;}
  if(!this.switching){
   if(this.audio.ended&&this.settings.source==='folder'){this.advance();return;}
   if(this.audio.error){if(this.settings.source==='folder')this.advance();else this.stop('Audio unavailable. Choose another sound.');return;}
   const position=Number(this.audio.currentTime)||0;
   if(position!==this.lastPosition){this.lastPosition=position;this.lastProgress=Date.now();this.recoveryUsed=false;}
   else if(!document.hidden&&Date.now()-this.lastProgress>=12000){
    if(this.recoveryUsed){if(this.settings.source==='folder')this.advance();else this.stop('Playback stopped. Tap Start timer to try again.');return;}
    this.resumeTrack();return;
   }
   if(this.audio.paused&&!document.hidden){this.resumeTrack();return;}
  }
  this.notify();
 }
 setVolume(v){this.settings.volume=v;this.audio.volume=v/100;}
 async start(settings){
  this.stop();this.settings=normalizeSleep(settings);
  if(this.settings.source==='folder'&&!this.files.length){this.status='Choose a music folder first.';this.notify();return false;}
  window.stopAllAppAudio?.();window.music?.pause?.();
  this.loading=true;this.status='Starting…';this.notify();const token=this.token;this.index=0;
  const ok=await this.playTrack(token);
  if(!ok||token!==this.token)return false;
  this.loading=false;this.active=true;this.deadline=Date.now()+this.settings.minutes*60000;
  this.timer=setTimeout(()=>this.check(),this.settings.minutes*60000);this.tick=setInterval(()=>this.check(),1000);
  this.status='Playing';this.notify();return true;
 }
 async playWithTimeout(){
  let timeout;
  try{await Promise.race([Promise.resolve(this.audio.play()),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Playback timed out')),12000);})]);}
  finally{clearTimeout(timeout);}
 }
 async advance(){
  if(!this.active||this.switching||this.settings.source!=='folder'||!this.files.length)return false;
  if(Date.now()>=this.deadline){this.stop('Sleep timer complete');return false;}
  this.index=(this.index+1)%this.files.length;return this.playTrack(this.token);
 }
 async resumeTrack(){
  if(!this.active||this.switching)return false;
  const token=this.token;this.switching=true;this.recoveryUsed=true;let handedOff=false;
  try{
   await this.playWithTimeout();
   if(token!==this.token)return false;
   if(Date.now()>=this.deadline){this.stop('Sleep timer complete');return false;}
   this.markProgress();this.status='Playing';this.notify();return true;
  }catch(error){
   if(token!==this.token)return false;
   if(error?.name==='NotAllowedError'){this.stop('Playback paused by the browser. Tap Start timer to try again.');return false;}
   this.switching=false;
   if(this.settings.source==='folder'){handedOff=true;return this.advance();}
   this.stop('Playback stopped. Tap Start timer to try again.');return false;
  }finally{if(token===this.token&&!handedOff)this.switching=false;}
 }
 async playTrack(token){
  if(token!==this.token||this.switching)return false;
  this.switching=true;const source=this.settings.source;
  const attempts=source==='folder'?this.files.length:1;
  try{
   for(let attempt=0;attempt<attempts;attempt++){
    if(token!==this.token)return false;
    if(this.active&&Date.now()>=this.deadline){this.stop('Sleep timer complete');return false;}
    if(attempt)this.index=(this.index+1)%this.files.length;
    try{
     let src,nextURL=null,track='',loop=false;
     if(source==='folder'){
      const f=this.files[this.index];if(!f)throw Error('No music selected');
      nextURL=URL.createObjectURL(f);src=nextURL;track=f.name;
     }else if(AMBIENCE.some(([id])=>id===source)){
      if(!this.waves.has(source))this.waves.set(source,ambientWave(source));
      nextURL=URL.createObjectURL(this.waves.get(source));src=nextURL;track=AMBIENCE.find(([id])=>id===source)[1];loop=true;
     }else{src=source;track=focusPresets().find(([id])=>id===source)?.[1]||'Music';loop=true;}
     // Keep the same media element and switch its source directly. Removing and
     // loading an empty source between tracks can interrupt the next play().
     const oldURL=this.url;this.url=nextURL;
     try{this.audio.loop=loop;this.audio.src=src;}finally{if(oldURL)URL.revokeObjectURL(oldURL);}
     this.track=track;this.audio.volume=this.settings.volume/100;
     this.status='Playing';this.notify();
     try{await this.playWithTimeout();}catch(error){if(error?.name!=='AbortError'||token!==this.token)throw error;await this.playWithTimeout();}
     if(token!==this.token)return false;
     if(this.active&&Date.now()>=this.deadline){this.stop('Sleep timer complete');return false;}
     this.markProgress();this.recoveryUsed=false;this.status='Playing';this.notify();return true;
    }catch(error){
     if(token!==this.token)return false;
     if(error?.name==='NotAllowedError'){this.stop('Playback blocked by the browser. Tap Start timer to try again.');return false;}
     // An unsupported or damaged file must not halt a usable folder.
    }
   }
   this.stop(source==='folder'?'No playable tracks left. Choose another music folder.':'Unable to play. Choose another sound or tap Start again.');return false;
  }finally{if(token===this.token)this.switching=false;}
 }
}
