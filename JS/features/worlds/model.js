import {dateKey, historyRows, record, list} from '../legacy/model.js';
export const KEY='standout_worlds_v2';
export const OLD_KEY='standout_worlds_v1';
export const count=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
export const safeText=(v,n=160)=>String(v??'').trim().slice(0,n);
export function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
export const TYPES={mission:['Mission','#f5f7ff',1.8],goal:['Goal','theme',5.4],card:['Card','#b598ff',3.7],achievement:['Achievement','#ffd68b',4.3],skill:['Skill milestone','#76e1d6',3.4],mastery:['Mastery','#f7a8bd',4.6],milestone:['Mastery milestone','#f7a8bd',2.8],badge:['Badge','#ffb471',3.6],focus:['Focus session','#8ab8ef',2.4],challenge:['Daily challenge','#a9e9a5',2.7],season:['Season reward','#e7a9ff',4],kitsune:['Kitsune evolution','#f0edbb',4.4],resolution:['Monthly resolution','#8ff0bf',4.5]};
const steps=[[1,'First Step'],[5,'Foundation'],[15,'Practice'],[30,'Momentum'],[100,'Milestone'],[200,'Specialist'],[350,'Expert'],[500,'Master'],[750,'Grandmaster'],[1000,'Legend']];
const forms=['Awakening','Wanderer','Spirit','Mystic','Ascended','Guardian','Eternal','Divine','Celestial'];
export function normalize(raw){const r=record(raw),ids=new Set();return {stars:list(r.stars).filter(s=>typeof s.id==='string'&&Object.hasOwn(TYPES,s.type)&&!ids.has(s.id)&&ids.add(s.id)).map(s=>({id:s.id,type:s.type,title:safeText(s.title),date:dateKey(s.date),detail:safeText(s.detail,250)})),radio:record(r.radio),initialized:r.initialized===true};}
export function snapshot(){const history=historyRows(read('missionHistory',{}));const skills=Array.from(document.querySelectorAll('#skill-list .skill')).map(e=>({name:safeText(e.querySelector('strong')?.textContent,50),xp:count(e.dataset.xp)+100*count(e.dataset.level??e.querySelector('.skill-level')?.textContent.match(/\d+/)?.[0])})).filter(s=>s.name);return {history,missions:count(read('completedMissionCount',0)),goals:list(read('goalsData',[])),cards:record(read('ownedCards',{})),catalog:new Map(list(window.cardCatalog).map(c=>[String(c.id),c.title])),achievements:list(read('achievements',[])),masteries:list(read('standout_masteries',[])),badges:list(read('earnedBadges',[])),focus:list(record(read('standout_focus_v1',{})).history),season:record(read('standoutSeasonState',{})),kitsune:record(read('standout_kitsune_v1',{})),resolutions:record(read('monthlyResolutionData',{})),skills};}
// One stable key per retained accomplishment. No rewards or original records are changed.
export function candidates(s){const out=new Map();const add=(id,type,title,date,detail='')=>{if(!out.has(id))out.set(id,{id,type,title:safeText(title)||TYPES[type][0],date:dateKey(date),detail:safeText(detail,250)});};
 let recordedMissions=0;
 for(const row of [...s.history].sort((a,b)=>a.key.localeCompare(b.key))){const completed=row.events.filter(e=>e.status==='completed');const seen=new Set();let known=0;for(const [i,e] of completed.entries()){const k=String(e.key??`${e.missionId??e.mission??'activity'}|${e.timestamp??i}`);if(seen.has(k))continue;seen.add(k);known++;const daily=e.type==='daily-challenge'||e.missionId==='daily-challenge';if(!daily)recordedMissions++;add(`activity:${row.key}:${k}`,daily?'challenge':'mission',e.mission||(daily?'Daily challenge':'Mission completed'),e.timestamp||row.key,'Recorded completion');}for(let i=0;i<Math.max(0,row.completed-completed.length);i++){recordedMissions++;add(`aggregate:${row.key}:${i}`,'mission','Recorded completion',row.key,'Older aggregate record; activity name and type not retained.');}}
 for(const g of s.goals.filter(g=>g.achieved===true))add(`goal:${g.id??g.title}`,'goal',g.title,g.achievedAt,'Goal achieved');
 for(const [id,v] of Object.entries(s.cards))if(v)add(`card:${id}`,'card',s.catalog.get(id)||id,v?.mintedAt,'Card acquired');
 for(const a of s.achievements.filter(a=>a.unlocked===true))add(`achievement:${a.id??a.title??a.name}`,'achievement',a.title||a.name,a.unlockedAt,'Achievement unlocked');
 for(const m of s.masteries){if(m.completed===true)add(`mastery:${m.id??m.title}`,'mastery',m.title,m.completedAt,'Mastery completed');for(const v of list(m.milestones).filter(x=>x.completed===true))add(`milestone:${m.id??m.title}:${v.id??v.title}`,'milestone',v.title,v.completedAt,m.title);}
 for(const b of s.badges)add(`badge:${b.id??b.title}:${b.month??''}`,'badge',b.title||b.name,b.earnedAt,'Badge earned');
 for(const f of s.focus)add(`focus:${f.id??f.startedAt??f.endedAt}`,'focus',f.title||'Focus session',f.endedAt,`${Math.round(count(f.durationMs)/60000)} min recorded`);
 for(const x of s.skills)for(const [xp,name] of steps)if(x.xp>=xp)add(`skill:${x.name.toLowerCase()}:${xp}`,'skill',`${x.name} · ${name}`,'',`${xp} XP milestone`);
 for(const [level,v] of Object.entries(record(s.season.rewards)))if(v?.claimed===true)add(`season:${s.season.seasonId??'unknown'}:${level}`,'season',`Season reward · Level ${level}`,v.claimedAt,'Reward claimed');
 if(Number.isInteger(s.kitsune.unlocked))for(let i=1;i<=Math.min(8,s.kitsune.unlocked);i++)add(`kitsune:${i+1}`,'kitsune',`${forms[i]} · ${i+1} tails`,'','Kitsune evolved');
 for(const [month,v] of Object.entries(record(s.resolutions)))if(v?.reviewed===true&&v.achieved===true)add(`resolution:${month}`,'resolution',v.text||'Monthly resolution',month,'Monthly resolution achieved');
 return {items:[...out.values()],recordedMissions};}
export function capture(p,s){const {items,recordedMissions}=candidates(s);const ids=new Set(p.stars.map(x=>x.id));let changed=!p.initialized;for(const item of items){if(!ids.has(item.id)){ids.add(item.id);p.stars.push(item);changed=true;}}
 // Only seed the initial historical gap once. The lifetime counter is reward-capped;
 // newly completed missions are always sourced from occurrence history instead.
 if(!p.initialized){for(let i=0;i<Math.max(0,s.missions-recordedMissions);i++)p.stars.push({id:`legacy-mission:${i}`,type:'mission',title:'Earlier completed mission',date:'',detail:'Lifetime counter; original details unavailable.'});p.initialized=true;}
 return changed;}
// Stable positions: new stars grow outward; previous star coordinates do not change.
export function position(i){const a=i*2.399963229728653,r=32*Math.sqrt(i);return {x:r*Math.cos(a),y:r*Math.sin(a)};}
