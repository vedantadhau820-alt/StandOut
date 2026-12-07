// Focus sessions are local-only and deliberately independent of points and XP.
export const FOCUS_KEY = 'standout_focus_v1';
export const LINKS_KEY = 'standout_focus_links_v1';
export const PLAN_KEY = 'standout_countdown_plans_v1';
export const MODES = ['countdown','stopwatch','pomodoro'];
const MAX = 86400 * 1000;
const str = v => typeof v === 'string' ? v.slice(0,300) : '';
const number = v => Number.isFinite(v) && v >= 0 ? v : 0;
export const cleanLink = l => ({missionId:str(l?.missionId),masteryId:str(l?.masteryId),milestoneId:str(l?.milestoneId),skill:str(l?.skill),title:str(l?.title)||'Free focus',occurrence:str(l?.occurrence)});
export function normalizeState(v) {
 const history = Array.isArray(v?.history) ? v.history.filter(s=>s && typeof s.id==='string' && Number.isFinite(s.durationMs) && s.durationMs>0 && Number.isFinite(s.endedAt) && Math.abs(s.endedAt)<=8640000000000000).map(s=>({...cleanLink(s),id:s.id,mode:MODES.includes(s.mode)?s.mode:'countdown',startedAt:number(s.startedAt),endedAt:s.endedAt,durationMs:Math.min(MAX,s.durationMs),note:str(s.note)})) : [];
 const a=v?.active;
 const active=a && typeof a.id==='string' && MODES.includes(a.mode) && ['running','paused'].includes(a.status) && ['focus','break'].includes(a.phase) && Number.isFinite(a.startedAt) && Number.isFinite(a.anchor) && Number.isFinite(a.durationMs) ? {...cleanLink(a),id:a.id,mode:a.mode,status:a.status,phase:a.phase,startedAt:a.startedAt,anchor:a.anchor,elapsedMs:Math.min(MAX,number(a.elapsedMs)),durationMs:Math.min(MAX,number(a.durationMs)),breakMs:Math.min(3600000,Math.max(60000,number(a.breakMs)||300000))}:null;
 const deletedSessionIds=Array.isArray(v?.deletedSessionIds)?[...new Set(v.deletedSessionIds.filter(id=>typeof id==='string'&&id.length<=300))]:[];
 return {active,history:[...new Map(history.filter(s=>!deletedSessionIds.includes(s.id)).map(s=>[s.id,s])).values()],...(deletedSessionIds.length?{deletedSessionIds}:{})};
}
export function makeSession({mode='countdown',seconds=1500,breakSeconds=300,link={},id}, now=Date.now()) {
 if(!MODES.includes(mode)||!id||!Number.isFinite(seconds)||seconds<1||seconds>86399||!Number.isFinite(breakSeconds)||breakSeconds<60||breakSeconds>3600)throw Error('Invalid focus duration');
 return {...cleanLink(link),id,mode,status:'running',phase:'focus',startedAt:now,anchor:now,elapsedMs:0,durationMs:mode==='stopwatch'?MAX:seconds*1000,breakMs:breakSeconds*1000};
}
export function elapsed(a,now=Date.now()){return Math.min(a.durationMs,Math.max(0,a.elapsedMs+(a.status==='running'?Math.max(0,now-a.anchor):0)));}
export function pause(a,now=Date.now()){return {...a,status:'paused',elapsedMs:elapsed(a,now),anchor:now};}
export function resume(a,now=Date.now()){return {...a,status:'running',anchor:now};}
export function finish(state,now=Date.now(),natural=false){
 const a=state.active;if(!a)return state;
 const ms=elapsed(a,now);const endedAt=a.status==='running'?Math.min(now,a.anchor+Math.max(0,a.durationMs-a.elapsedMs)):Math.min(now,a.anchor);
 const history=a.phase==='focus'&&ms>=1000&&!state.history.some(s=>s.id===a.id)?[...state.history,{...cleanLink(a),id:a.id,mode:a.mode,startedAt:a.startedAt,endedAt,durationMs:ms,note:''}]:state.history;
 // Pomodoro break is optional and starts only after explicit user action.
 return {...state,history,active:natural&&a.mode==='pomodoro'&&a.phase==='focus'?{...a,id:a.id+'-break',phase:'break',status:'paused',anchor:now,startedAt:now,elapsedMs:0,durationMs:a.breakMs}:null};
}
export function tick(state,now=Date.now()){const a=state.active;return a&&a.status==='running'&&elapsed(a,now)>=a.durationMs?finish(state,now,true):state;}
export function dayKey(ms){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));}
export function duration(ms){const s=Math.floor(Math.max(0,ms)/1000);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h}h ${m}m`:m?`${m}m ${s%60}s`:`${s}s`;}
export function stats(history,{from='',to='',masteryId='',milestoneId='',missionId='',skill=''}={}){
 const rows=history.filter(s=>{const k=dayKey(s.endedAt);return (!from||k>=from)&&(!to||k<=to)&&(!masteryId||s.masteryId===masteryId)&&(!milestoneId||s.milestoneId===milestoneId)&&(!missionId||s.missionId===missionId)&&(!skill||s.skill===skill);});
 const days=Object.create(null),subjects=Object.create(null);let total=0;for(const s of rows){const k=dayKey(s.endedAt),label=s.skill||s.title||'Free focus';total+=s.durationMs;days[k]=(days[k]||0)+s.durationMs;subjects[label]=(subjects[label]||0)+s.durationMs;}
 return {rows,total,days,subjects:Object.entries(subjects).sort((a,b)=>b[1]-a[1])};
}
export function readJSON(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
export function writeJSON(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function readFocus(){return normalizeState(readJSON(FOCUS_KEY,{}));}
export function readLinks(){const v=readJSON(LINKS_KEY,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
export function readPlans(){const v=readJSON(PLAN_KEY,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
export const countdownKey=c=>JSON.stringify([c?.startTime||'',c?.date||'',c?.title||'']);
export const ROADMAPS={Programming:['Fundamentals and syntax','Practice small exercises','Data structures and debugging','Build a small project','Review and document the project'],Writing:['Explore storytelling and structure','Develop characters and ideas','Draft a short story','Revise and edit','Finish a polished piece'],Languages:['Learn everyday vocabulary','Practice basic grammar','Listen and read regularly','Practice speaking and writing','Complete a real conversation or text'],Custom:[]};

// User-confirmed correction. Keep explicit IDs so historic focus stars can be removed.
export function removeRecordedSession(state,id){
 if(!state.history.some(s=>s.id===id))return state;
 return {...state,history:state.history.filter(s=>s.id!==id),deletedSessionIds:[...new Set([...(state.deletedSessionIds||[]),id])]};
}
