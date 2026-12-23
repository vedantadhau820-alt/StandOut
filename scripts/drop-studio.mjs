import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const FILES={cards:'JS/features/cards/catalogue-data.js',badges:'JS/features/badges/badges.js',season:'JS/features/season/season-core.js',drop:'JS/drop-info.js',html:'index.html',sw:'service-worker.js'};
const PARAMS=['missions','goals','activeDays','focusMinutes','focusSessions','longestFocusMinutes','focusDays','dailyChallenges','hardcoreMissions','recurringMissions','masteries','masteryMilestones','cards','achievements','treasures'];
const POWERS={'improvement':'Weekly Improvement (+10 IP / 7 days)','discount':'Sunday Discount','shield':'Universal Protection','spirit-blessing':'Spirit Blessing','celestial-favor':'Celestial Favor','royal-privilege':'Royal Privilege','eternal-companion':'Eternal Companion'};
const fail=s=>{throw Error(s)};
const str=(v,label,max=180,optional=false)=>{if(typeof v!=='string'||(!optional&&!v.trim())||v.length>max)fail(`Invalid ${label}.`);return v.trim()};
const int=(v,label,min=1,max=1000000)=>{if(!Number.isInteger(v)||v<min||v>max)fail(`Invalid ${label}.`);return v};
const js=v=>JSON.stringify(v,null,4);
const html=v=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha=v=>createHash('sha256').update(v).digest('hex');
async function existing(root,rel){try{return await fs.readFile(path.join(root,rel))}catch(e){if(e.code==='ENOENT')return null;throw e}}
function one(s,re,fn,label){const hits=[...s.matchAll(new RegExp(re.source,re.flags.replace('g','')+'g'))];if(hits.length!==1)fail(`Expected one ${label}, found ${hits.length}. No files changed.`);return s.replace(re,fn)}
function assertSyntax(s,file){const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:s,encoding:'utf8'});if(r.status!==0)fail(`Syntax check failed: ${file}\n${r.stderr}`)}
function asset(a,label,allowed=['jpg','png','gif','webp']){
 if(!a||typeof a.name!=='string'||typeof a.data!=='string'||!a.data||!/^[A-Za-z0-9+/]+={0,2}$/.test(a.data))fail(`Choose ${label}.`);
 const b=Buffer.from(a.data,'base64');let ext='';
 if(b[0]===255&&b[1]===216&&b[2]===255)ext='jpg';
 else if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))ext='png';
 else if(/^GIF8[79]a$/.test(b.subarray(0,6).toString()))ext='gif';
 else if(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP')ext='webp';
 else if(b.subarray(4,8).toString()==='ftyp')ext='mp4';
 else if(b.subarray(0,3).toString()==='ID3'||(b[0]===255&&(b[1]&224)===224&&(b[1]&6)!==0))ext='mp3';
 if(!allowed.includes(ext)||b.length<16||b.length>(ext==='mp4'?55:18)*1024*1024)fail(`Unsupported or oversized ${label}. Allowed: ${allowed.join(', ')}.`);
 return {b,ext};
}
function addToArray(src,name,values){const re=new RegExp(`(const\\s+${name}\\s*=\\s*\\[)([\\s\\S]*?)(^\\s*\\];)`,'m');return one(src,re,(_,open,body,end)=>{const add=values.filter(v=>!body.includes(JSON.stringify(v))&&!body.includes(`'${v}'`));return open+(add.length?'\n  '+add.map(v=>JSON.stringify(v)+',').join('\n  ')+'\n':'')+body+end},name)}

