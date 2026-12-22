import {playFeatureTone,stopFeatureTone} from './sound/sound.js';
import {historyRows,list,dateKey} from './legacy/model.js';
import {readFocus} from './focus/model.js';
import {getSkillXP} from './skills.js';
const KEY='standout_first_journey_v1';
const HAMMER_KEY='standout_mjolnir_tiers_v1';
const get=(id)=>document.getElementById(id);
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f;}catch{return f;}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s));return true;}catch{return false;}};
const make=(tag,cls='',text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
const button=(text,fn,cls='fj-btn')=>{const b=make('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
const add=(e,...children)=>{e.append(...children);return e;};
const skills=()=>Array.from(document.querySelectorAll('#skill-list .skill'));
const goals=()=>list(window.goalsData??read('goalsData',[]));
const missions=()=>Array.from(document.querySelectorAll('#mission-list li'));
let guide,guideBody,hammer,hammerBody,step=0,selectedSkill='',resumeObserver=null,replay=false;
let reflectionChoice=-1,setupFeedback='';
let holdTimer=null,resultTimer=null,holding=false,playing=false;
let hammer3D=null,hammer3DEpoch=0;
const INTRO_COUNT=3, FLOW_VERSION=3;
const countdownItems=()=>list(window.countdowns??read('countdowns',[]));
const skillName=el=>el?.querySelector('strong')?.textContent?.trim()||'';
const goalKey=g=>String(g?.id??JSON.stringify([g?.title,g?.deadline]));
const skillKey=el=>skillName(el);
const missionKey=el=>String(el?.dataset?.missionId||JSON.stringify([el?.querySelector('.mission-text')?.textContent?.trim(),el?.dataset?.deadline]));
const countdownKey=c=>JSON.stringify([c?.title,c?.date,c?.startTime]);
const steps=[
 {name:'Goals',title:'Where do you want to go?',text:'Choose one goal that gives your efforts direction.',example:'Build my first Python project in 3 months.',hint:'Make it specific and give yourself a realistic deadline.',page:'goals',type:'goal',items:()=>goals().filter(g=>!g.achieved),key:goalKey,label:'Create a goal',field:'goalInput'},
 {name:'Skillset',title:'What do you need to learn?',text:'Add one skill that will help you reach your goal. Linked missions earn XP for that skill.',example:'Python programming',hint:'Start with one useful skill. You can add more later.',page:'skillset',type:'skill',items:skills,key:skillKey,label:'Add a skill',field:'skillInput'},
 {name:'Missions',title:'What can you do today?',text:'Turn your goal into a small, clear task you can finish.',example:'Practise Python for 25 minutes and solve one exercise.',hint:'Choose a category and link a skill if it fits.',page:'missions',type:'mission',items:missions,key:missionKey,label:'Create a mission',field:'missionInput'},
 {name:'Time Capsule',title:'Make a promise to yourself',text:'Record a message for your future self and open it at least 3 months from now.',example:'I hope to have built my first Python project. I promise to keep learning.',hint:'Record your voice or write a message. Review it before sealing.',type:'capsule',label:'Create a Time Capsule'},
 {name:'Countdown',title:'What date matters to you?',text:'Add an important event or deadline so you can plan ahead.',example:'Python project submission · 3 months from now',hint:'Use the time left to plan small steps and leave room for rest.',page:'time',type:'multi-time',items:countdownItems,key:countdownKey,label:'Set a countdown',field:'countdownTitle'}
];
const FINAL_STEP=INTRO_COUNT+steps.length;

function styles(){if(get('fj-style'))return;const s=make('style');s.id='fj-style';s.textContent=`
.fj-dialog{--fj-bg:var(--premium-bg,var(--so-bg,#0b1018));--fj-panel:var(--premium-surface,var(--so-panel,#151b26));--fj-text:var(--premium-text,var(--so-text,#edf1f9));--fj-accent:var(--premium-accent,var(--so-button,#8cb6ef));--fj-edge:color-mix(in srgb,var(--fj-text) 13%,transparent);position:fixed;inset:0;margin:auto;padding:0;border:1px solid var(--fj-edge);border-radius:16px;background:var(--fj-panel);color:var(--fj-text);width:min(440px,calc(100% - 28px));max-height:calc(100dvh - 28px);overflow:auto;box-shadow:0 20px 80px #0007;font-family:inherit;box-sizing:border-box;}
.fj-dialog::backdrop{background:#060914bd;backdrop-filter:blur(8px)}.fj-dialog *{box-sizing:border-box;min-width:0;}.fj-body{padding:20px;display:grid;gap:14px;}.fj-head{display:flex;justify-content:space-between;align-items:center;gap:12px;}.fj-kicker{font-size:10px;letter-spacing:.17em;font-weight:650;color:var(--fj-accent);}.fj-dialog h2{font-size:24px;line-height:1.15;letter-spacing:-.035em;margin:4px 0 0;color:inherit;}.fj-dialog p{margin:0;font-size:13px;line-height:1.55;color:inherit;}.fj-muted{opacity:.7;font-size:11px!important;}.fj-btn{font:inherit;font-size:13px;font-weight:600;border:1px solid var(--fj-edge);color:inherit;background:color-mix(in srgb,var(--fj-text) 4%,transparent);min-height:42px;width:100%;border-radius:7px;padding:10px 12px;cursor:pointer;}.fj-btn.fj-primary{background:var(--fj-accent);color:var(--fj-bg);border-color:transparent;}.fj-btn.fj-quiet{background:transparent;opacity:.8;}.fj-close{background:transparent;border:1px solid var(--fj-edge);border-radius:7px;color:inherit;width:32px;height:32px;font-size:21px;cursor:pointer;padding:0;flex:none;}.fj-dialog button:focus-visible{outline:2px solid var(--fj-accent);outline-offset:2px;}.fj-row{display:flex;align-items:center;gap:8px;}.fj-row>*{flex:1;}.fj-steps{display:flex;gap:5px;}.fj-steps i{height:3px;background:var(--fj-edge);flex:1;border-radius:2px;}.fj-steps .done{background:var(--fj-accent);}.fj-example{padding:12px;border-left:2px solid var(--fj-accent);background:color-mix(in srgb,var(--fj-accent) 7%,transparent);font-size:13px;}.fj-launch{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;margin:8px 0;border:1px solid var(--premium-line,#ffffff16);border-radius:8px;background:var(--premium-surface,var(--so-panel,#151b26));color:var(--premium-text,var(--so-text,#e8edf9));font:inherit;text-align:left;cursor:pointer;}.fj-launch strong{font-size:13px;font-weight:650;}.fj-launch small{display:block;font-size:10px;opacity:.65;line-height:1.3;margin-top:3px;}.fj-launch .fj-symbol{font-size:22px;color:var(--premium-accent,var(--so-button,#8cb6ef));}.fj-launch .fj-arrow{margin-left:auto;opacity:.65;font-size:18px;}.fj-trial{--fj-blue:#8cddff;width:min(480px,calc(100% - 24px));background:#080f1b;color:#e4f2ff;border-color:#36536c;}.fj-trial .fj-body{padding:16px;gap:12px;}.fj-trial .fj-kicker{color:#8cddff;}.fj-trial .fj-close{border-color:#ffffff20;}.fj-scene{position:relative;overflow:hidden;aspect-ratio:1.14;border:1px solid #25364e;border-radius:9px;background:#07111d;}.fj-scene{touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;}.fj-scene svg{display:block;width:100%;height:100%;}.fj-hammer-art{transform-box:view-box;transform-origin:180px 175px;}.fj-lightning{opacity:0;stroke-dasharray:240;stroke-dashoffset:240;}.fj-aura{opacity:.08;}.fj-dust{opacity:0;}.fj-trial .fj-hold{position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:#132637;color:#b9e6ff;border-color:#365b78;}.fj-hold span{position:relative;z-index:1;}.fj-hold::before{content:'';position:absolute;inset:0;transform:scaleX(0);transform-origin:left;background:#74cfff39;}.fj-trial.is-holding .fj-hold::before{animation:fj-charge 1.4s linear forwards;}.fj-trial.is-holding .fj-aura{animation:fj-glow 1.4s ease forwards;}.fj-trial.is-holding .fj-hammer-art{animation:fj-strain 1.4s ease forwards;}.fj-trial.is-holding .fj-lightning{animation:fj-spark 1.4s ease forwards;}.fj-trial.is-lifting .fj-hammer-art{animation:fj-lift 2.6s cubic-bezier(.2,.55,.25,1) forwards;}.fj-trial.is-lifting .fj-aura{animation:fj-glow 2.6s ease forwards;}.fj-trial.is-lifting .fj-lightning{animation:fj-spark 2.6s ease forwards;}.fj-trial.is-lifting .fj-dust{animation:fj-dust 2.6s ease forwards;}.fj-trial.is-lifted .fj-hammer-art{transform:translateY(-65px) rotate(180deg);}.fj-trial.is-lifted .fj-aura{opacity:.7;}.fj-trial.is-lifted .fj-lightning{opacity:.55;stroke-dashoffset:0;}.fj-trial.is-grounded .fj-hammer-art{transform:none;}.fj-trial .fj-result{display:grid;gap:8px;}.fj-trial .fj-result h3{font-size:18px;color:#a7e4ff;margin:0;}.fj-paths{display:grid;gap:6px;}.fj-path{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 9px;background:#102031;border:1px solid #263d54;border-radius:5px;font-size:12px;}.fj-path b{font-variant-numeric:tabular-nums;white-space:nowrap;color:#a7d9ff;}.fj-path.is-met b{color:#a7e7c5;}.fj-trial .fj-hold:disabled{opacity:.6;cursor:default;}
@keyframes fj-charge{to{transform:scaleX(1)}}@keyframes fj-glow{0%{opacity:.08}60%{opacity:.6}100%{opacity:.85}}@keyframes fj-strain{0%,100%{transform:translateX(0)}25%{transform:translateX(-1px) rotate(-.7deg)}50%{transform:translateX(1px) rotate(.7deg)}75%{transform:translateX(-1px)}}@keyframes fj-spark{0%{opacity:0;stroke-dashoffset:240}45%{opacity:.35;stroke-dashoffset:100}100%{opacity:.85;stroke-dashoffset:0}}@keyframes fj-lift{0%{transform:none}22%{transform:translateY(-8px) rotate(-3deg)}53%{transform:translateY(-48px) rotate(-7deg)}80%{transform:translateY(-65px) rotate(115deg)}100%{transform:translateY(-65px) rotate(180deg)}}@keyframes fj-dust{0%{opacity:0;transform:translateY(0)}35%{opacity:.7}100%{opacity:0;transform:translateY(-38px)}}
/* Compact tutorial and cinematic hammer stages. */
.fj-trial .fj-body{padding:12px;gap:8px;}.fj-trial h2{font-size:21px;}.fj-trial .fj-scene{aspect-ratio:1.14;max-height:43dvh;}.fj-trial .fj-paths{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;}.fj-trial .fj-path{padding:7px;gap:4px;font-size:10px;}.fj-trial .fj-result{gap:5px;}.fj-trial .fj-result h3{font-size:16px;}.fj-trial .fj-result:empty,.fj-trial .fj-music[hidden]{display:none!important;}.fj-trial .fj-quiet{min-height:32px;font-size:11px;padding:5px;}.fj-trial .fj-count{display:flex;justify-content:space-between;gap:6px;}
.fj-trial.is-holding .fj-hold::before,.fj-trial.is-holding .fj-aura,.fj-trial.is-holding .fj-hammer-art,.fj-trial.is-holding .fj-lightning{animation-duration:1.8s;}
.fj-trial.is-lifting .fj-hammer-art{animation:fj-lift-long 6.8s ease-in-out forwards;}.fj-trial.is-lifting.is-stumble .fj-hammer-art{animation:fj-lift-stumble 8.4s ease-in-out forwards;}.fj-trial.is-lifting .fj-aura,.fj-trial.is-lifting .fj-lightning,.fj-trial.is-lifting .fj-dust{animation-duration:6.8s;}.fj-trial.is-lifting.is-stumble .fj-aura,.fj-trial.is-lifting.is-stumble .fj-lightning,.fj-trial.is-lifting.is-stumble .fj-dust{animation-duration:8.4s;}
.fj-trial.is-failing .fj-hammer-art{animation:fj-fail 3s ease-in-out forwards;}.fj-trial.is-failing .fj-aura,.fj-trial.is-failing .fj-lightning{animation:fj-fade-force 3s ease-in-out forwards;}.fj-trial.is-failing .fj-dust{animation:fj-dust 3s ease forwards;}
@keyframes fj-lift-long{0%{transform:none}10%{transform:translate(-1px,-1px) rotate(-1deg)}19%{transform:translate(1px,-3px) rotate(1deg)}32%{transform:translateY(-12px) rotate(-3deg)}51%{transform:translateY(-37px) rotate(-8deg)}67%{transform:translateY(-65px) rotate(-10deg)}83%{transform:translateY(-65px) rotate(100deg)}100%{transform:translateY(-65px) rotate(180deg)}}
@keyframes fj-lift-stumble{0%{transform:none}12%{transform:translateY(-5px) rotate(-2deg)}26%{transform:translateY(-22px) rotate(-5deg)}34%{transform:translateY(0) rotate(0)}40%{transform:translateX(1px)}46%{transform:translateX(-1px)}58%{transform:translateY(-25px) rotate(-6deg)}74%{transform:translateY(-65px) rotate(-10deg)}88%{transform:translateY(-65px) rotate(105deg)}100%{transform:translateY(-65px) rotate(180deg)}}
@keyframes fj-fail{0%,100%{transform:none}18%{transform:translateX(-1px) rotate(-1deg)}35%{transform:translateY(-6px) rotate(-2deg)}51%{transform:translateY(-9px) rotate(2deg)}65%{transform:none}72%{transform:translateX(1px)}80%{transform:translateX(-1px)}}
@keyframes fj-fade-force{0%,100%{opacity:.08;stroke-dashoffset:240}36%{opacity:.65;stroke-dashoffset:0}60%{opacity:.45;stroke-dashoffset:0}}
@media(prefers-reduced-motion:reduce){.fj-trial *,.fj-trial *::before{animation-duration:.001s!important;transition:none!important;}.fj-trial.is-holding .fj-hold::before{transform:scaleX(1);}}
@media(max-width:350px){.fj-body{padding:14px;gap:10px;}.fj-trial .fj-body{padding:12px;}.fj-dialog h2{font-size:21px;}}

/* Fullscreen trial: no modal frame; the onboarding dialog is unaffected. */
#fj-hammer.fj-trial{position:fixed;inset:0;margin:0;width:100%;height:100dvh;max-width:none;max-height:none;border:0;border-radius:0;background:radial-gradient(ellipse at 50% 38%,#152c46 0%,#080f1b 56%,#040910 100%);box-shadow:none;overflow:auto;overscroll-behavior:contain;}
#fj-hammer .fj-body{display:flex;flex-direction:column;gap:9px;width:100%;min-height:100%;height:100%;max-width:840px;margin:auto;padding:max(12px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));}
#fj-hammer .fj-head{flex:none;position:relative;z-index:2;}#fj-hammer .fj-head h2{font-size:23px;margin:2px 0 0;}#fj-hammer .fj-kicker{font-size:9px;letter-spacing:.18em;}
#fj-hammer .fj-scene{flex:1 1 0;min-height:190px;height:auto;max-height:none;aspect-ratio:auto;border:0;border-radius:0;background:none;display:flex;align-items:center;justify-content:center;position:relative;padding:54px 0 0;}
#fj-hammer .fj-scene svg{width:100%;height:100%;max-height:100%;min-height:0;object-fit:contain;display:block;filter:drop-shadow(0 12px 30px #0004);}
#fj-hammer .fj-controls{flex:none;display:grid;gap:7px;width:min(100%,500px);margin:0 auto;}
#fj-hammer .fj-count{font-size:11px!important;letter-spacing:.07em;color:#a2cce6;opacity:1;}
#fj-hammer .fj-path{padding:9px 10px;font-size:11px;background:#12233796;border-color:#6aa5ce25;border-radius:6px;}
#fj-hammer .fj-hold{min-height:46px;letter-spacing:.035em;}#fj-hammer .fj-accessible{min-height:33px;}
#fj-hammer .fj-result{position:absolute;top:max(5px,calc(50% - min(44vw,340px) - 32px));left:50%;transform:translateX(-50%);z-index:3;width:max-content;max-width:92%;padding:12px 19px;background:#e4f4ff;color:#17314a;border:1px solid #f3fbff;border-radius:21px;box-shadow:0 0 28px #70c5ff38;text-align:center;pointer-events:none;gap:2px;}
#fj-hammer .fj-result::after{content:'';position:absolute;left:50%;bottom:-7px;width:13px;height:13px;transform:translateX(-50%) rotate(45deg);background:#e4f4ff;border-right:1px solid #f3fbff;border-bottom:1px solid #f3fbff;}
#fj-hammer .fj-result h3{color:#17314a;font-size:18px;letter-spacing:-.02em;line-height:1.2;}#fj-hammer .fj-result p{color:#34526a;opacity:1;font-size:10px!important;}
#fj-hammer .fj-result:not(:empty){animation:fj-cloud-in .45s ease both;}@keyframes fj-cloud-in{from{opacity:0;transform:translate(-50%,8px) scale(.96)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
@media(max-height:500px) and (orientation:landscape){#fj-hammer .fj-body{height:auto;min-height:100%;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(220px,1fr);align-items:center;}#fj-hammer .fj-head{grid-column:1/-1;}#fj-hammer .fj-scene{min-height:245px;height:calc(100dvh - 80px);padding-top:47px;}#fj-hammer .fj-controls{align-self:center;}}


/* Single-screen First Journey. The host app's normal forms stay unchanged. */
#fj-onboarding{
 --fj-page:var(--fj-bg);--fj-rule:color-mix(in srgb,var(--fj-text) 13%,transparent);
 --fj-muted:color-mix(in srgb,var(--fj-text) 76%,transparent);--fj-tint:color-mix(in srgb,var(--fj-accent) 13%,transparent);
 --fj-surface:color-mix(in srgb,var(--fj-text) 5%,var(--fj-page));
 --fj-side:clamp(17px,5.6vw,30px);--fj-gap:clamp(10px,2.2dvh,21px);
 position:fixed;inset:0;margin:auto;padding:0;width:min(540px,calc(100% - 32px));
 height:min(780px,calc(100dvh - 32px));max-width:none;max-height:none;overflow:hidden;
 border:1px solid var(--fj-rule);border-radius:18px;
 background:radial-gradient(ellipse at 50% 0%,var(--fj-tint),transparent 42%),var(--fj-page);
 color:var(--fj-text);
}
#fj-onboarding .fj-body{height:100%;min-height:0;padding:0;gap:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden;}
#fj-onboarding .fj-shell-head{padding:12px var(--fj-side) 4px;display:grid;gap:5px;}
#fj-onboarding .fj-shell-top{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;}
#fj-onboarding .fj-brand{text-align:center;font-size:15px;font-weight:750;letter-spacing:-.025em;}
#fj-onboarding .fj-shell-top .fj-btn{width:44px;height:44px;min-height:44px;padding:0;display:grid;place-items:center;border:0;background:transparent;color:var(--fj-text);border-radius:50%;font-size:25px;line-height:1;box-shadow:none;}
#fj-onboarding .fj-shell-top .fj-btn[hidden]{visibility:hidden;display:grid;}
#fj-onboarding .fj-progress{display:grid;gap:7px;}
#fj-onboarding .fj-progress-label{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:600;color:var(--fj-muted);}
#fj-onboarding .fj-progress-label strong{font-weight:650;color:var(--fj-text);}
#fj-onboarding .fj-progress-track{display:flex;gap:4px;}
#fj-onboarding .fj-progress-track span{flex:1;height:3px;border-radius:2px;background:var(--fj-rule);}
#fj-onboarding .fj-progress-track .is-current{background:var(--fj-accent);}
#fj-onboarding .fj-progress-track .is-past{background:color-mix(in srgb,var(--fj-accent) 55%,transparent);}
#fj-onboarding .fj-viewport{position:relative;min-height:0;min-width:0;display:grid;grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr);place-items:center;overflow:hidden;padding:6px var(--fj-side);}
#fj-onboarding .fj-content{min-width:0;width:100%;max-width:440px;display:flex;flex-direction:column;gap:var(--fj-gap);transform:scale(var(--fj-fit,1));transform-origin:center center;}
#fj-onboarding .fj-content>*{flex:none;}
#fj-onboarding .fj-headline{display:grid;gap:8px;text-align:center;}
#fj-onboarding .fj-section-name{color:var(--fj-accent);font-size:11px;line-height:1.3;font-weight:750;letter-spacing:.12em;text-transform:uppercase;}
#fj-onboarding h2.fj-screen-title{font-size:clamp(27px,7.6vw,38px);line-height:1.09;letter-spacing:-.048em;font-weight:730;margin:0;text-wrap:balance;overflow-wrap:anywhere;color:var(--fj-text);outline:none;}
#fj-onboarding p{margin:0;line-height:1.45;}
#fj-onboarding .fj-lead{font-size:14px;color:var(--fj-muted);line-height:1.5;text-wrap:pretty;}
#fj-onboarding .fj-story{display:grid;gap:12px;}
#fj-onboarding .fj-cycle{display:grid;grid-template-columns:minmax(0,1fr) 13px minmax(0,1fr) 13px minmax(0,1fr);align-items:stretch;gap:4px;}
#fj-onboarding .fj-cycle-node{display:grid;align-content:center;justify-items:center;gap:7px;text-align:center;min-width:0;background:var(--fj-surface);border:1px solid var(--fj-rule);border-radius:10px;padding:12px 4px;font-size:12px;line-height:1.25;font-weight:650;overflow-wrap:anywhere;}
#fj-onboarding .fj-cycle-node:nth-of-type(3){background:var(--fj-tint);border-color:color-mix(in srgb,var(--fj-accent) 36%,transparent);}
#fj-onboarding .fj-cycle-node .fj-mark{font-size:21px;line-height:1;color:var(--fj-accent);}
#fj-onboarding .fj-cycle-arrow{display:grid;place-items:center;color:var(--fj-muted);font-size:13px;}
#fj-onboarding .fj-insight-list{display:grid;gap:0;}
#fj-onboarding .fj-insight-row{display:grid;grid-template-columns:30px 1fr;align-items:center;gap:12px;padding:10px 0;}
#fj-onboarding .fj-insight-row:not(:last-child){border-bottom:1px solid var(--fj-rule);}
#fj-onboarding .fj-mark{color:var(--fj-accent);font-size:20px;line-height:1;}
#fj-onboarding .fj-insight-row .fj-mark{display:grid;place-items:center;width:30px;height:30px;background:var(--fj-tint);border-radius:8px;}
#fj-onboarding .fj-insight-row strong{font-size:14px;font-weight:680;line-height:1.3;color:var(--fj-text);}
#fj-onboarding .fj-insight-row p{font-size:12px;line-height:1.4;color:var(--fj-muted);margin-top:2px;}
#fj-onboarding .fj-note{font-size:13px;text-align:center;color:var(--fj-muted);text-wrap:pretty;}
#fj-onboarding .fj-example-v3{display:grid;gap:12px;background:var(--fj-tint);border:1px solid color-mix(in srgb,var(--fj-accent) 26%,transparent);border-radius:12px;padding:17px 18px;}
#fj-onboarding .fj-example-label{display:flex;gap:8px;align-items:center;}
#fj-onboarding .fj-example-label .fj-mark{font-size:22px;display:grid;place-items:center;width:35px;height:35px;border-radius:8px;background:var(--fj-page);}
#fj-onboarding .fj-example-label small{font-size:11px;text-transform:uppercase;letter-spacing:.07em;font-weight:700;color:var(--fj-muted);}
#fj-onboarding .fj-example-v3>strong{font-size:19px;font-weight:650;line-height:1.3;letter-spacing:-.025em;overflow-wrap:anywhere;}
#fj-onboarding .fj-success-line,#fj-onboarding .fj-toast{font-size:12px;color:var(--fj-accent);text-align:center;font-weight:600;overflow-wrap:anywhere;}
#fj-onboarding .fj-success-line::before{content:'✓ ';font-weight:750;}
#fj-onboarding .fj-existing{display:flex;align-items:center;flex-wrap:wrap;gap:6px;border-top:1px solid var(--fj-rule);padding-top:10px;}
#fj-onboarding .fj-existing strong{font-size:12px;flex:1 1 100%;color:var(--fj-muted);}
#fj-onboarding .fj-existing .fj-btn{flex:1 1 110px;min-height:44px;}
#fj-onboarding .fj-select{min-height:44px;flex:1 1 100px;max-width:100%;background:var(--fj-surface);border:1px solid var(--fj-rule);border-radius:8px;color:var(--fj-text);font:inherit;font-size:16px;padding:7px;}
#fj-onboarding .fj-btn{font:inherit;font-size:14px;font-weight:650;min-height:44px;border-radius:8px;box-shadow:none;cursor:pointer;}
#fj-onboarding .fj-secondary{display:grid;gap:6px;}
#fj-onboarding .fj-why{display:grid;gap:5px;}
#fj-onboarding .fj-why strong{font-size:15px;}
#fj-onboarding .fj-why p{font-size:13px;color:var(--fj-muted);}
#fj-onboarding .fj-reflect{display:grid;gap:9px;}
#fj-onboarding .fj-reflect>strong{display:none;}
#fj-onboarding .fj-reflect-options{display:grid;gap:7px;}
#fj-onboarding .fj-chip{background:var(--fj-surface);border:1px solid var(--fj-rule);text-align:left;color:var(--fj-text);min-height:44px;padding:10px 13px;}
#fj-onboarding .fj-chip[aria-pressed=true]{background:var(--fj-tint);border-color:var(--fj-accent);}
#fj-onboarding .fj-reflect-result{font-size:13px;color:var(--fj-muted);min-height:36px;}
#fj-onboarding .fj-reflect-result:empty{display:none;}
#fj-onboarding .fj-research{display:grid;gap:3px;}
#fj-onboarding .fj-research a{display:flex;align-items:center;min-height:44px;color:var(--fj-accent);text-decoration:none;font-size:13px;line-height:1.35;padding:7px 0;border-bottom:1px solid var(--fj-rule);}
#fj-onboarding .fj-research a::after{content:'↗';margin-left:auto;padding-left:8px;}
#fj-onboarding .fj-inline-action{color:var(--fj-accent);background:transparent;border:0;text-align:center;min-height:44px;padding:6px;}
#fj-onboarding .fj-welcome-visual{display:grid;gap:6px;}
#fj-onboarding .fj-welcome-row{display:grid;grid-template-columns:38px 1fr;align-items:center;gap:11px;padding:10px 12px;background:var(--fj-surface);border:1px solid var(--fj-rule);border-radius:10px;}
#fj-onboarding .fj-welcome-row .fj-mark{width:38px;height:38px;display:grid;place-items:center;background:var(--fj-tint);border-radius:8px;}
#fj-onboarding .fj-welcome-row strong{font-size:14px;}
#fj-onboarding .fj-welcome-row p{font-size:12px;color:var(--fj-muted);margin-top:2px;line-height:1.3;}
#fj-onboarding .fj-footer{padding:8px var(--fj-side) 12px;display:grid;gap:3px;}
#fj-onboarding .fj-footer .fj-primary{display:flex;align-items:center;justify-content:center;position:relative;text-align:center;min-height:52px;width:100%;padding:10px 34px;font-size:15px;font-weight:730;border-radius:9px;}
#fj-onboarding .fj-footer .fj-primary::after{content:'→';position:absolute;right:13px;font-size:19px;font-weight:500;}
#fj-onboarding .fj-footer .fj-row{display:flex;justify-content:center;gap:6px;}
#fj-onboarding .fj-footer .fj-link-btn{background:none;border:0;min-height:44px;width:auto;flex:1 1 0;color:var(--fj-muted);font-size:12px;line-height:1.2;padding:6px 3px;}
#fj-onboarding .fj-status{font-size:12px;line-height:1.35;text-align:center;color:var(--fj-text);overflow-wrap:anywhere;}
#fj-onboarding .fj-btn:focus-visible,#fj-onboarding a:focus-visible,#fj-onboarding select:focus-visible{outline:2px solid var(--fj-accent);outline-offset:2px;}
#fj-onboarding .fj-btn:disabled{opacity:.6;cursor:default;}
@media(max-width:700px),(max-height:550px) and (pointer:coarse){
 #fj-onboarding{width:100%;height:100vh;height:100dvh;border:0;border-radius:0;margin:0;}
 #fj-onboarding .fj-shell-head{padding-top:max(6px,env(safe-area-inset-top));}
 #fj-onboarding .fj-shell-head,#fj-onboarding .fj-viewport,#fj-onboarding .fj-footer{padding-left:max(var(--fj-side),env(safe-area-inset-left));padding-right:max(var(--fj-side),env(safe-area-inset-right));}
 #fj-onboarding .fj-footer{padding-bottom:max(10px,env(safe-area-inset-bottom));}
}
@media(max-height:670px){#fj-onboarding{--fj-gap:10px;}#fj-onboarding h2.fj-screen-title{font-size:clamp(25px,7vw,31px);}#fj-onboarding .fj-headline{gap:5px;}#fj-onboarding .fj-insight-row{padding:7px 0;}#fj-onboarding .fj-example-v3{padding:12px 14px;gap:8px;}#fj-onboarding .fj-example-v3>strong{font-size:17px;}#fj-onboarding .fj-welcome-row{padding:8px 10px;}}
@media(max-height:480px) and (orientation:landscape){
 #fj-onboarding{width:min(100%,850px);height:100dvh;border-radius:0;--fj-gap:9px;}
 #fj-onboarding .fj-shell-head{gap:3px;padding-top:max(0px,env(safe-area-inset-top));padding-bottom:2px;}
 #fj-onboarding .fj-viewport{padding-top:1px;padding-bottom:1px;}
 #fj-onboarding .fj-content{max-width:740px;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:10px 20px;}
 #fj-onboarding .fj-content .fj-headline{grid-column:1;grid-row:1/span 8;text-align:left;}
 #fj-onboarding .fj-content>*:not(.fj-headline){grid-column:2;}
 #fj-onboarding .fj-footer{grid-template-columns:1fr 1fr;align-items:center;padding-top:3px;}
 #fj-onboarding .fj-footer>.fj-status{grid-column:1/-1;}
 #fj-onboarding .fj-footer .fj-primary{min-height:44px;}
 #fj-onboarding .fj-insight-row{padding:4px 0;}
}


#fj-onboarding .fj-reading{display:grid;gap:12px;}
#fj-onboarding .fj-reading p{font-size:14px;line-height:1.58;color:var(--fj-text);}
#fj-onboarding .fj-reading .fj-note{font-size:13px;color:var(--fj-muted);text-align:left;}
#fj-onboarding .fj-intro-links{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;}
#fj-onboarding .fj-intro-links .fj-btn{flex:1 1 auto;width:auto;min-height:44px;font-size:13px;padding:7px 6px;}
#fj-onboarding .fj-detail-progress{text-align:center;font-size:11px;color:var(--fj-muted);}
@media(max-height:670px){#fj-onboarding .fj-reading{gap:9px;}#fj-onboarding .fj-reading p{font-size:13px;line-height:1.5;}}

/* Navigation and account entry points. */
.top-navbar #fj-hammer-launch{display:grid;place-items:center;flex:0 0 auto;width:40px;height:40px;padding:0;margin:0;border:0;background:transparent;border-radius:8px;cursor:pointer;}
.top-navbar #fj-hammer-launch{position:relative;}
.top-navbar #fj-hammer-launch.is-tier-ready::after{content:'';position:absolute;top:5px;right:4px;width:7px;height:7px;border-radius:50%;background:#ff4141;box-shadow:0 0 0 1px var(--so-panel,#121722);pointer-events:none;}
#fj-hammer-launch svg{width:21px;height:21px;display:block;stroke:currentColor;fill:none;}
.top-navbar #fj-hammer-launch:focus-visible,#account #fj-guide-launch:focus-visible{outline:2px solid currentColor;outline-offset:2px;}
@media(max-width:480px){.top-navbar:has(#fj-hammer-launch) .nav-right .top-nav-action{width:clamp(28px,8.5vw,40px);height:40px;flex:0 0 auto;margin-right:0;display:grid;place-items:center;}.top-navbar:has(#fj-hammer-launch) .nav-right .top-nav-action-icon{font-size:18px;}.top-navbar:has(#fj-hammer-launch) .nav-left{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.top-navbar #fj-hammer-launch svg{width:19px;height:19px;}}
#account #fj-guide-launch{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;margin:8px 0 14px;padding:9px 12px;border:1px solid var(--premium-line,color-mix(in srgb,currentColor 13%,transparent));border-radius:8px;background:color-mix(in srgb,var(--so-text,var(--premium-text,#e8edf9)) 4%,transparent);color:var(--so-text,var(--premium-text,#e8edf9));font:inherit;text-align:left;cursor:pointer;box-shadow:none;}
#fj-guide-launch svg{width:19px;height:19px;flex:none;stroke:currentColor;fill:none;color:var(--premium-accent,var(--so-button,currentColor));}
#fj-guide-launch .fj-guide-label{flex:1;font-size:13px;font-weight:600;line-height:1.3;}
#fj-guide-launch .fj-guide-arrow{width:14px;height:14px;opacity:.65;}

/* Full-screen Mjolnir: the scene is the screen and the HUD has no panels. */
#fj-hammer.fj-trial {
 --mj-accent:var(--so-button,var(--primary,var(--premium-accent,#71baff)));
 --mj-text:#f2f6ff;
 position:fixed;inset:0;margin:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;padding:0;border:0;border-radius:0;box-shadow:none;overflow:hidden;overscroll-behavior:none;background:#060911;color:var(--mj-text);
}
#fj-hammer.fj-trial::backdrop{background:#060911;backdrop-filter:none}
#fj-hammer .fj-body{display:block;position:relative;isolation:isolate;width:100%;height:100%;min-height:0;max-width:none;max-height:none;margin:0;padding:0;overflow:hidden;background:transparent}
#fj-hammer .fj-scene,#fj-hammer .fj-scene.fj-3d-active{position:absolute;inset:0;z-index:0;width:100%;height:100%;min-height:0;max-height:none;aspect-ratio:auto;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;isolation:isolate;background:radial-gradient(ellipse at 50% 43%,#14223a,#060911 76%);cursor:grab}
#fj-hammer .fj-scene>svg{display:block;position:absolute;inset:0;width:100%;height:100%;max-height:none;min-height:0;object-fit:contain;filter:none}
#fj-hammer .fj-scene .fj-3d-stage{position:absolute;inset:0;z-index:1;width:100%;height:100%;overflow:hidden;pointer-events:none;min-width:0}
#fj-hammer .fj-scene.fj-3d-active>svg{visibility:hidden}
#fj-hammer .fj-scene::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,#05070d62,transparent 17%,transparent 59%,#05070d8c 82%,#05070de0),radial-gradient(ellipse at 50% 43%,transparent 37%,#04070c22 74%,#04070c55)}
/* Floating header; no toolbar background. */
#fj-hammer .fj-head{position:absolute;inset:max(11px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) auto max(14px,env(safe-area-inset-left));z-index:4;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:0;border:0;background:transparent;box-shadow:none}
#fj-hammer .fj-head h2{font-size:clamp(19px,4vw,25px);font-weight:750;letter-spacing:.035em;margin:0;color:var(--mj-text);text-shadow:0 2px 12px #000b}
#fj-hammer .fj-head .fj-kicker{display:none}
#fj-hammer .fj-head .fj-close{width:44px;height:44px;min-height:44px;display:grid;place-items:center;border:0;border-radius:0;box-shadow:none;background:transparent;color:var(--mj-text);font-size:29px;line-height:1;padding:0;text-shadow:0 2px 9px #000c}
#fj-hammer .fj-controls{position:absolute;z-index:3;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(calc(100% - 40px),470px);margin:0;padding:0;display:grid;gap:8px;background:transparent;border:0;border-radius:0;box-shadow:none;text-shadow:0 2px 10px #000c;color:var(--mj-text)}
#fj-hammer .fj-count{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:17px;padding:0;margin:0;font-size:11px!important;letter-spacing:.045em;color:#e1e9f5;opacity:1;background:transparent}
#fj-hammer .fj-count span:first-child{font-size:12px;font-weight:750;color:var(--mj-text);letter-spacing:.04em}
#fj-hammer .fj-count span:last-child{color:#b8c6db;font-size:10px;letter-spacing:.03em}
#fj-hammer .fj-paths{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px;row-gap:7px;margin:0;padding:0;background:transparent;border:0}
#fj-hammer .fj-path{position:relative;display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:27px;padding:2px 0 6px;margin:0;border:0;border-radius:0;background:transparent;box-shadow:none;font-size:11px;line-height:1.2;color:#e5ebf5}
#fj-hammer .fj-path::after{content:'';position:absolute;bottom:0;left:0;right:0;height:1px;background:linear-gradient(90deg,var(--mj-accent) var(--fj-path-progress,0%),#e9f2ff30 var(--fj-path-progress,0%));pointer-events:none}
#fj-hammer .fj-path b{font-size:11px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;color:#f0f5ff;text-shadow:0 2px 9px #000c}
#fj-hammer .fj-path.is-met b{color:color-mix(in srgb,var(--mj-accent) 40%,#fff)}
/* The lift button is an outlined action over the scene, not a card. */
#fj-hammer .fj-controls .fj-hold{position:relative;display:grid;place-items:center;min-height:47px;width:100%;margin:3px 0 0;padding:8px 14px;border:1px solid color-mix(in srgb,var(--mj-accent) 70%,#fff 15%);border-radius:5px;background:transparent;box-shadow:none;color:var(--mj-text);font-size:14px;font-weight:760;letter-spacing:.06em;text-shadow:0 2px 10px #000c;overflow:hidden}
#fj-hammer .fj-controls .fj-hold::before{top:auto;bottom:0;left:0;right:0;height:2px;background:var(--mj-accent);transform:scaleX(0);transform-origin:left}
#fj-hammer:has(.fj-3d-active).is-holding .fj-hold::before{animation-duration:4.75s}
#fj-hammer .fj-controls .fj-hold:disabled{opacity:.7}
#fj-hammer .fj-controls .fj-accessible,#fj-hammer .fj-controls .fj-music{display:block;min-height:34px;margin:0;padding:5px 8px;border:0;border-radius:0;background:transparent;box-shadow:none;font-size:11px;font-weight:650;color:#d5deed;text-shadow:0 2px 10px #000b}
#fj-hammer .fj-controls .fj-music[hidden]{display:none!important}
#fj-hammer .fj-controls .fj-result{position:static;transform:none;inset:auto;display:grid;gap:3px;width:100%;max-width:none;margin:0 0 8px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;pointer-events:none;text-align:center;animation:none}
#fj-hammer .fj-controls .fj-result:empty{display:none}
#fj-hammer .fj-controls .fj-result::after{display:none}
#fj-hammer .fj-controls .fj-result h3{font-size:clamp(27px,6.7vw,43px);font-weight:850;line-height:1.05;letter-spacing:-.025em;margin:0;color:var(--mj-text);text-shadow:0 0 26px var(--mj-accent),0 4px 16px #000b}
#fj-hammer .fj-controls .fj-result p{font-size:12px!important;letter-spacing:.035em;color:#e0e9f7;opacity:1}
#fj-hammer .fj-head h2,#fj-hammer .fj-count,#fj-hammer .fj-paths,#fj-hammer .fj-accessible{transition:opacity .3s ease}
#fj-hammer.is-lifting .fj-head h2,#fj-hammer.is-failing .fj-head h2,#fj-hammer.is-lifting .fj-count,#fj-hammer.is-lifting .fj-paths,#fj-hammer.is-failing .fj-count,#fj-hammer.is-failing .fj-paths,#fj-hammer.is-lifting .fj-accessible,#fj-hammer.is-failing .fj-accessible{opacity:0;pointer-events:none}
#fj-hammer .fj-head button:focus-visible,#fj-hammer .fj-controls button:focus-visible{outline:2px solid var(--mj-accent);outline-offset:2px}
@media(max-height:690px) and (orientation:portrait){
 #fj-hammer .fj-controls{gap:5px;bottom:max(6px,env(safe-area-inset-bottom))}
 #fj-hammer .fj-path{min-height:23px}
 #fj-hammer .fj-paths{row-gap:4px}
 #fj-hammer .fj-controls .fj-hold{min-height:43px}
 #fj-hammer .fj-controls .fj-accessible,#fj-hammer .fj-controls .fj-music{min-height:29px}
 #fj-hammer .fj-controls .fj-result{margin-bottom:4px}
}
@media(max-height:510px) and (orientation:landscape){
 #fj-hammer .fj-controls{left:auto;right:max(16px,env(safe-area-inset-right));transform:none;bottom:max(8px,env(safe-area-inset-bottom));width:min(37vw,330px);gap:5px}
 #fj-hammer .fj-paths{column-gap:12px;grid-template-columns:1fr;row-gap:3px}
 #fj-hammer .fj-path{min-height:22px}
 #fj-hammer .fj-controls .fj-result h3{font-size:24px}
 #fj-hammer .fj-controls .fj-hold{min-height:42px}
 #fj-hammer .fj-controls .fj-accessible,#fj-hammer .fj-controls .fj-music{min-height:28px}
}
@media(prefers-reduced-motion:reduce){#fj-hammer .fj-head h2,#fj-hammer .fj-count,#fj-hammer .fj-paths,#fj-hammer .fj-accessible{transition:none}#fj-hammer:has(.fj-3d-active).is-holding .fj-hold::before{animation-duration:.001s!important}}
`;document.head.append(s);}
function dialog(id,cls=''){const d=make('dialog','fj-dialog '+cls);d.id=id;const body=make('div','fj-body');d.append(body);document.body.append(d);return [d,body];}
function title(container,kicker,name,close){const h=make('h2','',name);h.id=container.parentElement.id+'-title';container.parentElement.setAttribute('aria-labelledby',h.id);container.append(add(make('div','fj-head'),add(make('div'),make('div','fj-kicker',kicker),h),button('×',close,'fj-close')));container.querySelector('.fj-close').setAttribute('aria-label','Close');}
function enterApp(){
 if(guide?.open)guide.close();
 try{window.showPage?.('missions');}catch{}
}
function finishGuide(openApp=false){
 journeyFitObserver?.disconnect();journeyFitObserver=null;
 resumeObserver?.disconnect();resumeObserver=null;
 const saved=save({status:'done',flow:FLOW_VERSION});
 // Only successful completion opens Missions. Dismiss and skip-setup simply close.
 if(openApp===true&&!saved){
  const {content,footer}=frame('Setup','You are ready to start','Your goals, skills and other data are still there.',false);
  content.append(make('p','fj-status','Setup could not be marked as complete. You can still use StandOut.'));
  footer.append(button('Open StandOut',enterApp,'fj-btn fj-primary'));if(!guide.open)guide.showModal();return;
 }
 if(openApp===true)enterApp();else if(guide?.open)guide.close();
}
function restoreJourneyStep(state){
 if(state?.status!=='tutorial')return -1;
 const n=Number(state.step);
 if(!Number.isFinite(n))return 0;
 // The old sequence was goal / skill / mission / ready. Resume old partial
 // setup at the same action, or at Time Capsule if it was already ready.
 if(state.flow===FLOW_VERSION)return Math.max(0,Math.min(FINAL_STEP-1,Math.floor(n)));
 // V2 had two lessons; add the new lesson before the setup steps.
 if(state.flow===2)return n<2?Math.max(0,Math.floor(n)):Math.max(INTRO_COUNT,Math.min(FINAL_STEP-1,Math.floor(n)+INTRO_COUNT-2));
 return Math.max(INTRO_COUNT,Math.min(INTRO_COUNT+3,Math.floor(n)+INTRO_COUNT));
}
function openGuide(restart=false){
 reflectionChoice=-1;setupFeedback='';styles();
 if(!guide){[guide,guideBody]=dialog('fj-onboarding');guide.addEventListener('cancel',e=>{e.preventDefault();finishGuide();});}
 if(restart){replay=true;step=-1;selectedSkill='';}
 else{replay=false;const state=read(KEY,{});step=restoreJourneyStep(state);selectedSkill=typeof state.skill==='string'?state.skill:'';}
 renderGuide();if(!guide.open)guide.showModal();
}
function persistStep(){if(!replay)save({status:'tutorial',flow:FLOW_VERSION,step,skill:selectedSkill});}
function goBack(){
 setupFeedback='';step=Math.max(-1,step-1);
 if(step>=0)persistStep();else if(!replay)save({status:'choice',flow:FLOW_VERSION});
 renderGuide();
}
function goNext(){
 step=Math.min(FINAL_STEP,step+1);
 if(step===FINAL_STEP){finishGuide(true);return;}
 persistStep();renderGuide();
 if(!guide.open)guide.showModal();
}
function reportSetup(text){
 const old=guideBody.querySelector('.fj-status');if(old)old.remove();
 const note=make('p','fj-status',text);note.setAttribute('role','status');(guideBody.querySelector('.fj-footer')||guideBody).prepend(note);
}
function resumeGuide(text=''){
 renderGuide();if(text)reportSetup(text);if(!guide.open)guide.showModal();
}
function counts(items,key){
 const result=new Map();for(const item of items){const k=key(item);result.set(k,(result.get(k)||0)+1);}return result;
}
function addedItems(items,before,key){
 const remaining=new Map(before);return items.filter(item=>{const k=key(item),n=remaining.get(k)||0;if(n>0){remaining.set(k,n-1);return false;}return true;});
}
function afterAlert(callback){
 const alert=get('alertModal');if(!alert?.classList.contains('active')){callback();return;}
 resumeObserver?.disconnect();
 resumeObserver=new MutationObserver(()=>{if(alert.classList.contains('active'))return;resumeObserver?.disconnect();resumeObserver=null;callback();});
 resumeObserver.observe(alert,{attributes:true,attributeFilter:['class']});
}
function launchForm(info){
 const modal=get('modal');
 if(typeof window.openModal!=='function'||!modal){reportSetup('We could not open the form. You can add this later.');return;}
 const before=counts(info.items(),info.key);
 resumeObserver?.disconnect();resumeObserver=null;
 guide.close();
 try{
  window.showPage?.(info.page);window.openModal(info.type);
  if(info.type==='mission'&&selectedSkill){
   const select=get('linkedSkill');if(select&&[...select.options].some(o=>o.value===selectedSkill))select.value=selectedSkill;
  }
  if(!modal.classList.contains('active')||!get(info.field)){
   if(modal.classList.contains('active'))window.closeModal?.();
   resumeGuide('This form is unavailable right now. Try again or skip this step.');return;
  }
  resumeObserver=new MutationObserver(()=>{
   if(modal.classList.contains('active'))return;
   resumeObserver?.disconnect();resumeObserver=null;
   afterAlert(()=>{
    const created=addedItems(info.items(),before,info.key);
    if(created.length){if(info.type==='skill')selectedSkill=skillName(created.at(-1));setupFeedback=({goal:'Goal added',skill:'Skill added',mission:'Mission added','multi-time':'Countdown added'})[info.type]||'';goNext();}
    else resumeGuide('Nothing was added. You can try again or skip this step.');
   });
  });
  resumeObserver.observe(modal,{attributes:true,attributeFilter:['class']});
 }catch{
  resumeObserver?.disconnect();resumeObserver=null;
  if(modal.classList.contains('active'))window.closeModal?.();
  resumeGuide('We could not open the form. Try again or skip this step.');
 }
}
// Calendar months, clamped at month-end, not a fixed 90-day approximation.
function threeMonthDay(now=new Date()){
 const date=new Date(now.getFullYear(),now.getMonth(),1);
 date.setMonth(date.getMonth()+3);
 const last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
 date.setDate(Math.min(now.getDate(),last));
 return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}
async function launchCapsule(){
 const primary=guideBody.querySelector('.fj-primary');const original=primary?.textContent;if(primary){primary.disabled=true;primary.textContent='Opening Time Capsule…';}
 try{
  // This is an optional import: a missing capsule patch cannot break Mjolnir
  // or the rest of onboarding.
  const capsule=await import('./time-capsule/ui.js');
  if(!guide.open||steps[step-INTRO_COUNT]?.type!=='capsule'||guideBody.querySelector('.fj-primary')!==primary)return;
  if(typeof capsule.openNewTimeCapsule!=='function'){reportSetup('The Time Capsule update is not loaded yet. Reopen the app or skip this step.');return;}
  guide.close();
  const created=await capsule.openNewTimeCapsule({minimumDay:threeMonthDay()});
  if(created){setupFeedback='Time Capsule sealed';goNext();}else resumeGuide('Your Time Capsule was not saved. Try again or skip this step.');
 }catch{
  if(guide?.open)reportSetup('Time Capsule is unavailable right now. You can add one later.');
  else resumeGuide('Time Capsule is unavailable right now. You can add one later.');
 }finally{if(primary){primary.disabled=false;primary.textContent=original;}}
}
function progressHeader(){
 const intro=step<INTRO_COUNT,local=intro?step:step-INTRO_COUNT,total=intro?INTRO_COUNT:steps.length;
 const bar=make('div','fj-progress'),phase=intro?'Understand':'Set up';
 bar.setAttribute('aria-label',phase+', step '+(local+1)+' of '+total);
 const heading=add(make('div','fj-progress-label'),make('strong','',phase),make('span','',(local+1)+' of '+total));
 const track=make('div','fj-progress-track');track.setAttribute('aria-hidden','true');
 for(let i=0;i<total;i++)track.append(make('span',i===local?'is-current':i<local?'is-past':''));
 bar.append(heading,track);return bar;
}
let journeyFitObserver=null;
function frame(section,name,description,showProgress=true,backAction=null){
 journeyFitObserver?.disconnect();journeyFitObserver=null;
 guideBody.replaceChildren();guide.scrollTop=0;
 const header=make('header','fj-shell-head');
 const back=button('‹',backAction||goBack,'fj-btn fj-back');back.setAttribute('aria-label','Previous screen');back.hidden=!backAction&&(!showProgress||step<0);if(back.hidden){back.tabIndex=-1;back.setAttribute('aria-hidden','true');}
 const exit=button('×',()=>finishGuide(),'fj-btn fj-exit');exit.setAttribute('aria-label','Exit setup');
 const top=add(make('div','fj-shell-top'),back,make('span','fj-brand','StandOut'),exit);
 header.append(top);if(showProgress)header.append(progressHeader());
 const viewport=make('div','fj-viewport');
 const content=make('div','fj-content');content.setAttribute('role','region');content.setAttribute('aria-label','Setup instructions');
 const headline=make('div','fj-headline');
 const h=make('h2','fj-screen-title',name);h.id='fj-onboarding-title';h.tabIndex=-1;guide.setAttribute('aria-labelledby',h.id);
 if(section)headline.append(make('div','fj-section-name',section));headline.append(h);if(description)headline.append(make('p','fj-lead',description));content.append(headline);
 const footer=make('footer','fj-footer');
 viewport.append(content);guideBody.append(header,viewport,footer);
 // The entire slide stays in view, even on short screens or after a status message.
 // Normal sizes use the authored layout; only unusually cramped windows need scaling.
 const fit=()=>{
  if(!guide.open||!content.isConnected||!viewport.clientHeight||!content.offsetHeight)return;
  const style=getComputedStyle(viewport);
  const available=viewport.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  content.style.setProperty('--fj-fit',String(Math.min(1,Math.max(.01,(available-2)/content.offsetHeight))));
 };
 if(typeof ResizeObserver==='function'){journeyFitObserver=new ResizeObserver(fit);journeyFitObserver.observe(viewport);journeyFitObserver.observe(content);}
 requestAnimationFrame(()=>{if(guide.open&&h.isConnected){fit();h.focus({preventScroll:true});}});
 return {content,footer};
}
function footerActions(footer,label,onClick,backLabel='Back',nextLabel='',nextAction=null){
 footer.append(button(label,onClick,'fj-btn fj-primary'));
 const nav=make('div','fj-row');
 if(nextLabel&&nextAction)nav.append(button(nextLabel,nextAction,'fj-btn fj-link-btn'));
 if(nav.children.length)footer.append(nav);
}
function route(rows){
 const container=make('div','fj-route');
 rows.forEach(([name,description],i)=>container.append(add(make('div','fj-route-row'),make('span','fj-route-number',String(i+1).padStart(2,'0')),add(make('div'),make('strong','',name),make('p','',description)))));
 return container;
}
function causes(rows){
 const grid=make('div','fj-cause-grid');for(const [name,description] of rows)grid.append(add(make('div','fj-cause'),make('strong','',name),make('p','',description)));return grid;
}
function lessonNote(text){return make('p','fj-note',text);}
function researchNotes(){
 const details=make('div','fj-research');
 for(const [name,url] of [
  ['Procrastination and mood · Sirois & Pychyl (2013)','https://doi.org/10.1111/spc3.12011'],
  ['Action plans · Gollwitzer & Sheeran (2006)','https://doi.org/10.1016/S0065-2601(06)38002-1'],
  ['Tracking progress · Harkin et al. (2016)','https://doi.org/10.1037/bul0000025'],
  ['Effort and delay · Le Bouc & Pessiglione (2022)','https://pmc.ncbi.nlm.nih.gov/articles/PMC9513091/'],
  ['Dopamine and learning · Schultz (2016)','https://pmc.ncbi.nlm.nih.gov/articles/PMC4826767/']
 ]){
  const a=make('a','',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';details.append(a);
 }
 return details;
}
function insightRows(rows){
 const group=make('div','fj-insight-list');
 for(const [i,[name,description]] of rows.entries()){const icon=make('span','fj-mark',['◷','↗','✓'][i]||'•');icon.setAttribute('aria-hidden','true');group.append(add(make('div','fj-insight-row'),icon,add(make('div'),make('strong','',name),make('p','',description))));}
 return group;
}
function reflection(){
 const group=make('div','fj-reflect');
 group.append(make('strong','','What makes it harder for you to start?'));
 const options=make('div','fj-reflect-options');options.setAttribute('role','group');options.setAttribute('aria-label','Optional reflection');
 const result=make('p','fj-reflect-result');result.setAttribute('aria-live','polite');
 const choices=[
  ['It feels too big','Try one small part of the task instead of the whole thing.'],
  ['I get distracted','Choose one clear action before you open another app.'],
  ['I feel tired','Give yourself room to rest or choose a smaller task.']
 ];
 const buttons=[];
 function choose(index){
  reflectionChoice=index;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  result.textContent=index<0?'':choices[index][1];
 }
 choices.forEach(([label],i)=>{const b=button(label,()=>choose(reflectionChoice===i?-1:i),'fj-btn fj-chip');buttons.push(b);options.append(b);});
 group.append(options,result);choose(reflectionChoice);
 return group;
}
function methodRows(){
 const group=make('div','fj-insight-list');
 for(const [mark,name,description] of [
  ['↗','Direction','Set a goal and choose the skills you need.'],
  ['✓','Action','Use missions to make the next step clear.'],
  ['＋','Progress','Track completed missions and skill XP.'],
  ['◷','Perspective','Use a countdown and Time Capsule to keep your future in mind.']
 ]){
  const symbol=make('span','fj-mark',mark);symbol.setAttribute('aria-hidden','true');
  group.append(add(make('div','fj-insight-row fj-method-row'),symbol,add(make('div','fj-method-copy'),make('strong','',name),make('p','',description))));
 }
 return group;
}
function showReflection(){
 const {content,footer}=frame('The psychology','What gets in your way?','Choose what feels familiar. This is optional.',true,renderIntro);
 content.append(reflection());
 footerActions(footer,'Back to lesson',renderIntro,'');
}
function showResearch(back=renderIntro){
 if(typeof back!=='function')back=renderIntro;
 const {content,footer}=frame('The neuroscience','Research behind it','Explore the studies behind these ideas.',true,back);
 content.append(researchNotes());
 footerActions(footer,'Back',back,'');
}
const introReading=[
 [
  {title:'Why we avoid the things we care about',paragraphs:['Imagine opening a book to study for an important exam. The topic feels difficult, and you worry about how much is left. Watching a video offers instant relief. Suddenly the exam is still there, but the time you had is gone.','Procrastination is not simply a lack of ambition. Sometimes we are trying to escape the discomfort of doing something uncertain, boring or stressful. Relief in the present can come at a cost to our future self.'],takeaway:'Notice the feeling behind the delay, rather than judging yourself.'},
  {title:'Make the first step easier',paragraphs:['A vague task such as “study everything” asks you to make many decisions before you start. A specific action like “read the first two pages and write one question” gives you a beginning.','You can also choose when and where to start. Put distracting apps aside, prepare the materials and give yourself a short, realistic session. If you are genuinely tired, a break may be the right choice.'],takeaway:'Try making the next action smaller, clearer and easier to begin.'}
 ],
 [
  {title:'Give your effort a direction',paragraphs:['StandOut starts with a goal, because a long list of tasks means little if you do not know why you are doing them. Choose something meaningful and realistic, then identify one or two skills that will help you get there.','Turn those skills into missions. Instead of “learn Python”, write “practise one loop and solve a problem after class”. Link the mission to a skill so your progress reflects what you have practised.'],takeaway:'Goal → skill → mission. Your plan should tell you what to do next.'},
  {title:'Make progress visible, not stressful',paragraphs:['Masteries, skill XP and mission history can help you see progress that is otherwise easy to miss. A countdown helps you plan around an important date; a Time Capsule gives your future self a reminder of why you started.','Review your plans occasionally and adjust what is not working. Daily routines can help, but not every day needs to look the same. Rewards and streaks are optional feedback, not a judgement of your worth.'],takeaway:'Use StandOut to support your life, not to turn every moment into a task.'}
 ],
 [
  {title:'Why now feels more important than later',paragraphs:['The brain considers the expected benefits, effort and delay of different choices. An immediate reward can seem more valuable than a larger reward that is far away. Research on procrastination suggests that effort expected in the future can feel less costly than effort required now.','That does not mean we are controlled by a single brain chemical. Feelings, context, goals and the difficulty of a task all matter.'],takeaway:'Make the first action clear and manageable so that beginning feels less costly.'},
  {title:'How feedback supports learning',paragraphs:['Dopamine has several roles in the brain. Some dopamine signals reflect the difference between an expected reward and what actually happens, which helps with learning. It is not simply a “pleasure chemical” or a measure of willpower.','Specific action plans and monitoring progress can support goal achievement. StandOut uses these ideas by linking small actions to larger goals and showing progress over time.'],takeaway:'These are research-informed design ideas, not a claim that StandOut rewires your brain.'}
 ]
];
function readMoreIntro(page=0){
 const pages=introReading[step];if(!pages)return renderIntro();
 const i=Math.max(0,Math.min(pages.length-1,page)),item=pages[i],section=['The psychology','The StandOut approach','The neuroscience'][step];
 const {content,footer}=frame(section,item.title,'',true,()=>i?readMoreIntro(i-1):renderIntro());
 const reading=make('div','fj-reading');
 for(const paragraph of item.paragraphs)reading.append(make('p','',paragraph));
 reading.append(lessonNote(item.takeaway));
 content.append(reading,make('p','fj-detail-progress',(i+1)+' of '+pages.length));
 if(step===2&&i===pages.length-1)content.append(button('Research sources',()=>showResearch(()=>readMoreIntro(i)),'fj-btn fj-inline-action'));
 footerActions(footer,i<pages.length-1?'Continue reading':'Back to lesson',()=>i<pages.length-1?readMoreIntro(i+1):renderIntro(),'','Back to lesson',i<pages.length-1?renderIntro:null);
}
function introLinks(...actions){
 const row=make('div','fj-intro-links');for(const [label,fn] of actions)row.append(button(label,fn,'fj-btn fj-inline-action'));return row;
}
function renderIntro(){
 let ui;
 const skip=()=>{step=INTRO_COUNT;persistStep();renderGuide();};
 if(step===0){
  ui=frame('The psychology','Why is starting so hard?','You can care about a goal and still put off the work. What makes opening your phone easier than opening your book?');
  const cycle=make('div','fj-cycle');
  for(const [i,[mark,label]] of [['!','Task feels hard'],['◷','Quick relief'],['↻','Work remains']].entries()){
   if(i){const arrow=make('span','fj-cycle-arrow','→');arrow.setAttribute('aria-hidden','true');cycle.append(arrow);}
   const icon=make('span','fj-mark',mark);icon.setAttribute('aria-hidden','true');
   cycle.append(add(make('div','fj-cycle-node'),icon,make('span','',label)));
  }
  ui.content.append(add(make('div','fj-story'),cycle,lessonNote('Avoiding a difficult task can make us feel better for a moment. But relief fades, and the task is still there. Make your first step small enough to begin.')),introLinks(['Read more',()=>readMoreIntro()],['What gets in my way?',showReflection]));
 }else if(step===1){
  ui=frame('The StandOut approach','Make starting easier.','A goal gives you direction. A skill gives you something to learn. A mission gives you something you can actually do today.');
  ui.content.append(methodRows(),lessonNote('You do not need to set up everything at once. Start with a useful goal and one achievable action.'),introLinks(['Read more',()=>readMoreIntro()]));
 }else{
  ui=frame('The neuroscience','Why the easy choice can win','Our choices depend on expected reward, effort and time. Something enjoyable right now can feel more compelling than a benefit far in the future.');
  ui.content.append(insightRows([
   ['Effort and delay','Avoiding effort can feel easier now, even if the result matters.'],
   ['Reward learning','Some dopamine signals help us learn from unexpected rewards.'],
   ['Planning and feedback','Specific plans and visible progress can help us follow through.']
  ]),introLinks(['Read more',()=>readMoreIntro()],['Research sources',showResearch]));
 }
 footerActions(ui.footer,step===INTRO_COUNT-1?'Start setup':'Continue',goNext,'Back',step<INTRO_COUNT-1?'Skip introduction':'',skip);
}
async function returner(){
 const {content,footer}=frame('Welcome back','Pick up where you left off','Restore a backup or start fresh.',false,()=>{step=-1;renderGuide();});
 content.append(add(make('div','fj-why'),make('strong','','Have a backup?'),make('p','','Restore your backup to get your saved goals, missions, skills and other progress back.')));
 footerActions(footer,'Restore backup',async()=>{
  if(typeof window.restoreStandOutBackup!=='function'){reportSetup('Restore is available in Account.');return;}
  guide.close();try{const result=await window.restoreStandOutBackup();if(result===true){save({status:'done',flow:FLOW_VERSION});return;}}catch{}
  if(!guide.open){afterAlert(()=>{if(!guide.open)guide.showModal();});}
 },'','Continue to app',()=>finishGuide());
 content.append(add(make('div','fj-secondary'),button('Start setup again',()=>{step=0;persistStep();renderGuide();})));
}
function existingControls(content,info){
 const items=info.items?.()||[];if(!items.length)return;
 const label={goal:'Goal',skill:'Skill',mission:'Mission','multi-time':'Countdown'}[info.type];
 const panel=make('div','fj-existing');panel.append(make('strong','',items.length+' existing '+label.toLowerCase()+(items.length===1?'':'s')));
 if(info.type==='skill'){
  const select=make('select','fj-select');select.setAttribute('aria-label','Choose an existing skill');
  for(const item of items){const name=skillName(item);if(!name)continue;const option=make('option','',name);option.value=name;select.append(option);}
  if(selectedSkill&&[...select.options].some(o=>o.value===selectedSkill))select.value=selectedSkill;
  if(!select.options.length)return;
  panel.append(select,button('Use this skill',()=>{selectedSkill=select.value;goNext();}));
 }else panel.append(button('Use existing '+label.toLowerCase()+(items.length===1?'':'s'),goNext));
 content.append(panel);
}
function renderGuide(){
 if(step===-1){
  const {content,footer}=frame('','Welcome to StandOut','Make your goals easier to act on, one step at a time.',false);
  const card=make('div','fj-welcome-visual');
  for(const [mark,cls,name,description] of [
   ['?','','Understand the problem','Why starting is hard, and what helps.'],
   ['→',' fj-mark-plan','Build your own system','Goals, skills, missions and time.']
  ]){
   const symbol=make('span','fj-mark'+cls,mark);symbol.setAttribute('aria-hidden','true');
   card.append(add(make('div','fj-welcome-row'),symbol,add(make('div'),make('strong','',name),make('p','',description))));
  }
  content.append(card);
  footerActions(footer,'Get started',()=>{step=0;persistStep();renderGuide();},'',"I'm a returning user",returner);
  const row=footer.querySelector('.fj-row');row.prepend(button('Skip setup',()=>finishGuide(),'fj-btn fj-link-btn'));
  return;
 }
 if(step<INTRO_COUNT){renderIntro();return;}
 if(step>=FINAL_STEP){finishGuide(true);return;}
 const index=step-INTRO_COUNT,info=steps[index];
 const {content,footer}=frame(info.name,info.title,info.text);
 if(setupFeedback){const feedback=make('p','fj-success-line',setupFeedback);feedback.setAttribute('role','status');content.append(feedback);setupFeedback='';}
 if(info.type==='mission'&&selectedSkill)content.append(make('p','fj-toast','Selected skill: '+selectedSkill));
 existingControls(content,info);
 const mark=make('span','fj-mark',({goal:'◎',skill:'↗',mission:'✓',capsule:'◷','multi-time':'▦'})[info.type]);mark.setAttribute('aria-hidden','true');
 content.append(add(make('div','fj-example-v3'),add(make('div','fj-example-label'),mark,make('small','','Example')),make('strong','',info.example)),lessonNote(info.hint));
 
 footerActions(footer,info.label,()=>info.type==='capsule'?launchCapsule():launchForm(info),'Back',index===steps.length-1?'Skip & open app':'Skip step',goNext);
}
 
// Optional cumulative milestones for a fictional challenge. No loss, deadlines or personal rating.
export const HAMMER_TIERS=Object.freeze([
 Object.freeze([5,5,1,3]),Object.freeze([25,10,2,5]),Object.freeze([60,30,3,10]),Object.freeze([120,50,5,15])
]);
const nonnegative=n=>{const v=Number(n);return Number.isFinite(v)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v))):0;};
export function hammerTargets(tier){
 const t=Math.max(1,nonnegative(tier));if(t<=HAMMER_TIERS.length)return [...HAMMER_TIERS[t-1]];
 // Quadratic growth: all four targets strictly increase; no fixed last tier.
 const k=t-4,q=k*(k-1)/2;return [120+80*k+20*q,50+25*k+5*q,5+2*k+q,15+5*k+q];
}
let tierMemory=null;
function tierState(){const stored=read(HAMMER_KEY,{});return tierMemory??{cleared:nonnegative(stored.cleared),skippedThrough:nonnegative(stored.skippedThrough),calibrated:stored.calibrated===true};}
function persistTier(next){try{localStorage.setItem(HAMMER_KEY,JSON.stringify(next));tierMemory=null;return true;}catch{tierMemory=next;return false;}}
const tierCount=()=>{const s=tierState();return Math.max(s.cleared,s.skippedThrough);};
export function evaluateHammer({completed=0,skillXP=0,goalsAchieved=0,focusSessions=0}={},cleared=0){
 const count=nonnegative(cleared),tier=count+1,targets=hammerTargets(tier);
 const rows=['Missions','Total Skill XP','Goals','Focus sessions'].map((name,i)=>{const value=nonnegative([completed,skillXP,goalsAchieved,focusSessions][i]);const target=targets[i];return {name,value,target,met:value>=target};});
 const met=rows.filter(r=>r.met).length;return {rows,met,required:4,ready:met===4,tier,cleared:count,complete:false};
}
export function startingTier(data,cleared=0){
 // Skip only tiers with ALL FOUR targets met. Binary search keeps even very large imports fast.
 const floor=nonnegative(cleared);const full=t=>evaluateHammer(data,t-1).met===4;
 let lo=floor,hi=Math.max(1,floor+1);while(full(hi)){lo=hi;hi*=2;}
 while(hi-lo>1){const mid=lo+Math.floor((hi-lo)/2);if(full(mid))lo=mid;else hi=mid;}
 return lo+1;
}
function scanHammer(){const today=dateKey(Date.now());const rows=historyRows(window.missionHistory??read('missionHistory',{})).filter(r=>r.key<=today);const completed=rows.reduce((s,r)=>s+r.completed,0);const xp=skills().reduce((total,skill)=>Math.min(Number.MAX_SAFE_INTEGER,total+nonnegative(getSkillXP(skill))),0);const goalCount=goals().filter(g=>g.achieved===true).length;const focusCount=readFocus().history.filter(s=>s.endedAt<=Date.now()).length;return {completed,skillXP:xp,goalsAchieved:goalCount,focusSessions:focusCount};}
export function getHammerProgress(){const data=scanHammer(),state=tierState();if(!state.calibrated){const skippedThrough=startingTier(data,tierCount())-1;persistTier({...state,skippedThrough,calibrated:true});}return evaluateHammer(data,tierCount());}
// Read the same eligibility used by the lift, without a second reward or tier counter.
function refreshHammerDot(){
 const nav=get('fj-hammer-launch');if(!nav)return;
 try{const progress=getHammerProgress();nav.classList.toggle('is-tier-ready',progress.ready);const label=progress.ready?`Worthy Meter — tier ${progress.tier} ready`:'Worthy Meter';if(nav.getAttribute('aria-label')!==label){nav.setAttribute('aria-label',label);nav.title=label;}}catch{nav.classList.remove('is-tier-ready');nav.setAttribute('aria-label','Worthy Meter');nav.title='Worthy Meter';}
}
let hammerDotTimer;
function watchHammerDot(){
 if(hammerDotTimer!==undefined)return;
 refreshHammerDot();
 hammerDotTimer=setInterval(()=>{if(!document.hidden)refreshHammerDot();},3000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshHammerDot();});
 window.addEventListener('focus',refreshHammerDot);
 window.addEventListener('pageshow',refreshHammerDot);
 window.addEventListener('storage',refreshHammerDot);
}
function clearTier(progress){const state=tierState();return persistTier({...state,cleared:Math.max(state.cleared,progress.tier),calibrated:true});}
// Original vector art: layered metal, broken faces, leather grip, stone platform and smooth lightning.
const scene=`<svg viewBox="0 0 360 316" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A fractured silver hammer standing on a cracked stone platform"><defs>
<radialGradient id="fj-sky"><stop stop-color="#294968"/><stop offset=".62" stop-color="#0d2135"/><stop offset="1" stop-color="#060c15"/></radialGradient><linearGradient id="fj-steel" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#d0e0e9"/><stop offset=".28" stop-color="#738a9c"/><stop offset=".6" stop-color="#384b60"/><stop offset="1" stop-color="#9aacbb"/></linearGradient><linearGradient id="fj-top" x2="0" y2="1"><stop stop-color="#c8d5df"/><stop offset="1" stop-color="#7c91a5"/></linearGradient><linearGradient id="fj-grip" x2="1" y2="0"><stop stop-color="#262c35"/><stop offset=".48" stop-color="#655750"/><stop offset="1" stop-color="#191f2b"/></linearGradient><radialGradient id="fj-aura"><stop stop-color="#6cbdff" stop-opacity=".65"/><stop offset="1" stop-color="#3279f8" stop-opacity="0"/></radialGradient><filter id="fj-blur"><feGaussianBlur stdDeviation="5"/></filter></defs>
<g fill="none" stroke="#6d90ae" opacity=".16"><circle cx="180" cy="145" r="113"/><circle cx="180" cy="145" r="126" stroke-dasharray="2 9"/><path d="M180 16V30M180 261V277M48 145H62M298 145H312"/></g><ellipse class="fj-aura" cx="180" cy="170" rx="150" ry="133" fill="url(#fj-aura)"/><path d="M0 256L45 239 91 248 130 234 187 244 244 233 300 246 360 239V316H0Z" fill="#101c2b"/><path d="M59 255L101 237 260 237 301 255 273 275H84Z" fill="#344355" stroke="#536578"/><path d="M59 255L84 275H273L301 255V273L275 292H82L59 273Z" fill="#162333"/><ellipse cx="180" cy="249" rx="80" ry="11" fill="#02070e" opacity=".68"/><g stroke="#080f1b" stroke-width="2" fill="none"><path d="M159 244l-20 7-13 12-24 4m108-23 19 12 29 5m-78-17-8 17 9 10 1 12"/></g>
<g class="fj-lightning" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M166 108L120 88 128 63 89 45 67 13M133 181L90 165 101 141 44 109 56 80M212 145L254 125 242 103 288 72 300 23M228 220L272 201 260 181 320 156M153 233L120 215 103 238 71 221" stroke="#459cff" stroke-width="8" filter="url(#fj-blur)"/><path d="M166 108L120 88 128 63 89 45 67 13M133 181L90 165 101 141 44 109 56 80M212 145L254 125 242 103 288 72 300 23M228 220L272 201 260 181 320 156M153 233L120 215 103 238 71 221" stroke="#a6ebff" stroke-width="2.5"/></g>
<g class="fj-hammer-art"><g fill="none" stroke="#9bafc5" stroke-width="3"><path d="M174 119C144 84 159 67 178 79C203 93 199 110 186 119" stroke="#776961" stroke-width="6"/></g><rect x="168" y="106" width="24" height="80" rx="4" fill="url(#fj-grip)" stroke="#7b8794"/><g stroke="#9b9690" stroke-opacity=".75" stroke-width="3"><path d="M169 117l22 8m-22 5 22 8m-22 5 22 8m-22 5 22 8m-22 5 22 8"/></g><rect x="166" y="104" width="28" height="8" rx="2" fill="#8997a5" stroke="#cbd4dc"/><rect x="166" y="176" width="28" height="10" rx="2" fill="#53687a" stroke="#9eb2c4"/>
<path d="M109 181L127 164H235L252 181V229L236 245H126L109 229Z" fill="url(#fj-steel)" stroke="#a4b8cb" stroke-width="1.5"/><path d="M109 181L127 164H235L252 181L233 189H128Z" fill="url(#fj-top)" stroke="#d3e0e8" stroke-width=".8"/><path d="M109 181L128 189V230L126 245 109 229Z" fill="#52677c"/><path d="M233 189L252 181V229L236 245 233 230Z" fill="#2d3d50"/><path d="M128 190H233V230L224 239H137L128 230Z" fill="url(#fj-steel)" stroke="#b1c3d0" stroke-width=".6"/><path d="M137 198L150 193H210L224 199V226L215 233H145L137 225Z" fill="none" stroke="#344c62" stroke-width="1.6"/><path d="M149 211l13-11 18 19 18-19 13 11-13 11-18-19-18 19Z" fill="none" stroke="#d3e6ef" stroke-opacity=".45" stroke-width="1.4"/><g fill="none" stroke="#111a29" stroke-width="3.3" stroke-linejoin="round"><path d="M163 164l-7 19 13 14-9 11 12 13-5 24M229 164l-17 15 8 15-18 14 7 14-15 23M109 209l20 3 10-11 22 7M252 216l-15-10-17 4-11-2"/></g><g fill="none" stroke="#b7d4e7" stroke-width=".9" opacity=".7"><path d="M165 164l-7 19 13 14-9 11 12 13-5 24M231 164l-17 15 8 15-18 14 7 14-15 23"/></g><path d="M106 215l-5 9 7 8 8-4-3-12Z" fill="#879bab" stroke="#394e61"/><path d="M252 232l7-4 6 6-5 10-11-3Z" fill="#708396" stroke="#394e61"/></g>
<g class="fj-dust" fill="#a1c9e6"><circle cx="83" cy="243" r="2"/><circle cx="113" cy="232" r="1.5"/><circle cx="142" cy="254" r="2.5"/><circle cx="210" cy="246" r="1.7"/><circle cx="243" cy="234" r="2.1"/><circle cx="285" cy="249" r="1.4"/></g></svg>`;
function stopMusic(){stopFeatureTone('mjolnir');}
function playMusic(){
 stopMusic();
 void playFeatureTone('mjolnir',{volume:.65,onError:error=>{
   if(error?.name!=='NotAllowedError'||!hammer?.open)return;
   const control=hammerBody.querySelector('.fj-music');if(control)control.hidden=false;
 }});
}
// Visual adapter: the existing dialog and eligibility logic remain authoritative.
async function mountHammer3D(art){
 const epoch=hammer3DEpoch;let quality='high';
 try{quality=window.StandOutCinematics?.quality?.()||localStorage.getItem('standout_cinematic_quality_v1')||'high';}catch{}
 if(quality==='off')return;
 let stage=null;
 try{
  const {createMjolnirScene}=await import('./mjolnir/scene-3d.js');
  if(epoch!==hammer3DEpoch||!hammer?.open||holding||playing||!art.isConnected)return;
  stage=make('div','fj-3d-stage');art.prepend(stage);
  const fallback=()=>{if(epoch===hammer3DEpoch){hammer3D=null;art.classList.remove('fj-3d-active');stage?.remove();}};
  const visual=createMjolnirScene(stage,{quality,onUnavailable:fallback});
  if(!visual.active){fallback();return;}
  hammer3D=visual;art.classList.add('fj-3d-active');
 }catch(error){stage?.remove();art.classList.remove('fj-3d-active');/* keep the original SVG when WebGL is unavailable */}
}
function disposeHammer3D(){hammer3DEpoch++;try{hammer3D?.dispose()}catch{}hammer3D=null;hammerBody?.querySelector('.fj-scene')?.classList.remove('fj-3d-active');}
function clearTrial(){clearTimeout(holdTimer);clearTimeout(resultTimer);holdTimer=resultTimer=null;holding=playing=false;disposeHammer3D();stopMusic();hammer?.classList.remove('is-holding','is-lifting','is-lifted','is-grounded','is-failing','is-stumble');}
function showResult(progress){const result=hammerBody.querySelector('.fj-result');result.replaceChildren();
 if(progress.ready){if(hammer3D?.active)window.StandOutMjolnir3DHandled={tier:progress.tier,at:Date.now()};const saved=clearTier(progress);result.append(make('h3','','You Are Worthy'),make('p','fj-muted',saved?`Tier ${progress.tier} cleared`:'Saved for this session'));renderPaths(getHammerProgress());refreshHammerDot();}
 else{result.append(make('h3','','Not yet'),make('p','fj-muted',`${progress.required-progress.met} more path${progress.required-progress.met===1?'':'s'} to unlock`));}
 const b=hammerBody.querySelector('.fj-hold');b.disabled=false;b.querySelector('span').textContent='Hold to lift';hammerBody.querySelector('.fj-accessible').disabled=false;
}
function charge(){if(playing||holding||!hammer?.open)return;stopMusic();hammer.classList.remove('is-lifted','is-grounded','is-stumble','is-failing');hammerBody.querySelector('.fj-result').replaceChildren();hammerBody.querySelector('.fj-music').hidden=true;holding=true;hammer.classList.add('is-holding');
 const visual=hammer3D?.active?hammer3D:null;const reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;const holdMs=visual&&!reducedMotion?4750:1800;visual?.hold(holdMs);
 holdTimer=setTimeout(()=>{if(!holding||!hammer.open)return;holding=false;playing=true;hammer.classList.remove('is-holding');const progress=getHammerProgress();const b=hammerBody.querySelector('.fj-hold');b.disabled=true;b.querySelector('span').textContent=progress.ready?'Awakening…':'Testing…';hammerBody.querySelector('.fj-accessible').disabled=true;renderPaths(progress);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // Visual-only stumble: qualified users always clear the tier. No random loss or retry incentive.
 const stumble=!visual?.active&&progress.ready&&!reduced&&Math.random()<.33;
 if(progress.ready){hammer.classList.add('is-lifting');if(stumble)hammer.classList.add('is-stumble');playMusic();}else hammer.classList.add('is-failing');
 const resultMs=reduced?30:progress.ready?(visual?.active?7050:(stumble?8400:6800)):3000;
 if(progress.ready)visual?.success(resultMs);else visual?.fail(resultMs);
 resultTimer=setTimeout(()=>{if(!hammer.open)return;visual?.finish(progress.ready);hammer.classList.remove('is-lifting','is-stumble','is-failing');hammer.classList.add(progress.ready?'is-lifted':'is-grounded');playing=false;showResult(progress);},resultMs);
 },holdMs);}
