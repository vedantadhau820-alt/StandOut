/* StandOut: Daily Must, Necessity, Attention. Additive module; no core replacements. */
const $=id=>document.getElementById(id);
const CATEGORIES=Object.freeze([['career','Career'],['learning','Learning'],['health','Health'],['family','Family'],['social','Social'],['personal','Personal Growth']]);
const QUADRANTS=Object.freeze([['q1','Urgent & Important','Do first'],['q2','Important, Not Urgent','Schedule'],['q3','Urgent, Not Important','Delegate'],['q4','Neither Urgent nor Important','Defer']]);
const TASKS=Object.freeze([
 ['morning','No phone entertainment in the first hour after waking','Scrolling, gaming, YouTube'],
 ['screen','Entertainment screen time under 3 hours','Scrolling, gaming, YouTube'],
 ['tough','Do your toughest task first',''],
 ['journal','Write 300 words about your day','Astitva – Journal']
]);
const DAILY_KEY='standout_daily_must_v1';
const validCat=v=>CATEGORIES.some(([k])=>k===v);
const validQuad=v=>QUADRANTS.some(([k])=>k===v);
const rank=li=>{const i=QUADRANTS.findIndex(([k])=>k===li.dataset.necessity);return i<0?4:i;};
const rows=()=>[...($('mission-list')?.children||[])].filter(n=>n.tagName==='LI');
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
function dayKey(date=new Date()){const p=dayFormat.formatToParts(date);const get=t=>p.find(x=>x.type===t)?.value;return `${get('year')}-${get('month')}-${get('day')}`;}
function el(tag,cls='',txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;}
function button(text,fn,cls='so-att-btn'){const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
function readDaily(){try{const raw=JSON.parse(localStorage.getItem(DAILY_KEY)||'{}');return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};}catch{return {};}}
function dailyEntry(data,day){const d=data[day];return d&&typeof d==='object'&&!Array.isArray(d)?d:{};}
function saveDaily(data){localStorage.setItem(DAILY_KEY,JSON.stringify(data));}
let dailyBox,dailyBody,dailySummary,dailyProgress,lastDailySignature='',busy=false;
// Reconcile only successful Daily Must records; deterministic IDs prevent duplicates.
function syncDailyStars(){try{const key='standout_worlds_v2',raw=localStorage.getItem(key);if(!raw)return;const world=JSON.parse(raw);if(!Array.isArray(world.stars))return;const ids=new Set(world.stars.map(s=>s.id));let changed=false;for(const [date,entry] of Object.entries(readDaily())){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;for(const [id,title] of TASKS){const record=entry?.[id],starId=`daily-must:${date}:${id}`;if(!record||record.error||record.ip!==1||ids.has(starId))continue;world.stars.push({id:starId,type:'mission',title,date,detail:'Daily Must'});ids.add(starId);changed=true;}}if(changed){const next=JSON.stringify(world);localStorage.setItem(key,next);window.dispatchEvent(new StorageEvent("storage",{key,oldValue:raw,newValue:next,storageArea:localStorage}));}}catch(e){console.warn('Daily Must constellation sync:',e);}}
function renderDaily(force=false){syncDailyStars();if(!dailyBox?.isConnected)return;const date=dayKey(),entry=dailyEntry(readDaily(),date),sig=JSON.stringify([date,entry,busy]);if(!force&&sig===lastDailySignature)return;lastDailySignature=sig;const count=TASKS.filter(([id])=>!!entry[id]).length;dailySummary.textContent=`${count}/4`;dailyProgress.style.width=`${count*25}%`;dailyBody.replaceChildren();for(const [id,title,subtitle] of TASKS){const item=el('div','so-dm-item'),copy=el('div','so-dm-copy'),record=entry[id];copy.append(el('strong','',title));if(id==='journal'){const a=el('a','so-dm-link','Open Astitva ↗');a.href='https://astitvabook.vercel.app/';a.target='_blank';a.rel='noopener noreferrer';copy.append(a);}else if(subtitle)copy.append(el('small','',subtitle));const b=button(record?'✓':'Complete',()=>claimDaily(id,date),`so-att-btn so-dm-check${record?' is-done':''}`);b.disabled=!!record||busy;b.setAttribute('aria-label',`${record?'Completed':'Complete'}: ${title}`);if(record?.error)copy.append(el('small','so-dm-note','Reward interrupted; check your balance.'));item.append(copy,b);dailyBody.append(item);} }
async function claimDaily(id,shownDay){if(busy||!TASKS.some(([k])=>k===id))return;busy=true;renderDaily();const perform=()=>{const date=dayKey();if(date!==shownDay)return;const data=readDaily(),entry=dailyEntry(data,date);if(entry[id])return;const points=window.StandOutCore?.points;const grantIP=typeof window.addImprovementPoints==='function'?window.addImprovementPoints.bind(window):typeof points?.add==='function'?points.add.bind(points):null;const season=window.StandOutSeason;if(!grantIP)throw Error('IP system unavailable. Reload StandOut and check the app update.');if(typeof season?.addXP!=='function')throw Error('Season XP system unavailable. Reload StandOut and check the Season files.');
 // Reserve before awarding so reloads and double taps cannot repeat the claim.
 // Storage and the existing reward APIs are not one transaction: an interruption is flagged, never silently replayed.
 const record={at:new Date().toISOString(),ip:0,xp:0,error:true};data[date]=entry;entry[id]=record;saveDaily(data);
 try{const stored=localStorage.getItem("completedMissions");if(stored!==null&&Number.isFinite(Number(stored)))window.completedMissions=Number(stored);grantIP(1);record.ip=1;saveDaily(data);const before=Number(season.getState?.()?.xp)||0;season.addXP(15,'Daily Must');const after=Number(season.getState?.()?.xp)||0;record.xp=Math.max(0,Math.min(15,after-before));record.error=false;saveDaily(data);}catch(e){try{saveDaily(data);}catch{}throw e;}
 try{window.showPopup?.(`Daily Must · +1 IP${record.xp?` · +${record.xp} Season XP`:''}`);}catch{}
 };try{if(navigator.locks?.request)await navigator.locks.request('standout-daily-must',perform);else perform();}catch(e){window.customAlert?.(e.message||'Could not complete Daily Must. Check your saved progress.');}finally{busy=false;renderDaily(true);}}
