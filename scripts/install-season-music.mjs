import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const edits=new Map();
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');
function once(s,old,next,label){if(s.includes(next))return s;if(s.split(old).length!==2)throw Error(`Cannot find unique ${label}. No changes written; keep your current files and request a merge.`);return s.replace(old,next);}
const music='JS/features/welcome-music.js',season='JS/season.js',progress='JS/features/season/season-progression.js',ui='JS/features/season/season-ui.js',state='JS/features/season/season-state.js',registry='JS/features/music-disc/season-songs.js',priority='JS/features/music-disc/audio-priority.js',reward='JS/features/season/season-music-reward.js',css='CSS/season-music.css';
for(const f of [priority,reward,css,music,season,progress,ui,state,'index.html','service-worker.js'])if(!fs.existsSync(path.join(root,f)))throw Error('Missing '+f+'; install the latest music-disc patch first.');
if(!fs.existsSync(path.join(root,registry)))edits.set(registry,read('scripts/season-songs.template.txt'));
let m=read(music);
if(!m.includes('import { SEASON_SONGS }'))m=`import { SEASON_SONGS } from './music-disc/season-songs.js';\nimport { createMediaPriority } from './music-disc/audio-priority.js';\n`+m;
// Existing manually configured songs remain intact.
if(!m.includes('function allRewardSongs()')){
 m=once(m,'function earnedSongs(){const ids=owned();return REWARD_SONGS.filter(s=>ids.includes(s.id));}',`function allRewardSongs(){return [...REWARD_SONGS,...SEASON_SONGS].filter((s,i,a)=>a.findIndex(x=>x.id===s.id)===i);}\nexport function hasRewardSong(id){return owned().includes(id);}\nfunction earnedSongs(){const ids=owned();return allRewardSongs().filter(s=>ids.includes(s.id));}`,'song library');
 m=once(m,'if(!REWARD_SONGS.some(s=>s.id===id))return false;','if(!allRewardSongs().some(s=>s.id===id))return false;','song validation');
}
if(!m.includes('let priority=null;')){
 m=once(m,"const audio=new Audio();audio.preload='auto';audio.loop=true;audio.volume=.35;", "const audio=new Audio();audio.preload='auto';audio.loop=true;audio.volume=.35;\n  let priority=null;const blocked=()=>!!priority?.isBlocked();",'disc audio');
 m=once(m,'&&!unavailable&&!inFocus();','&&!unavailable&&!inFocus()&&!blocked();','disc playing indicator');
 m=once(m,"const label=unavailable?'Music unavailable; hold to open library':playing?'Pause music; hold for library':'Play music; hold for library';","const label=unavailable?'Music unavailable; hold to open library':blocked()&&wantsMusic?'Music paused for other audio; tap to cancel resume':playing?'Pause music; hold for library':'Play music; hold for library';",'disc label');
 m=once(m,"now.textContent=unavailable?'Unavailable':playing?'Playing':'Paused';","now.textContent=unavailable?'Unavailable':playing?'Playing':blocked()&&wantsMusic?'Waiting for other audio':'Paused';",'library status');
 m=once(m,"function play(){if(!entered||!visible||!wantsMusic||inFocus())return;audio.muted=false;try{Promise.resolve(audio.play()).then(()=>{if(!visible||!wantsMusic||inFocus())audio.pause();update();}).catch(update);}catch{update();}}", "function play(){if(!entered||!visible||!wantsMusic||inFocus()||blocked()||unavailable)return;audio.muted=false;try{Promise.resolve(audio.play()).then(()=>{if(!visible||!wantsMusic||inFocus()||blocked())audio.pause();update();}).catch(update);}catch{update();}}",'disc play guard');
 m=once(m,"function syncFocus(){if(inFocus()){audio.pause();if(dialog.open)dialog.close();}else if(entered&&visible&&wantsMusic&&!unavailable&&audio.paused)play();update();}","function syncFocus(){if(inFocus()){audio.pause();if(dialog.open)dialog.close();}else if(blocked()){audio.pause();}else if(entered&&visible&&wantsMusic&&!unavailable&&audio.paused)play();update();}\n  priority=createMediaPriority(audio,{onInterrupt:()=>{audio.pause();update();},onClear:syncFocus});",'focus and priority coordination');
 m=once(m,"if(!entered||!visible||!wantsMusic||inFocus()){audio.pause();", "if(!entered||!visible||!wantsMusic||inFocus()||blocked()){audio.pause();",'welcome playback guard');
 m=once(m,"else if(!audio.paused){wantsMusic=false;audio.pause();}else{wantsMusic=true;play();}update();", "else if(!audio.paused||(blocked()&&wantsMusic)){wantsMusic=false;audio.pause();}else{wantsMusic=true;play();}update();",'manual pause while interrupted');
}
edits.set(music,m);
let p=read(progress);
if(!p.includes('const cap = season.maxLevel * season.xpPerLevel;')){
 p=once(p,'const nextXP = Math.max(0, Math.floor(state.xp + xp));','const cap = season.maxLevel * season.xpPerLevel;\n    const nextXP = Math.min(cap, Math.max(0, Math.floor((Number(state.xp) || 0) + xp)));','XP cap');
 p=once(p,`    if (level >= season.maxLevel) {\n        return {\n            level,\n            xp: state.xp,\n            currentXP: season.xpPerLevel,\n            requiredXP: season.xpPerLevel,\n            percentage: 100\n        };\n    }`,`    if (level >= season.maxLevel) {\n        const currentXP = Math.min(season.xpPerLevel, Math.max(0, state.xp - (season.maxLevel - 1) * season.xpPerLevel));\n        return { level, xp: state.xp, currentXP, requiredXP: season.xpPerLevel, percentage: 100 * currentXP / season.xpPerLevel };\n    }`,'final-level progress');
}
edits.set(progress,p);
let st=read(state);
if(!st.includes('xp: Math.min(season.maxLevel * season.xpPerLevel'))st=once(st,'            ...parsed,','            ...parsed,\n            xp: Math.min(season.maxLevel * season.xpPerLevel, Math.max(0, Math.floor(Number(parsed.xp) || 0))),','saved XP normalization');
edits.set(state,st);
let u=read(ui);
if(!u.includes('progress.currentXP >= progress.requiredXP')){
 u=once(u,'progress.level >= season.maxLevel\n            ? "MAX LEVEL"','progress.level >= season.maxLevel && progress.currentXP >= progress.requiredXP\n            ? "MAX LEVEL"','completion progress label');
 u=once(u,'if (state.completed) {','if (state.completed || (started && Number(state.xp) >= season.maxLevel * season.xpPerLevel)) {','completion status');
}
edits.set(ui,u);
let s=read(season);
if(!s.includes('import { renderCompletionMusic,')){
 s=`import { renderCompletionMusic, claimCompletionMusic } from './features/season/season-music-reward.js';\n`+s;
 s=once(s,'if (state.completed) {','if (state.completed || getTimeRemaining().expired || state.xp >= SEASON.maxLevel * SEASON.xpPerLevel) {','XP after expiry or cap');
 s=once(s,`            started\n        });\n    }`,`            started\n        });\n        renderCompletionMusic({season:SEASON,state,started,onClaim:()=>{\n            const fresh=loadState();\n            if(claimCompletionMusic({season:SEASON,state:fresh,started:hasSeasonStarted(),save:saveState})){\n                renderSeason();\n                window.showSmartNotification?.('Reward Claimed',SEASON.completionMusic.title);\n            }\n        }});\n    }`,'completion reward rendering');
}
edits.set(season,s);
let html=read('index.html'),sw=read('service-worker.js');
if(!html.includes(css)){if(!/<\/head\s*>/i.test(html))throw Error('Missing HTML head');html=html.replace(/<\/head\s*>/i,`    <link rel="stylesheet" href="${css}">\n</head>`);}
const appShell=/\bconst\s+APP_SHELL\s*=\s*\[/,cacheName=/\bconst\s+CACHE_NAME\s*=\s*(["'])(.*?)\1\s*;/;
if(!appShell.test(sw)||!cacheName.test(sw))throw Error('Unsupported service-worker format. No changes written.');
const newAssets=[music,registry,priority,reward,css].filter(f=>!sw.includes(`"/${f}"`)&&!sw.includes(`'/${f}'`));
if(newAssets.length)sw=sw.replace(appShell,a=>a+'\n'+newAssets.map(f=>`  "/${f}",`).join('\n'));
sw=sw.replace(cacheName,(_,q,name)=>`const CACHE_NAME = ${q}${name.replace(/-season-music-\d+$/,'')}-season-music-${Date.now()}${q};`);
edits.set('index.html',html);edits.set('service-worker.js',sw);
for(const [rel,code] of edits){if(rel.endsWith('.js')){const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});if(check.status!==0)throw Error(rel+': '+check.stderr);}}
const backup=path.join(path.dirname(root),`.standout-season-music-backup-${Date.now()}`);
for(const [rel,code] of edits){const full=path.join(root,rel);if(fs.existsSync(full)&&read(rel)===code)continue;if(fs.existsSync(full)){const dest=path.join(backup,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(full,dest);}fs.mkdirSync(path.dirname(full),{recursive:true});fs.writeFileSync(full,code);}
console.log('Season music reward and audio priority installed. Backup: '+backup+'\nOpen Drop Studio to configure a future season. Existing songs and current season settings are preserved.');
