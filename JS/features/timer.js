import {FOCUS_KEY,MODES,readFocus,writeJSON,makeSession,elapsed,pause,resume,finish,tick,duration} from './focus/model.js';
import {missionAvailable} from './missions/scheduler.js';
const $=id=>document.getElementById(id);
function linkedMissionAllowed(link){
 if(!link?.missionId)return true;
 const mission=[...document.querySelectorAll('#mission-list > li[data-mission-id]')].find(li=>li.dataset.missionId===link.missionId);
 return !mission || mission.dataset.repeat!=='weekdays' || missionAvailable(mission);
}
let state=readFocus(), pendingLink={}, interval=null,initialized=false;
function setDisplay(id,value){if($(id))$(id).textContent=String(value).padStart(2,'0');}
function stopStaticTimer(){if(interval)clearInterval(interval);interval=null;window.timerInterval=null;}
function resetTimerDisplay(){['h','m','s'].forEach(k=>setDisplay(k,0));}
function announce(){window.dispatchEvent(new CustomEvent('standout:focus-change'));}
function sync(){state=readFocus();return state;}
function commit(next){if(!writeJSON(FOCUS_KEY,next)){window.customAlert?.('Could not save focus session. Check available storage.');return false;}state=next;draw();announce();return true;}
function draw(){const a=state.active,ms=a?elapsed(a):0;const seconds=a?Math.max(0,a.mode==='stopwatch'?Math.floor(ms/1000):Math.ceil((a.durationMs-ms)/1000)):0;setDisplay('h',Math.floor(seconds/3600));setDisplay('m',Math.floor(seconds%3600/60));setDisplay('s',seconds%60);
 if($('focusSessionTitle'))$('focusSessionTitle').textContent=a?(a.phase==='break'?'Optional break':a.title):pendingLink.title||'Ready to focus';
 if($('focusSessionStatus'))$('focusSessionStatus').textContent=a?`${a.mode==='pomodoro'?'Pomodoro':a.mode==='stopwatch'?'Stopwatch':'Countdown'} · ${a.status==='paused'?(a.phase==='break'&&a.elapsedMs===0?'Ready':'Paused'):'Running'}`:'Choose a timer or start a stopwatch';
 if($('focusPauseBtn')){$('focusPauseBtn').textContent=a?(a.status==='paused'?'Resume':'Pause'):'Start';}
 if($('focusFinishBtn')){$('focusFinishBtn').hidden=!a;$('focusFinishBtn').textContent=a?.phase==='break'?'End break':'Finish & save';}
 if($('focusDiscardBtn'))$('focusDiscardBtn').hidden=!a;
 const mini=$('focusMiniTimer');if(mini){mini.hidden=!a||$('timerScreen')?.style.display==='block';if(a){$('focusMiniLabel').textContent=a.phase==='break'?'Break':a.title;$('focusMiniTime').textContent=[Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');$('focusMiniPause').textContent=a.status==='paused'?'Resume':'Pause';}}
}
function advance(){sync();const next=tick(state);if(next!==state){const a=state.active;if(commit(next)){window.stopAllAppAudio?.();if(a.phase==='focus'){window.pushNotification?.('Timer Completed','Your focus timer has finished.',`focus:complete:${a.id}`);window.showSmartNotification?.('Timer Completed','Focus session saved.');window.dispatchEvent(new CustomEvent('standout:focus-finished',{detail:next.history.find(s=>s.id===a.id)}));}}}draw();}
function openFullscreen(){advance();const screen=$('timerScreen'),top=document.querySelector('.top-navbar'),bottom=document.querySelector('.bottom-nav');if(screen){screen.hidden=false;screen.style.display='block';}if(top)top.style.display='none';if(bottom)bottom.style.display='none';draw();}
function closeFullscreen(){hideSettings();pendingLink={};const screen=$('timerScreen'),top=document.querySelector('.top-navbar'),bottom=document.querySelector('.bottom-nav');if(screen){screen.style.display='none';screen.hidden=true;}if(top)top.style.display='flex';if(bottom)bottom.style.display='flex';window.stopAllAppAudio?.();window.music?.pause?.();draw();}
function openSettings(){const a=sync().active;if(a){window.customAlert?.('Finish or discard the current session before starting another.');return;}$('timerSettingModal')?.classList.add('active');}
function hideSettings(){$('timerSettingModal')?.classList.remove('active');}
function closeTimerSettingModal(){hideSettings();if(!sync().active)closeFullscreen();else draw();}
function startStaticTimer(h,m,s,options={}){advance();if(state.active){window.customAlert?.('A session is already active. Finish it first.');return false;}if(!linkedMissionAllowed(options.link||pendingLink)){window.customAlert?.('Not scheduled today.');return false;}const vals=[h,m,s].map(Number),[hh,mm,ss]=vals;const mode=options.mode||'countdown';if(!vals.every(Number.isInteger)||hh<0||hh>23||mm<0||mm>59||ss<0||ss>59||(!hh&&!mm&&!ss&&mode!=='stopwatch')){window.customAlert?.('Set a valid timer duration.');return false;}
 try{const a=makeSession({id:crypto.randomUUID(),mode,seconds:Math.max(1,hh*3600+mm*60+ss),breakSeconds:options.breakSeconds||300,link:options.link||pendingLink});if(!commit({...state,active:a}))return false;pendingLink={};return true;}catch{window.customAlert?.('Invalid timer settings.');return false;}}
function applyTimerSettings(){const mode=$('focusTimerMode')?.value||'countdown';const breakSeconds=Number($('focusBreakMinutes')?.value||5)*60;if(startStaticTimer(Number($('setH')?.value),Number($('setM')?.value),Number($('setS')?.value),{mode,breakSeconds})){hideSettings();openFullscreen();}}
function startLinked(link){if(!linkedMissionAllowed(link)){window.customAlert?.('Not scheduled today.');return false;}advance();if(state.active){openFullscreen();window.customAlert?.('A focus session is already active. Finish it before linking another.');return;}pendingLink=link||{};openFullscreen();openSettings();}
function togglePause(){advance();const a=state.active;if(!a){openSettings();return;}commit({...state,active:a.status==='running'?pause(a):resume(a)});}
function finishActive(){advance();const a=state.active;if(!a)return;const next=finish(state);if(commit(next)){window.stopAllAppAudio?.();const saved=next.history.find(s=>s.id===a.id);if(saved)window.dispatchEvent(new CustomEvent('standout:focus-finished',{detail:saved}));}}
function discard(){advance();if(state.active&&window.confirm('Discard this unsaved session?'))commit({...state,active:null});}
function initialize(){if(initialized)return;initialized=true;$('timerIcon')?.addEventListener('click',()=>{pendingLink={};openFullscreen();});$('timerCloseBtn')?.addEventListener('click',closeFullscreen);$('timerSettingsBtn')?.addEventListener('click',openSettings);$('focusPauseBtn')?.addEventListener('click',togglePause);$('focusFinishBtn')?.addEventListener('click',finishActive);$('focusDiscardBtn')?.addEventListener('click',discard);$('focusMiniOpen')?.addEventListener('click',openFullscreen);$('focusMiniPause')?.addEventListener('click',togglePause);$('focusTimerMode')?.addEventListener('change',()=>{const mode=$('focusTimerMode').value;$('focusDurationFields').hidden=mode==='stopwatch';$('focusBreakField').hidden=mode!=='pomodoro';});window.addEventListener('focus',advance);document.addEventListener('visibilitychange',()=>{if(!document.hidden)advance();});window.addEventListener('storage',e=>{if(e.key===FOCUS_KEY||e.key===null){advance();announce();}});interval=setInterval(advance,1000);window.timerInterval=interval;advance();}
export const timer=Object.freeze({initialize,openFullscreen,closeFullscreen,openSettings,closeTimerSettingModal,applyTimerSettings,startStaticTimer,stopStaticTimer,resetTimerDisplay,startLinked,togglePause,finishActive,discard});
