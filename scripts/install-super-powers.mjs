import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(), changes=new Map(), marker='/* STANDOUT SUPER POWERS */';
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function swap(s,a,b){if(!s.includes(a))throw Error('Missing anchor: '+a.slice(0,100));return s.replace(a,b);}
function rx(s,a,b){if(!a.test(s))throw Error('Missing pattern: '+a);return s.replace(a,b);}
function edit(f,fn){const before=read(f);if(before.includes(marker))return;const after=fn(before);changes.set(f,{before,after:marker+'\n'+after});}
try{
 read('JS/features/cards/super-powers.js');
 edit('JS/features/cards/marketplace.js',s=>{
  s='import {superDefinition} from "./super-powers.js";\n'+s;
  s=swap(s,'return SPECIAL_CARD_DEFINITIONS[id] || null;','return (Object.hasOwn(SPECIAL_CARD_DEFINITIONS,id) ? SPECIAL_CARD_DEFINITIONS[id] : null) || superDefinition(cardCatalogue.getById(id));');
  // New cards retain their activated power even if catalogue metadata changes.
  s=swap(s,'import {superDefinition}', 'import {superDefinition, SUPER_POWERS}');
  s=swap(s,'return (Object.hasOwn(SPECIAL_CARD_DEFINITIONS,id)', 'const activation = window.ownedCards?.[id]?.specialActivation;\n    if (Object.hasOwn(SUPER_POWERS,activation?.powerType)) return SUPER_POWERS[activation.powerType];\n    return (Object.hasOwn(SPECIAL_CARD_DEFINITIONS,id)');
  s=swap(s,'        activatedAt,\n        expiresAt:', '        activatedAt,\n        ...(Object.hasOwn(SUPER_POWERS,definition.type) ? {powerType:definition.type} : {}),\n        expiresAt:');
  return s;
 });
 function priceImport(s){
   if(/import\s*\{\s*treasureCost\s*\}\s*from\s*["']\.\.\/niyati\/model\.js["']\s*;/.test(s)){
    return s.replace(/import\s*\{\s*treasureCost\s*\}\s*from\s*["']\.\.\/niyati\/model\.js["']\s*;/,'import {treasureCost as niyatiTreasureCost} from "../niyati/model.js";\nimport {superTreasureCost} from "../cards/super-powers.js";\nconst treasureCost = (kind,base) => superTreasureCost(kind,base,niyatiTreasureCost(kind,base));');
   }
   return 'import {superTreasureCost as treasureCost} from "../cards/super-powers.js";\n'+s;
 }
 edit('JS/features/treasures/model.js',s=>{
  const integrated=s.includes('transact(treasureCost(kind,cost),p=>{const key=kind+\':\'+id;');
  if(!integrated)s=swap(s,"return transact(cost,p=>{const key=kind+':'+id;","return transact(treasureCost(kind,cost),p=>{const key=kind+':'+id;");
  return priceImport(s);
 });
 edit('JS/features/treasures/shapes.js',s=>{
  s=swap(s,'const price=ownsShape(id)?0:SHAPE_PRICE;','const price=ownsShape(id)?0:superTreasureCost("shape",SHAPE_PRICE);');
  return 'import {superTreasureCost} from "../cards/super-powers.js";\n'+s;
 });
 edit('JS/features/treasures/ui.js',s=>{
  if(!s.includes('const shown=treasureCost(kind,cost)'))s=rx(s,/function buy\(kind,id,name,cost\)\{[^\n]*\}/,'function buy(kind,id,name,cost){const shown=treasureCost(kind,cost);const b=btn(`${shown} IP`,()=>{const quoted=treasureCost(kind,cost);confirmBuy(name,quoted,()=>treasureCost(kind,cost)!==quoted?"Price changed. Please confirm again.":own(kind,id,cost),b.closest(".tr-item,.tr-preview-panel"));},"tr-button tr-primary");return b;}');
  if(!s.includes('price?`${treasureCost(kind,price)} IP`'))s=swap(s,'price?`${price} IP`','price?`${treasureCost(kind,price)} IP`');
  s=swap(s,'`Buy & equip · ${SHAPE_PRICE} IP`','`Buy & equip · ${treasureCost("shape",SHAPE_PRICE)} IP`');
  s=swap(s,'else confirmBuy(SHAPES[id][0],SHAPE_PRICE,()=>changeShape(id),preview);','else {const quoted=treasureCost("shape",SHAPE_PRICE);confirmBuy(SHAPES[id][0],quoted,()=>treasureCost("shape",SHAPE_PRICE)!==quoted?"Price changed. Please confirm again.":changeShape(id),preview);}');
  s=swap(s,"has?'Owned':'50 IP'",'has?\'Owned\':`${treasureCost("shape",SHAPE_PRICE)} IP`');
  // Refresh the quoted display after crossing a day boundary or returning to the app.
  s=swap(s,"render();dialog.addEventListener('click'", "render();let priceSignature=JSON.stringify([kind,treasureCost(kind,100)]);const priceTimer=setInterval(()=>{const next=JSON.stringify([kind,treasureCost(kind,100)]);if(next!==priceSignature){priceSignature=next;render();}},15000);dialog.addEventListener('close',()=>clearInterval(priceTimer),{once:true});dialog.addEventListener('click'");
  return priceImport(s);
 });
 edit('JS/features/kitsune.js',s=>{
  s='import {hasSuperPower} from "./cards/super-powers.js";\n'+s;
  s=swap(s,"'stories','birthday'].includes(p?.costume)","'stories','birthday','eternal'].includes(p?.costume)");
  s=swap(s,'function costume(){return p.costume', 'function costume(){if(p.costume===\'eternal\')return hasSuperPower(\'eternal-companion\')?\'eternal\':\'none\';return p.costume');
  s=swap(s,'</g></g><g class="ks-prop"',`</g><g class="ks-costume ks-eternal" style="pointer-events:none"><path d="M102 146 Q132 157 162 146 L173 176 Q132 207 91 176Z" fill="#242e59" stroke="#a9d9fa" stroke-width="2"/><path d="M102 147 Q132 164 162 147M132 165L138 176 132 187 126 176Z" fill="none" stroke="#e8c777" stroke-width="2"/><path d="M98 77L101 58 118 68 132 43 146 68 163 58 166 77Z" fill="#252e59" stroke="#e8c777" stroke-width="2"/><path d="M132 50L138 65 132 73 126 65Z" fill="#97ddff"/><circle cx="132" cy="176" r="3" fill="#b4e7ff"/></g></g><g class="ks-prop"`);
  s=swap(s,'style.textContent=`','style.textContent=`\n.ks-fox .ks-eternal{display:none;}\n[data-costume="eternal"] .ks-fox .ks-eternal{display:inline!important;}\n');
  s=swap(s,"['birthday','Birthday']]){const opt=", "['birthday','Birthday'],...(hasSuperPower('eternal-companion')?[['eternal','Eternal Companion']]:[])]){const opt=");
  s=swap(s,'select.value=p.costume;select.onchange=()=>{p.costume=select.value;save();};','select.value=p.costume===\'eternal\'&&!hasSuperPower(\'eternal-companion\')?\'none\':p.costume;select.onchange=()=>{if(select.value===\'eternal\'&&!hasSuperPower(\'eternal-companion\')){select.value=\'none\';return;}p.costume=select.value;save();};');
  s=swap(s,'function tick(){if(document.hidden)return;',"function tick(){if(document.hidden)return;if(root.dataset.costume!==costume()){root.dataset.costume=costume();dialog.dataset.costume=costume();if(dialog.open)open(profileTab);}");
  return s;
 });
 edit('service-worker.js',s=>{
  if(!s.includes('/JS/features/cards/super-powers.js'))s=rx(s,/const APP_SHELL\s*=\s*\[/,'const APP_SHELL = [\n  "/JS/features/cards/super-powers.js",');
  return rx(s,/const CACHE_NAME\s*=\s*(["'])(.*?)\1\s*;/,(_m,_q,v)=>`const CACHE_NAME = ${JSON.stringify(v+'-super-powers.1')};`);
 });
 if(!changes.size){console.log('Super powers already installed.');process.exit(0);}
 const backup=path.join(root,'.super-powers-backup-'+Date.now());
 for(const [f,{before}] of changes){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,before);}
 try{for(const [f,{after}] of changes)fs.writeFileSync(path.join(root,f),after);}catch(e){for(const [f,{before}] of changes)fs.writeFileSync(path.join(root,f),before);throw e;}
 console.log('Installed: '+[...changes.keys()].join(', ')+'\nBackup: '+backup);
}catch(e){console.error('Installation stopped: '+e.message+'\nNo edits applied before source validation.');process.exitCode=1;}
