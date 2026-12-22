import raw from './config.js';
import {KEY,TYPES,config,readLevel,saveLevel,total,progress,reconcile,sources,milestoneKey,titleFor} from './model.js';
import {grantReward} from './rewards.js';

const cfg=config(raw);
let snapshot=null,dialog=null,body=null,working=false,lastError='',pending=false,dialogSignature='',inputSignature=null;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
const button=(text,fn,cls='sal-btn')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
const fmt=n=>n.toLocaleString();
const watched=['missionHistory','standout_daily_must_v1','goalsData','standout_focus_v1','standoutSeasonState',KEY];
const runLocked=fn=>navigator.locks?.request?navigator.locks.request('standout-account-level-v1',fn):Promise.resolve().then(fn);
function updateState(){
  const state=readLevel(localStorage);
  if(reconcile(state,sources(localStorage,window.StandOutSeason),cfg.xp))saveLevel(localStorage,state);
  return state;
}
function available(state,p){return cfg.rewards.filter(r=>r.level<=p.level&&!state.claims[milestoneKey(r)]).length;}
function renderLevel(host){
  if(!snapshot)return;
  const p=progress(total(snapshot));
  const sig=[p.xp,p.level].join('|');
  if(host.dataset.levelSignature===sig)return;
  host.dataset.levelSignature=sig;
  let number=host.querySelector('.sal-level-number');
  let track=host.querySelector('.sal-account-track');
  if(!number||!track){
    host.replaceChildren();
    number=button('',open,'sal-level-number');
    number.setAttribute('aria-haspopup','dialog');
    number.setAttribute('aria-controls','salLevelDialog');
    track=el('div','sal-track sal-account-track');
    track.setAttribute('role','progressbar');
    track.setAttribute('aria-label','Lifetime XP towards next level');
    track.append(el('span'));
    host.append(number,track);
  }
  number.textContent='Lv. '+p.level;
  number.setAttribute('aria-label','Account level '+p.level+'. Open milestone rewards.');
  number.title='Open milestone rewards';
  track.setAttribute('aria-valuemin','0');
  track.setAttribute('aria-valuemax',String(p.needed));
  track.setAttribute('aria-valuenow',String(p.into));
  track.setAttribute('aria-valuetext',fmt(p.into)+' of '+fmt(p.needed)+' XP');
  track.title=fmt(p.into)+' / '+fmt(p.needed)+' XP';
  track.querySelector('span').style.width=(p.into/p.needed*100)+'%';
}
function mount(){
  // Only the owner's Legacy Profile, not community profiles or the Account page.
  const identity=document.querySelector('#soLegacyDialog .so-profile-hero .so-profile-identity');
  if(!identity)return;
  let level=identity.parentElement.querySelector('#salProfileLevel');
  if(!level){
    level=el('div','sal-level-line');
    level.id='salProfileLevel';
    identity.after(level);
  }
  renderLevel(level);
}
function renderDialog(force=false){
  if(!dialog?.open||!snapshot)return;
  const p=progress(total(snapshot));
  const sig=JSON.stringify([p.xp,snapshot.claims,working,lastError]);
  if(!force&&sig===dialogSignature)return;dialogSignature=sig;
  body.replaceChildren();
  const hero=el('div','sal-hero');hero.append(el('div','sal-big','Lv. '+p.level),el('h3','',titleFor(p.level)));
  const track=el('div','sal-track'),fill=el('span');fill.style.width=(100*p.into/p.needed)+'%';track.append(fill);
  hero.append(track,el('span','sal-progress',fmt(p.into)+' / '+fmt(p.needed)+' XP to level '+(p.level+1)),el('span','sal-total',fmt(p.xp)+' Lifetime XP'));body.append(hero);
  const row=el('div','sal-section');row.append(el('h3','','Milestone rewards'),el('span','',available(snapshot,p)+' ready'));body.append(row);
  if(lastError){const err=el('p','sal-error',lastError);err.setAttribute('role','alert');body.append(err);}
  for(const r of cfg.rewards){
    const claimed=!!snapshot.claims[milestoneKey(r)],unlocked=p.level>=r.level;
    const item=el('div','sal-reward');const num=el('div','sal-milestone');num.append(el('small','','LVL'),el('strong','',r.level));
    const copy=el('div','sal-information');copy.append(el('strong','',r.title),el('span','',TYPES[r.type]));
    const b=button(claimed?'Claimed':unlocked?'Claim':'Locked',()=>claim(r),unlocked&&!claimed?'sal-btn sal-claim':'sal-btn');b.disabled=working||claimed||!unlocked;
    item.append(num,copy,b);body.append(item);
  }
  if(!cfg.rewards.length)body.append(el('p','sal-empty','No milestones configured yet.'));
  const details=el('details','sal-details'),summary=el('summary','','How to earn XP');details.append(summary);
  for(const [key,label] of Object.entries({mission:'Mission',dailyMust:'Daily Must',dailyChallenge:'Daily Challenge',goal:'Goal',focus:'30 minutes in a recorded focus session',season:'Season completed'})){
    const r=el('div','sal-rate');r.append(el('span','',label),el('strong','','+'+cfg.xp[key]+' XP'));details.append(r);
  }
  body.append(details);
}
async function claim(r){
  if(working||window.reloadAfterAlert)return;
  working=true;lastError='';renderDialog();
  try{
    await runLocked(async()=>{
      let state=updateState();const key=milestoneKey(r);
      if(state.claims[key])return;
      if(progress(total(state)).level<r.level)throw Error('Reach level '+r.level+' first.');
      // Loading modules can yield; reward adapters re-read inventories and do not spend points.
      await grantReward(r);
      if(window.reloadAfterAlert)throw Error('Wait for restore to finish.');
      state=readLevel(localStorage);state.claims[key]=true;saveLevel(localStorage,state);
      snapshot=state;
    });
    try{window.showPopup?.('Reward claimed · '+r.title);}catch{}
  }catch(e){lastError=e.message||'Could not claim reward. Try again.';}
  finally{working=false;inputSignature=null;await refresh();renderDialog(true);}
}
function ensureDialog(){
  if(dialog)return;
  dialog=el('dialog','sal-dialog');dialog.id='salLevelDialog';dialog.setAttribute('aria-labelledby','salDialogTitle');
  const header=el('header','sal-header'),title=el('h2','','Account Level');title.id='salDialogTitle';
  const close=button('×',()=>dialog.close(),'sal-close');close.setAttribute('aria-label','Close account level');
  header.append(title,close);body=el('div','sal-body');dialog.append(header,body);document.body.append(dialog);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
}
async function open(){ensureDialog();if(!dialog.open)dialog.showModal();await refresh(true);renderDialog(true);}
async function refresh(force=false){
  if(window.reloadAfterAlert||pending||working)return;
  pending=true;
  try{
    const sig=JSON.stringify([...watched.map(k=>localStorage.getItem(k)),window.StandOutSeason?.SEASON?.id]);
    if(force||sig!==inputSignature||!snapshot){
      await runLocked(()=>{snapshot=updateState();});
      inputSignature=JSON.stringify([...watched.map(k=>localStorage.getItem(k)),window.StandOutSeason?.SEASON?.id]);
    }
    mount();renderDialog();
  }catch(e){
    lastError=e.message||'Lifetime progress could not be loaded.';
    if(dialog?.open){body.replaceChildren(el('p','sal-error',lastError));}
    console.warn('[Account level]',e);
  }finally{pending=false;}
}
function init(){
  if(document.getElementById('salStyles'))return;
  const css=el('link');css.id='salStyles';css.rel='stylesheet';css.href=new URL('./style.css',import.meta.url).href;document.head.append(css);
  refresh(true);
  setInterval(()=>{if(!document.hidden)refresh();},2500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true);});
  window.addEventListener('storage',e=>{if(!e.key||watched.includes(e.key)){inputSignature=null;refresh();}});
  document.addEventListener('click',()=>{setTimeout(()=>refresh(),100);});
  window.StandOutAccountLevel=Object.freeze({open,refresh:()=>refresh(true),getState:()=>{const s=readLevel(localStorage);return {...progress(total(s)),title:titleFor(progress(total(s)).level)};}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
