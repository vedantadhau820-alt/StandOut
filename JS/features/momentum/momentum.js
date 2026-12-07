import { normalizeMomentumState, normalizeMomentumHistory, normalizeMomentumDateKey } from './normalization.js';

// Kitsune Spirit replaces the old dashboard, not its persistence/API.
const STATE='standout_momentum_state', HISTORY='standout_momentum_history';
const DAY=86400000, VERSION=2;
const milestones=[7,14,30,60,100];
const celebrations=[3,7,15,30,50,100,365];
const levels=[[0,'Ember','ember'],[3,'Flame','flame'],[7,'Burning','burning'],[14,'Beacon','beacon'],[30,'Guardian','guardian'],[60,'Radiant','radiant'],[100,'Eternal','eternal']];
const defaults={version:1,momentum:0,energy:100,bestMomentum:0,shields:0,lastProofDate:null,lastCheckDate:null,totalProofDays:0};
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
export function dateKey(date=new Date()) {const p=Object.fromEntries(formatter.formatToParts(date).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
export function addDays(day,n){return new Date(Date.parse(day+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);}
export function spiritState(energy,rest=false){return rest?'Rest Mode':energy>=90?'Radiant':energy>=60?'Awakened':energy>=30?'Resting':energy>0?'Dormant':'Deep Meditation';}
export function migrateSpirit(raw,day,activities=[]){
 const s={...defaults,...normalizeMomentumState(raw||{})};
 if(s.spiritVersion!==VERSION){
   // A new release must not retroactively spend existing shields or erase progress.
   s.spiritVersion=VERSION;s.lastCheckDate=day;s.observedDay=day;s.observedKeys=activities.map(a=>a.key);s.inactiveRun=0;s.restMode=false;s.restToday=false;s.autoShields=true;
 }
 s.observedKeys=Array.isArray(s.observedKeys)?s.observedKeys.filter(k=>typeof k==='string'):[];
 s.inactiveRun=Math.max(0,Math.floor(Number(s.inactiveRun)||0));s.restMode=s.restMode===true;s.restToday=s.restToday===true;s.autoShields=s.autoShields!==false;
 s.bestMomentum=Math.max(s.bestMomentum,s.momentum);s.lastCheckDate=s.lastCheckDate||day;
 return s;
}
function entry(s,status){return {momentum:s.momentum,energy:s.energy,status};}
export function applyActivity(s,h,day,a){
 if(s.observedDay!==day){s.observedDay=day;s.observedKeys=[];}
 if(s.observedKeys.includes(a.key))return null;
 s.observedKeys.push(a.key);
 const before=s.energy;let milestone=0,shieldEarned=false;
 if(a.type==='mission'){
   const first=s.lastProofDate!==day;
   if(first){s.momentum++;s.totalProofDays++;s.lastProofDate=day;s.inactiveRun=0;s.bestMomentum=Math.max(s.bestMomentum,s.momentum);if(milestones.includes(s.momentum)){s.shields++;shieldEarned=true;}if(celebrations.includes(s.momentum))milestone=s.momentum;}
   s.energy=Math.min(100,s.energy+(first?25:10));
 }else if(a.type==='goal'||a.type==='challenge')s.energy=Math.min(100,s.energy+(a.type==='goal'?30:10));
 h[day]=entry(s,s.lastProofDate===day?'active':s.restMode||s.restToday?'rest':'activity');
 return {type:'activity',energyBefore:before,energyAfter:s.energy,milestone,shieldEarned};
}
export function finishDay(s,h,day){
 if(s.lastProofDate===day){s.inactiveRun=0;h[day]=entry(s,'active');return 'active';}
 if(s.restMode||s.restToday){h[day]=entry(s,'rest');return 'rest';}
 if(h[day]?.status==='activity'){h[day]=entry(s,'activity');s.inactiveRun=0;return 'activity';}
 // A free grace day protects both energy and streak; no task pressure.
 if(!s.lastProofDate){h[day]=entry(s,'quiet');return 'quiet';}
 s.inactiveRun++;
 if(s.inactiveRun===1){h[day]=entry(s,'grace');return 'grace';}
 if(s.autoShields&&s.shields>0&&s.momentum>0){s.shields--;h[day]=entry(s,'shield');return 'shield';}
 s.energy=Math.max(0,s.energy-15);s.momentum=0;h[day]=entry(s,'quiet');return 'quiet';
}
export function advanceSpirit(s,h,day,activitiesFor=()=>[]){
 let result=null;let shieldUsed=0;
 // Process completed calendar days only. Today is never marked missed.
 while(s.lastCheckDate<day){
   const d=s.lastCheckDate;
   for(const a of activitiesFor(d))applyActivity(s,h,d,a);
   if(finishDay(s,h,d)==='shield')shieldUsed++;
   s.lastCheckDate=addDays(d,1);s.restToday=s.restMode;s.observedDay=s.lastCheckDate;s.observedKeys=[];
 }
 if(s.lastCheckDate===day){for(const a of activitiesFor(day)){const r=applyActivity(s,h,day,a);if(r)result=result?{...r,energyBefore:result.energyBefore,milestone:r.milestone||result.milestone,shieldEarned:r.shieldEarned||result.shieldEarned}:r;}}
 return result?{...result,shieldUsed}:shieldUsed?{type:'shield',shieldUsed}:null;
}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function readHistory(){try{return normalizeMomentumHistory(read(HISTORY,{}));}catch{return {};}}
let cacheSignature=null,activityIndex=new Map();
function activitiesFor(day){
 const raw=['missionHistory','goalsData','standout_daily_challenge'].map(k=>localStorage.getItem(k)||'');
 if(!cacheSignature||raw.some((v,i)=>v!==cacheSignature[i])){
   cacheSignature=raw;activityIndex=new Map();
   const push=(d,a)=>{if(!d)return;const list=activityIndex.get(d)||[];if(!list.some(x=>x.key===a.key))list.push(a);activityIndex.set(d,list);};
   const history=read('missionHistory',{});
   for(const [key,row] of Object.entries(history||{}))for(const e of (Array.isArray(row?.events)?row.events:[])){
     if(e?.status!=='completed')continue;
     const stamp=Date.parse(e.timestamp);const d=Number.isFinite(stamp)?dateKey(new Date(stamp)):normalizeMomentumDateKey(key);if(!d)continue;
     if(e.type==='daily-challenge'||e.missionId==='daily-challenge')push(d,{type:'challenge',key:`challenge:${d}`});
     else push(d,{type:'mission',key:`mission:${e.key||e.missionId||e.timestamp||e.mission}`});
   }
   const goals=read('goalsData',[]);for(const g of Array.isArray(goals)?goals:[]){if(!g?.achieved||g.id==null||!g.achievedAt)continue;const t=Date.parse(g.achievedAt);const parsed=new Date(t);const d=normalizeMomentumDateKey(g.achievedAt)||(Number.isFinite(t)?`${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,'0')}-${String(parsed.getDate()).padStart(2,'0')}`:null);if(d)push(d,{type:'goal',key:`goal:${g.id}`});}
   const c=read('standout_daily_challenge',{});if(c?.completed) {const d=normalizeMomentumDateKey(c.date);if(d)push(d,{type:'challenge',key:`challenge:${d}`});}
 }
 return activityIndex.get(day)||[];
}
let testDate=null,state={...defaults},history={},lastSignature='',started=false;
function today(){return testDate||dateKey();}
function emit(detail={type:'refresh'}){window.dispatchEvent(new CustomEvent('standout:spirit-change',{detail:{...detail,state:{...state}}}));}
function persist(s,h,detail){
 const ss=JSON.stringify(s),hs=JSON.stringify(h);
 // Avoid rewriting storage or dispatching UI events on every heartbeat.
 if(localStorage.getItem(STATE)!==ss)localStorage.setItem(STATE,ss);
 if(localStorage.getItem(HISTORY)!==hs)localStorage.setItem(HISTORY,hs);
 state=s;history=h;renderCore();const sig=ss+'|'+hs;if(sig!==lastSignature){lastSignature=sig;emit(detail||{type:'refresh'});}
}
function sync(){
 if(!started)return;
 try{const day=today(),raw=read(STATE,{}),s=migrateSpirit(raw,day,activitiesFor(day)),h=readHistory();const detail=advanceSpirit(s,h,day,activitiesFor);persist(s,h,detail);}
 catch(e){console.warn('[StandOut Spirit] Could not update:',e);}
}
function change(fn){sync();const s={...state,observedKeys:[...(state.observedKeys||[])]},h={...history};const detail=fn(s,h);persist(s,h,detail);return state;}
function getLevel(){const [min,name,icon]=levels.filter(x=>state.momentum>=x[0]).at(-1)||levels[0];return {min,name,icon};}
function registerProof(){sync();const day=today();if(state.lastProofDate===day)return false;change((s,h)=>applyActivity(s,h,day,{type:'mission',key:`manual-proof:${day}`}));return true;}
function setRestMode(value){return change((s,h)=>{s.restMode=Boolean(value);if(value)s.restToday=true;if(s.lastProofDate!==today()&&s.restToday)h[today()]=entry(s,'rest');return {type:'rest'};});}
function addShieldPoints(amount=1){const n=Math.max(0,Math.floor(Number(amount)||0));if(n)change(s=>{s.shields+=n;return {type:'shield-purchase'};});return state.shields;}
    function createMomentumNode(tagName, className = "", text = null) {
        const node = document.createElement(tagName);
        if (className) node.className = className;
        if (text !== null) node.textContent = String(text);
        return node;
    }

    function createMomentumLight(level, stateClass, energy) {
        const light = createMomentumNode(
            "span",
            `last-light last-light-${level.icon} ${stateClass} ${energy}`
        );
        light.setAttribute("aria-hidden", "true");

        light.append(
            createMomentumNode("span", "light-aura"),
            createMomentumNode("span", "light-orbit orbit-one"),
            createMomentumNode("span", "light-orbit orbit-two"),
            createMomentumNode("span", "light-orbit orbit-three")
        );

        const flame = createMomentumNode("span", "light-flame");
        flame.append(
            createMomentumNode("span", "flame-outer"),
            createMomentumNode("span", "flame-inner"),
            createMomentumNode("span", "flame-core")
        );
        light.append(flame);
        return light;
    }


// Keep the original gem; open the companion Spirit profile, not the old panel.
function ensureSpiritCore(){
 const missions=document.getElementById('missions');if(!missions)return null;
 let header=document.getElementById('momentumMissionHeader');
 if(!header){
   const title=missions.querySelector('h2'),points=missions.querySelector('p');if(!title||!points)return null;
   header=createMomentumNode('div');header.id='momentumMissionHeader';
   const group=createMomentumNode('div','momentum-title-group');group.append(title,points);header.append(group);
   const list=document.getElementById('mission-list');if(list?.parentNode===missions)missions.insertBefore(header,list);else missions.append(header);
 }
 let slot=header.querySelector('#momentumCoreSlot');if(!slot){slot=createMomentumNode('div','momentum-core-slot');slot.id='momentumCoreSlot';header.append(slot);}
 let core=slot.querySelector('#momentumCore');
 if(!core||core.tagName!=='BUTTON'||core.dataset.spiritEntry!=='true'){
   const display=createMomentumNode('button','momentum-core-button');display.type='button';display.id='momentumCore';display.dataset.spiritEntry='true';display.setAttribute('aria-haspopup','dialog');display.setAttribute('aria-controls','kitsune-dialog');display.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('standout:open-spirit')));
   if(core)core.replaceWith(display);else slot.append(display);core=display;
 }
 // Do not restore the old expandable Momentum panel.
 document.getElementById('momentumPanelSlot')?.remove();
 return core;
}
    function renderCore() {
        const core = ensureSpiritCore();
        if (!core) return;

        const level = getLevel();
        const energy = state.energy>=80?"strong":state.energy>=55?"healthy":state.energy>=30?"risk":"critical";
        const missedToday = state.lastProofDate !== today();
        const coreState = state.energy <= 0
            ? "extinguished"
            : missedToday && state.lastProofDate
                ? "fading"
                : "alive";

        const light = createMomentumLight(level, coreState, energy);
        const text = createMomentumNode("span", "momentum-core-text");
        text.append(
            createMomentumNode("strong", "", state.momentum),
            createMomentumNode("small", "", level.name)
        );

        const signature = `${state.momentum}|${level.name}|${coreState}|${energy}`;
        if(core.dataset.renderSignature===signature)return;
        core.dataset.renderSignature=signature;
        core.replaceChildren(light, text);
        core.setAttribute("aria-label", `Open Kitsune Spirit — ${state.momentum} day streak, ${level.name}`);
    }



function renameReports(){for(const header of document.querySelectorAll('.monthly-section-header')){for(const n of header.querySelectorAll('h3,p,.monthly-report-eyebrow')){const t=n.textContent.trim();const replacements={'MOMENTUM':'SPIRIT','Momentum Journey':'Spirit Journey','Momentum Trend':'Spirit Trend','Your Momentum journey across the month.':'Your consistency journey across the month.','See how Momentum moved day by day.':'See how your day streak changed over time.'};if(replacements[t])n.textContent=replacements[t];}}for(const n of document.querySelectorAll('.momentum-journey-label,.momentum-longest > span')){const t=n.textContent.trim();if(t==='THIS MONTH MOMENTUM')n.textContent='MONTH-END STREAK';if(t==='Longest Momentum')n.textContent='Longest streak';}}
function init(){if(started)return;started=true;sync();renameReports();document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});window.addEventListener('focus',sync);window.addEventListener('storage',e=>{if(!e.key||[STATE,HISTORY,'missionHistory','goalsData','standout_daily_challenge'].includes(e.key))sync();});setInterval(()=>{if(!document.hidden)sync();},1500);}
export const momentum={getState:()=>({...state,observedKeys:[...(state.observedKeys||[])]}),getHistory:()=>({...history}),getLevel,registerProof,addShieldPoints,reload:sync,render:()=>{renderCore();emit();},sync,setRestMode,setAutoShields:value=>change(s=>{s.autoShields=Boolean(value);return {type:'settings'};}),reset:()=>{localStorage.removeItem(STATE);localStorage.removeItem(HISTORY);testDate=null;sync();},testSet(days=0){change(s=>{s.momentum=Math.max(0,Math.floor(Number(days)||0));s.bestMomentum=Math.max(s.bestMomentum,s.momentum);s.energy=100;s.lastProofDate=today();s.lastCheckDate=today();s.inactiveRun=0;return {type:'test'};});},testMissDays(days=1){const n=Math.floor(Number(days));if(n<1||!Number.isFinite(n))return;testDate=addDays(state.lastCheckDate||today(),n);sync();},testResetDate(){testDate=null;sync();},testStatus(){console.table(state);}};
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 window.Momentum=momentum;
 window.MomentumTest={set:momentum.testSet,missDays:momentum.testMissDays,resetDate:momentum.testResetDate,status:momentum.testStatus,reset:momentum.reset,spark:()=>momentum.testSet(0),flame:()=>momentum.testSet(3),burning:()=>momentum.testSet(7),beacon:()=>momentum.testSet(14),guardian:()=>momentum.testSet(30),radiant:()=>momentum.testSet(60),eternal:()=>momentum.testSet(100),oneDay:()=>momentum.testMissDays(1),twoDays:()=>momentum.testMissDays(2),threeDays:()=>momentum.testMissDays(3)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
}
