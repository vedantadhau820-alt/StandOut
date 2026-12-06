// StandOut Kitsune — cosmetic only; no writes to mission, skill or reward data.
export const FORMS = Object.freeze([[0,'Awakening'],[25,'Wanderer'],[100,'Spirit'],[250,'Mystic'],[500,'Ascended'],[750,'Guardian'],[1000,'Eternal'],[1500,'Divine'],[2000,'Celestial']]);
export function stageFor(n){return FORMS.reduce((stage,f,i)=>Number(n)>=f[0]?i:stage,0);}
const KEY='standout_kitsune_v1';
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}}
function values(o){return o&&typeof o==='object'?Object.values(o):[];}
function count(o){return values(o).length;}
function num(n){return Math.max(0,Math.floor(Number(n)||0));}
export function missionTotal(history,counter){return Math.max(num(counter),values(history).reduce((sum,d)=>sum+num(d?.completed),0));}
const prefs=()=>{const p=read(KEY,{});return {name:typeof p?.name==='string'?p.name.slice(0,28):'Kitsune',visible:p?.visible!==false,motion:p?.motion!==false,reactions:p?.reactions!==false,bubbles:p?.bubbles!==false};};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(cls,text,fn){const n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;}
let serial=0;
function fox(stage){const id='ks'+(++serial);const n=el('div','ks-fox');n.setAttribute('aria-hidden','true');const tails=Array.from({length:stage+1},(_,i)=>{const a=stage===0?-38:-100+i*155/stage;return `<g transform="rotate(${a} 119 153)"><path class="ks-tail" style="--delay:${i*-.18}s" d="M119 156 C89 144 88 105 104 72 C113 53 130 38 128 20 C151 38 156 64 146 92 C135 116 151 145 119 156Z" fill="url(#${id}t)" stroke="#a1b6b1" stroke-width=".8"/></g>`;}).join('');n.innerHTML=`<svg viewBox="0 0 260 230" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}t" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#aebdb9"/><stop offset=".58" stop-color="#f4f5ee"/><stop offset="1" stop-color="var(--ks-accent)"/></linearGradient><linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#b7c7c3"/></linearGradient></defs><ellipse class="ks-ground" cx="133" cy="202" rx="54" ry="8" fill="var(--ks-accent)" opacity=".15"/><g class="ks-halo" fill="none" stroke="var(--ks-accent)"><ellipse cx="130" cy="125" rx="95" ry="87" stroke-dasharray="3 8"/><ellipse cx="130" cy="199" rx="75" ry="12"/></g><g class="ks-body">${tails}<ellipse cx="132" cy="155" rx="39" ry="38" fill="url(#${id}f)"/><ellipse cx="113" cy="185" rx="13" ry="9" fill="#e9eee8"/><ellipse cx="153" cy="185" rx="13" ry="9" fill="#e9eee8"/><g class="ks-head"><path d="M93 95 Q69 59 78 29 Q103 43 119 78 M151 78 Q176 43 192 29 Q200 64 176 101" fill="#f6f5ef" stroke="#c6d3cc"/><path d="M91 77 L83 43 Q107 60 108 80 M163 80 L187 43 L182 79" fill="var(--ks-accent)" opacity=".65"/><path d="M80 113 Q76 77 130 73 Q179 72 185 110 L198 119 L178 126 L184 134 L158 141 Q132 154 103 141 L77 132 L85 124 L70 119Z" fill="url(#${id}f)"/><path d="M131 82 Q145 91 131 104 Q116 93 131 82" fill="var(--ks-accent)"/><g class="ks-eyes" fill="#263d38"><path d="M94 112 Q106 102 118 113 Q106 120 94 112 M143 113 Q155 102 168 110 Q155 120 143 113"/></g><path d="M94 124 L108 128 M155 128 L170 122" stroke="var(--ks-accent)" stroke-width="3" stroke-linecap="round"/><path d="M124 125 Q132 120 139 125 L132 131Z" fill="#263d38"/><path d="M132 131 Q125 138 120 133 M132 131 Q138 138 144 133" fill="none" stroke="#42534e" stroke-width="1.5"/></g><path d="M101 143 Q132 158 163 141 L158 154 Q133 170 106 154Z" fill="#263c39" stroke="var(--ks-accent)"/><circle cx="133" cy="158" r="8" fill="#c6b98b"/><circle cx="133" cy="158" r="5" fill="var(--ks-accent)"/></g><g class="ks-sparks" fill="var(--ks-accent)"><path d="M36 90l4 -8 4 8 -4 8Z M212 64l4 -8 4 8 -4 8Z M218 156l3 -6 3 6 -3 6Z"/><circle cx="53" cy="167" r="3"/><circle cx="198" cy="105" r="2"/></g><g class="ks-card" transform="translate(192 140) rotate(12)"><rect width="29" height="40" rx="3" fill="#263c39" stroke="var(--ks-accent)"/><path d="M14 7L23 20 14 33 5 20Z" fill="var(--ks-accent)"/></g><text class="ks-z" x="192" y="62" fill="var(--ks-accent)" font-size="18">z Z</text></svg>`;return n;}
function snapshot(){const history=window.missionHistory||read('missionHistory',{}), focus=read('standout_focus_v1',{}), season=read('standoutSeasonState',{});return {missions:missionTotal(history,window.completedMissionCount??read('completedMissionCount',0)), goals:values(read('goalsData',[])).filter(g=>g?.achieved).length,cards:count(read('ownedCards',{})),focus:focus?.active?.status==='running'&&focus?.active?.phase==='focus',focusDone:count(focus?.history),legend:[...document.querySelectorAll('#skill-list .skill')].filter(n=>num(n.dataset.xp)>=1000).length,season:season?.seasonId,rewards:values(season?.rewards).filter(r=>r?.claimed).length,achievements:values(read('achievements',[])).filter(a=>a?.unlocked).length,activeMissions:document.querySelectorAll('#mission-list li').length,theme:getComputedStyle(document.documentElement).getPropertyValue('--premium-accent')+'|'+getComputedStyle(document.body).getPropertyValue('--so-button')};}
export function reactionFor(a,b){if(stageFor(b.missions)>stageFor(a.missions))return 'evolution';if(b.legend>a.legend)return 'legend';if(b.cards>a.cards)return 'card';if(b.goals>a.goals)return 'goal';if(b.achievements>a.achievements)return 'legend';if(b.rewards>a.rewards)return 'celebrate';if(b.focusDone>a.focusDone)return 'celebrate';if(b.missions>a.missions)return 'celebrate';if(b.season&&a.season&&b.season!==a.season)return 'portal';if(b.theme!==a.theme)return 'portal';if(b.activeMissions>a.activeMissions)return 'curious';return null;}
function init(){const anchor=document.getElementById('globalAddBtn');if(!anchor||document.getElementById('kitsune-companion'))return;let p=prefs(), prev=snapshot(),stage=stageFor(prev.missions),timer,clickTimer,mode='idle';const root=el('div','ks-root');root.id='kitsune-companion';const mascot=button('ks-mascot','',()=>{clearTimeout(clickTimer);clickTimer=setTimeout(()=>{react('curious',1000);open();},220);});mascot.setAttribute('aria-label','Open Kitsune companion');mascot.addEventListener('dblclick',e=>{e.preventDefault();clearTimeout(clickTimer);react('spin',1200);});const hidden=button('ks-hidden','Companion',open);const bubble=el('div','ks-bubble');bubble.hidden=true;bubble.setAttribute('role','status');bubble.setAttribute('aria-live','polite');root.append(bubble,mascot,hidden);document.body.append(root);
let bubbleTimer,lastBubble=-Infinity,lastText='',nextIdle=Date.now()+45000;
const lines={
  "portal": [
    "A little magic for today.",
    "Hello, adventurer!",
    "A fresh page awaits.",
    "The portal is open!",
    "New colours, same fluffy fox.",
    "Welcome to a little pocket of magic.",
    "Ready when you are.",
    "A new day, a new possibility.",
    "The mist has cleared.",
    "Paws on the ground, eyes on the stars."
  ],
  "curious": [
    "Ooh, a new adventure?",
    "Did someone say adventure?",
    "My ears heard something interesting.",
    "A new idea? How exciting!",
    "What will this little seed become?",
    "Curiosity looks good on a fox.",
    "Is that a new quest?",
    "Let’s see where this goes.",
    "One paw at a time.",
    "A tiny plan can go a long way."
  ],
  "spin": [
    "Wheee! Tail tornado!",
    "Behold: the fluffy cyclone!",
    "Oops, dizzy paws.",
    "Nine out of ten foxes recommend spinning.",
    "Tail physics are complicated.",
    "Did you see that?",
    "A very serious fox manoeuvre.",
    "Spin complete. Dignity mostly intact."
  ],
  "celebrate": [
    "Tiny steps, big magic!",
    "That deserves a happy tail wiggle!",
    "One more little victory.",
    "Look at that progress!",
    "A little effort goes a long way.",
    "Sparkle delivery!",
    "Paw-five!",
    "That was a lovely little win.",
    "Small beginnings matter.",
    "A moment worth celebrating.",
    "You made something happen.",
    "Progress has many shapes.",
    "That calls for a tiny parade.",
    "One task, one twinkle.",
    "Enjoy the little victory."
  ],
  "goal": [
    "A goal accomplished! Sparkles incoming.",
    "From idea to reality!",
    "A milestone worth remembering.",
    "The stars are doing a little dance.",
    "What a lovely achievement.",
    "A whole chapter of effort, celebrated.",
    "Cue the tiny fireworks!",
    "That deserves a moment of reflection.",
    "A wish became a plan, and a plan became progress.",
    "Take a moment to enjoy this."
  ],
  "card": [
    "Shiny! A new treasure.",
    "May I inspect the sparkles?",
    "A new piece of the collection!",
    "Very shiny. Extremely fox-approved.",
    "A little artwork, a little magic.",
    "Is this what collectors call treasure?",
    "My paws are too small to hold it.",
    "Another story for the gallery.",
    "The collection grows!",
    "A treasure worth admiring."
  ],
  "legend": [
    "A legendary moment!",
    "The stars are celebrating.",
    "A milestone with a story behind it.",
    "Celestial sparkles incoming.",
    "The magic of accumulated practice.",
    "A wonderful chapter in your journey.",
    "My tails are doing a celebration dance.",
    "A moment to remember.",
    "Look how far this little branch has grown.",
    "Legendary in StandOut!"
  ],
  "evolution": [
    "Look! A brand-new tail!",
    "More fluff has arrived.",
    "A new form awakens.",
    "My tail count just got more complicated.",
    "The forest magic is changing.",
    "A new chapter of fox magic.",
    "More tails, more places to nap.",
    "Behold my upgraded fluff!",
    "A tiny fox transformation!",
    "A milestone made visible."
  ],
  "idle": [
    "My tails are extra fluffy today.",
    "Small steps still count.",
    "Remember to make room for rest.",
    "Psst... imaginary fox snacks, please.",
    "A little curiosity goes a long way.",
    "Today is a fresh page.",
    "I wonder if clouds taste like cotton.",
    "My official job title is Chief Fluff Officer.",
    "A slow day can still be a good day.",
    "A cup of water sounds lovely.",
    "Even foxes need naps.",
    "Somewhere, a leaf is doing cartwheels.",
    "My ears have excellent reception.",
    "You can change your plans when you need to.",
    "A little fresh air can be nice.",
    "No need to do everything at once.",
    "Imagine a tiny fox wearing glasses.",
    "The moon looks like a very distant snack.",
    "A good idea can start with a scribble.",
    "Mistakes are part of learning.",
    "Rest is part of the journey.",
    "Today does not need to be perfect.",
    "My tail is definitely not a broom.",
    "A small act of kindness is meaningful.",
    "A curious mind finds interesting things.",
    "Some days are for exploring.",
    "Some days are for slowing down.",
    "Fox fact: fluff is a serious business.",
    "What if leaves are tiny forest letters?",
    "A little patience can help.",
    "Try something new when you feel ready.",
    "The world has plenty of little wonders.",
    "A break can make room for new ideas.",
    "A tiny butterfly would make a fine hat.",
    "My paws are officially too small for keyboards.",
    "Your plans can be flexible.",
    "A messy first draft is still a draft.",
    "A good stretch feels nice.",
    "There is more to life than a checklist.",
    "Enjoy something just because you like it.",
    "Today has room for both work and play.",
    "A tiny adventure might be a new book.",
    "No magical productivity spell required.",
    "The best fox pillow is another tail.",
    "A little music might brighten the moment.",
    "It is okay to ask someone for help.",
    "Progress is not always a straight line.",
    "A quiet moment can be wonderful.",
    "Some ideas need time to grow.",
    "Even a fox cannot catch every falling leaf.",
    "The stars do not rush.",
    "A new perspective can be refreshing.",
    "Make room for things that matter to you.",
    "A tiny doodle is a tiny creation.",
    "My imaginary snack cupboard is suspiciously empty.",
    "A fresh start does not require a perfect day.",
    "Take things at a pace that suits you.",
    "A fox-sized reminder: enjoy the little things.",
    "The forest is full of different paths.",
    "A good laugh is its own little magic."
  ]
};
function hideBubble(){clearTimeout(bubbleTimer);bubble.hidden=true;}
function blocked(){return document.hidden||root.hidden||dialog.open||prev.focus||!!document.querySelector('dialog[open]')||['modal','alertModal','confirmModal','musicModal','timerSettingModal','customCardModal'].some(id=>{const n=document.getElementById(id);return n&&n.getClientRects().length>0&&getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).opacity!=='0';});}
function position(){const r=anchor.getBoundingClientRect(),style=getComputedStyle(anchor);const show=r.width>0&&r.height>0&&style.visibility!=='hidden'&&style.display!=='none';root.hidden=!show;if(!show){hideBubble();return;}const w=root.offsetWidth||76;root.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px';root.style.top=Math.max(8,r.top-root.offsetHeight+3)+'px';const z=Number.parseInt(style.zIndex,10);root.style.zIndex=String(Number.isFinite(z)?z+1:101);}
function speak(m){if(!p.bubbles||!p.visible||!p.reactions||blocked()||Date.now()-lastBubble<15000)return;const pool=lines[m]||lines.idle;const choices=pool.filter(t=>t!==lastText);lastText=(choices.length?choices:pool)[Math.floor(Math.random()*(choices.length||pool.length))];bubble.textContent=lastText;bubble.hidden=false;lastBubble=Date.now();clearTimeout(bubbleTimer);bubbleTimer=setTimeout(hideBubble,4200);}
const dialog=el('dialog','ks-dialog');dialog.id='kitsune-dialog';dialog.setAttribute('aria-label','Kitsune companion');document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});function base(){return prev.focus?'focus':new Date().getHours()>=22||new Date().getHours()<6?'rest':'idle';}function apply(m){mode=m;for(const n of [root,dialog]){n.dataset.state=m;n.dataset.motion=String(p.motion);}}function react(m,ms=1800){if(!p.reactions||!p.visible||document.hidden)return;if(mode==='evolution'&&timer&&m!=='evolution')return;clearTimeout(timer);apply(m);speak(m);timer=setTimeout(()=>{timer=null;apply(base());},ms);}function render(){clearTimeout(timer);timer=null;mascot.replaceChildren(fox(stage));mascot.hidden=!p.visible;hidden.hidden=p.visible;if(!p.visible||!p.bubbles)hideBubble();mascot.title=`${p.name||'Kitsune'} · ${FORMS[stage][1]}`;apply(base());position();}function save(){try{localStorage.setItem(KEY,JSON.stringify(p));}catch{status.textContent='Preferences could not be saved on this device.';}render();}const status=el('p','ks-status');function open(){hideBubble();dialog.replaceChildren();const panel=el('div','ks-panel');const close=button('ks-close','×',()=>dialog.close());close.setAttribute('aria-label','Close companion');const name=el('h2','ks-name',p.name||'Kitsune');const sub=el('p','ks-sub',`${FORMS[stage][1]} · ${stage+1} of 9 tails`);const progress=el('p','ks-progress',stage===8?'Celestial form unlocked':`${prev.missions} / ${FORMS[stage+1][0]} completed missions for ${FORMS[stage+1][1]}`);const bar=el('progress','ks-bar');bar.max=stage===8?1:FORMS[stage+1][0];bar.value=stage===8?1:Math.min(prev.missions,bar.max);const label=el('label','ks-setting','Name');const input=el('input','ks-input');input.maxLength=28;input.value=p.name;label.append(input);input.addEventListener('change',()=>{p.name=input.value.trim()||'Kitsune';name.textContent=p.name;save();});panel.append(close,fox(stage),name,sub,progress,bar,label);for(const [key,text] of [['visible','Show companion'],['motion','Animations'],['reactions','Event reactions'],['bubbles','Speech bubbles']]){const l=el('label','ks-setting',text),c=el('input');c.type='checkbox';c.checked=p[key];c.addEventListener('change',()=>{p[key]=c.checked;save();});l.append(c);panel.append(l);}const list=el('details','ks-roadmap');list.append(el('summary','','Evolution roadmap'));FORMS.forEach((f,i)=>list.append(el('p','',`${i+1} · ${f[1]} — ${f[0].toLocaleString()} missions${i<=stage?' ✓':''}`)));panel.append(list,status);dialog.append(panel);apply(mode);if(!dialog.open)dialog.showModal();}function tick(){if(document.hidden)return;position();const next=snapshot();const newStage=stageFor(next.missions),r=reactionFor(prev,next);prev=next;if(newStage!==stage){stage=newStage;render();if(dialog.open)open();}if(r)react(r,r==='evolution'?4500:1800);else if(!timer||mode==='idle'||mode==='rest'||mode==='focus')apply(base());if(blocked())hideBubble();if(Date.now()>=nextIdle){nextIdle=Date.now()+90000+Math.random()*60000;if(base()==='idle')speak('idle');}}render();position();react('portal',1100);window.addEventListener('resize',position);window.addEventListener('scroll',position,{passive:true});if(typeof ResizeObserver!=='undefined')new ResizeObserver(position).observe(anchor);new MutationObserver(position).observe(anchor,{attributes:true,attributeFilter:['style','class','hidden']});setInterval(tick,1200);document.addEventListener('visibilitychange',()=>{if(!document.hidden){prev=snapshot();stage=stageFor(prev.missions);p=prefs();render();}});window.addEventListener('standout:focus-change',tick);window.addEventListener('standout:focus-finished',tick);}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();}
