export const KEY = 'standout_account_level_v1';
export const TYPES = Object.freeze({card:'Card',music:'Music',banner:'Banner',frame:'Frame',accessory:'Kitsune accessory',portal:'Portal'});
export const DEFAULT_XP = Object.freeze({mission:20,dailyMust:10,dailyChallenge:15,goal:100,focus:15,season:250});
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const arr = x => Array.isArray(x) ? x : [];
const int = x => Number.isSafeInteger(x) && x >= 0;
const string = x => typeof x === 'string' && x.trim() && x.length <= 250;
export const xpForNext = level => {const n=level-1;return 100+15*n+n*n;};
export function threshold(level) {
  const n = level-1;
  return 100*n + 15*n*(n-1)/2 + n*(n-1)*(2*n-1)/6;
}
export function progress(xp) {
  xp = int(xp) ? xp : 0;
  let low=1,high=2;
  while(threshold(high)<=xp) high*=2;
  while(low+1<high){const mid=Math.floor((low+high)/2);if(threshold(mid)<=xp)low=mid;else high=mid;}
  return {level:low,xp,into:xp-threshold(low),needed:xpForNext(low)};
}
export const milestoneKey = r => r.type+':'+r.item;
export function config(raw) {
  const xp = {...DEFAULT_XP};
  for(const k of Object.keys(xp)) if(int(raw?.xp?.[k]) && raw.xp[k]<=10000) xp[k]=raw.xp[k];
  const seen=new Set(),rewards=[];
  for(const r of arr(raw?.rewards)){
    if(r?.enabled===false||!int(r?.level)||r.level<1||!Object.hasOwn(TYPES,r.type)||!string(r.item)||!string(r.title))continue;
    const k=milestoneKey(r);if(seen.has(k))continue;seen.add(k);
    rewards.push({level:r.level,type:r.type,item:r.item,title:r.title});
  }
  rewards.sort((a,b)=>a.level-b.level||a.title.localeCompare(b.title));return {xp,rewards};
}
export function normalize(raw) {
  const events=Object.create(null),claims=Object.create(null);
  for(const [id,value] of Object.entries(obj(raw?.events))) if(int(value)) events[id]=value;
  for(const [id,value] of Object.entries(obj(raw?.claims))) if(value===true) claims[id]=true;
  return {version:1,events,claims};
}
export function total(state) {let n=0;for(const xp of Object.values(state.events))n=Math.min(Number.MAX_SAFE_INTEGER,n+xp);return n;}
export function read(storage,key,fallback){const raw=storage.getItem(key);if(raw===null)return fallback;try{return JSON.parse(raw)??fallback;}catch{return fallback;}}
export function readLevel(storage){const raw=storage.getItem(KEY);if(raw===null)return normalize({});const value=JSON.parse(raw);if(value?.version!==1||!value.events||!value.claims)throw Error('Account level data cannot be read. Restore a valid backup.');return normalize(value);}
export function saveLevel(storage,state){storage.setItem(KEY,JSON.stringify(state));}
export function reconcile(state,sources,rates) {
  let changed=false;
  function add(id,amount){if(Object.hasOwn(state.events,id)||!int(amount))return;state.events[id]=amount;changed=true;}
  for(const [day,record] of Object.entries(obj(sources.missions))){
    for(const e of arr(record?.events)){
      if(e?.status!=='completed')continue;
      if(e.type==='daily-challenge'||e.missionId==='daily-challenge'){add('challenge:'+day,rates.dailyChallenge);continue;}
      if(e.type==='daily-must'||e.missionId==='daily-must'||String(e.key||'').startsWith('daily-must:'))continue;
      if(string(e.key))add('mission:'+e.key,rates.mission);
      else if(string(e.missionId))add('mission:'+e.missionId+'|'+day,rates.mission);
    }
  }
  for(const [day,record] of Object.entries(obj(sources.dailyMust))){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day))continue;
    for(const id of ['morning','screen','tough','journal']) if(record?.[id]?.ip===1&&!record[id].error)add('must:'+day+':'+id,rates.dailyMust);
  }
  for(const goal of arr(sources.goals))if(goal?.achieved===true&&(string(goal.id)||Number.isSafeInteger(goal.id)))add('goal:'+goal.id,rates.goal);
  for(const row of arr(sources.focus?.history))if(string(row?.id)&&Number.isFinite(row.durationMs)&&row.durationMs>=1800000&&row.durationMs<=86400000)add('focus:'+row.id,Math.floor(row.durationMs/1800000)*rates.focus);
  const s=sources.season;
  if(string(s?.id)&&s.id===s.state?.seasonId&&Number.isFinite(s.required)&&s.required>0&&Number(s.state.xp)>=s.required)add('season:'+s.id,rates.season);
  return changed;
}
export function sources(storage,season){
  const conf=season?.SEASON;
  return {missions:read(storage,'missionHistory',{}),dailyMust:read(storage,'standout_daily_must_v1',{}),goals:read(storage,'goalsData',[]),focus:read(storage,'standout_focus_v1',{}),season:conf?{id:conf.id,required:conf.maxLevel*conf.xpPerLevel,state:read(storage,'standoutSeasonState',{})}:null};
}
export function titleFor(level){return [[100,'The Eternal'],[75,'The Transcendent'],[50,'The Unwavering'],[30,'The Disciplined'],[20,'The Ascendant'],[10,'The Seeker'],[1,'The Wanderer']].find(([n])=>level>=n)[1];}
