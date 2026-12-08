/** StandOut developer console. Local UI lock only; not a security boundary. */
const LOCAL_SALT = 'a2abf7b78f033327635a1b5159245a9a';
const LOCAL_HASH = 'c66a9fa238c2c5b82372a0daa2ceaa0d8aa9e60b40e4a6a2d20d4f33942ba786';
async function verifyLocalPassword(password) {
 if(typeof password !== 'string' || password.length > 512) return false;
 if(!globalThis.crypto?.subtle) throw Error('Web Crypto unavailable');
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const salt=Uint8Array.from(LOCAL_SALT.match(/../g),v=>parseInt(v,16));
 const bytes=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},key,256));
 const expected=Uint8Array.from(LOCAL_HASH.match(/../g),v=>parseInt(v,16));
 let diff=0;for(let i=0;i<expected.length;i++)diff|=expected[i]^bytes[i];return diff===0;
}
const clock = () => window.StandOutTestClock;
const realNow = () => clock()?.realNow() ?? Date.now();
const core = () => window.StandOutCore;
const $ = id => document.getElementById(id);
const HOLD = 5000, ACCESS = 10 * 60 * 1000;
let holdTimer = null, suppressClick = false, authorizedUntil = 0, busy = false, modal, box, message, authGeneration=0, expiryTimer, lastStatus='', previousFocus;
const fmt = n => new Intl.NumberFormat('en-IN').format(n);
function node(tag,cls='',txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function add(parent,...children){parent.append(...children);return parent;}
function btn(text,fn,cls='so-cheat-button'){const b=node('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
function allowed(){return authorizedUntil>realNow();}
function status(text){lastStatus=text;if(message)message.textContent=text;}
function vibrate(){try{navigator.vibrate?.(65);}catch{}}
function ensureStyle(){if($('so-cheat-style'))return;const s=node('style');s.id='so-cheat-style';s.textContent=`
 #cheatModal.so-cheat-console{--cheat-accent:var(--so-button,var(--premium-accent,#60a5fa));--cheat-panel:var(--so-panel,#111827);--cheat-text:var(--so-text,#f5f7fb);position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;border:0;padding:14px;box-sizing:border-box;background:color-mix(in srgb,var(--so-bg,#080d15) 78%,transparent);backdrop-filter:blur(8px);overflow:auto;display:none;align-items:center;justify-content:center;color:var(--cheat-text);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;}
 #cheatModal.so-cheat-console[open]{display:flex;}
 #cheatModal.so-cheat-console::backdrop{background:#0005;}
 #cheatModal .so-cheat-shell{width:min(100%,340px);max-height:calc(100dvh - 28px);overflow:auto;background:var(--cheat-panel);border:1px solid color-mix(in srgb,var(--cheat-accent) 32%,transparent);border-radius:9px;padding:14px;box-shadow:0 16px 55px #0005;display:grid;gap:10px;}
 #cheatModal *{box-sizing:border-box;min-width:0;}
 #cheatModal .so-cheat-top{display:flex;justify-content:space-between;align-items:center;gap:8px;}
 #cheatModal h2{font:700 17px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.04em;margin:0;color:var(--cheat-text);}
 #cheatModal .so-cheat-close{width:32px;height:32px;flex:none;border:1px solid color-mix(in srgb,currentColor 18%,transparent);background:transparent;color:inherit;font-size:20px;border-radius:5px;cursor:pointer;}
 #cheatModal .so-cheat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;}
 #cheatModal .so-cheat-button,#cheatModal input{width:100%;min-height:44px;border:1px solid color-mix(in srgb,var(--cheat-accent) 35%,transparent);background:color-mix(in srgb,var(--cheat-accent) 8%,transparent);border-radius:5px;color:var(--cheat-text);font:600 12px/1.25 ui-monospace,SFMono-Regular,Consolas,monospace;padding:9px 8px;}
 #cheatModal .so-cheat-button{display:block;cursor:pointer;}
 #cheatModal .so-cheat-button.primary{font-size:17px;background:color-mix(in srgb,var(--cheat-accent) 18%,var(--cheat-panel));border-color:var(--cheat-accent);font-weight:800;min-height:48px;}
 #cheatModal .so-cheat-button:active{opacity:.7;}
 #cheatModal .so-cheat-button:disabled{opacity:.4;cursor:default;}
 #cheatModal .so-cheat-button:focus-visible,#cheatModal input:focus-visible{outline:2px solid var(--cheat-accent);outline-offset:2px;}
 #cheatModal form{display:grid;gap:8px;}
 #cheatModal .so-cheat-status{margin:0;color:inherit;opacity:.85;font-size:11px;line-height:1.35;overflow-wrap:anywhere;}
 #cheatModal .so-cheat-status:empty{display:none;}
 `;document.head.append(s);}
function ensureModal(){if(modal)return;ensureStyle();const old=$('cheatModal');modal=node('dialog','so-cheat-console');modal.id='cheatModal';modal.setAttribute('aria-labelledby','so-cheat-heading');box=node('div','so-cheat-shell');modal.append(box);if(old)old.replaceWith(modal);else document.body.append(modal);modal.addEventListener('close',()=>{if(modal.open)return;lock();previousFocus?.focus?.();});modal.addEventListener('cancel',()=>{lock();});modal.addEventListener('click',e=>{if(e.target===modal)closeCheatModal();});}
function lock(){authorizedUntil=0;clearTimeout(expiryTimer);authGeneration++;busy=false;const field=$('cheatInput');if(field)field.value='';}
function openCheatModal(){ensureModal();if(modal.open)return;previousFocus=document.activeElement;lastStatus='';lock();render();modal.showModal();$('cheatInput')?.focus();}
function closeCheatModal(){lock();if(modal?.open)modal.close();}
function startResetHold(){cancelResetHold();suppressClick=false;holdTimer=setTimeout(()=>{holdTimer=null;suppressClick=true;openCheatModal();vibrate();},HOLD);}
function cancelResetHold(){if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null;}}
function initializeCheatControls(){ensureModal();const reset=$('resetDataBtn');if(!reset||reset.dataset.cheatHoldBound==='true')return;reset.dataset.cheatHoldBound='true';reset.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)startResetHold();});for(const event of ['pointerup','pointercancel','pointerleave','blur'])reset.addEventListener(event,cancelResetHold);reset.addEventListener('contextmenu',e=>{if(holdTimer||suppressClick)e.preventDefault();});reset.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);}
async function confirmCheat(){if(!modal?.open||busy)return false;const field=$('cheatInput');if(!field?.value){status('Enter your developer password.');return false;}const password=field.value;field.value='';busy=true;const generation=++authGeneration;status('Verifying access…');const submit=$('so-cheat-unlock');if(submit)submit.disabled=true;
 try{const valid=await verifyLocalPassword(password);if(generation!==authGeneration||!modal.open)return false;if(!valid){status('Access denied.');return false;}
 authorizedUntil=realNow()+ACCESS;lastStatus='';vibrate();expiryTimer=setTimeout(()=>{lock();if(modal?.open){lastStatus='Session expired. Unlock again.';render();}},ACCESS);render();return true;
 }catch{if(generation===authGeneration)status('Password verification requires HTTPS or localhost.');return false;}finally{if(generation===authGeneration){busy=false;if(submit)submit.disabled=false;}}}
