import {playFeatureTone, stopFeatureTone} from '../sound/sound.js';
import {ROOM_KEY,ROOM_STYLES,ROOM_CAPACITY,normalizeRoom} from './model.js';
import {PROFILE_KEY,ownedCatalogue,record,list,profileStats} from '../legacy/model.js';
import {applyOwnedCardTheme} from './theme.js';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f;}catch{return f;}};
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
const add=(p,...children)=>{p.append(...children);return p;};
const button=(text,fn,cls='so-legacy-btn')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
const note=t=>el('p','so-legacy-muted',t);
function image(src,alt,cls){const fallback=()=>el('span',`${cls} so-legacy-art-fallback`,'✦');if(typeof src!=='string'||!src||src.length>2_000_000)return fallback();let safe=false;try{const u=new URL(src,document.baseURI);safe=['http:','https:'].includes(u.protocol)&&u.origin===location.origin;}catch{}if(!safe&&!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(src))return fallback();const i=el('img',cls);i.alt=alt;i.src=src;i.loading='lazy';i.addEventListener('error',()=>i.replaceWith(fallback()),{once:true});return i;}
function data(){return {cards:record(window.ownedCards??read('ownedCards',{})),catalogue:list(window.cardCatalog),badges:list(read('earnedBadges',[])),achievements:list(window.achievementsData??read('achievements',[])),goals:list(window.goalsData??read('goalsData',[])),masteries:list(read('standout_masteries',[])),season:record(read('standoutSeasonState',{}))};}
let dialog,content,heading,closeButton,previousFocus,editing=false,exhibition=false,exhibitIndex=0;
let dust=null, audioStatus='', exhibitionCleanup=null;
const EXHIBIT_INTERVAL_MS=2000;
function disposeExhibitSlides(){exhibitionCleanup?.();exhibitionCleanup=null;}
function stopExhibition(){disposeExhibitSlides();stopFeatureTone('exhibition');dust?.remove();dust=null;audioStatus='';}
function startExhibition(){
 stopExhibition();
 // Defaults to the original victory music; custom audio is read from local IndexedDB.
 const fail=()=>{if(exhibition&&dialog?.open){audioStatus='Exhibition music unavailable';const label=content?.querySelector('.so-exhibit-audio-status');if(label)label.textContent=audioStatus;}};
 void playFeatureTone('exhibition',{loop:true,volume:.35,onError:fail});
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||typeof Element.prototype.animate!=='function')return;
 dust=el('div','so-exhibit-dust');dust.setAttribute('aria-hidden','true');dust.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0';
 for(let i=0;i<14;i++){const dot=el('span');const size=1+(i%3)*.7;dot.style.cssText=`position:absolute;left:${(i*37+9)%100}%;bottom:0;width:${size}px;height:${size}px;border-radius:50%;background:var(--premium-accent,#c8bba4);pointer-events:none;`;dust.append(dot);dot.animate([{transform:'translate(0,6vh)',opacity:0},{opacity:.23,offset:.2},{opacity:.16,offset:.76},{transform:`translate(${i%2?14:-14}px,-110vh)`,opacity:0}],{duration:17000+(i%5)*2200,delay:-(i*1733),iterations:Infinity});}
 dialog.append(dust);
}
window.addEventListener('pagehide',stopExhibition);
function init(){if(dialog)return;dialog=el('dialog','so-legacy-dialog so-trophy-dialog');dialog.id='soTrophyDialog';dialog.setAttribute('aria-labelledby','soTrophyHeading');heading=el('h2','','Trophy Room');heading.id='soTrophyHeading';closeButton=button('×',()=>dialog.close(),'so-legacy-close');closeButton.setAttribute('aria-label','Close Trophy Room');content=el('div','so-legacy-content');add(dialog,add(el('div','so-legacy-top'),add(el('div'),el('span','so-legacy-kicker','STANDOUT / COLLECTION'),heading),closeButton),content);document.body.append(dialog);dialog.addEventListener('close',()=>{if(dialog.open)return;exhibition=false;stopExhibition();content.replaceChildren();if(previousFocus?.isConnected)previousFocus.focus();});}
export function openTrophyRoom(){init();stopExhibition();editing=false;exhibition=false;exhibitIndex=0;if(!dialog.open){previousFocus=document.activeElement;dialog.showModal();}render();dialog.scrollTop=0;}
function section(title,...items){return add(el('section','so-legacy-panel so-trophy-section'),el('h3','',title),...items);}
function select(label,values,selected){const s=el('select','so-legacy-input');s.setAttribute('aria-label',label);for(const [v,t] of values){const o=el('option','',t);o.value=v;s.append(o);}s.value=selected;return [add(el('label','so-legacy-field'),el('span','',label),s),s];}
function ensureGalleryStyle(){
 if(document.getElementById('so-room-horizontal-style'))return;
 const style=el('style');style.id='so-room-horizontal-style';style.textContent=`
 #soTrophyDialog .so-room-gallery{min-width:0;max-width:100%;}
 #soTrophyDialog .so-room-gallery-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 9px;color:var(--room-accent);font-size:10px;}
 #soTrophyDialog .so-room-gallery-nav>span{font-variant-numeric:tabular-nums;opacity:.75;}
 #soTrophyDialog .so-room-gallery-arrows{display:flex;gap:6px;}
 #soTrophyDialog .so-room-gallery-arrows button{font:inherit;font-size:18px;line-height:1;width:28px;height:28px;padding:0;color:var(--room-accent);background:transparent;border:1px solid var(--room-trim);border-radius:5px;cursor:pointer;}
 #soTrophyDialog .so-room-gallery-arrows button:disabled{opacity:.3;cursor:default;}
 #soTrophyDialog .so-room-gallery .so-room-card-grid,#soTrophyDialog .so-room-gallery .so-room-shelf{display:flex;align-items:flex-start;gap:12px;width:100%;max-width:none;margin:0;padding:10px 2px 5px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-ms-overflow-style:none;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;touch-action:pan-x pan-y;}
 #soTrophyDialog .so-room-gallery .so-room-card-grid::-webkit-scrollbar,#soTrophyDialog .so-room-gallery .so-room-shelf::-webkit-scrollbar{display:none;width:0;height:0;}
 #soTrophyDialog .so-room-gallery .so-room-slot{flex:0 0 calc((100% - 24px)/3);scroll-snap-align:start;}
 #soTrophyDialog .so-room-wide .so-room-gallery .so-room-slot{flex-basis:calc((100% - 12px)/2);}
 #soTrophyDialog .so-room-gallery .so-room-badge{flex:0 0 calc((100% - 24px)/3);scroll-snap-align:start;min-width:0;}
 #soTrophyDialog .so-room-gallery .so-room-name{line-height:1.3;min-height:2.6em;}
 `;document.head.append(style);
}
function scrollGallery(track,label,count){
 ensureGalleryStyle();const wrap=el('div','so-room-gallery');track.setAttribute('aria-label',`${label} gallery`);track.tabIndex=0;
 const prev=button('‹',()=>move(-1)),next=button('›',()=>move(1));prev.setAttribute('aria-label',`Previous ${label.toLowerCase()}`);next.setAttribute('aria-label',`Next ${label.toLowerCase()}`);
 const update=()=>{prev.disabled=track.scrollLeft<=1;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-1;};
 const move=delta=>track.scrollBy({left:delta*track.clientWidth,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 track.addEventListener('scroll',update,{passive:true});track.addEventListener('keydown',e=>{if(e.target===track&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
 wrap.append(add(el('div','so-room-gallery-nav'),el('span','',count),add(el('div','so-room-gallery-arrows'),prev,next)),track);requestAnimationFrame(update);return wrap;
}
function render(){disposeExhibitSlides();const d=data(),owned=ownedCatalogue(d.cards,d.catalogue),p=normalizeRoom(read(ROOM_KEY,{}),owned.map(c=>c.id),read(PROFILE_KEY,{}).featured||[]),stats=profileStats(d);content.replaceChildren();dialog.classList.toggle('so-trophy-exhibition',exhibition);heading.textContent=editing?'Customize Trophy Room':'Trophy Room';if(editing){editor(p,owned);return;}if(exhibition){renderExhibition(p,owned,stats);return;}
 const room=el('div',`so-trophy-room so-room-${p.style} so-room-${p.layout} so-room-${p.lighting}`);const wall=el('div','so-room-wall');const sign=add(el('div','so-room-sign'),el('span','','✦'),el('strong','','THE TROPHY ROOM'),el('small','','YOUR COLLECTION · YOUR LEGACY'));const grid=el('div','so-room-card-grid');for(let i=0;i<ROOM_CAPACITY;i++){const c=owned.find(x=>x.id===p.cards[i]);const slot=el('div','so-room-slot');if(c){const frame=button('',()=>showCard(c),'so-room-frame');frame.setAttribute('aria-label',`View ${c.title||c.id}`);frame.append(image(c.image,String(c.title||c.id),'so-room-art'));add(slot,frame,el('span','so-room-name',c.title||c.id));}else{add(slot,add(el('div','so-room-frame so-room-empty'),el('span','','◇')),el('span','so-room-name','Empty frame'));}grid.append(slot);}add(wall,sign,scrollGallery(grid, 'Cards', `${p.cards.length}/${ROOM_CAPACITY}`));const shelf=el('div','so-room-shelf');for(const b of stats.badges.slice(0,ROOM_CAPACITY)){const item=add(el('div','so-room-badge'),image(b.artwork,String(b.title||'Badge'),'so-room-badge-art'),el('span','',b.title||'Badge'));shelf.append(item);}if(!stats.badges.length)shelf.append(note('Earned badges will appear here.'));add(room,wall,add(el('div','so-room-cabinet'),el('h3','','BADGE CABINET'),stats.badges.length?scrollGallery(shelf,'Badges',String(Math.min(stats.badges.length,ROOM_CAPACITY))):shelf),el('div','so-room-floor'));content.append(room);
 const controls=add(el('div','so-legacy-row so-room-controls'),button(exhibition?'Exit exhibition':'Exhibition mode',()=>{exhibition=!exhibition;exhibitIndex=0;if(exhibition)startExhibition();else stopExhibition();render();dialog.scrollTop=0;}),!exhibition?button('Customize room',()=>{editing=true;render();},'so-legacy-btn primary'):el('span'));content.append(controls);if(exhibition)return;
 const allBadges=el('div','so-profile-badges');for(const b of stats.badges)add(allBadges,add(el('div','so-profile-badge'),image(b.artwork,String(b.title||'Badge'),'so-room-badge-art'),el('span','',b.title||'Badge')));content.append(section('Badge collection',stats.badges.length?allBadges:note('No badges earned yet.')));
 const awards=el('div','so-trophy-milestones');const achieved=d.goals.filter(g=>g.achieved===true),masteries=d.masteries.filter(m=>m.completed===true);for(const [label,items] of [['Goal',achieved],['Mastery',masteries],['Achievement',stats.achievements]])for(const a of items)add(awards,add(el('div','so-profile-award'),el('span','','✦'),add(el('div'),el('strong','',a.title||a.name||a.text||'Untitled'),el('small','',label))));content.append(section('Hall of Fame',awards.childNodes.length?awards:note('Completed goals, masteries and achievements will appear here.')));
 const seasonCards=owned.filter(c=>/^season[_-]/i.test(c.id));const seasonGrid=el('div','so-profile-cards');for(const c of seasonCards)add(seasonGrid,add(el('div','so-profile-card'),image(c.image,String(c.title||c.id),'so-profile-card-art'),el('strong','',c.title||c.id)));content.append(section('Season wall',seasonCards.length?seasonGrid:note('Owned season reward cards will appear here.')));content.append(note('Room cosmetics are free. Your cards, Improvement Points and achievements are not changed.'));
}
function showCard(card){const area=el('div','so-trophy-detail');const status=note('');status.setAttribute('role','status');add(area,el('h3','',card.title||card.id),image(card.image,String(card.title||card.id),'so-room-detail-art'),button('Apply card colors as app theme',()=>{status.textContent=applyOwnedCardTheme(card.id)?'Card theme selected. Manage it in Dynamic Themes.':'This card is no longer available.';},'so-legacy-btn primary'),status,button('Back to room',render));content.replaceChildren(area);dialog.scrollTop=0;}
function editor(p,owned){const form=el('form','so-legacy-editor');const [styleField,style]=select('Room style',ROOM_STYLES.map(v=>[v,v[0].toUpperCase()+v.slice(1)]),p.style),[layoutField,layout]=select('Display layout',[['classic','Classic gallery'],['wide','Wide gallery']],p.layout),[lightField,lighting]=select('Lighting',[['spotlight','Spotlights'],['soft','Soft lighting']],p.lighting);add(form,styleField,layoutField,lightField,el('h3','',`Choose up to ${ROOM_CAPACITY} owned cards`));const selected=new Set(p.cards),count=note(`${selected.size} / ${ROOM_CAPACITY} selected`);count.setAttribute('aria-live','polite');form.append(count);const grid=el('div','so-editor-cards');for(const c of owned){const check=el('input');check.type='checkbox';check.checked=selected.has(c.id);check.addEventListener('change',()=>{if(check.checked&&selected.size>=ROOM_CAPACITY){check.checked=false;count.textContent=`Choose at most ${ROOM_CAPACITY} cards.`;return;}if(check.checked)selected.add(c.id);else selected.delete(c.id);count.textContent=`${selected.size} / ${ROOM_CAPACITY} selected`;});add(grid,add(el('label','so-editor-card'),image(c.image,'','so-editor-card-img'),add(el('span'),check,el('span','',c.title||c.id))));}form.append(owned.length?grid:note('No owned cards yet.'));const status=note('');status.setAttribute('role','status');const save=el('button','so-legacy-btn primary','Save room');save.type='submit';add(form,status,add(el('div','so-legacy-row'),button('Cancel',()=>{editing=false;render();}),save));form.addEventListener('submit',e=>{e.preventDefault();const latest=data();const next=normalizeRoom({style:style.value,layout:layout.value,lighting:lighting.value,cards:[...selected]},ownedCatalogue(latest.cards,latest.catalogue).map(c=>c.id));try{localStorage.setItem(ROOM_KEY,JSON.stringify(next));editing=false;render();}catch{status.textContent='Could not save room settings.';}});content.append(form);}

function renderExhibition(p,owned,stats){
 const items=[...p.cards.map(id=>owned.find(c=>c.id===id)).filter(Boolean).map(c=>({name:c.title||c.id,art:c.image,kind:'Featured card',card:c,description:c.quote||c.description||''})),...stats.badges.map(b=>({name:b.title||'Badge',art:b.artwork,kind:'Earned badge',description:b.month||''}))];
 heading.textContent='Exhibition';
 const audioLabel=el('small','so-exhibit-audio-status',audioStatus);audioLabel.setAttribute('role','status');audioLabel.style.cssText='display:block;font-size:10px;text-align:center;opacity:.65;';content.append(audioLabel);
 const exit=()=>{exhibition=false;stopExhibition();render();dialog.scrollTop=0;};
 if(!items.length){content.append(note('Choose featured cards or earn badges to build your exhibition.'),button('Back to room',exit));return;}
 exhibitIndex=Math.max(0,Math.min(items.length-1,exhibitIndex));
 const stage=el('div',`so-trophy-room so-room-${p.style} so-room-${p.lighting}`);
 stage.style.cssText='display:grid;gap:12px;justify-items:center;padding:18px 12px;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;';
 stage.setAttribute('aria-label','Exhibition artwork. Hold to pause; swipe to browse.');
 content.append(stage);
 let timer=null,held=null,paused=false,disposed=false;
 const cancelAuto=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
 const schedule=()=>{cancelAuto();if(disposed||paused||held||document.hidden||!exhibition||!dialog.open||items.length<2)return;
   timer=setTimeout(()=>{timer=null;if(!disposed&&!paused&&!held&&!document.hidden&&exhibition&&dialog.open&&stage.isConnected)move(1);},EXHIBIT_INTERVAL_MS);
 };
 const paint=(direction=0)=>{
   const item=items[exhibitIndex];
   const caption=el('small','',`${item.kind.toUpperCase()} · ${exhibitIndex+1} / ${items.length}`);caption.style.cssText='letter-spacing:.12em;color:var(--room-accent);font-size:10px';
   const art=image(item.art,item.name,'so-room-detail-art');art.style.cssText=`width:min(280px,75%);max-height:49dvh;object-fit:contain;aspect-ratio:${item.card?'2/3':'1'};border:0;filter:drop-shadow(0 12px 22px #0007);user-select:none;-webkit-user-drag:none;`;
   if(art.tagName==='IMG'){art.draggable=false;art.loading='eager';}
   stage.replaceChildren(caption,art,el('h3','',item.name));if(item.description)stage.append(note(item.description));
   if(direction&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&typeof art.animate==='function')art.animate([{opacity:.3,transform:`translateX(${direction>0?12:-12}px)`},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
 };
 const move=delta=>{if(disposed||items.length<2)return;exhibitIndex=(exhibitIndex+delta+items.length)%items.length;paint(delta);schedule();};
 const prev=button('‹ Previous',()=>move(-1)),next=button('Next ›',()=>move(1));prev.disabled=next.disabled=items.length<2;
 const controls=add(el('div','so-legacy-row so-room-controls'),prev,button('Exit exhibition',exit),next);content.append(controls);
 const pause=button('Pause',()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';pause.setAttribute('aria-pressed',String(paused));schedule();});
 pause.setAttribute('aria-pressed','false');pause.style.cssText='font-size:10px;padding:4px 10px;min-height:28px;';
 if(items.length>1){const hint=add(el('div'),el('small','','Hold artwork to pause'),pause);hint.style.cssText='display:flex;justify-content:center;align-items:center;gap:10px;font-size:10px;opacity:.8;';content.append(hint);}
 const key=e=>{if(!exhibition||!dialog.open)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}};
 dialog.onkeydown=key;
 if(items.length>1){
   stage.addEventListener('pointerdown',e=>{if(held||!e.isPrimary||e.button!==0)return;held={id:e.pointerId,x:e.clientX,y:e.clientY};cancelAuto();try{stage.setPointerCapture(e.pointerId);}catch{}});
   const finish=(e,swipe)=>{if(!held||held.id!==e.pointerId)return;const start=held;held=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;
     if(swipe&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1);else schedule();
   };
   stage.addEventListener('pointerup',e=>finish(e,true));
   stage.addEventListener('pointercancel',e=>finish(e,false));
   stage.addEventListener('lostpointercapture',e=>finish(e,false));
   stage.addEventListener('contextmenu',e=>e.preventDefault());
 }
 const visibility=()=>{if(document.hidden){held=null;cancelAuto();}else schedule();};
 document.addEventListener('visibilitychange',visibility);
 const blur=()=>{held=null;cancelAuto();};
 const focus=()=>schedule();
 window.addEventListener('blur',blur);window.addEventListener('focus',focus);
 exhibitionCleanup=()=>{disposed=true;held=null;cancelAuto();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);if(dialog.onkeydown===key)dialog.onkeydown=null;};
 paint();schedule();
}
