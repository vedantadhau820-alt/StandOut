import { points } from '../economy/points.js';
import { historyRows, dateKey, list } from '../legacy/model.js';
import { getSkillXP } from '../skills.js';
export const KEY = 'standout_niyati_v1';
export const DURATION = 86400000;
export const REWARDS = Object.freeze([
  {id:'boost', label:'2 IP / mission', detail:'24 hours', chance:5, benefit:true},
  {id:'market', label:'10% Marketplace', detail:'24 hours', chance:7, benefit:true},
  {id:'kitsune', label:'40% Kitsune', detail:'Portals & accessories · 24 hours', chance:3, benefit:true},
  {id:'ip', label:'+10 IP', detail:'Improvement Points', chance:5, ip:10},
  {id:'lc1', label:'+1 LC', detail:'Lucky Cards', chance:30, lc:1},
  {id:'lc2', label:'+2 LC', detail:'Lucky Cards', chance:25, lc:2},
  {id:'lc5', label:'+5 LC', detail:'Lucky Cards', chance:15, lc:5},
  {id:'lc10', label:'+10 LC', detail:'Lucky Cards', chance:10, lc:10}
].map(Object.freeze));
const integer = v => Number.isSafeInteger(Number(v)) ? Math.max(0,Number(v)) : 0;
export function dayKey(now=Date.now()) { return new Date(now+19800000).toISOString().slice(0,10); }
export function state() {
  let raw={}; try { raw=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; } catch {}
  return {cards:integer(raw.cards), bonusWeek:typeof raw.bonusWeek==='string'?raw.bonusWeek:'', skillWeek:typeof raw.skillWeek==='string'?raw.skillWeek:'', skillBaseline:raw.skillBaseline&&typeof raw.skillBaseline==='object'?raw.skillBaseline:{}, lastDay:typeof raw.lastDay==='string'?raw.lastDay:'', lastReward:REWARDS.some(r=>r.id===raw.lastReward)?raw.lastReward:'', expires:Object.fromEntries(REWARDS.filter(r=>r.benefit).map(r=>[r.id,integer(raw.expires?.[r.id])]))};
}
export function active(id, now=Date.now()) { return (state().expires[id]||0)>now; }
export function missionReward(dailyCount, cap=10, now=Date.now()) { return Math.max(0,Math.min(active('boost',now)?2:1,cap-integer(dailyCount))); }
export function marketplaceRate(now=Date.now()) { return active('market',now)?0.1:0; }
export function treasureCost(kind,base,now=Date.now()) { return ['portal','accessory'].includes(kind)&&active('kitsune',now)?Math.round(base*0.6):base; }
export function chooseReward(r=Math.random()) {let roll=r*100;return REWARDS.find(x=>(roll-=x.chance)<0)||REWARDS[REWARDS.length-1];}
function notify(){ try { window.dispatchEvent(new Event('standout:niyati')); window.renderMarketplace?.(window.currentMarketplaceFilter||'ALL'); } catch {} }
function commit(next,ipDelta=0){
  const prior=localStorage.getItem(KEY), balance=points.getBalance(), oldBalance=localStorage.getItem('completedMissions');
  try { localStorage.setItem(KEY,JSON.stringify(next)); if(ipDelta<0&&!points.spend(-ipDelta)) throw Error('Not enough IP.'); if(ipDelta>0)points.add(ipDelta); }
  catch(e){try{if(prior===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,prior);if(oldBalance===null)localStorage.removeItem('completedMissions');else localStorage.setItem('completedMissions',oldBalance);points.setBalance(balance);}catch{} throw e;}
  notify();
}
let busy=false;
async function exclusive(fn){ if(busy) throw Error('Please finish the current action.'); busy=true; try { if(window.reloadAfterAlert)throw Error('Restore in progress.'); return navigator.locks?.request ? await navigator.locks.request(KEY,fn) : fn(); } finally{busy=false;} }
export function freeDraw(){return exclusive(()=>{const s=state(),now=Date.now(),today=dayKey(now);if(s.lastDay>=today)throw Error('Today’s free draw is already claimed.');const r=chooseReward();s.lastDay=today;s.lastReward=r.id;if(r.benefit)s.expires[r.id]=Math.max(s.expires[r.id],now+DURATION);if(r.lc)s.cards+=r.lc;commit(s,r.ip||0);return r;});}

// At most one bonus draw per IST calendar week, without spending either balance.
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
export function weekKey(now=Date.now()) {const d=new Date(now+19800000);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
const milestones=[1,5,15,30,100,200,350,500,750,1000];
function skillLevels(){return Object.fromEntries(Array.from(document.querySelectorAll('#skill-list .skill')).map(el=>[el.querySelector('strong')?.textContent.trim()||'',milestones.filter(n=>getSkillXP(el)>=n).length]).filter(([name])=>name));}
export function bonusStatus(now=Date.now(),s=state()){
 const week=weekKey(now),today=dayKey(now),levels=skillLevels();
 // Baseline first observed skill levels; no retroactive bonus for pre-existing XP.
 if(s.skillWeek!==week){s.skillWeek=week;s.skillBaseline=levels;localStorage.setItem(KEY,JSON.stringify(s));}
 const missions=historyRows(window.missionHistory??read('missionHistory',{})).reduce((n,r)=>{const completed=r.events.filter(e=>e.status==='completed');const dated=completed.filter(e=>{const d=dateKey(e.timestamp)||r.key;return d>=week&&d<=today&&e.type!=='daily-challenge'&&e.missionId!=='daily-challenge';}).length;return n+dated+((r.key>=week&&r.key<=today)?Math.max(0,r.completed-completed.length):0);},0);
 const goal=list(window.goalsData??read('goalsData',[])).some(g=>g.achieved===true&&dateKey(g.achievedAt)>=week&&dateKey(g.achievedAt)<=today);
 const skill=Object.entries(levels).some(([name,level])=>level>integer(s.skillBaseline[name]));
 return {week,claimed:s.bonusWeek===week,eligible:missions>=5||goal||skill};
}
function applyReward(s,r,now){s.lastReward=r.id;if(r.benefit)s.expires[r.id]=Math.max(s.expires[r.id],now+DURATION);if(r.lc)s.cards+=r.lc;commit(s,r.ip||0);return r;}
export function bonusDraw(){return exclusive(()=>{const s=state(),now=Date.now(),b=bonusStatus(now,s);if(b.claimed||!b.eligible)throw Error('Weekly bonus unavailable.');s.bonusWeek=b.week;return applyReward(s,chooseReward(),now);});}
// Paid spins: unlimited once today's free spin is claimed, same weighted odds as the free spin.
export const EXCHANGES=Object.freeze({ip:{cost:10},lc:{cost:20}});
export function redeem(currency){return exclusive(()=>{const offer=EXCHANGES[currency];if(!offer)throw Error('Unknown spin type.');const s=state(),now=Date.now();if(s.lastDay<dayKey(now))throw Error('Use today’s free spin first.');if(currency==='ip'&&points.getBalance()<offer.cost)throw Error('Not enough IP.');if(currency==='lc'&&s.cards<offer.cost)throw Error('Not enough LC.');if(currency==='lc')s.cards-=offer.cost;const r=chooseReward();s.lastReward=r.id;if(r.benefit)s.expires[r.id]=Math.max(s.expires[r.id],now+DURATION);if(r.lc)s.cards+=r.lc;commit(s,(r.ip||0)-(currency==='ip'?offer.cost:0));return r;});}
