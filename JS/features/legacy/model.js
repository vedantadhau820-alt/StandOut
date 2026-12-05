import {normalizeIntro} from "./profile-media.js";
/** Read-only StandOut statistics and independent Legacy Profile preferences. */
export const PROFILE_KEY = 'standoutLegacyProfileV1';
export const THEMES = ['classic','emerald','gold','violet'];
export const TITLES = ['The Explorer','The Architect','The Scholar','The Creator','The Collector','The Polymath','The Unwritten'];
export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const record = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : [];
export const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const count = v => Math.max(0, Math.floor(num(v)));
const formatter = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
export function dateKey(value) {
    if (value === undefined || value === null || value === '') return '';
    if (typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.test(value)) return value;
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return '';
    const parts = Object.fromEntries(formatter.formatToParts(d).map(p=>[p.type,p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
}
export function historyRows(history) {
    return Object.entries(record(history)).filter(([key,v]) => /^\d{4}-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.test(key) && v && typeof v === 'object' && !Array.isArray(v)).map(([key,v])=>{
        const events = list(v.events).filter(e=>e.status==='completed'||e.status==='missed');
        const completed = Math.max(count(v.completed),events.filter(e=>e.status==='completed').length);
        const missed = Math.max(count(v.missed),events.filter(e=>e.status==='missed').length);
        const net = v.pointsDelta !== undefined && v.pointsDelta !== null && Number.isFinite(Number(v.pointsDelta)) ? Number(v.pointsDelta) : events.reduce((s,e)=>s+num(e.pointsDelta),0);
        return {key,events,completed,missed,net};
    });
}
// Recorded completions and misses are allocated to their saved occurrence bucket.
// An early completion belongs to its deadline occurrence (the base app's reporting convention).
export function wrapped(data, year) {
    const rows = historyRows(data.history).filter(r=>r.key.startsWith(`${year}-`));
    const months = MONTHS.map(()=>({completed:0,missed:0,net:0}));
    const active = new Set(), names = new Map();
    let challenges=0;
    for (const row of rows) {
        const month=months[Number(row.key.slice(5,7))-1];
        month.completed+=row.completed; month.missed+=row.missed; month.net+=row.net;
        let known=0;
        for (const e of row.events.filter(e=>e.status==='completed')) {
            const d=dateKey(e.timestamp);
            if(d.length===10){known++; if(d.startsWith(`${year}-`))active.add(d);}
            const name=String(e.mission || 'Unnamed activity');
            if(e.type==='daily-challenge'||e.missionId==='daily-challenge')challenges++;
            else names.set(name,(names.get(name)||0)+1);
        }
        if(row.completed>known && row.key.length===10)active.add(row.key);
    }
    const dated=(arr,field,eligible=()=>true)=>list(arr).filter(x=>eligible(x)&&dateKey(x[field]).startsWith(`${year}-`));
    const goals=dated(data.goals,'achievedAt',g=>g.achieved===true);
    const masteries=dated(data.masteries,'completedAt',m=>m.completed===true);
    const badges=dated(data.badges,'earnedAt');
    const achievements=dated(data.achievements,'unlockedAt',a=>a.unlocked===true);
    const cards=Object.entries(record(data.cards)).filter(([,v])=>v && dateKey(v.mintedAt).startsWith(`${year}-`));
    const completed=months.reduce((s,m)=>s+m.completed,0),missed=months.reduce((s,m)=>s+m.missed,0),net=months.reduce((s,m)=>s+m.net,0);
    const max=Math.max(0,...months.map(m=>m.completed));
    return {year,months,completed,missed,net,activeDays:active.size,challenges,goals,masteries,badges,achievements,cards,bestMonth:max?months.findIndex(m=>m.completed===max):null,top:[...names].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]||null};
}
export function years(data,now=new Date()) {
    const current=Number(dateKey(now).slice(0,4)); const set=new Set([current]);
    const add=v=>{const year=Number(dateKey(v).slice(0,4));if(year>=1900&&year<=current)set.add(year);};
    historyRows(data.history).forEach(r=>add(r.key));
    for(const [items,key] of [[data.goals,'achievedAt'],[data.masteries,'completedAt'],[data.badges,'earnedAt'],[data.achievements,'unlockedAt']])list(items).forEach(x=>add(x[key]));
    Object.values(record(data.cards)).forEach(c=>add(c?.mintedAt));
    return [...set].sort((a,b)=>b-a);
}
export function ownedCatalogue(cards,catalogue) {
    const owned=record(cards), seen=new Set();
    return list(catalogue).filter(c=>typeof c.id==='string'&&Object.hasOwn(owned,c.id)&&Boolean(owned[c.id])&&!seen.has(c.id)&&seen.add(c.id));
}
export function normalizeProfile(raw,ownedIds=[],pinnedIds=[]) {
    const p=record(raw), owned=new Set(ownedIds);
    const clean=(v,max,fallback='')=>typeof v==='string'?v.trim().slice(0,max):fallback;
    const selected=Array.isArray(p.featured)?p.featured:pinnedIds;
    return {...normalizeIntro(p),name:clean(p.name,36)||'StandOut Player',title:clean(p.title,64)||'The Explorer',bio:clean(p.bio,180),banner:THEMES.includes(p.banner)?p.banner:'classic',frame:THEMES.includes(p.frame)?p.frame:'classic',avatar:owned.has(p.avatar)?p.avatar:'',featured:[...new Set(Array.isArray(selected)?selected.filter(id=>owned.has(id)):[])].slice(0,3)};
}
export function profileStats(data) {
    const rows=historyRows(data.history);
    const dates=[]; const add=v=>{const d=dateKey(v);if(d)dates.push(d);};
    rows.forEach(r=>{add(r.key);r.events.forEach(e=>add(e.timestamp));});
    for(const [items,keys] of [[data.goals,['createdAt','achievedAt']],[data.masteries,['createdAt','completedAt']],[data.badges,['earnedAt']],[data.achievements,['unlockedAt']]])list(items).forEach(x=>keys.forEach(k=>add(x[k])));
    Object.values(record(data.cards)).forEach(c=>add(c?.mintedAt));
    return {completed:rows.reduce((s,r)=>s+r.completed,0),goals:list(data.goals).filter(g=>g.achieved===true).length,masteries:list(data.masteries).filter(m=>m.completed===true).length,achievements:list(data.achievements).filter(a=>a.unlocked===true),badges:list(data.badges),cards:Object.values(record(data.cards)).filter(Boolean).length,firstYear:dates.sort()[0]?.slice(0,4)||null};
}