function release(){if(!holding)return;holding=false;clearTimeout(holdTimer);holdTimer=null;hammer3D?.release();hammer?.classList.remove('is-holding');}
function renderPaths(progress){const paths=hammerBody.querySelector('.fj-paths');paths.replaceChildren();for(const r of progress.rows){const row=add(make('div','fj-path'+(r.met?' is-met':'')),make('span','',r.name),make('b','',`${r.name==='Total Skill XP'?r.value:Math.min(r.value,r.target)}/${r.target}${r.met?' ✓':''}`));row.style.setProperty('--fj-path-progress',Math.max(0,Math.min(100,r.value/Math.max(1,r.target)*100))+'%');paths.append(row);}const count=hammerBody.querySelector('.fj-count');count.replaceChildren(make('span','',`Tier ${progress.tier}`),make('span','',`${progress.met}/4 · All required`));}
export function openHammer(){styles();if(!hammer){[hammer,hammerBody]=dialog('fj-hammer','fj-trial');hammer.addEventListener('close',()=>{if(!hammer.open)clearTrial();});hammer.addEventListener('cancel',clearTrial);}if(hammer.open)return;clearTrial();hammerBody.replaceChildren();title(hammerBody,'','Mjolnir',()=>{clearTrial();hammer.close();});const art=make('div','fj-scene');art.innerHTML=scene;const cloud=make('div','fj-result');cloud.setAttribute('role','status');cloud.setAttribute('aria-live','polite');const hold=button('',()=>{},'fj-btn fj-hold');hold.append(make('span','','Hold to lift'));hold.setAttribute('aria-label','Hold to lift Mjolnir');for(const target of [hold,art]){target.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;try{target.setPointerCapture(e.pointerId);}catch{}charge();});for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])target.addEventListener(event,release);target.addEventListener('contextmenu',e=>e.preventDefault());}hold.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)charge();}});hold.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release();}});const accessible=button('Try lift without holding',()=>charge(),'fj-btn fj-quiet fj-accessible');accessible.textContent='Tap to lift';accessible.setAttribute('aria-label','Try lift without holding');const music=button('Play music',()=>{music.hidden=true;playMusic();},'fj-btn fj-quiet fj-music');music.hidden=true;hammerBody.append(art,add(make('div','fj-controls'),cloud,make('div','fj-muted fj-count'),make('div','fj-paths'),hold,accessible,music));renderPaths(getHammerProgress());refreshHammerDot();hammer.showModal();void mountHammer3D(art);}
if(typeof window!=='undefined')window.addEventListener('pagehide',clearTrial);
function svgIcon(paths,cls=''){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');if(cls)svg.setAttribute('class',cls);for(const d of paths){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);svg.append(p);}return svg;}
function install(){styles();const account=get('account'),nav=document.querySelector('.top-navbar .nav-right');
 const old=get('fj-hammer-launch');if(old&&!old.closest('.top-navbar'))old.remove();
 if(nav&&!get('fj-hammer-launch')){const b=button('',openHammer,'top-nav-action fj-hammer-nav');b.id='fj-hammer-launch';b.title='Worthy Meter';b.setAttribute('aria-label','Worthy Meter');b.append(svgIcon(['M5 3h14v7H5z','M10 10v10a2 2 0 0 0 4 0V10','M13 3l-2 4 3 1-1 2'],'top-nav-action-icon'));const profile=nav.querySelector('#monthlyBadgeNavBt,.nav-img');if(profile)nav.insertBefore(b,profile);else nav.append(b);}
 if(account&&!get('fj-guide-launch')){const b=button('',()=>openGuide(true),'fj-guide-row');b.id='fj-guide-launch';b.append(svgIcon(['M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0 0 4h14','M8 7h8','M8 11h6']),make('span','fj-guide-label','Getting started'),svgIcon(['m9 6 6 6-6 6'],'fj-guide-arrow'));const docs=Array.from(account.children).filter(n=>n.tagName==='H5').at(-1);if(docs)docs.after(b);else account.prepend(b);}
 if(get('fj-hammer-launch'))watchHammerDot();
 if(read(KEY,{}).status==='done')return;
 // Do not interrupt the existing welcome film; it removes itself at the end.
 const ready=()=>{if(get('welcomeIntro'))return false;openGuide();return true;};if(ready())return;const watcher=new MutationObserver(()=>{if(ready())watcher.disconnect();});watcher.observe(document.body,{childList:true,subtree:true});}
if(typeof window!=='undefined'&&typeof document!=='undefined'){if(document.readyState==='complete')setTimeout(install,0);else window.addEventListener('load',()=>setTimeout(install,0),{once:true});}
