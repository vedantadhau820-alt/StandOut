import {SHAPES,currentShape,shapePosition,shapeLength} from '../treasures/shapes.js';
import {openTreasures} from '../treasures/ui.js';
import {KEY,TYPES,read,snapshot,normalize,capture} from './model.js';
import {SleepTimer,AMBIENCE,focusPresets,DURATIONS,normalizeSleep} from './sleep.js';
const $=id=>document.getElementById(id), el=(tag,cls='',txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}, append=(n,...children)=>(n.append(...children.filter(Boolean)),n);
const btn=(txt,fn,cls='sw-button')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
const select=(options,value,change,label)=>{const s=el('select','sw-input');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=el('option','',t);o.value=v;s.append(o);}s.value=value;s.addEventListener('change',()=>change(s.value));return s;};
const label=(text,node)=>append(el('label','sw-field'),el('span','',text),node);
const ptext=t=>el('p','sw-muted',t);
let prefs=normalize(read(KEY,{})),sleepSettings=normalizeSleep(prefs.sleep),dialog,body,heading,launcher,view='stars',notice='',returnFocus,universe=null,saveWarning,dirty=false;
let camera={x:0,y:0,z:1},selectedId=null,filter='all',fitted=false;
function save(){if(window.reloadAfterAlert)return false;prefs.sleep=sleepSettings;try{localStorage.setItem(KEY,JSON.stringify(prefs));dirty=false;notice='';if(saveWarning)saveWarning.hidden=true;return true;}catch{dirty=true;notice='Could not save new stars or settings. Check available storage and export a backup.';if(saveWarning){saveWarning.textContent=notice;saveWarning.hidden=false;}return false;}}
function collect(){if(window.reloadAfterAlert)return;const changed=capture(prefs,snapshot());if(changed||dirty)save();if(changed)universe?.refresh();}
const sleep=new SleepTimer(updateSleepStatus);
function formatTime(n){const h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;return (h?`${h}:`:'')+`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;}
function updateSleepStatus(){
 const clock=$('sw-sleep-clock'),status=$('sw-sleep-status'),play=$('sw-sleep-play'),mini=$('sw-sleep-mini'),track=$('sw-sleep-track');if(clock)clock.textContent=formatTime(sleep.active?sleep.remaining():sleepSettings.minutes*60);if(status)status.textContent=sleep.status;if(play)play.textContent=sleep.active||sleep.loading?'Stop':'Start timer';if(mini)mini.textContent=sleep.active?'☾ '+formatTime(sleep.remaining()):'☾ Sleep Timer';if(track)track.textContent=sleep.active||sleep.loading?sleep.track:'';const picker=$('sw-sleep-track-picker');if(picker)picker.value=String(sleep.active||sleep.loading?sleep.index:sleep.startIndex);if(body&&view==='sleep')for(const n of body.querySelectorAll('[data-sleep-lock]'))n.disabled=sleep.active||sleep.loading;}
const panels=new Map();
function createPanel(kind,id,title){
 const panel=el('dialog','sw-dialog'),label=el('h2','',title),area=el('div','sw-body');
 panel.id=id;label.id=id+'-title';panel.setAttribute('aria-labelledby',label.id);
 const close=btn('×',()=>panel.close(),'sw-close');close.setAttribute('aria-label','Close '+title);
 panel.append(append(el('div','sw-header'),append(el('div'),el('div','sw-kicker','STANDOUT'),label),close),area);
 panel.classList.toggle('sw-universe-dialog',kind==='stars');
 panel.addEventListener('click',e=>{if(e.target===panel)panel.close();});
 panel.addEventListener('close',()=>{
  if(panel.open)return;
  if(kind==='stars'){universe?.destroy();universe=null;}
  area.replaceChildren();
  if(dialog===panel&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 });
 document.body.append(panel);panels.set(kind,{panel,label,area});
}
function open(v){
 if(dialog?.open||!panels.has(v))return;
 collect();returnFocus=document.activeElement;view=v;
 const entry=panels.get(v);dialog=entry.panel;heading=entry.label;body=entry.area;
 dialog.showModal();render();body.scrollTop=0;
}
function render(){universe?.destroy();universe=null;body.replaceChildren();body.classList.toggle('sw-universe-body',view==='stars');saveWarning=el('p','sw-notice',notice);saveWarning.hidden=!notice;if(view==='stars')renderUniverse();else renderSleep();body.append(saveWarning);}
function renderUniverse(){
 const meta=el('span','sw-universe-count'),filterSelect=select([['all','All stars'],...Object.entries(TYPES).map(([k,t])=>[k,t[0]])],filter,v=>{filter=v;selectedId=null;draw();details();},'Filter stars');
 const latest=btn('Latest',()=>{const items=visible();const s=items.at(-1);if(s){selectedId=s.id;camera.x=s.x;camera.y=s.y;camera.z=Math.max(camera.z,1);draw();details();}},'sw-button');
 let shape=currentShape(),tween=0;const shapeButton=btn(SHAPES[shape][0]+' · Shape',()=>openTreasures('shape',transformShape),'sw-button tr-shape-trigger');
 const stage=el('div','sw-universe-stage'),canvas=el('canvas','sw-universe-canvas');canvas.tabIndex=0;canvas.setAttribute('aria-label','Personal universe. Drag to pan, pinch or use zoom buttons to zoom. Arrow keys pan; plus and minus zoom. Use the star list to select an accomplishment.');
 const empty=el('div','sw-universe-empty','Your first accomplishment will light up the sky.');const zoomLabel=el('span','sw-zoom-label'),controls=el('div','sw-universe-controls');
 const zoomIn=btn('+',()=>zoom(1.35,w/2,h/2),'sw-map-control'),zoomOut=btn('−',()=>zoom(1/1.35,w/2,h/2),'sw-map-control'),fitButton=btn('Fit',()=>fit(),'sw-map-control');zoomIn.setAttribute('aria-label','Zoom in');zoomOut.setAttribute('aria-label','Zoom out');fitButton.setAttribute('aria-label','Fit all visible stars');controls.append(zoomIn,zoomOut,fitButton,zoomLabel);stage.append(canvas,empty,controls);
 const detail=el('div','sw-star-detail');detail.setAttribute('aria-live','polite');const starList=el('select','sw-input sw-star-picker');starList.setAttribute('aria-label','Inspect a star');starList.onchange=()=>{const s=stars.find(x=>x.id===starList.value);if(s){selectedId=s.id;camera.x=s.x;camera.y=s.y;camera.z=Math.max(camera.z,1);draw();details();}};
 const legend=el('details','sw-legend');legend.append(el('summary','','Star colours'));const chips=el('div','sw-legend-grid');for(const [k,[name,color]] of Object.entries(TYPES)){const dot=el('i','sw-star-dot');dot.style.background=color==='theme'?'var(--sw-accent)':color;chips.append(append(el('span','sw-legend-item'),dot,el('span','',name)));}legend.append(chips);
 body.append(append(el('div','sw-universe-top'),meta,filterSelect,latest),shapeButton,stage,append(el('div','sw-universe-bottom'),detail,starList),legend);
 const ctx=canvas.getContext('2d');let stars=[],w=1,h=1,dpr=1,raf=0;const pointers=new Map();let moved=false,down=null;
 const visible=()=>filter==='all'?stars:stars.filter(s=>s.type===filter);
 const color=s=>TYPES[s.type][1]==='theme'?getComputedStyle(heading.parentNode.querySelector('.sw-kicker')).color:TYPES[s.type][1];
 function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;w=r.width;h=r.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(!fitted){fit();fitted=true;}else draw();}
 function screen(s){return {x:w/2+(s.x-camera.x)*camera.z,y:h/2+(s.y-camera.y)*camera.z};}
 function fit(){const items=visible();if(!items.length){camera={x:0,y:0,z:1};draw();return;}let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const s of items){minX=Math.min(minX,s.x);maxX=Math.max(maxX,s.x);minY=Math.min(minY,s.y);maxY=Math.max(maxY,s.y);}camera.x=(minX+maxX)/2;camera.y=(minY+maxY)/2;camera.z=Math.max(.0001,Math.min(1.5,(w-64)/Math.max(60,maxX-minX),(h-64)/Math.max(60,maxY-minY)));draw();}
 function zoom(factor,x,y){const old=camera.z,next=Math.max(.0001,Math.min(8,old*factor));camera.x+=(x-w/2)*(1/old-1/next);camera.y+=(y-h/2)*(1/old-1/next);camera.z=next;draw();}
 function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);zoomLabel.textContent=`${Math.round(camera.z*100)}%`;const theme=getComputedStyle(heading.parentNode.querySelector('.sw-kicker')).color;const items=visible();empty.hidden=items.length>0;const spacing=shapeLength(shape)*camera.z/Math.max(1,stars.length);const density=Math.min(1,Math.max(.06,spacing/4));for(const s of items){const {x,y}=screen(s);if(x<-28||x>w+28||y<-28||y>h+28)continue;const [,,base]=TYPES[s.type],r=Math.max(.35,Math.min(11,base*Math.sqrt(camera.z)*density));const c=TYPES[s.type][1]==='theme'?theme:TYPES[s.type][1];ctx.fillStyle=c;if(s.type!=='mission'&&camera.z>.15&&r>=1.2){const glow=ctx.createRadialGradient(x,y,0,x,y,r*3.1);glow.addColorStop(0,c);glow.addColorStop(1,'transparent');ctx.globalAlpha=.35;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,r*3.1,0,Math.PI*2);ctx.fill();ctx.fillStyle=c;}ctx.globalAlpha=s.type==='mission'?.9:1;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();if(s.type==='goal'&&camera.z>.4&&r>=2.5){ctx.globalAlpha=.6;ctx.strokeStyle=c;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x-r*2,y);ctx.lineTo(x+r*2,y);ctx.moveTo(x,y-r*2);ctx.lineTo(x,y+r*2);ctx.stroke();}if(s.type!=='mission'&&camera.z>.4&&r>=1.5){ctx.globalAlpha=.9;ctx.fillStyle='#f9faff';ctx.beginPath();ctx.arc(x,y,Math.max(.65,r*.35),0,Math.PI*2);ctx.fill();}if(s.id===selectedId){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,Math.max(9,r+5),0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;}});}
 function details(){const s=stars.find(x=>x.id===selectedId);detail.replaceChildren();if(s){const dot=el('i','sw-star-dot');dot.style.background=color(s);detail.append(append(el('div','sw-star-detail-head'),dot,el('span','sw-kicker',TYPES[s.type][0])),el('h3','',s.title),ptext([s.detail,s.date||'Date not recorded'].filter(Boolean).join(' · ')));}else detail.append(el('h3','','Your personal universe'),ptext('Drag to explore · Pinch or scroll to zoom · Tap a star to inspect'));if(starList.value!==(s?.id||''))starList.value=s?.id||'';}
 function updateList(){const items=visible(),opts=[['','Find an accomplishment…'],...items.slice().reverse().map(s=>[s.id,`${TYPES[s.type][0]} · ${s.title}`])];starList.replaceChildren(...opts.map(([v,t])=>{const o=el('option','',t);o.value=v;return o;}));starList.value=selectedId||'';meta.textContent=`${stars.length.toLocaleString()} ${stars.length===1?'star':'stars'}`;}
 filterSelect.addEventListener('change',()=>{updateList();});
 function refresh(){if(tween){cancelAnimationFrame(tween);tween=0;}shape=currentShape();shapeButton.textContent=SHAPES[shape][0]+' · Shape';stars=prefs.stars.map((s,i)=>({...s,...shapePosition(i,shape)}));updateList();details();if(stars.length===1&&camera.x===0&&camera.y===0)camera.z=1;draw();}
 function transformShape(){const next=currentShape();if(next===shape)return;const prev=new Map(stars.map(s=>[s.id,{x:s.x,y:s.y}]));const dest=prefs.stars.map((s,i)=>({...s,...shapePosition(i,next)}));if(tween)cancelAnimationFrame(tween);shape=next;shapeButton.textContent=SHAPES[shape][0]+' · Shape';const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce||!dest.length){stars=dest;fit();return;}const start=performance.now();function frame(now){const t=Math.min(1,(now-start)/1250),e=t*t*(3-2*t);stars=dest.map(s=>{const from=prev.get(s.id)||s;return {...s,x:from.x+(s.x-from.x)*e,y:from.y+(s.y-from.y)*e};});draw();if(t<1)tween=requestAnimationFrame(frame);else{tween=0;fit();}}tween=requestAnimationFrame(frame);}
 function point(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));if(pointers.size===1){down=point(e);moved=false;}else moved=true;canvas.classList.add('is-dragging');});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId),p=point(e);const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];pointers.set(e.pointerId,p);if(other){const d0=Math.hypot(prev.x-other.x,prev.y-other.y),d1=Math.hypot(p.x-other.x,p.y-other.y);camera.x-=(p.x-prev.x)/2/camera.z;camera.y-=(p.y-prev.y)/2/camera.z;if(d0>1)zoom(d1/d0,(p.x+other.x)/2,(p.y+other.y)/2);moved=true;}else{if(down&&Math.hypot(p.x-down.x,p.y-down.y)>5)moved=true;camera.x-=(p.x-prev.x)/camera.z;camera.y-=(p.y-prev.y)/camera.z;}draw();});
 function finish(e,cancel=false){if(!pointers.has(e.pointerId))return;const p=point(e);if(!cancel&&!moved&&pointers.size===1){let best=null,dist=Infinity;for(const s of visible()){const q=screen(s),d=Math.hypot(q.x-p.x,q.y-p.y);if(d<dist&&d<Math.max(14,TYPES[s.type][2]*Math.sqrt(camera.z)+5)){dist=d;best=s;}}selectedId=best?.id||null;details();draw();}pointers.delete(e.pointerId);if(!pointers.size){canvas.classList.remove('is-dragging');down=null;}else moved=true;}
 canvas.addEventListener('pointerup',e=>finish(e));canvas.addEventListener('pointercancel',e=>finish(e,true));canvas.addEventListener('lostpointercapture',e=>finish(e,true));canvas.addEventListener('wheel',e=>{e.preventDefault();const p=point(e);zoom(Math.exp(-Math.max(-300,Math.min(300,e.deltaY))*.0025),p.x,p.y);},{passive:false});
 canvas.addEventListener('keydown',e=>{const delta=55/camera.z;if(e.key==='+'||e.key==='=')zoom(1.35,w/2,h/2);else if(e.key==='-')zoom(1/1.35,w/2,h/2);else if(e.key==='ArrowLeft')camera.x-=delta;else if(e.key==='ArrowRight')camera.x+=delta;else if(e.key==='ArrowUp')camera.y-=delta;else if(e.key==='ArrowDown')camera.y+=delta;else if(e.key==='Home')fit();else return;e.preventDefault();draw();});
 const observer=new ResizeObserver(resize);observer.observe(canvas);universe={refresh,destroy(){observer.disconnect();if(raf)cancelAnimationFrame(raf);if(tween)cancelAnimationFrame(tween);}};refresh();resize();
}
function range(value,fn,name){const r=el('input','sw-range');r.type='range';r.min=0;r.max=100;r.value=value;r.setAttribute('aria-label',name);r.oninput=()=>fn(Number(r.value));return r;}
function renderSleep(){
 const sound=select([...AMBIENCE,...focusPresets(),['folder','My music folder']],sleepSettings.source,v=>{sleepSettings.source=v;sleepSettings.playback=v==='folder'?sleepSettings.folderPlayback:sleepSettings.presetPlayback;save();render();},'Sleep sound');sound.dataset.sleepLock='';
 const duration=select(DURATIONS.map(n=>[String(n),`${n} minutes`]),String(sleepSettings.minutes),v=>{sleepSettings.minutes=Number(v);save();updateSleepStatus();},'Timer duration');duration.dataset.sleepLock='';
 const clock=el('div','sw-sleep-clock',formatTime(sleepSettings.minutes*60));clock.id='sw-sleep-clock';const status=ptext(sleep.status);status.id='sw-sleep-status';status.setAttribute('aria-live','polite');const track=ptext('');track.id='sw-sleep-track';
 const play=btn('Start timer',()=>{if(sleep.active||sleep.loading)sleep.stop('Stopped');else sleep.start(sleepSettings);},'sw-button sw-primary sw-sleep-start');play.id='sw-sleep-play';
 body.append(append(el('div','sw-sleep-stage'),el('div','sw-sleep-moon','☾'),clock,status,track,play));
 const settings=el('div','sw-sleep-settings');settings.append(label('Sound',sound));
 if(sleepSettings.source==='folder'){
   const folder=el('input','sw-sleep-file');folder.type='file';folder.multiple=true;folder.setAttribute('webkitdirectory','');folder.setAttribute('directory','');folder.dataset.sleepLock='';folder.setAttribute('aria-label','Choose music folder');
   const files=el('input','sw-sleep-file');files.type='file';files.multiple=true;files.accept='audio/*';files.dataset.sleepLock='';files.setAttribute('aria-label','Choose music files');
   const count=ptext(sleep.files.length?`${sleep.files.length} tracks selected`:'No music selected');
   const choose=e=>{sleep.setFiles(e.target.files);render();};folder.onchange=choose;files.onchange=choose;
   settings.append(label('Choose folder',folder),label('Or select audio files',files),count);
   if(sleep.files.length){
    const picker=select(sleep.files.map((f,i)=>[String(i),f.name]),String(sleep.active||sleep.loading?sleep.index:sleep.startIndex),v=>sleep.setStartTrack(Number(v)),'Starting track');
    picker.id='sw-sleep-track-picker';picker.dataset.sleepLock='';settings.append(label('Track',picker));
   }
 }
 if(sleepSettings.source==='folder'||focusPresets().some(([id])=>id===sleepSettings.source)){
  const mode=select([['order','Normal order'],['shuffle','Shuffle'],['one','Repeat one']],sleepSettings.playback,v=>{
   sleepSettings.playback=v;sleepSettings[sleepSettings.source==='folder'?'folderPlayback':'presetPlayback']=v;
   if(sleep.active||sleep.loading)sleep.setPlaybackMode(v);save();
  },'Playback mode');
  settings.append(label('Playback',mode));
 }
 settings.append(label('Duration',duration));const volume=el('span','sw-muted',`${sleepSettings.volume}%`);settings.append(append(el('div','sw-sleep-volume'),append(el('div','sw-row'),el('span','','Volume'),volume),range(sleepSettings.volume,v=>{sleepSettings.volume=v;volume.textContent=`${v}%`;sleep.setVolume(v);save();},'Sleep volume')));body.append(settings);updateSleepStatus();
}
function init(){if($('sw-worlds-dialog'))return;currentShape();if(!$('sw-sleep-css')){const link=el('link');link.id='sw-sleep-css';link.rel='stylesheet';link.href='CSS/sleep-timer.css';document.head.append(link);}const anchor=$('missionProgressCounters');if(!anchor)return;createPanel('stars','sw-stars-dialog','Constellations');
 createPanel('sleep','sw-worlds-dialog','Sleep Timer');
 dialog=panels.get('stars').panel;
 launcher=el('div','sw-launcher');const mini=btn('☾ Sleep Timer',()=>open('sleep'));mini.id='sw-sleep-mini';const stars=btn('✧ Constellations',()=>open('stars'));stars.id='sw-stars-launch';launcher.append(stars,mini);($('soWrappedShortcut')||anchor).after(launcher);
 const run=()=>{collect();const focusAudio=window.StandOutCore?.music?.audio||window.music;focusAudio?.addEventListener?.('play',()=>{if(sleep.active||sleep.loading)sleep.stop('Stopped for focus music');});window.setInterval(()=>{if(!document.hidden){collect();if($('welcomeIntro')&&(sleep.active||sleep.loading))sleep.stop('Stopped for intro');}},2000);};if(document.readyState==='complete')run();else window.addEventListener('load',run,{once:true});
 window.addEventListener('standout:focus-change',()=>{const a=read('standout_focus_v1',{}).active;if(a?.status==='running'&&a.phase==='focus'&&(sleep.active||sleep.loading))sleep.stop('Stopped for focus mode');});window.addEventListener('standout:focus-finished',collect);
 document.addEventListener('play',e=>{if(e.target===window.music&&(sleep.active||sleep.loading))sleep.stop('Stopped for focus music');},true);
 document.addEventListener('visibilitychange',()=>{if(sleep.active)sleep.check();});window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){const raw=read(KEY,null);if(raw){prefs=normalize(raw);if(!sleep.active&&!sleep.loading)sleepSettings=normalizeSleep(prefs.sleep);universe?.refresh();if(dialog.open&&view==='sleep'&&!sleep.active&&!sleep.loading)render();}else{sleep.stop();prefs=normalize({});sleepSettings=normalizeSleep(prefs.sleep);collect();}}});window.addEventListener('pagehide',()=>{collect();sleep.stop();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
