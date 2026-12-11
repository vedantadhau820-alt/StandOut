import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {upgradeWeeklyReward} from './drop-studio.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,'JS/features/cards/marketplace.js');
try {
 const before=await fs.readFile(file,'utf8');
 const after=upgradeWeeklyReward(before);
 if(before===after){console.log('Weekly Improvement is already 10 IP every seven days.');}
 else {
  const backup=path.join(path.dirname(root),`.standout-marketplace-${Date.now()}.js.bak`);
  await fs.writeFile(backup,before,{flag:'wx'});
  if(await fs.readFile(file,'utf8')!==before)throw Error('Marketplace changed during update. Try again.');
  const tmp=file+'.weekly10.tmp';
  try {await fs.writeFile(tmp,after,{flag:'wx'});await fs.rename(tmp,file);} finally {await fs.rm(tmp,{force:true});}
  console.log('Weekly Improvement updated to 10 IP per seven days. Backup: '+backup);
 }
 console.log('Update CACHE_NAME in service-worker.js before deploying.');
} catch(e){console.error(e.message);process.exitCode=1;}