function mountDaily(){const list=$('mission-list');if(!list||$('soDailyMust'))return;dailyBox=el('details','so-att-panel so-daily-must');dailyBox.id='soDailyMust';const summary=el('summary','so-dm-summary');const icon=el('span','so-dm-icon','◇'),title=el('strong','','Daily Must');dailySummary=el('span','so-dm-count','0/4');const chevron=el('span','so-dm-chevron','⌄');summary.append(icon,title,dailySummary,chevron);const bar=el('div','so-dm-track');dailyProgress=el('div','so-dm-fill');bar.append(dailyProgress);dailyBody=el('div','so-dm-body');dailyBox.append(summary,bar,el('div','so-dm-reward','+1 IP · +15 Season XP each'),dailyBody);list.before(dailyBox);renderDaily(true);}
function field(label,id,options,value,required){const wrap=el('label','so-att-field');wrap.append(el('span','',label));const s=el('select','so-att-select');s.id=id;s.required=required;const empty=el('option','',required?'Choose a category':'None');empty.value='';s.append(empty);for(const [k,t] of options){const o=el('option','',t);o.value=k;s.append(o);}s.value=options.some(([k])=>k===value)?value:'';wrap.append(s);return wrap;}
function mountFields(){const content=$('modal-content'),modal=$('modal');if(!content||!modal?.classList.contains('active'))return;const add=$('missionInput'),edit=$('editMissionInput');if(!add&&!edit)return;if($('soAttentionFields'))return;const current=edit?window.missionBeingEdited:null;const group=el('div','so-att-fields');group.id='soAttentionFields';group.append(field('Category · required','soAttentionCategory',CATEGORIES,current?.dataset.attentionCategory,true),field('Quadrant of Necessity','soNecessity',QUADRANTS,current?.dataset.necessity,false));(add||edit).after(group);}
function setMeta(li,category,quadrant){if(!li)return;li.dataset.attentionCategory=category;if(validQuad(quadrant))li.dataset.necessity=quadrant;else delete li.dataset.necessity;}
function updateBadges(){for(const li of rows()){let b=li.querySelector('.so-necessity-badge');const q=QUADRANTS.find(([k])=>k===li.dataset.necessity);if(!q){b?.remove();if(li.classList.contains('so-has-necessity'))li.classList.remove('so-has-necessity');continue;}if(!li.classList.contains('so-has-necessity'))li.classList.add('so-has-necessity');if(!b){b=el('button','so-necessity-badge');b.type='button';li.append(b);}if(b.textContent!==q[0].toUpperCase())b.textContent=q[0].toUpperCase();b.dataset.quadrant=q[0];b.title=q[1];b.setAttribute('aria-label',`${q[1]} — open Quadrant of Necessity`);}}
function sortMissions(){const list=$('mission-list');if(!list)return;const current=rows(),sorted=current.slice().sort((a,b)=>rank(a)-rank(b));if(current.some((n,i)=>n!==sorted[i]))for(const n of sorted)list.append(n);updateBadges();}
function renderQuadrants(d){
 const wasExpanded=!!d.querySelector('.so-q-unassigned')?.open;
 const scroll=d.scrollTop;
 d.replaceChildren();
 const head=el('div','so-att-dialog-head'),h=el('h2','','Quadrant of Necessity');
 h.id='soNecessityHeading';d.setAttribute('aria-labelledby',h.id);
 const close=button('×',()=>d.close(),'so-att-btn so-q-close');close.setAttribute('aria-label','Close Quadrant of Necessity');
 head.append(h,close);d.append(head);
 const missions=rows().filter(li=>!li.classList.contains('remove'));
 const graph=el('div','so-q-graph'),grid=el('div','so-q-grid');
 graph.append(el('span','so-q-axis so-q-axis-x','Urgency'),el('span','so-q-axis so-q-axis-y','Importance'),el('span','so-q-col so-q-col-1','Urgent'),el('span','so-q-col so-q-col-2','Not urgent'),el('span','so-q-row so-q-row-1','Important'),el('span','so-q-row so-q-row-2','Not important'));
 function missionButton(li){
  const done=li.dataset.completed==='true',title=li.querySelector('.mission-text')?.textContent?.trim()||'Mission';
  const b=button('',()=>{d.close();window.openModal?.('edit-mission',li);},'so-q-task'+(done?' is-done':''));
  const dot=el('span','so-q-dot',done?'✓':'');dot.setAttribute('aria-hidden','true');
  b.append(dot,el('span','so-q-task-text',title));b.setAttribute('aria-label',`${done?'Completed: ':''}${title} — edit mission`);return b;
 }
 for(const [id,name,action] of QUADRANTS){
  const tasks=missions.filter(li=>li.dataset.necessity===id),block=el('div',`so-q-cell ${id}`);
  block.setAttribute('role','group');block.setAttribute('aria-label',name);
  const top=el('div','so-q-cell-head');top.append(el('span','so-q-kicker',id.toUpperCase()),el('span','so-q-count',String(tasks.length)));
  block.append(top,el('strong','so-q-action',action));
  const list=el('div','so-q-tasks');if(!tasks.length)list.append(el('span','so-q-empty','—'));else for(const li of tasks)list.append(missionButton(li));
  block.append(list);grid.append(block);
 }
 graph.append(grid);d.append(graph);
 const unassigned=missions.filter(li=>!validQuad(li.dataset.necessity));
 if(unassigned.length){const other=el('details','so-q-unassigned'),summary=el('summary','','Unassigned');summary.append(el('span','so-q-count',String(unassigned.length)));other.open=wasExpanded;other.append(summary);const list=el('div','so-q-tasks');for(const li of unassigned)list.append(missionButton(li));other.append(list);d.append(other);}
 d.scrollTop=scroll;
}
function openQuadrants(){
 const previousFocus=document.activeElement;
 let d=$('soNecessityDialog');
 if(!d){d=el('dialog','so-att-dialog');d.id='soNecessityDialog';document.body.append(d);}
 renderQuadrants(d);
 if(d.open)return;
 d.showModal();
 if(previousFocus?.isConnected)d.addEventListener('close',()=>{if(previousFocus.isConnected&&!$('modal')?.classList.contains('active'))previousFocus.focus({preventScroll:true});},{once:true});
}
function attentionCounts(history,period='30',today=dayKey()){const totals=Object.fromEntries(CATEGORIES.map(([k])=>[k,0]));let unknown=0;const start=new Date(`${today}T00:00:00Z`);start.setUTCDate(start.getUTCDate()-(Number(period)||1)+1);const min=start.toISOString().slice(0,10);for(const [date,day] of Object.entries(history||{})){if(!Array.isArray(day?.events))continue;for(const event of day.events){if(event?.status!=='completed')continue;const timestamp=new Date(event.timestamp||'');const when=Number.isFinite(timestamp.getTime())?dayKey(timestamp):date;if(!/^\d{4}-\d{2}-\d{2}$/.test(when)||when>today||(period!=='all'&&when<min))continue;if(validCat(event.attentionCategory))totals[event.attentionCategory]++;else unknown++;}}return {totals,unknown,total:Object.values(totals).reduce((a,b)=>a+b,0)};}
const svgNS='http://www.w3.org/2000/svg';function svg(tag,attrs={},text){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;}
function radar(data){const v=svg('svg',{viewBox:'0 0 340 285',role:'img','aria-label':`Attention distribution: ${CATEGORIES.map(([k,n])=>`${n} ${data.totals[k]}`).join(', ')}`});const cx=170,cy=141,r=89,peak=Math.max(1,...Object.values(data.totals));const point=(i,f)=>[cx+Math.cos(-Math.PI/2+i*Math.PI/3)*r*f,cy+Math.sin(-Math.PI/2+i*Math.PI/3)*r*f];const poly=f=>CATEGORIES.map((_,i)=>point(i,f).join(',')).join(' ');for(const f of [.25,.5,.75,1])v.append(svg('polygon',{points:poly(f),class:'so-radar-grid'}));for(let i=0;i<6;i++){const [x,y]=point(i,1);v.append(svg('line',{x1:cx,y1:cy,x2:x,y2:y,class:'so-radar-grid'}));}if(data.total){v.append(svg('polygon',{points:CATEGORIES.map(([k],i)=>point(i,data.totals[k]/peak).join(',')).join(' '),class:'so-radar-fill'}));for(let i=0;i<6;i++){const [x,y]=point(i,data.totals[CATEGORIES[i][0]]/peak);v.append(svg('circle',{cx:x,cy:y,r:3.5,class:'so-radar-dot'}));}}for(let i=0;i<6;i++){const [k,label]=CATEGORIES[i], [x,y]=point(i,1.22);const anchor=i===0||i===3?'middle':i<3?'start':'end';const tx=i===0||i===3?x:i<3?x-1:x+1;const words=label==='Personal Growth'?'Personal':label;v.append(svg('text',{x:tx,y:y-2,'text-anchor':anchor,class:'so-radar-label'},words),svg('text',{x:tx,y:y+13,'text-anchor':anchor,class:'so-radar-number'},String(data.totals[k])));}return v;}
let period='30';function renderAttention(panel){const history=window.missionHistory||{};const data=attentionCounts(history,period);panel.replaceChildren();const header=el('div','so-att-dashboard-head');header.append(el('h3','','Attention Dashboard'));const filter=el('select','so-att-period');filter.setAttribute('aria-label','Attention Dashboard date range');for(const [k,t] of [['7','7 days'],['30','30 days'],['all','All time']]){const o=el('option','',t);o.value=k;filter.append(o);}filter.value=period;filter.addEventListener('change',()=>{period=filter.value;renderAttention(panel);});header.append(filter);panel.append(header,radar(data));const foot=el('div','so-att-dashboard-foot');foot.append(el('strong','',`${data.total} categorized completions`),el('small','',data.total?'Web shows relative mission counts, not time spent.':'Complete a categorized mission to start your web.'));if(data.unknown)foot.append(el('small','',`${data.unknown} older / unclassified completions excluded.`));panel.append(foot);}
function mountProfile(){document.querySelector('#soLegacyDialog #soAttentionDashboard')?.remove();}
export function openAttentionWeb(){let d=$('soAttentionWebDialog');if(!d){d=el('dialog','so-att-dialog');d.id='soAttentionWebDialog';d.setAttribute('aria-label','Attention Web');document.body.append(d);}d.replaceChildren();const head=el('div','so-att-dialog-head');head.append(el('h2','','Attention Web'),button('×',()=>d.close()));const panel=el('div','so-att-panel so-att-dashboard');d.append(head,panel);renderAttention(panel);if(!d.open)d.showModal();}
let installed=false;
let pendingMission=null;
function captureMission(isEdit){
 const input=$(isEdit?'editMissionInput':'missionInput');if(!input)return null;
 mountFields();const cat=$('soAttentionCategory'),quad=$('soNecessity');
 if(!cat||!validCat(cat.value)){cat?.reportValidity();cat?.focus();return false;}
 return {isEdit,category:cat.value,quadrant:quad?.value||'',before:new Set(rows()),edited:isEdit?window.missionBeingEdited:null,hasText:!!input.value.trim(),applied:false};
}
function applyPending(ctx,atSave=false){
 if(!ctx||ctx.applied||!ctx.hasText)return false;
 // Core saves only after accepting the mission. Outside that save, require a closed
 // edit modal so invalid deadlines or rejected edits never change existing metadata.
 const target=ctx.isEdit?(atSave||!$('modal')?.classList.contains('active')?ctx.edited:null):rows().find(li=>!ctx.before.has(li));
 if(!target?.isConnected||!rows().includes(target))return false;
 setMeta(target,ctx.category,ctx.quadrant);ctx.applied=true;return true;
}
function finishPending(ctx){
 if(pendingMission===ctx)pendingMission=null;
 if(applyPending(ctx)){sortMissions();window.saveData?.();}
}
function refreshOpenGraph(){const d=$('soNecessityDialog');if(d?.open)renderQuadrants(d);}
function install(){if(installed||!$('mission-list')||!window.StandOutCore?.ready)return;installed=true;mountDaily();const originalLoad=window.loadData;if(typeof originalLoad==='function')window.loadData=function(...args){const result=originalLoad.apply(this,args);sortMissions();renderDaily(true);return result;};const originalSave=window.saveData;if(typeof originalSave==='function')window.saveData=function(...args){applyPending(pendingMission,true);sortMissions();return originalSave.apply(this,args);};
 // Capture the user's selection before the original modal handler runs, including
 // handlers that call a core method directly rather than the global wrapper.
 document.addEventListener('click',event=>{
  const b=event.target.closest?.('#modal-content [data-modal-action]');
  const name=b?.dataset.modalAction;if(name!=='addMission'&&name!=='updateMission')return;
  const ctx=captureMission(name==='updateMission');if(ctx===false){event.preventDefault();event.stopImmediatePropagation();return;}if(!ctx)return;
  pendingMission=ctx;queueMicrotask(()=>finishPending(ctx));
 },true);
 // Also support existing programmatic global callers.
 for(const [name,isEdit] of [['addMission',false],['updateMission',true]]){const original=window[name];if(typeof original!=='function')continue;window[name]=function(...args){
  if(!$(isEdit?'editMissionInput':'missionInput'))return original.apply(this,args);
  const ctx=pendingMission?.isEdit===isEdit?pendingMission:captureMission(isEdit);
  if(ctx===false)return;if(!ctx)return original.apply(this,args);pendingMission=ctx;
  try{return original.apply(this,args);}finally{finishPending(ctx);}
 };}
 const originalRecord=window.recordMissionPerformance;if(typeof originalRecord==='function')window.recordMissionPerformance=function(li,status,delta,dateOverride){const result=originalRecord.apply(this,arguments);if(status!=='completed'||!validCat(li?.dataset.attentionCategory))return result;const date=dateOverride||(li.dataset.repeat&&li.dataset.repeat!=='none'&&li.dataset.repeatKey?li.dataset.repeatKey:window.getTodayKey?.()||dayKey());const id=li.dataset.missionId||li.dataset.deadline||li.querySelector('.mission-text')?.textContent?.trim()||'unknown';const entry=window.missionHistory?.[date]?.events?.find(e=>e.key===`${id}|${date}`);if(entry?.status==='completed'&&!entry.attentionCategory){entry.attentionCategory=li.dataset.attentionCategory;localStorage.setItem('missionHistory',JSON.stringify(window.missionHistory));}return result;};
 const list=$('mission-list');list.addEventListener('click',e=>{if(e.target.closest?.('.so-necessity-badge')){e.preventDefault();e.stopImmediatePropagation();openQuadrants();}},true);let graphSignature='';let graphRows=[];
 new MutationObserver(()=>{updateBadges();const current=rows();const sig=JSON.stringify(current.map(li=>[li.dataset.missionId,li.dataset.necessity,li.dataset.completed,li.classList.contains('remove'),li.querySelector('.mission-text')?.textContent]));if(sig!==graphSignature||current.length!==graphRows.length||current.some((li,i)=>li!==graphRows[i])){graphSignature=sig;graphRows=current;refreshOpenGraph();}}).observe(list,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-necessity','data-completed','class']});
 const modal=$('modal');if(modal)new MutationObserver(mountFields).observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 // Profile is rendered dynamically by Legacy UI; attach only to the owner's normal profile view.
 const observeProfile=()=>{const d=$('soLegacyDialog');if(d&&d.dataset.attentionObserver!=='true'){d.dataset.attentionObserver='true';new MutationObserver(mountProfile).observe(d,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});}mountProfile();};observeProfile();document.addEventListener('click',observeProfile);window.addEventListener('load',()=>{sortMissions();mountFields();observeProfile();},{once:true});if(document.readyState==='complete')sortMissions();
 window.addEventListener('storage',e=>{if(e.key===DAILY_KEY||e.key===null)renderDaily(true);});document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderDaily(true);});setInterval(()=>renderDaily(),15000);
 // Header shortcut opens the grid even when no mission has a quadrant yet.
 const shortcut=button('▦  Necessity',openQuadrants,'so-att-shortcut');shortcut.id='soNecessityShortcut';dailyBox.after(shortcut);
}
if(window.StandOutCore?.ready)install();else window.addEventListener('standout:core-ready',install,{once:true});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
export {attentionCounts,dayKey,rank};
