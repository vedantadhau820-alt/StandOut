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
#fj-onboarding{width:min(360px,calc(100% - 28px));border-radius:12px;}
#fj-onboarding .fj-body{padding:15px;gap:9px;}#fj-onboarding h2{font-size:20px;margin:3px 0 0;}#fj-onboarding .fj-example{padding:8px 10px;font-size:12px;}#fj-onboarding .fj-btn{min-height:40px;padding:8px 10px;}#fj-onboarding .fj-btn.fj-quiet{min-height:34px;}#fj-onboarding .fj-kicker{font-size:9px;letter-spacing:.12em;}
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


/* First Journey V3: app-like shell. Strictly scoped to onboarding. */
#fj-onboarding{--fj-soft:color-mix(in srgb,var(--fj-text) 4%,transparent);--fj-tint:color-mix(in srgb,var(--fj-accent) 10%,transparent);--fj-dim:color-mix(in srgb,var(--fj-text) 73%,transparent);width:min(490px,calc(100% - 32px));height:min(690px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);max-width:100%;border-radius:17px;background:var(--fj-panel);overflow:hidden;}
#fj-onboarding::backdrop{background:#05070bbd;backdrop-filter:blur(9px);}
#fj-onboarding .fj-body{display:flex;flex-direction:column;height:100%;padding:0;gap:0;min-height:0;overflow:hidden;}
#fj-onboarding .fj-shell-head{background:var(--fj-panel);text-align:left;flex:none;padding:18px 22px 15px;border-bottom:1px solid var(--fj-edge);display:grid;gap:13px;}
#fj-onboarding .fj-shell-top{display:flex;align-items:center;justify-content:space-between;gap:12px;}
#fj-onboarding .fj-brand{font-size:15px;letter-spacing:-.025em;font-weight:760;line-height:1.2;display:flex;gap:7px;align-items:center;}
#fj-onboarding .fj-brand::before{content:'';width:8px;height:8px;border-radius:2px;transform:rotate(45deg);background:var(--fj-accent);box-shadow:0 0 14px var(--fj-accent);}
#fj-onboarding .fj-exit{width:auto;min-height:36px;padding:7px 10px;border-radius:6px;opacity:.82;color:var(--fj-text);font-size:12px;}
#fj-onboarding .fj-progress{display:grid;grid-template-columns:3fr 5fr;gap:8px;}
#fj-onboarding .fj-progress-item{display:grid;gap:6px;min-width:0;}
#fj-onboarding .fj-progress-label{display:flex;justify-content:space-between;gap:5px;align-items:center;color:var(--fj-dim);font-size:11px;line-height:1.2;font-weight:650;}
#fj-onboarding .fj-progress-label.is-current{color:var(--fj-text);}
#fj-onboarding .fj-progress-track{display:flex;gap:3px;height:3px;}
#fj-onboarding .fj-progress-track span{flex:1;background:var(--fj-edge);border-radius:2px;}
#fj-onboarding .fj-progress-track span.is-past{background:color-mix(in srgb,var(--fj-accent) 60%,var(--fj-panel));}
#fj-onboarding .fj-progress-track span.is-current{background:var(--fj-accent);box-shadow:0 0 8px color-mix(in srgb,var(--fj-accent) 50%,transparent);}
#fj-onboarding .fj-content{text-align:left;flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:21px 22px 24px;display:flex;flex-direction:column;gap:16px;scrollbar-width:thin;scrollbar-color:var(--fj-edge) transparent;}
#fj-onboarding .fj-headline{display:grid;gap:8px;flex:none;}
#fj-onboarding .fj-section-name{font-size:10px;letter-spacing:.13em;font-weight:750;text-transform:uppercase;color:var(--fj-accent);}
#fj-onboarding h2.fj-screen-title{font-size:clamp(26px,5.7vw,32px);line-height:1.1;letter-spacing:-.046em;font-weight:680;margin:0;color:var(--fj-text);overflow-wrap:break-word;}
#fj-onboarding .fj-lead{font-size:14px;line-height:1.65;color:var(--fj-dim);max-width:46ch;}
#fj-onboarding .fj-footer{text-align:left;flex:none;border-top:1px solid var(--fj-edge);padding:13px 22px 16px;background:var(--fj-panel);display:grid;gap:9px;}
#fj-onboarding .fj-footer .fj-primary{font-size:14px;min-height:48px;border-radius:8px;font-weight:750;display:flex;align-items:center;justify-content:space-between;text-align:left;padding:0 14px;}
#fj-onboarding .fj-footer .fj-primary::after{content:'→';font-size:19px;line-height:1;font-weight:500;}
#fj-onboarding .fj-footer .fj-row{justify-content:space-between;gap:12px;}
#fj-onboarding .fj-footer .fj-link-btn{width:auto;min-height:38px;flex:0 1 auto;padding:8px 0;border:0;background:none;font-size:12px;font-weight:600;color:var(--fj-dim);text-align:left;}
#fj-onboarding .fj-footer .fj-link-btn:last-child{text-align:right;}
#fj-onboarding .fj-footer .fj-link-btn:hover{text-decoration:underline;}
#fj-onboarding .fj-visual{border:1px solid var(--fj-edge);border-radius:10px;overflow:hidden;background:var(--fj-soft);flex:none;}
#fj-onboarding .fj-cycle-v3{padding:14px;display:grid;gap:9px;position:relative;}
#fj-onboarding .fj-visual-title{font-size:11px;font-weight:700;color:var(--fj-dim);line-height:1.4;}
#fj-onboarding .fj-cycle-stage{display:grid;grid-template-columns:23px 1fr;gap:10px;align-items:start;padding:9px 11px;border:1px solid var(--fj-edge);background:var(--fj-panel);border-radius:7px;}
#fj-onboarding .fj-cycle-stage b{display:grid;place-items:center;width:23px;height:23px;border-radius:50%;background:var(--fj-tint);color:var(--fj-accent);font-size:11px;}
#fj-onboarding .fj-cycle-stage strong{font-size:13px;display:block;line-height:1.3;}
#fj-onboarding .fj-cycle-stage p{font-size:12px;line-height:1.4;color:var(--fj-dim);margin-top:3px;}
#fj-onboarding .fj-cycle-more{display:flex;align-items:center;gap:8px;color:var(--fj-accent);font-size:11px;line-height:1.4;padding:0 4px;}
#fj-onboarding .fj-cycle-more::before{content:'↳';font-size:18px;line-height:1;}
#fj-onboarding .fj-cause-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;flex:none;}
#fj-onboarding .fj-cause{padding:12px;border:1px solid var(--fj-edge);border-radius:8px;background:var(--fj-soft);display:grid;gap:5px;}
#fj-onboarding .fj-cause strong{font-size:13px;line-height:1.32;font-weight:700;}
#fj-onboarding .fj-cause p{color:var(--fj-dim);font-size:13px;line-height:1.48;}
#fj-onboarding .fj-note{border-left:2px solid var(--fj-accent);padding:1px 0 1px 11px;color:var(--fj-dim);font-size:12px;line-height:1.6;}
#fj-onboarding .fj-route{display:grid;flex:none;gap:0;position:relative;}
#fj-onboarding .fj-route-row{display:grid;grid-template-columns:26px 1fr;gap:12px;align-items:start;padding:10px 0;position:relative;}
#fj-onboarding .fj-route-row:not(:last-child)::after{content:'';position:absolute;left:12px;top:35px;bottom:-10px;width:1px;background:var(--fj-edge);}
#fj-onboarding .fj-route-number{width:25px;height:25px;display:grid;place-items:center;font-size:11px;border:1px solid var(--fj-edge);border-radius:7px;background:var(--fj-tint);color:var(--fj-accent);font-weight:700;position:relative;z-index:1;}
#fj-onboarding .fj-route-row strong{display:block;font-size:13px;line-height:1.37;}
#fj-onboarding .fj-route-row p{font-size:12px;line-height:1.48;color:var(--fj-dim);margin-top:2px;}
#fj-onboarding .fj-why{padding:13px 14px;background:var(--fj-tint);border-radius:8px;display:grid;gap:5px;flex:none;}
#fj-onboarding .fj-why strong,#fj-onboarding .fj-tips strong{font-size:12px;font-weight:750;color:var(--fj-text);}
#fj-onboarding .fj-why p{font-size:13px;line-height:1.55;color:var(--fj-text);}
#fj-onboarding .fj-tips{display:grid;gap:8px;flex:none;}
#fj-onboarding .fj-tip-list{display:grid;gap:8px;color:var(--fj-dim);font-size:13px;line-height:1.5;}
#fj-onboarding .fj-tip-item{position:relative;padding-left:15px;}
#fj-onboarding .fj-tip-item::before{content:"";position:absolute;top:.62em;left:1px;width:5px;height:5px;border-radius:50%;background:var(--fj-accent);}
#fj-onboarding .fj-example-v3{border:1px solid var(--fj-edge);background:var(--fj-soft);border-radius:8px;padding:12px 14px;display:grid;gap:6px;flex:none;}
#fj-onboarding .fj-example-v3 small{font-size:10px;text-transform:uppercase;font-weight:750;letter-spacing:.09em;color:var(--fj-dim);}
#fj-onboarding .fj-example-v3 strong{font-size:14px;font-weight:600;line-height:1.48;}
#fj-onboarding .fj-existing{padding:12px 14px;border:1px solid var(--fj-edge);border-radius:8px;display:grid;gap:8px;flex:none;}
#fj-onboarding .fj-existing strong{font-size:12px;}
#fj-onboarding .fj-existing .fj-btn{min-height:40px;margin:0;font-size:12px;}
#fj-onboarding .fj-select{padding:10px;width:100%;background:var(--fj-panel);border:1px solid var(--fj-edge);border-radius:6px;color:var(--fj-text);font:inherit;font-size:13px;}
#fj-onboarding .fj-select:focus-visible{outline:2px solid var(--fj-accent);outline-offset:2px;}
#fj-onboarding .fj-status{padding:8px 10px;border:1px solid var(--fj-edge);color:var(--fj-text);border-radius:6px;font-size:12px;line-height:1.45;}
#fj-onboarding .fj-toast{color:var(--fj-accent);font-size:12px;line-height:1.45;}
#fj-onboarding .fj-btn:disabled{opacity:.6;cursor:default;}
#fj-onboarding a.fj-btn{text-decoration:none;}
#fj-onboarding .fj-welcome-hero{padding:20px 17px;border:1px solid var(--fj-edge);background:radial-gradient(ellipse at 100% 0%,var(--fj-tint),transparent 75%),var(--fj-soft);display:grid;gap:14px;border-radius:11px;flex:none;}
#fj-onboarding .fj-welcome-hero .fj-route-row{padding:7px 0;}
#fj-onboarding .fj-welcome-hero .fj-route-row:not(:last-child)::after{top:32px;bottom:-7px;}
#fj-onboarding .fj-secondary{display:grid;gap:8px;flex:none;}
#fj-onboarding .fj-secondary .fj-btn{min-height:43px;}
@media(max-width:480px){#fj-onboarding{width:100%;height:100dvh;max-width:none;max-height:none;border:0;border-radius:0;margin:0;}#fj-onboarding .fj-shell-head{padding:max(14px,env(safe-area-inset-top)) 18px 13px;}#fj-onboarding .fj-content{padding:20px 18px 22px;}#fj-onboarding .fj-footer{padding:12px 18px max(12px,env(safe-area-inset-bottom));}}
@media(max-width:350px){#fj-onboarding .fj-content{padding:16px 14px;gap:13px;}#fj-onboarding .fj-shell-head,#fj-onboarding .fj-footer{padding-left:14px;padding-right:14px;}#fj-onboarding .fj-cause-grid{grid-template-columns:1fr;}#fj-onboarding h2.fj-screen-title{font-size:25px;}}
@media(max-height:500px) and (orientation:landscape){#fj-onboarding .fj-shell-head{padding-top:8px;padding-bottom:8px;gap:6px;}#fj-onboarding .fj-footer{padding-top:7px;padding-bottom:7px;gap:2px;}#fj-onboarding .fj-footer .fj-primary{min-height:38px;}#fj-onboarding .fj-footer .fj-link-btn{min-height:30px;}}

/* Compact science introduction — onboarding only. */
#fj-onboarding{width:min(436px,calc(100% - 24px));height:auto;max-height:calc(100dvh - 24px);border-radius:14px;margin:auto;border:1px solid var(--fj-edge);}
#fj-onboarding .fj-body{height:auto;max-height:min(590px,calc(100dvh - 26px));}
#fj-onboarding .fj-shell-head{padding:12px 17px 11px;gap:9px;}
#fj-onboarding .fj-content{flex:0 1 auto;padding:18px 17px 19px;gap:13px;}
#fj-onboarding .fj-headline{gap:6px;}
#fj-onboarding h2.fj-screen-title{font-size:clamp(23px,5.5vw,28px);line-height:1.17;letter-spacing:-.035em;}
#fj-onboarding .fj-lead{font-size:13px;line-height:1.55;}
#fj-onboarding .fj-footer{padding:10px 17px 11px;gap:5px;}
#fj-onboarding .fj-footer .fj-primary{min-height:44px;}
#fj-onboarding .fj-footer .fj-link-btn{min-height:34px;}
#fj-onboarding .fj-compact-cycle{display:flex;align-items:stretch;justify-content:center;gap:5px;flex:none;}
#fj-onboarding .fj-cycle-node{flex:1 1 0;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 5px;min-height:48px;border:1px solid var(--fj-edge);border-radius:7px;font-size:11px;line-height:1.35;font-weight:650;background:var(--fj-soft);color:var(--fj-text);}
#fj-onboarding .fj-cycle-node:nth-of-type(3){color:var(--fj-accent);background:var(--fj-tint);}
#fj-onboarding .fj-cycle-arrow{display:grid;place-items:center;flex:none;color:var(--fj-dim);font-size:13px;}
#fj-onboarding .fj-insight-text{font-size:13px;line-height:1.55;color:var(--fj-dim);}
#fj-onboarding .fj-insight-list{display:grid;gap:0;flex:none;border:1px solid var(--fj-edge);border-radius:8px;background:var(--fj-soft);padding:0 11px;}
#fj-onboarding .fj-insight-row{display:grid;gap:3px;padding:10px 0;min-width:0;}
#fj-onboarding .fj-insight-row:not(:last-child){border-bottom:1px solid var(--fj-edge);}
#fj-onboarding .fj-insight-row strong{font-size:13px;font-weight:700;line-height:1.3;color:var(--fj-text);}
#fj-onboarding .fj-insight-row p{font-size:12px;line-height:1.47;color:var(--fj-dim);}
#fj-onboarding .fj-research{font-size:11px;color:var(--fj-dim);line-height:1.5;flex:none;}
#fj-onboarding .fj-research summary{cursor:pointer;min-height:28px;display:list-item;padding:5px 0;}
#fj-onboarding .fj-research a{display:block;overflow-wrap:anywhere;padding:5px 0;color:var(--fj-accent);font-size:11px;text-decoration:underline;}
#fj-onboarding .fj-example-v3{padding:10px 12px;gap:4px;}
#fj-onboarding .fj-example-v3 strong{font-size:13px;}
#fj-onboarding .fj-existing{padding:10px 12px;gap:7px;}
#fj-onboarding .fj-welcome-items{display:grid;gap:0;border-top:1px solid var(--fj-edge);border-bottom:1px solid var(--fj-edge);flex:none;}
#fj-onboarding .fj-welcome-item{display:flex;align-items:center;gap:10px;padding:8px 2px;}
#fj-onboarding .fj-welcome-item:not(:last-child){border-bottom:1px solid var(--fj-edge);}
#fj-onboarding .fj-welcome-item b{font-size:11px;color:var(--fj-accent);font-variant-numeric:tabular-nums;}
#fj-onboarding .fj-welcome-item span{font-size:13px;font-weight:650;}
@media(max-width:350px){#fj-onboarding .fj-content{padding:14px 13px;gap:10px;}#fj-onboarding .fj-shell-head,#fj-onboarding .fj-footer{padding-left:13px;padding-right:13px;}#fj-onboarding h2.fj-screen-title{font-size:22px;}#fj-onboarding .fj-cycle-node{padding:7px 3px;font-size:10px;}}
@media(max-height:460px){#fj-onboarding .fj-body{max-height:calc(100dvh - 18px);}#fj-onboarding .fj-shell-head{padding-top:7px;padding-bottom:7px;gap:5px;}#fj-onboarding .fj-footer{padding-top:6px;padding-bottom:6px;gap:2px;}#fj-onboarding .fj-footer .fj-primary{min-height:38px;}#fj-onboarding .fj-footer .fj-link-btn{min-height:29px;}}

/* Final First Journey — original StandOut visual system, scoped to the dialog. */
#fj-onboarding{--fj-quiet:color-mix(in srgb,var(--fj-text) 65%,transparent);--fj-card:color-mix(in srgb,var(--fj-text) 3%,var(--fj-panel));--fj-highlight:color-mix(in srgb,var(--fj-accent) 14%,var(--fj-panel));width:min(430px,calc(100% - 28px));height:auto;max-height:calc(100dvh - 28px);border-radius:16px;margin:auto;border:1px solid var(--fj-edge);background:var(--fj-panel);box-shadow:0 24px 70px #0008;}
#fj-onboarding::backdrop{background:#08090cd6;backdrop-filter:blur(9px);}
#fj-onboarding .fj-body{max-height:min(600px,calc(100dvh - 30px));height:auto;overflow:hidden;}
#fj-onboarding .fj-shell-head{padding:13px 18px 11px;gap:11px;background:var(--fj-panel);border-bottom:1px solid var(--fj-edge);}
#fj-onboarding .fj-brand{font-size:15px;letter-spacing:-.035em;}
#fj-onboarding .fj-brand::before{width:9px;height:9px;border-radius:2px;box-shadow:none;}
#fj-onboarding .fj-exit{border:0;background:transparent;font-size:12px;min-height:38px;padding:6px 0 6px 12px;}
#fj-onboarding .fj-progress{display:grid;grid-template-columns:3fr 5fr;gap:10px;}
#fj-onboarding .fj-progress-item{gap:5px;}
#fj-onboarding .fj-progress-label{font-size:11px;font-weight:600;}
#fj-onboarding .fj-progress-track{gap:3px;height:3px;}
#fj-onboarding .fj-progress-track span.is-current{box-shadow:none;}
#fj-onboarding .fj-content{padding:20px 18px 19px;gap:13px;}
#fj-onboarding .fj-headline{gap:7px;}
#fj-onboarding .fj-section-name{font-size:10px;letter-spacing:.11em;font-weight:700;color:var(--fj-accent);}
#fj-onboarding h2.fj-screen-title{font-size:clamp(25px,6vw,30px);line-height:1.12;font-weight:670;letter-spacing:-.045em;max-width:18ch;}
#fj-onboarding .fj-lead{font-size:13px;line-height:1.6;color:var(--fj-dim);}
#fj-onboarding .fj-footer{padding:12px 18px 10px;gap:6px;}
#fj-onboarding .fj-footer .fj-primary{min-height:46px;border-radius:8px;font-weight:700;font-size:14px;color:var(--fj-bg);box-shadow:none;}
#fj-onboarding .fj-footer .fj-link-btn{min-height:36px;font-size:12px;}
#fj-onboarding .fj-footer .fj-link-btn:first-child::before{content:'';}
#fj-onboarding .fj-welcome-card{display:grid;gap:0;border:1px solid var(--fj-edge);border-radius:10px;overflow:hidden;background:var(--fj-card);flex:none;}
#fj-onboarding .fj-welcome-row{display:grid;grid-template-columns:32px 1fr;gap:11px;align-items:center;padding:12px;}
#fj-onboarding .fj-welcome-row:not(:last-child){border-bottom:1px solid var(--fj-edge);}
#fj-onboarding .fj-welcome-row strong{display:block;font-size:13px;font-weight:650;line-height:1.3;}
#fj-onboarding .fj-welcome-row p{font-size:12px;line-height:1.45;color:var(--fj-dim);margin-top:3px;}
#fj-onboarding .fj-mark{width:32px;height:32px;border:1px solid var(--fj-edge);border-radius:8px;background:var(--fj-highlight);color:var(--fj-accent);display:grid;place-items:center;font-weight:650;font-size:17px;flex:none;}
#fj-onboarding .fj-mark.fj-mark-plan{font-size:15px;letter-spacing:-.02em;}
#fj-onboarding .fj-loop{padding:11px;border:1px solid var(--fj-edge);border-radius:10px;background:radial-gradient(ellipse at 50% 0%,var(--fj-highlight),transparent 90%),var(--fj-card);display:grid;gap:8px;flex:none;}
#fj-onboarding .fj-loop-title{color:var(--fj-dim);font-weight:650;font-size:11px;}
#fj-onboarding .fj-compact-cycle{gap:6px;}
#fj-onboarding .fj-cycle-node{min-height:46px;border-radius:7px;padding:8px 5px;font-weight:650;background:var(--fj-panel);}
#fj-onboarding .fj-cycle-node:nth-of-type(3){border-color:color-mix(in srgb,var(--fj-accent) 42%,var(--fj-edge));color:var(--fj-accent);background:var(--fj-highlight);}
#fj-onboarding .fj-loop-caption{font-size:11px;line-height:1.5;color:var(--fj-dim);}
#fj-onboarding .fj-reflect{display:grid;gap:7px;flex:none;}
#fj-onboarding .fj-reflect strong{font-size:12px;font-weight:650;}
#fj-onboarding .fj-reflect-options{display:flex;flex-wrap:wrap;gap:6px;}
#fj-onboarding .fj-chip{width:auto;min-height:34px;padding:6px 10px;border-radius:7px;font-size:11px;font-weight:600;background:var(--fj-card);color:var(--fj-dim);border:1px solid var(--fj-edge);}
#fj-onboarding .fj-chip[aria-pressed=true]{background:var(--fj-highlight);color:var(--fj-text);border-color:var(--fj-accent);}
#fj-onboarding .fj-reflect-result{font-size:12px;line-height:1.5;color:var(--fj-dim);}
#fj-onboarding .fj-reflect-result:empty{display:none;}
#fj-onboarding .fj-insight-list{padding:0 12px;border-radius:10px;background:var(--fj-card);}
#fj-onboarding .fj-insight-row{padding:10px 0;gap:4px;}
#fj-onboarding .fj-insight-row strong{font-weight:650;}
#fj-onboarding .fj-insight-row p{font-size:12px;line-height:1.5;}
#fj-onboarding .fj-method-row{display:grid;grid-template-columns:29px 1fr;gap:10px;align-items:center;}
#fj-onboarding .fj-method-row .fj-mark{width:29px;height:29px;font-size:14px;border-radius:7px;}
#fj-onboarding .fj-method-copy{display:grid;gap:3px;}
#fj-onboarding .fj-note{border-left:2px solid var(--fj-accent);padding-left:10px;line-height:1.5;font-size:12px;}
#fj-onboarding .fj-example-v3{position:relative;padding:12px 13px;background:var(--fj-card);border-radius:9px;gap:6px;}
#fj-onboarding .fj-example-v3 small{color:var(--fj-quiet);font-size:10px;letter-spacing:.07em;}
#fj-onboarding .fj-example-v3 strong{font-size:14px;font-weight:600;}
#fj-onboarding .fj-success-line{font-size:11px;line-height:1.35;color:var(--fj-accent);display:flex;align-items:center;gap:6px;}
#fj-onboarding .fj-success-line::before{content:'✓';font-weight:750;display:grid;place-items:center;width:15px;height:15px;font-size:11px;border:1px solid var(--fj-edge);background:var(--fj-highlight);border-radius:50%;flex:none;}
#fj-onboarding .fj-existing{background:var(--fj-card);}
#fj-onboarding .fj-research{margin-top:-1px;}
#fj-onboarding .fj-research summary{min-height:33px;cursor:pointer;}
#fj-onboarding .fj-research a{min-height:24px;}
#fj-onboarding .fj-compact-in{animation:fj-onboard-enter .17s ease-out both;}
@keyframes fj-onboard-enter{from{opacity:.55;transform:translateY(4px);}to{opacity:1;transform:translateY(0);}}
@media(prefers-reduced-motion:reduce){#fj-onboarding .fj-compact-in{animation:none;}}
@media(max-width:350px){#fj-onboarding{width:calc(100% - 18px);}#fj-onboarding .fj-content{padding:15px 13px;gap:11px;}#fj-onboarding .fj-shell-head,#fj-onboarding .fj-footer{padding-left:13px;padding-right:13px;}#fj-onboarding h2.fj-screen-title{font-size:24px;}#fj-onboarding .fj-loop{padding:9px;}#fj-onboarding .fj-compact-cycle{gap:4px;}}
@media(max-height:460px){#fj-onboarding{max-height:calc(100dvh - 16px);}#fj-onboarding .fj-body{max-height:calc(100dvh - 18px);}#fj-onboarding .fj-shell-head{padding-top:6px;padding-bottom:6px;gap:5px;}#fj-onboarding .fj-footer{padding-top:6px;padding-bottom:6px;gap:3px;}#fj-onboarding .fj-footer .fj-primary{min-height:38px;}#fj-onboarding .fj-footer .fj-link-btn{min-height:29px;}}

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
`;document.head.append(s);}
function dialog(id,cls=''){const d=make('dialog','fj-dialog '+cls);d.id=id;const body=make('div','fj-body');d.append(body);document.body.append(d);return [d,body];}
function title(container,kicker,name,close){const h=make('h2','',name);h.id=container.parentElement.id+'-title';container.parentElement.setAttribute('aria-labelledby',h.id);container.append(add(make('div','fj-head'),add(make('div'),make('div','fj-kicker',kicker),h),button('×',close,'fj-close')));container.querySelector('.fj-close').setAttribute('aria-label','Close');}
function enterApp(){
 if(guide?.open)guide.close();
 try{window.showPage?.('missions');}catch{}
}
function finishGuide(openApp=false){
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
 const bar=make('div','fj-progress');bar.setAttribute('aria-label',step<INTRO_COUNT?'Introduction, page '+(step+1)+' of '+INTRO_COUNT:'Setup, step '+(step-INTRO_COUNT+1)+' of '+steps.length);
 let offset=0;
 for(const [label,total] of [['Introduction',INTRO_COUNT],['Setup',steps.length]]){
  const local=step-offset,active=local>=0&&local<total;
  const item=make('div','fj-progress-item'),heading=make('div','fj-progress-label'+(active?' is-current':''));
  heading.append(make('span','',label),make('span','',active?(local+1)+'/'+total:''));
  const track=make('div','fj-progress-track');track.setAttribute('aria-hidden','true');
  for(let i=0;i<total;i++)track.append(make('span',local===i?'is-current':local>i?'is-past':''));
  item.append(heading,track);bar.append(item);offset+=total;
 }
 return bar;
}
function frame(section,name,description,showProgress=true){
 guideBody.replaceChildren();guide.scrollTop=0;
 const header=make('header','fj-shell-head');
 const exit=button('Exit setup',()=>finishGuide(),'fj-btn fj-quiet fj-exit');
 const top=add(make('div','fj-shell-top'),make('span','fj-brand','StandOut'),exit);
 header.append(top);if(showProgress)header.append(progressHeader());
 const content=make('div','fj-content fj-compact-in');content.setAttribute('role','region');content.setAttribute('aria-label','Setup instructions');
 const headline=make('div','fj-headline');
 const h=make('h2','fj-screen-title',name);h.id='fj-onboarding-title';h.tabIndex=-1;guide.setAttribute('aria-labelledby',h.id);
 if(section)headline.append(make('div','fj-section-name',section));headline.append(h);if(description)headline.append(make('p','fj-lead',description));content.append(headline);
 const footer=make('footer','fj-footer');
 guideBody.append(header,content,footer);
 // Reset scrolling and focus at every transition, including when returning from native forms.
 requestAnimationFrame(()=>{if(guide.open&&h.isConnected){content.scrollTop=0;h.focus({preventScroll:true});}});
 return {content,footer};
}
function footerActions(footer,label,onClick,backLabel='Back',nextLabel='',nextAction=null){
 footer.append(button(label,onClick,'fj-btn fj-primary'));
 const nav=make('div','fj-row');
 if(backLabel)nav.append(button(backLabel,goBack,'fj-btn fj-link-btn'));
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
 const details=make('details','fj-research');
 details.append(make('summary','','Research behind this'));
 for(const [name,url] of [
  ['Procrastination & short-term mood (Sirois & Pychyl, 2013)','https://doi.org/10.1111/spc3.12011'],
  ['Planning when and how to act (Gollwitzer & Sheeran, 2006)','https://doi.org/10.1016/S0065-2601(06)38002-1'],
  ['Tracking progress (Harkin et al., 2016)','https://doi.org/10.1037/bul0000025'],
  ['Brain, effort & delay (Le Bouc & Pessiglione, 2022)','https://pmc.ncbi.nlm.nih.gov/articles/PMC9513091/'],
  ['Dopamine & reward learning (Schultz, 2016)','https://pmc.ncbi.nlm.nih.gov/articles/PMC4826767/']
 ]){
  const a=make('a','',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';details.append(a);
 }
 return details;
}
function insightRows(rows){
 const group=make('div','fj-insight-list');
 for(const [name,description] of rows)group.append(add(make('div','fj-insight-row'),make('strong','',name),make('p','',description)));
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
function renderIntro(){
 let ui;
 const skip=()=>{step=INTRO_COUNT;persistStep();renderGuide();};
 if(step===0){
  ui=frame('The psychology','Why do we put things off?','You know what you want to do. Then you open your phone for a minute, and time slips away. Sound familiar?');
  const cycle=make('div','fj-compact-cycle');
  for(const [i,label] of ['Task feels hard','Quick relief','Work still waiting'].entries()){
   if(i){const arrow=make('span','fj-cycle-arrow','→');arrow.setAttribute('aria-hidden','true');cycle.append(arrow);}
   cycle.append(make('span','fj-cycle-node',label));
  }
  const loop=add(make('div','fj-loop'),make('div','fj-loop-title','The procrastination loop'),cycle,make('p','fj-loop-caption','Avoiding an uncomfortable task can offer relief now, but the work remains.'));
  ui.content.append(loop,reflection());
 }else if(step===1){
  ui=frame('The StandOut approach','Make the next step easier','Instead of waiting for motivation, give yourself somewhere to start.');
  ui.content.append(methodRows(),lessonNote('One goal. One useful skill. One mission you can do today.'));
 }else{
  ui=frame('The neuroscience','Why the easy choice can win','Your brain weighs expected rewards, effort and time. A benefit you get now can feel more valuable than one far away.');
  ui.content.append(insightRows([
   ['Effort and delay','Putting off effort can feel easier in the moment, even when you care about the result.'],
   ['Dopamine and learning','Some dopamine signals help your brain learn when rewards are better or worse than expected.'],
   ['Planning and feedback','Specific action plans and tracking progress can help people follow through.']
  ]),lessonNote('StandOut makes your next action clear and your progress visible. No instant fixes, just a practical way to start.'),researchNotes());
 }
 footerActions(ui.footer,step===INTRO_COUNT-1?'Start setup':'Continue',goNext,'Back',step<INTRO_COUNT-1?'Skip introduction':'',skip);
}
async function returner(){
 const {content,footer}=frame('Welcome back','Pick up where you left off','Already used StandOut? Restore a backup, continue to the app or go through setup again.',false);
 content.append(add(make('div','fj-why'),make('strong','','Have a backup?'),make('p','','Restore your backup to get your saved goals, missions, skills and other progress back.')));
 footerActions(footer,'Restore backup',async()=>{
  if(typeof window.restoreStandOutBackup!=='function'){reportSetup('Restore is available in Account.');return;}
  guide.close();try{const result=await window.restoreStandOutBackup();if(result===true){save({status:'done',flow:FLOW_VERSION});return;}}catch{}
  if(!guide.open){afterAlert(()=>{if(!guide.open)guide.showModal();});}
 },'','Continue to app',()=>finishGuide());
 content.append(add(make('div','fj-secondary'),button('Start setup again',()=>{step=0;persistStep();renderGuide();}),button('Back to welcome',()=>{step=-1;renderGuide();},'fj-btn fj-quiet')));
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
  const card=make('div','fj-welcome-card');
  for(const [mark,cls,name,description] of [
   ['?','','Understand why starting is hard','Three short insights from psychology and neuroscience.'],
   ['→',' fj-mark-plan','Make StandOut yours','Set a goal, skill, mission, Time Capsule and countdown.']
  ]){
   const symbol=make('span','fj-mark'+cls,mark);symbol.setAttribute('aria-hidden','true');
   card.append(add(make('div','fj-welcome-row'),symbol,add(make('div'),make('strong','',name),make('p','',description))));
  }
  content.append(card,lessonNote('Start with one of each. You can add more later.'));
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
 content.append(add(make('div','fj-example-v3'),make('small','','Example'),make('strong','',info.example)),lessonNote(info.hint));
 if(info.type==='multi-time')content.append(make('p','fj-insight-text','After this, you are ready to use StandOut.'));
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
function clearTrial(){clearTimeout(holdTimer);clearTimeout(resultTimer);holdTimer=resultTimer=null;holding=playing=false;stopMusic();hammer?.classList.remove('is-holding','is-lifting','is-lifted','is-grounded','is-failing','is-stumble');}
function showResult(progress){const result=hammerBody.querySelector('.fj-result');result.replaceChildren();
 if(progress.ready){const saved=clearTier(progress);result.append(make('h3','','You are worthy'),make('p','fj-muted',saved?`Tier ${progress.tier} cleared`:'Saved for this session'));renderPaths(getHammerProgress());refreshHammerDot();}
 else{result.append(make('h3','','Not yet'),make('p','fj-muted',`${progress.required-progress.met} more path${progress.required-progress.met===1?'':'s'} to unlock`));}
 const b=hammerBody.querySelector('.fj-hold');b.disabled=false;b.querySelector('span').textContent='Hold to lift';hammerBody.querySelector('.fj-accessible').disabled=false;
}
function charge(){if(playing||holding||!hammer?.open)return;stopMusic();hammer.classList.remove('is-lifted','is-grounded','is-stumble','is-failing');hammerBody.querySelector('.fj-result').replaceChildren();hammerBody.querySelector('.fj-music').hidden=true;holding=true;hammer.classList.add('is-holding');
 holdTimer=setTimeout(()=>{if(!holding||!hammer.open)return;holding=false;playing=true;hammer.classList.remove('is-holding');const progress=getHammerProgress();const b=hammerBody.querySelector('.fj-hold');b.disabled=true;b.querySelector('span').textContent=progress.ready?'Awakening…':'Testing…';hammerBody.querySelector('.fj-accessible').disabled=true;renderPaths(progress);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // Visual-only stumble: qualified users always clear the tier. No random loss or retry incentive.
 const stumble=progress.ready&&!reduced&&Math.random()<.33;
 if(progress.ready){hammer.classList.add('is-lifting');if(stumble)hammer.classList.add('is-stumble');playMusic();}else hammer.classList.add('is-failing');
 resultTimer=setTimeout(()=>{if(!hammer.open)return;hammer.classList.remove('is-lifting','is-stumble','is-failing');hammer.classList.add(progress.ready?'is-lifted':'is-grounded');playing=false;showResult(progress);},reduced?30:progress.ready?(stumble?8400:6800):3000);
 },1800);}
function release(){if(!holding)return;holding=false;clearTimeout(holdTimer);holdTimer=null;hammer?.classList.remove('is-holding');}
function renderPaths(progress){const paths=hammerBody.querySelector('.fj-paths');paths.replaceChildren();for(const r of progress.rows){paths.append(add(make('div','fj-path'+(r.met?' is-met':'')),make('span','',r.name),make('b','',`${r.name==='Total Skill XP'?r.value:Math.min(r.value,r.target)}/${r.target}${r.met?' ✓':''}`)));}const count=hammerBody.querySelector('.fj-count');count.replaceChildren(make('span','',`Tier ${progress.tier}`),make('span','',`${progress.met}/4 · All required`));}
export function openHammer(){styles();if(!hammer){[hammer,hammerBody]=dialog('fj-hammer','fj-trial');hammer.addEventListener('close',()=>{if(!hammer.open)clearTrial();});hammer.addEventListener('cancel',clearTrial);}if(hammer.open)return;clearTrial();hammerBody.replaceChildren();title(hammerBody,'WORTHY METER','Mjolnir',()=>{clearTrial();hammer.close();});const art=make('div','fj-scene');art.innerHTML=scene;const cloud=make('div','fj-result');cloud.setAttribute('role','status');cloud.setAttribute('aria-live','polite');art.append(cloud);const hold=button('',()=>{},'fj-btn fj-hold');hold.append(make('span','','Hold to lift'));hold.setAttribute('aria-label','Hold to lift Mjolnir');for(const target of [hold,art]){target.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;try{target.setPointerCapture(e.pointerId);}catch{}charge();});for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])target.addEventListener(event,release);target.addEventListener('contextmenu',e=>e.preventDefault());}hold.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)charge();}});hold.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release();}});const accessible=button('Try lift without holding',()=>charge(),'fj-btn fj-quiet fj-accessible');accessible.textContent='Tap to lift';accessible.setAttribute('aria-label','Try lift without holding');const music=button('Play music',()=>{music.hidden=true;playMusic();},'fj-btn fj-quiet fj-music');music.hidden=true;hammerBody.append(art,add(make('div','fj-controls'),make('div','fj-muted fj-count'),make('div','fj-paths'),hold,accessible,music));renderPaths(getHammerProgress());refreshHammerDot();hammer.showModal();}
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
