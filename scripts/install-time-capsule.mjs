import fs from 'node:fs';
import path from 'node:path';
const paths={profile:'JS/features/legacy/ui.js',backup:'JS/features/data/backup.js',restore:'JS/features/data/restore.js',reset:'JS/features/data/reset.js',worker:'service-worker.js'};
const modules=['JS/features/time-capsule/model.js','JS/features/time-capsule/ui.js','JS/features/time-capsule/time-capsule.css'];
function once(source,needle,replacement,label){const a=source.indexOf(needle);if(a<0||source.indexOf(needle,a+needle.length)>=0)throw Error('Could not safely locate '+label);return source.slice(0,a)+replacement+source.slice(a+needle.length);}
try{
 for(const p of modules)if(!fs.existsSync(p))throw Error('Missing '+p+'. Extract the entire patch first.');
 const original=Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,fs.readFileSync(p,'utf8')]));const next={...original};
 if(!next.profile.includes('so-capsule-entry')){
 const line=next.profile.split(/\r?\n/).filter(l=>l.includes('so-trophy-entry')&&l.includes('content.append('));if(line.length!==1)throw Error('Could not locate the Trophy Room entry in your profile.');
 next.profile=once(next.profile,line[0],line[0]+`\n content.append(button('⌛  Time Capsule',()=>import('../time-capsule/ui.js').then(m=>m.openTimeCapsule()).catch(e=>{console.error(e);window.customAlert?.('Could not open Time Capsule.');}),'so-legacy-btn so-full-width so-capsule-entry'));`,'profile entry');}
 if(!next.backup.includes('time-capsule/model.js')){
 next.backup=`import { exportCapsules } from '../time-capsule/model.js';\n`+next.backup;
 next.backup=once(next.backup,'localStorage: collectLocalStorage(),','localStorage: collectLocalStorage(),\n        timeCapsules: await exportCapsules(),','backup payload');}
 if(!next.restore.includes('time-capsule/model.js')){
 next.restore=`import { exportCapsules, decodeCapsules, replaceCapsules } from '../time-capsule/model.js';\n`+next.restore;
 next.restore=once(next.restore,'const storagePayload = buildStoragePayload(backup);','const storagePayload = buildStoragePayload(backup);\n        const capsulePayload = backup.timeCapsules === undefined ? null : decodeCapsules(backup.timeCapsules);','restore validation');
 next.restore=once(next.restore,'const previousStorage = captureLocalStorage();','const previousStorage = captureLocalStorage();\n        const previousCapsules = capsulePayload === null ? null : decodeCapsules(await exportCapsules());','restore rollback snapshot');
 next.restore=once(next.restore,'await replaceLocalStorage(storagePayload);','await replaceLocalStorage(storagePayload);\n            if (capsulePayload !== null) await replaceCapsules(capsulePayload);','restore capsule write');
 next.restore=once(next.restore,'await replaceLocalStorage(previousStorage);','await replaceLocalStorage(previousStorage);\n                if (previousCapsules !== null) await replaceCapsules(previousCapsules);','restore rollback');}
 if(!next.reset.includes('time-capsule/model.js')){next.reset=`import { clearCapsules } from '../time-capsule/model.js';\n`+next.reset;next.reset=once(next.reset,'localStorage.clear();','await clearCapsules();\n        localStorage.clear();','factory reset');}
 const missing=modules.filter(p=>!next.worker.includes(`"/${p}"`)&&!next.worker.includes(`'/${p}'`));if(missing.length)next.worker=once(next.worker,'const APP_SHELL = [','const APP_SHELL = [\n'+missing.map(p=>`  "/${p}",`).join('\n'),'offline shell');
 if(Object.keys(next).some(k=>next[k]!==original[k])){const re=/\bconst\s+CACHE_NAME\s*=\s*(["'])(.*?)\1/;if(!re.test(next.worker))throw Error('Could not find CACHE_NAME.');next.worker=next.worker.replace(re,(_,q,v)=>`const CACHE_NAME = ${q}${v}-capsule-${Date.now()}${q}`);}
 const changed=Object.keys(next).filter(k=>next[k]!==original[k]);if(!changed.length){console.log('Time Capsule already installed.');process.exit(0);}
 const backupDir=path.join('.standout-patch-backups','time-capsule-'+Date.now());for(const k of changed){const p=path.join(backupDir,paths[k]);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,original[k]);}const written=[];try{for(const k of changed){fs.writeFileSync(paths[k],next[k]);written.push(k);}}catch(e){for(const k of written)fs.writeFileSync(paths[k],original[k]);throw e;}
 console.log('Time Capsule installed. Existing modules preserved. Backup: '+backupDir+'\nRedeploy your project.');
}catch(e){console.error('Installation stopped: '+e.message);process.exitCode=1;}