function requireAccess(){if(!modal?.open||!allowed()){if(modal?.open){lock();lastStatus='Unlock developer access first.';render();}return false;}return true;}
function action(fn){if(!requireAccess())return;try{const result=fn();if(typeof result==='string')lastStatus=result;vibrate();}catch(e){lastStatus=e?.message||'Action failed.';}if(modal?.open){const scroll=box.scrollTop;render();box.scrollTop=scroll;}}
function grantPoints(n){if(!Number.isSafeInteger(n)||n<1||n>1000000)throw Error('Enter 1–1,000,000 IP.');if(!core()?.points?.add)throw Error('Points system unavailable.');const total=core().points.add(n);window.renderMyCards?.();return `+${fmt(n)} IP · Balance ${fmt(total)}`;}
// Legacy compatibility hook: time simulation is no longer a cheat command.
function skipDayCheat(){return false;}
function render(){box.replaceChildren();
 const header=node('h2','','> CHEATS');header.id='so-cheat-heading';
 const close=btn('×',closeCheatModal,'so-cheat-close');close.setAttribute('aria-label','Close and lock');
 box.append(add(node('div','so-cheat-top'),header,close));
 message=node('p','so-cheat-status',lastStatus);message.setAttribute('role','status');
 if(!allowed()){
   const form=node('form');const field=node('input');field.id='cheatInput';field.type='password';field.placeholder='Password';field.autocomplete='off';field.setAttribute('aria-label','Developer password');field.maxLength=512;
   const unlock=btn('Unlock',confirmCheat,'so-cheat-button primary');unlock.id='so-cheat-unlock';form.addEventListener('submit',e=>{e.preventDefault();confirmCheat();});form.append(field,unlock);box.append(form,message);return;
 }
 box.append(btn('+1,000,000 IP',()=>action(()=>grantPoints(1000000)),'so-cheat-button primary'));
 box.append(add(node('div','so-cheat-grid'),btn('+150 Season XP',()=>action(()=>seasonXP(150))),btn('Max Season',()=>action(()=>{const s=window.StandOutSeason;return seasonXP(Math.max(0,(s?.SEASON?.maxLevel-1)*s?.SEASON?.xpPerLevel-(s?.getState()?.xp||0)));}))));
 box.append(message);
}
function seasonXP(n){const s=window.StandOutSeason;if(!s||!Number.isFinite(n))throw Error('Season system unavailable.');if(n<=0)return 'Season already at maximum level.';const before=s.getState().xp;s.addXP(n,'Developer test');const after=s.getState();s.renderSeason?.();return after.xp===before?'Season XP unchanged. Check the active season dates.':`Season level ${after.level} · ${fmt(after.xp)} XP`;}
export const cheats=Object.freeze({initializeCheatControls,startResetHold,cancelResetHold,openCheatModal,closeCheatModal,confirmCheat,skipDayCheat});
