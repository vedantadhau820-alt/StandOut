import { points } from '../economy/points.js';
import { REWARDS, state, dayKey, freeDraw, bonusDraw, bonusStatus, redeem, EXCHANGES, DURATION } from './model.js';
const ns='http://www.w3.org/2000/svg';
let dialog,interval,angle=0,spinning=false,previousFocus;
const ACK_KEY='standout_niyati_responsible_v1';
let sessionAcknowledged=false;
function acknowledged(){try{return sessionAcknowledged||localStorage.getItem(ACK_KEY)==='1';}catch{return sessionAcknowledged;}}
function acknowledge(){sessionAcknowledged=true;try{localStorage.setItem(ACK_KEY,'1');}catch{}update();}
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const button=(txt,fn,cls='ny-btn')=>{const e=node('button',cls,txt);e.type='button';e.onclick=fn;return e;};
function svg(tag,attrs={},txt){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt)e.textContent=txt;return e;}
function wheel(){
 const art=svg('svg',{viewBox:'0 0 320 320',class:'ny-wheel','aria-hidden':'true'}),g=svg('g',{class:'ny-disc'});
 g.append(svg('circle',{cx:160,cy:160,r:151,fill:'none',stroke:'currentColor','stroke-opacity':'.45'}));
 const labels=['2 IP','10%','40%','10 IP','1 LC','2 LC','5 LC','10 LC'], sub=['Mission','Market','Kitsune','Reward','','','',''];
 REWARDS.forEach((r,i)=>{const slice=svg('g',{transform:`rotate(${i*45} 160 160)`});slice.append(svg('path',{d:'M160 160L105.66 28.81A142 142 0 0 1 214.34 28.81Z',fill:'currentColor','fill-opacity':i%2?'.38':'.18',stroke:'currentColor','stroke-opacity':'.5'}),svg('text',{x:160,y:sub[i]?65:74,'text-anchor':'middle',fill:'var(--ny-text)','font-size':15,'font-weight':600},labels[i]));if(sub[i])slice.append(svg('text',{x:160,y:82,'text-anchor':'middle',fill:'var(--ny-text)','font-size':10},sub[i]));g.append(slice);});
 g.append(svg('circle',{cx:160,cy:160,r:30,fill:'var(--ny-bg)',stroke:'currentColor'}),svg('path',{d:'M160 138L166 154L182 160L166 166L160 182L154 166L138 160L154 154Z',fill:'currentColor'}));art.append(g,svg('path',{class:'ny-pointer',d:'M150 3H170L160 22Z',fill:'currentColor'}));return art;
}
const symbols={boost:'M13 2L4 14H11L10 22L20 10H13Z',market:'M3 4H13L21 12L12 21L3 12ZM8 8H8.01',kitsune:'M3 3L10 8H14L21 3L19 15L12 21L5 15ZM8 13L10 14M16 13L14 14'};
function rewardIcon(id){const art=svg('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});art.append(svg('path',{d:symbols[id]}));return art;}
function remaining(until){const s=Math.max(0,Math.ceil((until-Date.now())/1000));return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
function update(){
 if(!dialog?.open||spinning)return;
 const s=state(),now=Date.now(),ip=points.getBalance(),needsAck=!acknowledged(),claimed=s.lastDay>=dayKey(now),b=bonusStatus(now,s);
 dialog.querySelector('.ny-ip').textContent=`${ip} IP`;
 dialog.querySelector('.ny-lc').textContent=`${s.cards} LC`;
 const draw=dialog.querySelector('.ny-draw');
 draw.disabled=needsAck||(claimed&&(b.claimed||!b.eligible));
 draw.textContent=!claimed?'Free spin':!b.claimed&&b.eligible?'Free weekly bonus':'Claimed today';
 draw.title=claimed&&!b.claimed&&!b.eligible?'Weekly bonus: complete five recorded missions, achieve a goal, or reach a skill milestone.':'';
 dialog.querySelector('.ny-spin-actions').hidden=needsAck;
 dialog.querySelector('.ny-responsible').hidden=!needsAck;
 for(const currency of ['ip','lc']){
  const offer=EXCHANGES[currency],el=dialog.querySelector('.ny-ex-'+currency);
  el.disabled=needsAck||!claimed||(currency==='ip'?ip:s.cards)<offer.cost;
  el.querySelector('.ny-spin-cost').textContent=`${offer.cost} ${currency.toUpperCase()}`;
 }
 const last=REWARDS.find(r=>r.id===s.lastReward);dialog.querySelector('.ny-result').textContent=last?last.label:'';
 const benefits=dialog.querySelector('.ny-benefits');let count=0;
 for(const r of REWARDS.filter(x=>x.benefit)){const row=benefits.querySelector(`[data-reward="${r.id}"]`),left=s.expires[r.id]-now;row.hidden=left<=0;if(left>0){count++;row.querySelector('time').textContent=remaining(s.expires[r.id]);row.querySelector('.ny-track span').style.width=`${Math.min(100,left/DURATION*100)}%`;}}
 benefits.hidden=count===0;
}
// Flicks the pointer each time a slice edge passes it, so the ticks slow down with the wheel.
function tick(art){const disc=art.querySelector('.ny-disc'),pointer=art.querySelector('.ny-pointer');let last;(function frame(){if(!art.classList.contains('ny-spinning'))return;const t=getComputedStyle(disc).transform;if(t!=='none'){const m=new DOMMatrix(t),slice=Math.floor((Math.atan2(m.b,m.a)*180/Math.PI+382.5)%360/45);if(last!==undefined&&slice!==last)pointer.animate([{transform:'rotate(-24deg)'},{transform:'rotate(0deg)'}],{duration:110,easing:'ease-out'});last=slice;}requestAnimationFrame(frame);})();}
function close(){if(!spinning)dialog.close();}
function open(){if(dialog?.open)return;previousFocus=document.activeElement;if(!dialog){
 dialog=node('dialog','ny-dialog');dialog.setAttribute('aria-label','Niyati');const head=node('div','ny-head'),title=node('div','ny-title','Niyati'),actions=node('div','ny-head-actions');const x=button('×',close,'ny-close');x.setAttribute('aria-label','Close Niyati');actions.append(x);head.append(title,actions);
 const body=node('div','ny-body'),balance=node('div','ny-bal');balance.append(node('span','ny-ip'),node('span','ny-lc'));body.append(balance,wheel());const result=node('div','ny-result');result.setAttribute('aria-live','polite');async function spin(fn){
  if(spinning||!acknowledged())return;
  spinning=true;x.disabled=true;
  dialog.querySelectorAll('.ny-spin-actions button').forEach(el=>el.disabled=true);
  result.textContent='';let failure='';const art=dialog.querySelector('.ny-wheel');art.classList.remove('ny-won');
  try{
   const reward=await fn(),idx=REWARDS.findIndex(r=>r.id===reward.id);
   if(idx<0)throw Error('Unknown reward.');
   const desired=(360-idx*45)%360;
   angle+=2880+(desired-angle%360+360)%360;
   dialog.querySelector('.ny-disc').style.transform=`rotate(${angle}deg)`;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){art.classList.add('ny-spinning');tick(art);await new Promise(r=>setTimeout(r,6100));art.classList.remove('ny-spinning');art.classList.add('ny-won');}
   result.textContent=reward.label;
  }catch(e){failure=e.message||'Spin unavailable';}
  finally{art.classList.remove('ny-spinning');spinning=false;x.disabled=false;update();if(failure)result.textContent=failure;}
 }
 const draw=button('Free spin',()=>spin(()=>state().lastDay>=dayKey()?bonusDraw():freeDraw()),'ny-btn ny-draw');
 const notice=node('div','ny-responsible');notice.setAttribute('role','group');notice.setAttribute('aria-labelledby','ny-responsible-title');const noticeTitle=node('strong','','Play responsibly');noticeTitle.id='ny-responsible-title';const noticeText=node('p','','Niyati is a fictional reward system. Rewards have no real-world monetary value. Random outcomes are never guaranteed. Enjoy the experience without chasing rewards.');const accept=button('I understand',()=>{acknowledge();draw.focus();},'ny-btn ny-accept');notice.append(noticeTitle,noticeText,accept);
 const spinActions=node('div','ny-spin-actions');spinActions.append(draw);const paid=node('div','ny-paid-spins');
 for(const currency of ['ip','lc']){
  const offer=EXCHANGES[currency];
  const pay=button('',()=>{
   if(spinning||!acknowledged()||pay.disabled)return;
   return spin(()=>redeem(currency));
  },'ny-btn ny-paid-spin ny-ex-'+currency);
  pay.append(node('strong','ny-spin-cost',`${offer.cost} ${currency.toUpperCase()}`));
  paid.append(pay);
 }
 spinActions.append(paid);body.append(result,notice,spinActions);
 const benefits=node('div','ny-benefits');benefits.hidden=true;benefits.append(node('div','ny-sub','Active rewards'));const labels={boost:'2 IP / mission',market:'10% off Marketplace',kitsune:'40% off Kitsune'};for(const r of REWARDS.filter(x=>x.benefit)){const row=node('div','ny-reward');row.dataset.reward=r.id;row.hidden=true;const top=node('div','ny-reward-top'),icon=node('div','ny-reward-icon');icon.append(rewardIcon(r.id));const text=node('div','ny-info');text.append(node('strong','',labels[r.id]));if(r.id==='kitsune')text.append(node('small','','Portals & accessories'));const time=node('time','ny-time');time.setAttribute('aria-label','Time remaining');top.append(icon,text,time);const track=node('div','ny-track');track.setAttribute('aria-hidden','true');track.append(node('span'));row.append(top,track);benefits.append(row);}body.append(benefits);dialog.append(head,body);dialog.addEventListener('cancel',e=>{if(spinning)e.preventDefault();});dialog.addEventListener('close',()=>{clearInterval(interval);previousFocus?.focus?.();});document.body.append(dialog);
 }dialog.showModal();update();interval=setInterval(update,1000);}
// Daily status only; weekly bonus and paid spins never control this dot.
function refreshDailyDot(){
 const nav=document.getElementById('niyati-nav');if(!nav)return;
 const available=state().lastDay<dayKey();
 nav.classList.toggle('is-daily-unclaimed',available);
 const label=available?'Niyati — daily spin available':'Niyati';
 if(nav.getAttribute('aria-label')!==label){nav.setAttribute('aria-label',label);nav.title=label;}
}
let dailyDotTimer;
function watchDailyDot(){
 if(dailyDotTimer!==undefined)return;
 refreshDailyDot();
 dailyDotTimer=setInterval(()=>{if(!document.hidden)refreshDailyDot();},3000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDailyDot();});
 window.addEventListener('focus',refreshDailyDot);
 window.addEventListener('pageshow',refreshDailyDot);
 window.addEventListener('storage',refreshDailyDot);
}
function install(){const nav=document.querySelector('.top-navbar .nav-right');if(!nav)return;if(document.getElementById('niyati-nav')){watchDailyDot();return;}const b=button('',open,'top-nav-action');b.id='niyati-nav';b.title='Niyati';b.setAttribute('aria-label','Niyati');const mark=svg('svg',{viewBox:'0 0 24 24',class:'top-nav-action-icon',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':1.6});mark.append(svg('circle',{cx:12,cy:12,r:9}),svg('circle',{cx:12,cy:12,r:2}));for(let i=0;i<8;i++)mark.append(svg('path',{d:'M12 3V9',transform:`rotate(${i*45} 12 12)`}));b.append(mark);nav.insertBefore(b,nav.querySelector('#monthlyBadgeNavBt,.nav-img')||null);watchDailyDot();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.addEventListener('standout:niyati',()=>{refreshDailyDot();update();});