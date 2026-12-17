/* StandOut Stickers V5 — free dragging and direct manipulation. */
const KEY='standout_stickers_v1', SCHEMA=3, IMPORT_LIMIT=12;
const CATALOG=new URL('../../stickers/standout-catalog.json',import.meta.url);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
const validData=s=>typeof s==='string'&&s.length<300000&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
const validFile=s=>typeof s==='string'&&s.length<=180&&!/[\\/\u0000-\u001f\u007f]/.test(s)&&/\.(?:png|webp|jpg|jpeg|gif|avif)$/i.test(s);
function load(){
 try{
  const v=JSON.parse(localStorage.getItem(KEY)||'{}')||{};
  const imports=(Array.isArray(v.imports)?v.imports:[]).filter(s=>s&&typeof s.id==='string'&&s.id.startsWith('custom-')&&validData(s.src)).slice(0,IMPORT_LIMIT).map(s=>({id:s.id,name:String(s.name||'Custom').slice(0,40),src:s.src}));
  // One-time reset of previous placed artwork; built-in stickers are retired.
  const old=v.schema===SCHEMA&&Array.isArray(v.placements)?v.placements[0]:null;
  const placements=old&&typeof old.asset==='string'&&(old.asset.startsWith('official:')||imports.some(s=>s.id===old.asset))?[{id:String(old.id||uid()),asset:old.asset,x:clamp(Number(old.x)||0,0,1),y:clamp(Number(old.y)||0,0,1),size:clamp(Number(old.size)||100,44,240),rotation:clamp(Number(old.rotation)||0,-180,180)}]:[];
  return {schema:SCHEMA,imports,placements,visible:v.schema===SCHEMA?v.visible!==false:true};
 }catch{return {schema:SCHEMA,imports:[],placements:[],visible:true};}
}
function init(){
 const account=document.getElementById('account');if(!account||document.getElementById('so-sticker-launch'))return;
 let data=load(),opened=false,editing=false,drag=null,official=[],catalogStatus='loading',request=0,importing=false;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const btn=(text,fn,cls='')=>{const e=make('button','ss-btn '+cls,text);e.type='button';e.addEventListener('click',fn);return e;};
 function icon(name){const n=make('span','ss-icon');n.setAttribute('aria-hidden','true');const paths={sticker:'<path d="M12 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6z"/><path d="M12 20v-6a2 2 0 0 1 2-2h6"/>',down:'<path d="m6 9 6 6 6-6"/>',import:'<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>',move:'<path d="M12 3v18M3 12h18m-11-7 2-2 2 2m-4 14 2 2 2-2M5 10l-2 2 2 2m14-4 2 2-2 2"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',check:'<path d="m5 12 4 4L19 6"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="m3 3 18 18M10 5c7-1 12 7 12 7a17 17 0 0 1-4 4M6 6a16 16 0 0 0-4 6s4 7 10 7c1 0 2-.2 3-.5"/>'};n.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" focusable="false">${paths[name]||''}</svg>`;return n;}
 function iconButton(name,label,fn,cls=''){const b=btn('',fn,cls);b.append(icon(name));b.title=label;b.setAttribute('aria-label',label);return b;}
 const entry=make('div','ss-entry');const launch=btn('',()=>setOpen(!opened),'ss-launch');launch.id='so-sticker-launch';launch.setAttribute('aria-controls','so-sticker-studio');launch.append(icon('sticker'),make('span','','Stickers'),make('small','ss-launch-count'),icon('down'));
 const studio=make('div','ss-studio');studio.id='so-sticker-studio';studio.hidden=true;studio.setAttribute('role','region');studio.setAttribute('aria-label','Stickers');entry.append(launch,studio);
 const near=account.querySelector('.account-setting-card');if(near)near.before(entry);else account.append(entry);
 const layer=make('div','ss-layer');layer.id='so-sticker-layer';layer.setAttribute('aria-label','Screen sticker');document.body.append(layer);
 const toolbar=make('div','ss-transform-bar');toolbar.hidden=true;toolbar.setAttribute('role','region');toolbar.setAttribute('aria-label','Sticker placement controls');layer.after(toolbar);
 const message=make('div','ss-status');message.setAttribute('role','status');
 const lookup=id=>official.find(s=>s.id===id)||data.imports.find(s=>s.id===id);
 const active=()=>data.placements[0]||null;
 function say(t){message.textContent=t;}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch{say('Unable to save. Try removing an imported image.');return false;}}
 function bounds(p){const size=Math.min(p.size,Math.max(1,innerWidth-16),Math.max(1,innerHeight-16));const a=p.rotation*Math.PI/180;const half=size*(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)))/2;const mx=Math.min(innerWidth/2,half+4),my=Math.min(innerHeight/2,half+4);return {size,minX:mx,maxX:Math.max(mx,innerWidth-mx),minY:my,maxY:Math.max(my,innerHeight-my)};}
 function point(p){const b=bounds(p);return {...b,x:b.minX+p.x*(b.maxX-b.minX),y:b.minY+p.y*(b.maxY-b.minY)};}
 function paint(e,p){const b=point(p);e.style.width=b.size+'px';e.style.height=b.size+'px';e.style.left=b.x+'px';e.style.top=b.y+'px';e.style.setProperty('--ss-turn',p.rotation+'deg');}
 // Direct manipulation is separate from the library; never clip the sticker.
 function centerAt(p,x,y){const b=bounds(p);p.x=clamp((x-b.minX)/Math.max(1,b.maxX-b.minX),0,1);p.y=clamp((y-b.minY)/Math.max(1,b.maxY-b.minY),0,1);}
 const turn=a=>((a+180)%360+360)%360-180;
 const angle=(x,y,c)=>Math.atan2(y-c.y,x-c.x)*180/Math.PI;
 function toolbarPosition(){const p=active();if(!p||drag)return;toolbar.dataset.edge=point(p).y>innerHeight/2?'top':'bottom';}
 function readout(p){const n=toolbar.querySelector('.ss-transform-value');if(n)n.textContent=`${Math.round(p.size)} px  ·  ${Math.round(p.rotation)}°`;}
 function render(){if(drag){save();drag=null;}const p=active();launch.setAttribute('aria-expanded',String(opened));launch.querySelector('.ss-launch-count').textContent=p?'1 applied':'';entry.dataset.open=String(opened);layer.replaceChildren();layer.dataset.editing=String(editing);layer.dataset.libraryOpen=String(opened);layer.hidden=!editing&&!data.visible;layer.setAttribute('aria-hidden',String(layer.hidden||(!editing&&opened)));toolbar.hidden=!editing;
  const asset=p&&lookup(p.asset);if(!asset){toolbar.hidden=true;return;}
  const e=make('div','ss-sticker');e.dataset.id=p.id;const img=make('img');img.src=asset.src;img.alt=asset.name;img.draggable=false;e.append(img);paint(e,p);e.tabIndex=editing||(!opened&&data.visible)?0:-1;e.setAttribute('aria-label',editing?`Move ${asset.name}; arrows move, plus or minus resize, Q or E rotate`:`Drag ${asset.name} to move; arrow keys also move`);
  if(editing){
   const handle=(kind,label,svg)=>{const h=make('span','ss-handle ss-'+kind);h.dataset.gesture=kind;h.title=label;h.setAttribute('aria-hidden','true');h.innerHTML=svg;return h;};
   e.append(handle('rotate','Drag to rotate','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>'),handle('scale','Drag to resize','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H3v5m13 13h5v-5M3 3l7 7m11 11-7-7"/></svg>'));
  }
  const pointers=new Map();
  function snapshot(mode){const pts=[...pointers.values()],c=point(p);const a=pts[0],b=pts[1];drag={mode,c,base:{...p},a,b,dist:b?Math.hypot(b.x-a.x,b.y-a.y):Math.hypot(a.x-c.x,a.y-c.y),theta:b?angle(b.x,b.y,a):angle(a.x,a.y,c),old:drag?.old||{...p}};}
  e.addEventListener('pointerdown',ev=>{if((!editing&&(opened||!data.visible))||ev.button!==0||pointers.size>=(editing?2:1))return;ev.preventDefault();ev.stopPropagation();pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});try{e.setPointerCapture(ev.pointerId);}catch{}if(pointers.size===2)snapshot('pinch');else snapshot(editing?(ev.target.closest?.('[data-gesture]')?.dataset.gesture||'move'):'move');e.dataset.dragging='true';});
  e.addEventListener('pointermove',ev=>{if(!drag||!pointers.has(ev.pointerId))return;pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});const [a,b]=pointers.values();const d=drag;
   if(d.mode==='pinch'&&b){p.size=clamp(d.base.size*Math.hypot(b.x-a.x,b.y-a.y)/Math.max(8,d.dist),44,240);p.rotation=turn(d.base.rotation+angle(b.x,b.y,a)-d.theta);centerAt(p,d.c.x+(a.x+b.x-d.a.x-d.b.x)/2,d.c.y+(a.y+b.y-d.a.y-d.b.y)/2);}
   else if(d.mode==='scale'){p.size=clamp(d.base.size*Math.hypot(a.x-d.c.x,a.y-d.c.y)/Math.max(8,d.dist),44,240);centerAt(p,d.c.x,d.c.y);}
   else if(d.mode==='rotate'){p.rotation=turn(d.base.rotation+angle(a.x,a.y,d.c)-d.theta);centerAt(p,d.c.x,d.c.y);}
   else centerAt(p,d.c.x+a.x-d.a.x,d.c.y+a.y-d.a.y);
   paint(e,p);readout(p);
  });
  const end=ev=>{if(!drag||!pointers.has(ev.pointerId))return;pointers.delete(ev.pointerId);if(pointers.size){snapshot('move');return;}const old=drag.old;drag=null;delete e.dataset.dragging;if(!save())Object.assign(p,old);paint(e,p);readout(p);toolbarPosition();};for(const event of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(event,end);
  e.addEventListener('click',ev=>{ev.stopPropagation();});
  e.addEventListener('keydown',ev=>{if(!editing&&(opened||!data.visible))return;const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};const c=point(p),old={...p};if(directions[ev.key]){const [x,y]=directions[ev.key];centerAt(p,c.x+x*10,c.y+y*10);}else if(editing&&['+','=','-','q','Q','e','E'].includes(ev.key)){if(['+','=','-'].includes(ev.key))p.size=clamp(p.size+(ev.key==='-'?-8:8),44,240);else p.rotation=turn(p.rotation+(['q','Q'].includes(ev.key)?-10:10));centerAt(p,c.x,c.y);}else return;ev.preventDefault();ev.stopPropagation();if(!save())Object.assign(p,old);paint(e,p);readout(p);toolbarPosition();});layer.append(e);
  if(editing){toolbar.replaceChildren();const info=make('div','ss-transform-info');info.append(make('strong','','Position sticker'),make('small','ss-transform-value'));const reset=btn('Reset',resetPosition,'ss-transform-reset');const done=btn('Done',finishEdit,'ss-transform-done');done.prepend(icon('check'));toolbar.append(info,reset,done);readout(p);toolbarPosition();}
 }
 function startEdit(){if(!active()||!lookup(active().asset))return;opened=false;studio.hidden=true;editing=true;render();layer.firstElementChild?.focus({preventScroll:true});}
 function finishEdit(){if(drag){save();drag=null;}editing=false;render();if(opened)renderStudio();}
 function apply(asset){if(!lookup(asset))return;const old=data.placements,oldVisible=data.visible;const previous=active();data.placements=[previous?{...previous,asset}:{id:uid(),asset,x:.5,y:.5,size:120,rotation:0}];data.visible=true;if(!save()){data.placements=old;data.visible=oldVisible;return;}say('');startEdit();}
 function resetPosition(){const p=active();if(!p)return;const old={...p};p.x=.5;p.y=.5;p.size=120;p.rotation=0;if(!save())Object.assign(p,old);if(layer.firstElementChild)paint(layer.firstElementChild,p);readout(p);toolbarPosition();}
 function remove(){const old=data.placements;data.placements=[];if(!save())data.placements=old;editing=false;render();renderStudio();}
 function setOpen(open){if(editing)finishEdit();opened=open;studio.hidden=!open;if(open){say('');renderStudio();if(catalogStatus==='error')loadCatalog();}render();}
 async function loadCatalog(){const id=++request;catalogStatus='loading';renderStudio();try{const response=await fetch(CATALOG,{cache:'no-cache'});if(!response.ok)throw Error('catalog');const raw=await response.json();if(!Array.isArray(raw))throw Error('catalog');const seen=new Set();const items=[];for(const item of raw){const f=typeof item==='string'?item:item?.file;if(!validFile(f)||seen.has(f))continue;seen.add(f);items.push({id:'official:'+f,name:String(typeof item==='object'&&item?.name?item.name:f.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ')).slice(0,60),src:new URL(encodeURIComponent(f),CATALOG).href});}if(id!==request)return;official=items;catalogStatus='ready';}catch{if(id!==request)return;catalogStatus='error';}if(!editing&&!drag)render();renderStudio();}
 const file=make('input');file.type='file';file.accept='image/png,image/webp,image/jpeg';file.hidden=true;entry.append(file);
 file.addEventListener('change',async()=>{const f=file.files?.[0];file.value='';if(!f||importing)return;if(data.imports.length>=IMPORT_LIMIT){say(`Maximum ${IMPORT_LIMIT} imported stickers.`);return;}if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>10*1024*1024){say('Choose PNG, WebP or JPEG under 10 MB.');return;}importing=true;let url;try{url=URL.createObjectURL(f);const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40000000)throw Error('Image size');const ratio=Math.min(1,360/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));c.getContext('2d').drawImage(img,0,0,c.width,c.height);let src=c.toDataURL('image/webp',.86);if(!validData(src))src=c.toDataURL('image/webp',.65);if(!validData(src))throw Error('Encoding');const item={id:'custom-'+uid(),name:f.name.replace(/\.[^.]+$/,'').slice(0,40)||'Custom',src};data.imports.push(item);if(!save()){data.imports.pop();return;}apply(item.id);}catch{say('Could not read this image. Try a smaller PNG or WebP.');}finally{if(url)URL.revokeObjectURL(url);importing=false;}});
 function tile(s,imported=false){const wrap=make('div','ss-tile');const b=btn('',()=>apply(s.id),'ss-art');b.setAttribute('aria-pressed',String(active()?.asset===s.id));b.setAttribute('aria-label',`Apply ${s.name}`);const im=make('img');im.src=s.src;im.alt='';im.loading='lazy';im.draggable=false;b.append(im,make('span','ss-art-name',s.name));if(active()?.asset===s.id)b.append(icon('check'));wrap.append(b);if(imported){const del=iconButton('trash',`Delete imported ${s.name}`,()=>{const oldImports=data.imports,oldPlaced=data.placements;data.imports=data.imports.filter(x=>x.id!==s.id);if(active()?.asset===s.id)data.placements=[];if(!save()){data.imports=oldImports;data.placements=oldPlaced;}render();renderStudio();},'ss-delete');wrap.append(del);}return wrap;}
 function renderStudio(){if(!opened)return;studio.replaceChildren();const p=active(),s=p&&lookup(p.asset);
  if(p){const current=make('div','ss-current');const info=make('div','ss-current-info');const thumb=make('div','ss-current-thumb');if(s){const img=make('img');img.src=s.src;img.alt='';thumb.append(img);}else thumb.append(icon('sticker'));info.append(thumb);const labels=make('div','ss-current-labels');labels.append(make('small','','Applied'),make('strong','',s?.name||'Unavailable sticker'));info.append(labels);const actions=make('div','ss-actions');actions.append(btn('Edit',startEdit,'ss-edit-action'),iconButton(data.visible?'eye':'eyeoff',data.visible?'Hide sticker':'Show sticker',()=>{const old=data.visible;data.visible=!old;if(!save())data.visible=old;render();renderStudio();}),iconButton('trash','Remove sticker',remove));current.append(info,actions);studio.append(current);}
  const officialHead=make('div','ss-heading');officialHead.append(make('span','','Official'),make('small','',catalogStatus==='ready'?String(official.length):''));studio.append(officialHead);
  if(official.length){const grid=make('div','ss-library');for(const s of official)grid.append(tile(s));studio.append(grid);}else if(catalogStatus==='loading')studio.append(make('p','ss-empty','Loading collection…'));else if(catalogStatus==='error'){const row=make('div','ss-empty-row');row.append(make('span','','Collection unavailable'),btn('Retry',loadCatalog,'ss-text'));studio.append(row);}else studio.append(make('p','ss-empty','No official stickers yet.'));
  const customHead=make('div','ss-heading');const imp=btn('',()=>file.click(),'ss-text');imp.append(icon('import'),make('span','','Import'));customHead.append(make('span','','Imported'),imp);studio.append(customHead);
  if(data.imports.length){const grid=make('div','ss-library');for(const s of data.imports)grid.append(tile(s,true));studio.append(grid);}else studio.append(make('p','ss-empty','No imported stickers.'));
  const footer=make('div','ss-footer');footer.append(make('small','',p?'One sticker applied.':'Choose one sticker.'),btn('Done',()=>setOpen(false),'ss-done'));studio.append(footer,message);
 }
 window.addEventListener('resize',()=>{const p=active();if(p&&layer.firstElementChild)paint(layer.firstElementChild,p);toolbarPosition();});
 document.addEventListener('keydown',e=>{if((editing||opened)&&e.key==='Escape'){e.preventDefault();if(editing)finishEdit();else setOpen(false);launch.focus({preventScroll:true});}});
 document.addEventListener('click',e=>{if(opened&&e.target.closest?.('nav, [id^="nav-"]'))setOpen(false);});
 new MutationObserver(()=>{if((opened||editing)&&(account.hidden||account.classList.contains('hidden')||getComputedStyle(account).display==='none'))setOpen(false);}).observe(account,{attributes:true,attributeFilter:['class','hidden','style']});
 save();render();loadCatalog();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
