import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(), changes=new Map();
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function edit(f,fn){const before=read(f);if(before.includes('/* NIYATI INTEGRATION */'))return;const after=fn(before);if(after===before)throw Error('No change: '+f);changes.set(f,{before,after});}
function replace(s,a,b){if(!s.includes(a))throw Error('Expected source anchor missing: '+a.slice(0,110));return s.replace(a,b);}
function rex(s,a,b){if(!a.test(s))throw Error('Expected source pattern missing: '+a);return s.replace(a,b);}
const imports=(s,line)=>'/* NIYATI INTEGRATION */\n'+line+'\n'+s;
try{
 for(const f of ['JS/features/niyati/model.js','JS/features/niyati/ui.js','JS/features/niyati/niyati.css'])read(f);
 edit('JS/features/missions/completion.js',s=>{
 s=replace(s,'import { canEarnMissionImprovementPoint } from "./progression.js";','import { DAILY_IMPROVEMENT_LIMIT } from "./progression.js";');
 s=rex(s,/const canEarnImprovementPoint = canEarnMissionImprovementPoint\(\{\s*dailyCount: window.dailyImprovementCount\s*\}\);/,'const earnedIP = missionReward(window.dailyImprovementCount, DAILY_IMPROVEMENT_LIMIT);\n    const canEarnImprovementPoint = earnedIP > 0;');
 s=replace(s,'window.completedMissions++;','window.completedMissions += earnedIP;');
 s=replace(s,'window.dailyImprovementCount++;','window.dailyImprovementCount += earnedIP;');
 s=replace(s,'canEarnImprovementPoint ? 1 : 0','earnedIP');
 s=rex(s,/window\.showPopup\?\.\(\s*canEarnImprovementPoint[\s\S]*?\n    \);/, 'window.showPopup?.(earnedIP ? `Mission completed! +${earnedIP} Improvement Point${earnedIP===1?"":"s"}.` : "Mission completed! Daily IP limit reached." );');
 return imports(s,'import { missionReward } from "../niyati/model.js";');});
 edit('JS/features/cards/marketplace.js',s=>{
 s=replace(s,'return isSpecialDiscountActive() ? Math.round(cost * 0.8) : cost;','return Math.round(cost * (1 - Math.max(isSpecialDiscountActive() ? 0.2 : 0, marketplaceRate())));');
 s=rex(s,/buyButton\.textContent = isSpecialDiscountActive\(\)\s*\? `\$\{discountedCost\} pts · 20% OFF`\s*:\s*`\$\{cost\} pts`;/,'buyButton.textContent = discountedCost < cost ? `${discountedCost} pts · ${isSpecialDiscountActive() ? 20 : 10}% OFF` : `${cost} pts`;');
 s=replace(s,' (20% Sunday discount)',' (discount applied)');
 s=replace(s,'const finalPurchaseCost = getDiscountedCardCost(card);','const finalPurchaseCost = getDiscountedCardCost(card);\n            if (finalPurchaseCost !== purchaseCost) { window.customAlert("Price changed. Please confirm the new price."); renderMarketplace(window.currentMarketplaceFilter); return; }');
 return imports(s,'import { marketplaceRate } from "../niyati/model.js";');});
 edit('JS/features/treasures/model.js',s=>{
 s=replace(s,"return transact(cost,p=>{const key=kind+':'+id;", "return transact(treasureCost(kind,cost),p=>{const key=kind+':'+id;");
 return imports(s,'import { treasureCost } from "../niyati/model.js";');});
 edit('JS/features/treasures/ui.js',s=>{
 s=replace(s,"function buy(kind,id,name,cost){const b=btn(`${cost} IP`,()=>confirmBuy(name,cost,()=>own(kind,id,cost),b.closest('.tr-item,.tr-preview-panel')),'tr-button tr-primary');return b;}","function buy(kind,id,name,cost){const shown=treasureCost(kind,cost);const b=btn(`${shown} IP`,()=>{const quoted=treasureCost(kind,cost);confirmBuy(name,quoted,()=>treasureCost(kind,cost)!==quoted?'Price changed. Please confirm again.':own(kind,id,cost),b.closest('.tr-item,.tr-preview-panel'));},'tr-button tr-primary');return b;}");
 s=replace(s,'price?`${price} IP`', 'price?`${treasureCost(kind,price)} IP`');
 return imports(s,'import { treasureCost } from "../niyati/model.js";');});
 const html='index.html',h=read(html);if(!h.includes('JS/features/niyati/ui.js')){const after=rex(h,/<\/head>/i,'    <link rel="stylesheet" href="JS/features/niyati/niyati.css">\n</head>');changes.set(html,{before:h,after:rex(after,/<\/body>/i,'    <script type="module" src="JS/features/niyati/ui.js"></script>\n</body>')});}
 const sw='service-worker.js',w=read(sw);if(!w.includes('/JS/features/niyati/ui.js')){let after=rex(w,/const APP_SHELL\s*=\s*\[/,'const APP_SHELL = [\n  "/JS/features/niyati/model.js",\n  "/JS/features/niyati/ui.js",\n  "/JS/features/niyati/niyati.css",');after=rex(after,/const CACHE_NAME\s*=\s*(["'])(.*?)\1\s*;/,(_m,_q,v)=>`const CACHE_NAME = ${JSON.stringify(v+'-niyati.1')};`);changes.set(sw,{before:w,after});}
 if(!changes.size){console.log('Niyati already installed.');process.exit(0);}
 const backup=path.join(root,'.niyati-install-backup-'+Date.now());for(const [f,{before}] of changes){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,before);}
 try{for(const [f,{after}] of changes)fs.writeFileSync(path.join(root,f),after);}catch(e){for(const [f,{before}] of changes)fs.writeFileSync(path.join(root,f),before);throw e;}
 console.log('Niyati installed. Backup: '+backup);console.log([...changes.keys()].join('\n'));
}catch(e){console.error('Installation stopped: '+e.message+'\nNo source edits were applied before validation. If your version differs, send the current project files.');process.exitCode=1;}