function upgradeBadgeRenderer(src){
 if(src.includes('export const BADGE_PARAMETERS')&&src.includes('const requirementData = Object.entries')&&src.includes('evaluateRequirements(badge.requirements,progress)'))return src;
 const pairs=[["function getMonthlyBadgeProgress() {\n\n    const badge =\n        getCurrentMonthlyBadge();\n\n\n    /*\n       No badge configured\n       for this month.\n    */\n\n    if (!badge) {\n\n        return null;\n\n    }\n\n\n    const requirements =\n        badge.requirements;\n\n\n    const progress = {\n\n        missions:\n            getMonthlyMissionCount(),\n\n        goals:\n            getMonthlyGoalCount(),\n\n        activeDays:\n            getMonthlyActiveDays()\n\n    };\n\n\n    /*\n       Check every requirement.\n    */\n\n    const earned =\n\n        progress.missions >=\n        requirements.missions\n\n        &&\n\n        progress.goals >=\n        requirements.goals\n\n        &&\n\n        progress.activeDays >=\n        requirements.activeDays;\n\n\n    return {\n\n        badge,\n\n        progress,\n\n        earned\n\n    };\n\n}\n\n\n/* =========================================================\n   BADGE REQUIREMENT STATUS\n========================================================= */\n\nfunction getMonthlyBadgeRequirementStatus() {\n\n    const data =\n        getMonthlyBadgeProgress();\n\n\n    if (!data) {\n\n        return null;\n\n    }\n\n\n    const requirements =\n        data.badge.requirements;\n\n\n    return {\n\n        missions: {\n\n            current:\n                data.progress.missions,\n\n            required:\n                requirements.missions,\n\n            complete:\n                data.progress.missions >=\n                requirements.missions\n\n        },\n\n\n        goals: {\n\n            current:\n                data.progress.goals,\n\n            required:\n                requirements.goals,\n\n            complete:\n                data.progress.goals >=\n                requirements.goals\n\n        },\n\n\n        activeDays: {\n\n            current:\n                data.progress.activeDays,\n\n            required:\n                requirements.activeDays,\n\n            complete:\n                data.progress.activeDays >=\n                requirements.activeDays\n\n        }\n\n    };\n\n}\n\n\n", "export const BADGE_PARAMETERS=Object.freeze({missions:'Missions',goals:'Goals',activeDays:'Active Days',focusMinutes:'Focus Minutes',focusSessions:'Focus Sessions',longestFocusMinutes:'Longest Session (min)',focusDays:'Focus Days',dailyChallenges:'Daily Challenges',hardcoreMissions:'Hardcore Missions',recurringMissions:'Recurring Missions',masteries:'Masteries',masteryMilestones:'Mastery Milestones',cards:'Cards Collected',achievements:'Achievements',treasures:'Treasures Collected'});\nexport function evaluateRequirements(requirements,progress){\n const entries=Object.entries(requirements||{});\n return entries.length===3&&entries.every(([key,target])=>Object.hasOwn(BADGE_PARAMETERS,key)&&Number.isSafeInteger(target)&&target>0&&Number(progress[key])>=target);\n}\nfunction getMonthlyBadgeProgress(){\n const badge=getCurrentMonthlyBadge();if(!badge)return null;\n const [year,month]=getCurrentBadgeKey().split('-').map(Number);\n const extra=extendedMonthMetrics(year,month-1);\n const progress={...extra,missions:getMonthlyMissionCount(),goals:getMonthlyGoalCount(),activeDays:getMonthlyActiveDays()};\n return {badge,progress,earned:getEarnedBadges().some(b=>b.id===badge.id)||evaluateRequirements(badge.requirements,progress)};\n}\nfunction getMonthlyBadgeRequirementStatus(){\n const data=getMonthlyBadgeProgress();if(!data)return null;\n return Object.fromEntries(Object.entries(data.badge.requirements||{}).map(([key,required])=>[key,{current:Math.max(0,Number(data.progress[key])||0),required,complete:Object.hasOwn(BADGE_PARAMETERS,key)&&Number.isSafeInteger(required)&&required>0&&Number(data.progress[key])>=required}]));\n}\n\n"], ["    const requirementData = [\n\n        {\n            name: \"Missions\",\n\n            current:\n                progress.missions,\n\n            required:\n                requirements.missions\n\n        },\n\n        {\n            name: \"Goals\",\n\n            current:\n                progress.goals,\n\n            required:\n                requirements.goals\n\n        },\n\n        {\n            name: \"Active Days\",\n\n            current:\n                progress.activeDays,\n\n            required:\n                requirements.activeDays\n\n        }\n\n    ];\n\n\n", "    const requirementData = Object.entries(requirements||{}).map(([key,required])=>({name:BADGE_PARAMETERS[key]||'Unknown criterion',current:Math.floor(Number(progress[key])||0),required,valid:Object.hasOwn(BADGE_PARAMETERS,key)&&Number.isSafeInteger(required)&&required>0}));\n\n"], ["        console.log(\n            `Missions: ${progress.progress.missions} / ${progress.badge.requirements.missions}`\n        );\n\n        console.log(\n            `Goals: ${progress.progress.goals} / ${progress.badge.requirements.goals}`\n        );\n\n        console.log(\n            `Active Days: ${progress.progress.activeDays} / ${progress.badge.requirements.activeDays}`\n        );\n\n", "        for(const [key,target] of Object.entries(progress.badge.requirements))console.log(`${BADGE_PARAMETERS[key]||key}: ${progress.progress[key]} / ${target}`);\n"], ["                requirement.current >=\n                requirement.required;", "                requirement.valid && requirement.current >=\n                requirement.required;"]];
 for(const [from,to] of pairs){if(!src.includes(from))fail('Badge renderer differs from supported versions. Update the badge module first; no files changed.');src=src.replace(from,to);}
 return "import {extendedMonthMetrics} from '../monthly-report.js';\n"+src;
}
function badgeEntry(source,month){
 const re=new RegExp(`["']${month}["']\\s*:\\s*\\{`,'g');const hits=[...source.matchAll(re)];if(hits.length>1)fail('Duplicate badge month.');if(!hits.length)return null;
 const start=hits[0].index+hits[0][0].length-1;let depth=0,q='',line=false,block=false;
 for(let i=start;i<source.length;i++){const c=source[i],n=source[i+1];if(line){if(c==='\n')line=false;continue;}if(block){if(c==='*'&&n==='/'){block=false;i++;}continue;}if(q){if(c==='\\'){i++;continue;}if(c===q)q='';continue;}if(c==='/'&&n==='/'){line=true;i++;continue;}if(c==='/'&&n==='*'){block=true;i++;continue;}if(c==='"'||c==="'"||c==='`'){q=c;continue;}if(c==='{')depth++;if(c==='}'&&!--depth)return {start,end:i+1,text:source.slice(start,i+1)};}
 fail('Unclosed badge record.');
}
function fieldString(entry,key){const re=new RegExp(`(?:["']${key}["']|\\b${key})\\s*:\\s*(["'])([^"'\\r\\n]+)\\1`);const m=entry.match(re);if(!m)fail('Missing badge '+key);return m[2];}
function editBadgeField(entry,key,value){const re=new RegExp(`((?:["']${key}["']|\\b${key})\\s*:\\s*)(?:"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*')`);return one(entry,re,(_,a)=>a+JSON.stringify(value),'badge '+key);}
function replaceBadgeRequirements(entry,requirements){return one(entry, /((?:["']requirements["']|\brequirements)\s*:\s*)\{[^{}]*\}/,(_,a)=>a+js(requirements),'badge requirements');}

// Keep the displayed benefit, reward ledger and actual grant consistent.
export function upgradeWeeklyReward(src){
 const start=src.indexOf('function processSpecialCardRewards()');
 if(start<0)fail('Could not find special-card reward processing. No files changed.');
 const end=src.indexOf('function getDiscountedCardCost(',start);
 if(end<0)fail('Could not locate the end of reward processing. No files changed.');
 const reward=src.slice(start,end);
 let next=one(reward,/(definition\.type\s*===\s*["']improvement["']\s*\?\s*)(?:2|10)(\s*:\s*1\b)/,(_,a,b)=>a+'10'+b,'weekly reward ledger amount');
 next=one(next,/(if\s*\(definition\.type\s*===\s*["']improvement["']\)\s*pointsGranted\s*\+=\s*)(?:2|10)\b/,(_,a)=>a+'10','weekly IP grant');
 src=(src.slice(0,start)+next+src.slice(end)).replaceAll('+2 Improvement Points every 7 days','+10 Improvement Points every 7 days');
 assertSyntax(src,'marketplace.js');return src;
}

// Upgrade only known anchors in the project's existing marketplace; never replace the full file.
export function upgradeLegacyPowers(src){
 if(src.includes('/* DROP STUDIO REUSABLE LEGACY POWERS */')){
  if(!src.includes('const DROP_LEGACY_POWERS')||!src.includes('getSpecialDefinition(cardId)')||!src.includes('Object.keys(owned).map'))fail('Legacy power integration is incomplete; check marketplace.js.');
  return upgradeWeeklyReward(src);
 }
 const defs = `/* DROP STUDIO REUSABLE LEGACY POWERS */
 const DROP_LEGACY_POWERS = Object.freeze({
 improvement: Object.freeze({type:'improvement',label:'Weekly Improvement',description:'+10 Improvement Points every 7 days',intervalDays:7}),
 discount: Object.freeze({type:'discount',label:'Sunday Discount',description:'20% off Marketplace cards every Sunday',intervalDays:7}),
 shield: Object.freeze({type:'shield',label:'Universal Protection',description:'+1 Shield Point every 14 days',intervalDays:14})
 });
 `;
 src=one(src,/(function getSpecialDefinition\(cardOrId\)\s*\{\s*const id = typeof cardOrId === "string" \? cardOrId : cardOrId\?\.id;)/,(_,a)=>defs+a+`
    const savedPower = window.ownedCards?.[id]?.specialActivation?.powerType;
    if (Object.hasOwn(DROP_LEGACY_POWERS, savedPower)) return DROP_LEGACY_POWERS[savedPower];
    if (!Object.hasOwn(SPECIAL_CARD_DEFINITIONS,id)) {
        const card = cardCatalogue.getById(id);
        if (card?.specialCard === true && Object.hasOwn(DROP_LEGACY_POWERS,card.specialPower)) return DROP_LEGACY_POWERS[card.specialPower];
    }`,'special card definition');
 // Keep the existing newer-power snapshot handling intact.
 src=one(src,/(data\.specialActivation\s*=\s*\{\s*activatedAt,)/,(_,a)=>a+`
        ...(Object.hasOwn(DROP_LEGACY_POWERS,definition.type) ? {powerType:definition.type} : {}),`,'activation snapshot');
 src=one(src,/const activation = owned\.Raje\?\.specialActivation;\s*return Boolean\([\s\S]*?today < activation\.expiresAt\s*\);/,()=>`return Object.entries(owned).some(([id,data]) => {
        const activation = data?.specialActivation;
        return Boolean(data?.mintedAt && getSpecialDefinition(id)?.type === 'discount' &&
            activation?.activatedAt && activation?.expiresAt &&
            today >= activation.activatedAt && today < activation.expiresAt);
    });`,'Sunday discount');
 src=one(src,/Object\.entries\(SPECIAL_CARD_DEFINITIONS\)\.forEach\(\(\[cardId, definition\]\) => \{/,()=>`Object.keys(owned).map(cardId => [cardId, getSpecialDefinition(cardId)]).filter(([,definition]) => definition && Object.hasOwn(DROP_LEGACY_POWERS,definition.type)).forEach(([cardId, definition]) => {`,'recurring reward loop');
 src=src.replaceAll('RAJE POWER ACTIVE ·','SUNDAY DISCOUNT ACTIVE ·');
 return upgradeWeeklyReward(src);
}


const cataloguePath='JS/features/treasures/model.js';
const collections={frame:'FRAMES',banner:'BANNERS',title:'TITLES',portal:'PORTALS',accessory:'ACCESSORIES'};

// Read literal ID/name pairs only. The browser model also contains unlock functions.
export function cosmeticOptions(source){
 const options={};
 for(const [type,key] of Object.entries(collections)){
  const section=source.split(new RegExp('export\\s+const\\s+'+key+'\\s*=\\s*\\['))[1]?.split(/\]\s*;/)[0] || '';
  const rows=[];
  const pair=/\[\s*(['"])([\w.-]+)\1\s*,\s*(['"])((?:\\.|(?!\3)[^\\\r\n])*)\3\s*,/g;
  for(const match of section.replace(/^\s*\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'').matchAll(pair)){
   const id=match[2],title=match[4].replace(/\\(['"\\])/g,'$1');
   rows.push({id,title});
  }
  options[type]=rows;
 }
 return options;
}

export async function plan(root,d){
 const month=str(d.month,'month',7);if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))fail('Choose a valid release month.');
 const [y,m]=month.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate(),start=month+'-01T00:00:00+05:30',end=month+'-'+last+'T23:59:59+05:30';
 const badgeOnly=d.mode==='badge';
 const name=badgeOnly?'Badge update':str(d.name,'event name'),description=badgeOnly?'':str(d.description,'description',1500),number=badgeOnly?null:int(d.season,'season number',1,999),n=String(number).padStart(2,'0'),seasonId=`season-${month}-${n}`,rewardPrefix=`season_${month.replace('-','_')}_${n}`;
 const originals=new Map(),writes=new Map();
 for(const [key,rel] of Object.entries(FILES)){if(badgeOnly&&!['badges','sw'].includes(key))continue;const b=await existing(root,rel);if(!b)fail(`Missing ${rel}. Run the tool from your StandOut project.`);originals.set(rel,b);}
 const read=k=>originals.get(FILES[k]).toString('utf8');
 if(!badgeOnly){const oldSeason=read('season').match(/(?:\bnumber|["']number["'])\s*:\s*(\d+)/),oldStart=read('season').match(/(?:\bstart|["']start["'])\s*:\s*["'](\d{4}-\d{2})/);
 if(!oldSeason||!oldStart||month<=oldStart[1])fail('This tool creates a new monthly release only. Choose a later month. Any season number from 1 to 999 is allowed; existing releases are not overwritten.');}
 const write=async(rel,b,fixed=false)=>{if(writes.has(rel))fail(`Duplicate path ${rel}`);const old=originals.has(rel)?originals.get(rel):await existing(root,rel);originals.set(rel,old);if(old&&!fixed)fail(`Asset already exists: ${rel}. Choose a new release.`);writes.set(rel,Buffer.isBuffer(b)?b:Buffer.from(b));};
 const cosmeticPreview=[];
 const cards=[],musicAssets=[];let badgeSource=upgradeBadgeRenderer(read('badges'));
 // The original image whitelist omitted GIF although the release editor accepted it.
 badgeSource=badgeSource.replaceAll('(?:png|jpe?g|webp)', '(?:png|jpe?g|webp|gif)');
 const reportPath='JS/features/monthly-report.js',reportBytes=await existing(root,reportPath);
 originals.set(reportPath,reportBytes);
 let badgeMetricsPath=null;
 if(!reportBytes||!reportBytes.toString().includes('export function extendedMonthMetrics(')){
  badgeMetricsPath='JS/features/badges/drop-metrics.js';
  for(const f of ['JS/features/focus/model.js','JS/features/legacy/model.js']){const bytes=await existing(root,f);if(!bytes)fail('Missing metrics dependency: '+f);originals.set(f,bytes);}
  badgeSource=badgeSource.replace(/import\s*\{\s*extendedMonthMetrics\s*\}\s*from\s*['"]\.\.\/monthly-report\.js['"]\s*;/,"import {extendedMonthMetrics} from './drop-metrics.js';");
  if(!badgeSource.includes("from './drop-metrics.js'"))fail('Cannot update badge metrics import safely.');
  await write(badgeMetricsPath, "\nimport {readFocus,stats,duration} from '../focus/model.js';\nimport {dateKey,historyRows,record,list} from '../legacy/model.js';\nconst monthRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};\nexport function extendedMonthMetrics(year,month,source={}) {\n const prefix=`${year}-${String(month+1).padStart(2,'0')}`;\n const end=new Date(year,month+1,0).getDate(), from=prefix+'-01', to=prefix+'-'+String(end).padStart(2,'0');\n const rows=historyRows(source.history??window.missionHistory??monthRead('missionHistory',{})).filter(r=>r.key.startsWith(prefix));\n const events=rows.flatMap(r=>r.events.filter(e=>e.status==='completed'));\n const focus=stats(source.focus??readFocus().history,{from,to});\n const dated=(items,field,eligible=()=>true)=>list(items).filter(x=>eligible(x)&&dateKey(x[field]).startsWith(prefix));\n const masteries=source.masteries??monthRead('standout_masteries',[]);\n const treasures=record(source.treasures??monthRead('standout_treasures_v1',{}));\n const season=record(source.season??monthRead('standoutSeasonState',{}));\n const cards=Object.values(record(source.cards??monthRead('ownedCards',{})));\n const weeks=Array.from({length:Math.ceil(end/7)},(_,i)=>({label:`${i*7+1}\u2013${Math.min(end,(i+1)*7)}`,missions:0,focusMinutes:0}));\n // Monthly-only legacy buckets cannot be allocated to a specific week.\n for(const r of rows){if(r.key.length===10){const i=Math.floor((Number(r.key.slice(8))-1)/7);if(weeks[i])weeks[i].missions+=r.completed;}}\n for(const [day,ms] of Object.entries(focus.days)){const i=Math.floor((Number(day.slice(8))-1)/7);if(weeks[i])weeks[i].focusMinutes+=ms/60000;}\n return {missions:rows.reduce((sum,r)=>sum+r.completed,0),missed:rows.reduce((sum,r)=>sum+r.missed,0),\n   dailyChallenges:events.filter(e=>e.type==='daily-challenge'||e.missionId==='daily-challenge').length,\n   hardcoreMissions:events.filter(e=>e.type==='hardcore').length,recurringMissions:events.filter(e=>e.type==='recurring').length,\n   focusMinutes:focus.total/60000,focusSessions:focus.rows.length,longestFocusMinutes:focus.rows.reduce((max,r)=>Math.max(max,r.durationMs/60000),0),focusDays:Object.keys(focus.days).length,focusTotal:focus.total,subjects:focus.subjects,\n   masteries:dated(masteries,'completedAt',m=>m.completed===true).length,\n   masteryMilestones:dated(list(masteries).flatMap(m=>list(m.milestones)),'completedAt',m=>m.completed===true).length,\n   cards:dated(cards,'mintedAt').length,achievements:dated(source.achievements??monthRead('achievements',[]),'unlockedAt',a=>a.unlocked===true).length,\n   badges:dated(source.badges??monthRead('earnedBadges',[]),'earnedAt').length,\n   treasures:Object.values(record(treasures.owned)).filter(date=>dateKey(date).startsWith(prefix)).length,\n   seasonRewards:Object.values(record(season.rewards)).filter(r=>r?.claimed===true&&dateKey(r.claimedAt).startsWith(prefix)).length,\n   weeks,daysInMonth:end};\n}\n",true);
 }
 if(!Array.isArray(d.requirements)||d.requirements.length!==3||new Set(d.requirements.map(x=>x.key)).size!==3)fail('Select exactly three distinct badge criteria.');
 const requirements={};for(const r of d.requirements){if(!PARAMS.includes(r.key))fail('Unknown badge criterion.');requirements[r.key]=int(r.value,r.key);}
 const entry=badgeEntry(badgeSource,month);
 if(badgeOnly&&!entry)fail('No badge exists for this month. Create the monthly release first.');
 if(!badgeOnly&&entry)fail('A badge already exists for this month. Use Edit existing badge.');
 const badgeTitle=str(d.badgeTitle,'badge title');let badgePath;
 if(d.badgeArt){const a=asset(d.badgeArt,'monthly badge');badgePath=`badges/${month}${badgeOnly?'-'+sha(a.b).slice(0,12):''}.${a.ext}`;const old=await existing(root,badgePath);if(old&&old.equals(a.b)){originals.set(badgePath,old);}else await write(badgePath,a.b);}
 else if(entry){badgePath=fieldString(entry.text,'artwork');if(!/^badges\/[A-Za-z0-9_.-]+$/.test(badgePath)||!await existing(root,badgePath))fail('Existing badge artwork missing; select replacement artwork.');}
 else fail('Choose monthly badge artwork.');
 if(entry){let record=editBadgeField(entry.text,'title',badgeTitle);record=editBadgeField(record,'artwork',badgePath);record=replaceBadgeRequirements(record,requirements);badgeSource=badgeSource.slice(0,entry.start)+record+badgeSource.slice(entry.end);}
 else badgeSource=one(badgeSource,/(const\s+MONTHLY_BADGES\s*=\s*\{)/,(_,a)=>a+'\n    '+JSON.stringify(month)+': '+js({id:month,title:badgeTitle,artwork:badgePath,requirements})+',\n','badge catalogue');
 await write(FILES.badges,badgeSource,true);
 const badgeCSS='CSS/badges.css',css=await existing(root,badgeCSS);if(!css)fail('Missing '+badgeCSS);
 originals.set(badgeCSS,css);if(!css.toString().includes('DROP STUDIO DYNAMIC BADGE'))await write(badgeCSS,css.toString()+'\n/* DROP STUDIO DYNAMIC BADGE */\n.monthly-badge-requirement-top{gap:12px;align-items:flex-start}.monthly-badge-requirement-name{min-width:0;overflow-wrap:anywhere}.monthly-badge-requirement-value{flex-shrink:0;white-space:nowrap;font-variant-numeric:tabular-nums}\n',true);
 let source;
 if(!badgeOnly){
 if(!Array.isArray(d.limited)||d.limited.length<1||d.limited.length>12)fail('Add 1–12 limited cards.');
 async function card(c,id,seasonReward=false){const title=str(c.title,'card title'),quote=str(c.quote??'','card quote',500,true),a=asset(c.art,title+' artwork'),image=seasonReward?`assets/cards/${id.replaceAll('_','-')}.${a.ext}`:`Images/${id}.${a.ext}`;await write(image,a.b);const obj={id,title,quote,grade:seasonReward?'S':'w',cost:seasonReward?0:int(c.cost,'card cost',0),image,limited:true,expiresAt:end};if(seasonReward)Object.assign(obj,{season:seasonId,seasonReward:true});const power=c.specialPower??'';if(typeof power!=='string'||power&&!Object.hasOwn(POWERS,power))fail('Unknown Super Power.');if(power){const rel='JS/features/cards/super-powers.js',market='JS/features/cards/marketplace.js';if(!originals.has(market))originals.set(market,await existing(root,market));if(!originals.get(market))fail('Missing marketplace.js.');if(['improvement','discount','shield'].includes(power)){if(!writes.has(market)){const before=originals.get(market).toString(),after=upgradeLegacyPowers(before);if(after!==before)await write(market,after,true);}}else{if(!originals.has(rel))originals.set(rel,await existing(root,rel));if(!originals.get(rel)||!originals.get(market).toString().includes('superDefinition')||!originals.get(rel).toString().includes(power))fail('Install the Four Super Powers patch before assigning newer powers.');}Object.assign(obj,{specialCard:true,specialPower:power});}cards.push(obj);return obj;}
 for(let i=0;i<d.limited.length;i++)await card(d.limited[i],month.replace('-','_')+'_limited_'+String(i+1).padStart(2,'0'));
 const xp=int(d.xp,'XP per level',1,100000);
 if(!Array.isArray(d.rewards)||d.rewards.length>21)fail('Invalid reward list');
 const rewards={},songs=[];
 let options;
 const used=new Set();
 for(const r of d.rewards){const level=r.completion===true?21:int(r.level,'Reward level',1,20);if(Object.hasOwn(rewards,level))fail('Duplicate reward level '+level);
 if(r.type==='ip'){const amount=int(r.amount,'IP reward',1);rewards[level]={type:'improvement-points',amount,title:`${amount} Improvement Points`};}
 else if(r.type==='card'){const c=await card(r.card,`${rewardPrefix}_reward_${level}`,true);rewards[level]={type:'card',id:c.id,title:c.title};}
 else if(r.type==='music'){const title=str(r.title,'Song title'),a=asset(r.audio,'reward song',['mp3']),id=`${rewardPrefix}_music_${level}`,song={id,title,file:`Music/${id}.mp3`};songs.push(song);await write(song.file,a.b);musicAssets.push('/'+song.file);rewards[level]={type:'music',id,title};}
 else if(Object.hasOwn(collections,r.type)){
   if(!options){
    const bytes=await existing(root,cataloguePath);
    if(!bytes)fail('Missing '+cataloguePath);
    originals.set(cataloguePath,bytes);
    options=cosmeticOptions(bytes.toString('utf8'));
   }
   const id=str(r.id??r.item,'item ID');
   const matches=options[r.type].filter(x=>x.id===id);
   if(matches.length!==1)fail('Unknown or duplicate '+r.type+' ID: '+id+'. Refresh Drop Studio.');
   const key=r.type+':'+id;
   if(used.has(key))fail('This item already has a reward slot: '+key);
   used.add(key);
   const title=matches[0].title;
   rewards[level]={type:r.type,id,title};
   cosmeticPreview.push({level,...rewards[level]});
 }
 else fail('Invalid reward type');}
 if(songs.length){const registry='JS/features/music-disc/season-songs.js',bytes=await existing(root,registry);if(!bytes)fail('Install Season Music patch first.');let src=bytes.toString('utf8');for(const song of songs)if(src.includes(JSON.stringify(song.id)))fail('Duplicate song ID');src=one(src,/(export\s+const\s+SEASON_SONGS\s*=\s*\[)([\s\S]*?)(\]\s*;)/,(_,a,body,b)=>a+body.trimEnd()+(body.trim()&&!body.trimEnd().endsWith(',')?',':'')+'\n'+songs.map(js).join(',\n')+',\n'+b,'song registry');await write(registry,src,true);}
 for(const [field,rel,allowed] of [['banner','assets/drop-banner.jpeg',['jpg']],['welcome','welcome.mp4',['mp4']],['goalVideo','AchievedGoal.mp4',['mp4']]]){if(d[field])await write(rel,asset(d[field],field,allowed).b,true);else if(!await existing(root,rel))fail(`Choose ${field}; existing ${rel} is missing.`);}
 source=read('cards');for(const c of cards)if(new RegExp(`(?:\\bid|["']id["'])\\s*:\\s*["']${c.id}["']`).test(source))fail(`Card ID already exists: ${c.id}`);
 // Append records, preserving the ordering of all previous entries.
 source=one(source,/(const\s+builtInCardCatalog\s*=\s*\[)([\s\S]*?)(^\s*\];)/m,(_,open,body,close)=>open+body.trimEnd()+(body.trimEnd().endsWith(',')?'':',')+'\n    // Drop Studio '+month+'\n    '+cards.map(c=>js(c)).join(',\n    ')+',\n'+close,'card catalogue');await write(FILES.cards,source,true);
 const season={id:seasonId,number,name:str(d.seasonName?.trim()||name,'season name'),start,end,maxLevel:20,xpPerLevel:xp,rewards};
 source=one(read('season'),/(export\s+const\s+SEASON\s*=\s*)\{[\s\S]*?^\s*\};/m,(_,a)=>a+js(season)+';','season configuration');await write(FILES.season,source,true);
 source=one(read('drop'),/(const\s+DROP_DATA\s*=\s*)\{[\s\S]*?^\s*\};/m,(_,a)=>a+js({name,description})+';','drop configuration');await write(FILES.drop,source,true);
 source=one(read('html'),/(<span\b[^>]*class=["'][^"']*\bseason-eyebrow\b[^"']*["'][^>]*>)[\s\S]*?(<\/span>)/,(_,a,b)=>a+'SEASON '+n+b,'season number heading');
 source=one(source,/(<h3\b[^>]*\bdata-season-name\b[^>]*>)[\s\S]*?(<\/h3>)/,(_,a,b)=>a+html(season.name)+b,'season name heading');await write(FILES.html,source,true);
 }
 source=addToArray(read('sw'),'BACKGROUND_ASSETS',[...cards.map(c=>'/'+c.image),'/'+badgePath,...(badgeOnly?[]:['/assets/drop-banner.jpeg','/AchievedGoal.mp4'])]);if(!badgeOnly){source=addToArray(source,'WELCOME_ASSETS',['/welcome.mp4']);if(musicAssets.length)source=addToArray(source,'APP_SHELL',musicAssets);}if(badgeMetricsPath)source=addToArray(source,'APP_SHELL',['/'+badgeMetricsPath]);
 const suffix=month+'-'+Date.now().toString(36);for(const [key,prefix] of [['CACHE_NAME','standout-drop-'],['BACKGROUND_CACHE','standout-background-drop-'],['WELCOME_CACHE','standout-welcome-drop-']])source=one(source,new RegExp(`(const\\s+${key}\\s*=\\s*)["'][^"']+["']`),(_,a)=>a+JSON.stringify(prefix+suffix),key);await write(FILES.sw,source,true);
 for(const [rel,b] of writes)if(rel.endsWith('.js'))assertSyntax(b.toString(),rel);
 const fingerprint=sha(JSON.stringify(d)+JSON.stringify([...originals].map(([k,v])=>[k,v?sha(v):null])));
 return {writes,originals,fingerprint,summary:{cosmeticPreview,name,month,season:number,dates:[start,end],files:[...writes].map(([file,b])=>({file,bytes:b.length,action:originals.get(file)?'Update':'Add'})),cards:cards.map(c=>({id:c.id,title:c.title,specialPower:c.specialPower?POWERS[c.specialPower]:null})),badgeTitle,badgePath,completionMusic:null,mode:badgeOnly?'badge':'release',requirements}};
}
export async function apply(root,p){
 // Fail closed if any input changed since validation; retain backups outside the repository.
 for(const [rel,old] of p.originals){const now=await existing(root,rel);if((old===null)!==(now===null)||old&&(!now||!old.equals(now)))fail(`File changed since preview: ${rel}`);}
 const backup=path.join(path.dirname(root),'.standout-drop-backups',`${p.summary.month}-${Date.now()}-${randomBytes(3).toString('hex')}`);
 await fs.mkdir(backup,{recursive:true});for(const [rel,b] of p.originals)if(b!==null){const dest=path.join(backup,rel);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,b);}
 await fs.writeFile(path.join(backup,'manifest.json'),JSON.stringify({project:root,added:[...p.writes.keys()].filter(k=>p.originals.get(k)===null),updated:[...p.writes.keys()].filter(k=>p.originals.get(k)!==null)},null,2));
 const changed=[];try{for(const [rel,b] of p.writes){const dest=path.join(root,rel);await fs.mkdir(path.dirname(dest),{recursive:true});const tmp=dest+'.drop-'+randomBytes(4).toString('hex')+'.tmp';try{await fs.writeFile(tmp,b,{flag:'wx'});await fs.rename(tmp,dest);changed.push(rel);}finally{await fs.rm(tmp,{force:true});}}}catch(e){for(const rel of changed.reverse()){const b=p.originals.get(rel),dest=path.join(root,rel);if(b===null)await fs.rm(dest,{force:true});else await fs.writeFile(dest,b);}throw e;}
 return {backup,files:p.summary.files};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=4177,origin=`http://127.0.0.1:${port}`,token=randomBytes(24).toString('hex');let busy=false;
 const page=await fs.readFile(path.join(ROOT,'scripts/drop-studio.html'),'utf8');
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const json=(status,v)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v));};
  if(req.headers.host!==`127.0.0.1:${port}`)return json(403,{error:'Use the local address shown in the terminal.'});
  if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});const options=cosmeticOptions((await existing(ROOT,cataloguePath))?.toString('utf8')||'');
   return res.end(page.replace('__DROP_TOKEN__',token).replace('/*CATALOGUE*/{}',()=>JSON.stringify(options).replaceAll('<','\\u003c')));}
  if(req.method!=='POST'||!['/preview','/apply'].includes(req.url)||req.headers.origin!==origin||req.headers['x-drop-token']!==token)return json(403,{error:'Invalid local request.'});
  if(busy)return json(409,{error:'Another operation is running.'});busy=true;
  try{const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>260*1024*1024)fail('Total upload exceeds the local limit.');chunks.push(chunk);}const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));const p=await plan(ROOT,body.data);if(req.url==='/preview')json(200,{...p.summary,fingerprint:p.fingerprint});else{if(body.fingerprint!==p.fingerprint)fail('Inputs or files changed. Preview again before applying.');json(200,await apply(ROOT,p));}}catch(e){json(400,{error:String(e.message||e)});}finally{busy=false;}
 });server.listen(port,'127.0.0.1',()=>console.log(`StandOut Drop Studio — open ${origin}\nProject: ${ROOT}\nPress Ctrl+C when finished.`));
}
