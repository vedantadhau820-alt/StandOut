/* Read-only StandOut integration. No mission/reward/ownership mutations. */
(function(root){
'use strict';
if(root.StandOutCinematicBridge)return;
const engine=root.StandOutCinematics;if(!engine)return;
const KEYS={level:'standout_account_level_v1',cards:'ownedCards',kitsune:'standout_kitsune_v1',hammer:'standout_mjolnir_tiers_v1'};
const forms=['Awakening','Wanderer','Spirit','Mystic','Ascended','Guardian','Eternal','Divine','Celestial'];
let baseline=null,levelRaw,levelCached=null,levelState=null,cardRaw,ownedCached={},timer=0,initialized=false;
function raw(key){try{return localStorage.getItem(key)}catch{return null}}
function parse(value){try{const p=JSON.parse(value);return p&&typeof p==='object'&&!Array.isArray(p)?p:{}}catch{return {}}}
function int(n){return Number.isSafeInteger(n)&&n>=0?n:null}
function scan(){
  const lr=raw(KEYS.level);
  if(lr!==levelRaw||levelCached===null){
    levelRaw=lr;levelState=parse(lr);levelCached=null;
    try{if(!lr||levelState.version===1)levelCached=int(root.StandOutAccountLevel?.getState?.()?.level)}catch{}
  }
  const cr=raw(KEYS.cards);
  if(cr!==cardRaw){cardRaw=cr;ownedCached=parse(cr)}
  // Only fixed account-level milestone cards. Other acquisition paths are ignored.
  const cards={};
  for(const [id,item] of Object.entries(ownedCached)){
    if(item?.source==='account-level'&&levelState?.claims?.['card:'+id]===true)cards[id]={level:int(item.accountLevel)};
  }
  const p=parse(raw(KEYS.kitsune)),m=parse(raw(KEYS.hammer));
  // When a companion is already at a higher form but its old save has no unlocked field,
  // use the rendered form as the initial baseline, not level zero.
  const mascot=document.querySelector('#kitsune-companion .ks-fox[data-kind="kitsune"]');
  const form=mascot?int(Number(mascot.dataset.form)-1):null;
  return {level:levelCached,cards,kitsune:int(p.unlocked)??form,fox:(p.companion===undefined||p.companion==='kitsune')&&p.visible!==false&&p.motion!==false&&p.reactions!==false,worthy:int(m.cleared)??0};
}
function getCard(id){
  try{return root.StandOutCore?.cardCatalogue?.getById?.(id)||root.cardCatalog?.find?.(c=>c.id===id)||null}catch{return null}
}
function effects(before,after){
  if(!before||!after)return [];
  const results=[];
  if(before.level!==null&&after.level!==null&&after.level>before.level)results.push({scene:'level',data:{level:after.level,title:'Level '+after.level+' reached',subtitle:'Lifetime progress'},key:'level:'+after.level});
  for(const [id,item] of Object.entries(after.cards)){
    if(Object.hasOwn(before.cards,id))continue;
    const card=getCard(id);
    // Recheck the existing catalogue; do not animate any special-power or season-exclusive card.
    if(!card||card.specialCard||card.specialPower||card.seasonReward)continue;
    results.push({scene:'card',data:{title:card.title||card.name||'Milestone card',subtitle:item.level?'Account milestone · Lv. '+item.level:'Account milestone',image:card.image||card.img||card.artwork||''},key:'milestone-card:'+id});
  }
  if(before.kitsune!==null&&after.kitsune!==null&&after.kitsune>before.kitsune&&after.kitsune<=8&&before.fox&&after.fox)results.push({scene:'evolution',data:{title:forms[after.kitsune]+' form',subtitle:'Kitsune evolved'},key:'kitsune:'+after.kitsune});
  const served=root.StandOutMjolnir3DHandled;const duplicate=served?.tier===after.worthy&&Date.now()-served.at>=0&&Date.now()-served.at<15000;
  if(!duplicate&&before.worthy!==null&&after.worthy!==null&&after.worthy>before.worthy)results.push({scene:'worthy',data:{title:'You Are Worthy',subtitle:'Tier '+after.worthy+' cleared'},key:'worthy:'+after.worthy});
  return results;
}
function mountSettings(){
  const account=document.getElementById('account');if(!account)return;
  let row=document.getElementById('soc-setting');
  if(!row){
    row=document.createElement('div');row.id='soc-setting';row.className='soc-setting';
    const label=document.createElement('label');label.textContent='Cinematic effects';label.htmlFor='soc-quality';
    const select=document.createElement('select');select.id='soc-quality';select.setAttribute('aria-label','Cinematic effects quality');
    for(const [v,name] of [['off','Off'],['low','Low'],['high','High'],['cinematic','Cinematic']]){const option=document.createElement('option');option.value=v;option.textContent=name;select.append(option)}
    select.value=engine.quality();select.onchange=()=>{engine.setQuality(select.value);select.value=engine.quality()};row.append(label,select);account.append(row)
  }else{const select=row.querySelector('select');if(select&&document.activeElement!==select)select.value=engine.quality()}
}
function tick(){
  try{
    const current=scan(),previous=baseline;baseline=current;
    if(document.hidden||root.reloadAfterAlert)return;
    mountSettings();if(engine.quality()==='off')return;
    if(!previous)return;
    for(const e of effects(previous,current))engine.play(e.scene,e.data,{key:e.key});
  }catch(e){console.warn('[StandOut cinematics]',e)}
}
function reset(){baseline=null;engine.stop();if(!document.hidden)try{baseline=scan()}catch{}}
function init(){
  if(initialized)return;initialized=true;mountSettings();
  // Seed from the current save after app startup; never replay previous milestones on installation.
  setTimeout(()=>{try{baseline=scan()}catch{};timer=setInterval(tick,1100)},3000);
  document.addEventListener('visibilitychange',reset);
  root.addEventListener('pagehide',()=>{engine.stop();baseline=null});
}
root.StandOutCinematicBridge=Object.freeze({version:'1.0.1'});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
