import { momentum, spiritState, dateKey, addDays } from './momentum/momentum.js';
import {openTreasures,decoratePortal} from './treasures/ui.js';
import {decorateFox} from './treasures/accessories.js';
// StandOut Kitsune — cosmetic only; no writes to mission, skill or reward data.
export const FORMS = Object.freeze([[0,'Awakening'],[25,'Wanderer'],[100,'Spirit'],[250,'Mystic'],[500,'Ascended'],[750,'Guardian'],[1000,'Eternal'],[1500,'Divine'],[2000,'Celestial']]);
export function stageFor(n){return FORMS.reduce((stage,f,i)=>Number(n)>=f[0]?i:stage,0);}
// Context dialogue library: original lines, local time and an offline festival calendar.
// Calendar source: https://iitb.ac.in/holidayslist (2026 and 2027). Eid dates may change.
// Movable festivals are intentionally NOT repeated in years without calendar data.
export const KITSUNE_DIALOGUES = {
  "dawn": [
    "The sky is waking up. Good morning!",
    "A quiet dawn, a new page.",
    "First light has its own kind of magic.",
    "The birds are holding their morning meeting.",
    "The world looks softer at dawn.",
    "Good morning! Start gently.",
    "A sunrise is a lovely reminder to begin again.",
    "A fresh day, no rush."
  ],
  "morning": [
    "Good morning! What matters most today?",
    "A little planning can clear the morning mist.",
    "Fresh thoughts, fresh possibilities.",
    "The forest is open for exploration.",
    "May your morning have a little joy.",
    "One clear intention can be enough.",
    "Have you had breakfast yet?",
    "Morning magic: a fresh start."
  ],
  "afternoon": [
    "Good afternoon! How is your day unfolding?",
    "A midday pause can be refreshing.",
    "Have you had a chance to eat?",
    "The sun is high; my nap ambitions are higher.",
    "There is still time for what matters.",
    "A glass of water sounds nice.",
    "How about a moment away from the screen?",
    "The middle of a story is still a story."
  ],
  "evening": [
    "Good evening! What did you discover today?",
    "The sky is preparing its sunset painting.",
    "Take a moment to appreciate your day.",
    "Evening is a nice time for a little reflection.",
    "No need to finish everything tonight.",
    "Let the day settle like leaves in a pond.",
    "A quiet evening can be its own reward.",
    "A lovely time to switch off and unwind."
  ],
  "night": [
    "The stars are out. Rest well when you are ready.",
    "Good night, whenever you turn in.",
    "Tomorrow can wait until tomorrow.",
    "Even celestial foxes need sleep.",
    "The moon is keeping the sky company.",
    "Put the unfinished things aside for now.",
    "May your night be peaceful.",
    "Rest makes room for tomorrow."
  ],
  "lateNight": [
    "It is late. A good sleep is worth protecting.",
    "The forest is quiet. Perhaps time to unwind?",
    "A new day can begin after some sleep.",
    "My tiny nightcap is ready.",
    "The moon has taken the night shift.",
    "No extra quest required tonight.",
    "Let tomorrow hold tomorrow’s plans.",
    "A little quiet before bed sounds nice."
  ],
  "sunday": [
    "Happy Sunday! Leave room for something enjoyable.",
    "Sunday is a lovely day to reset gently.",
    "A slow Sunday is perfectly fine.",
    "A little reflection before the new week."
  ],
  "monday": [
    "Happy Monday! A fresh week, not a race.",
    "Choose one thing that matters this week.",
    "Monday is a blank page, not a verdict.",
    "New week, same wonderful possibilities."
  ],
  "tuesday": [
    "Happy Tuesday! How is the week shaping up?",
    "A Tuesday-sized adventure awaits.",
    "Try looking at an old problem from a new angle.",
    "Tuesday has room for a small discovery."
  ],
  "wednesday": [
    "Happy Wednesday! A little midweek check-in.",
    "Halfway through the usual workweek!",
    "A good day to revise a plan if needed.",
    "The middle chapter deserves attention too."
  ],
  "thursday": [
    "Happy Thursday! Keep your plans flexible.",
    "A Thursday thought: curiosity keeps life interesting.",
    "What have you learned this week?",
    "A little room for the unexpected."
  ],
  "friday": [
    "Happy Friday! Notice something good from the week.",
    "Friday has arrived with a little sparkle.",
    "The week is nearly over. Take stock gently.",
    "Time to make room for the weekend."
  ],
  "saturday": [
    "Happy Saturday! What sounds enjoyable today?",
    "A weekend is a good time for a new hobby.",
    "Explore something simply because it interests you.",
    "Saturday fox report: excellent nap potential."
  ],
  "philosophy": [
    "A question can be more valuable than a quick answer.",
    "Understanding begins where certainty ends.",
    "Your choices matter more than their applause.",
    "A different perspective can reveal a different path.",
    "Knowledge grows when curiosity meets patience.",
    "Not every quiet moment needs an explanation.",
    "A belief deserves a question now and then.",
    "Wisdom includes knowing when to change your mind.",
    "A plan is a tool, not a promise to the universe.",
    "Pay attention to what you can learn, not only what you can win.",
    "Being busy and being purposeful are different things.",
    "An honest mistake can teach a useful lesson.",
    "The value of a day is not measured only in tasks.",
    "There are many ways to live a meaningful life.",
    "Some answers arrive after better questions.",
    "Curiosity is a good companion to uncertainty.",
    "A little kindness can change the shape of a day.",
    "An idea grows stronger when you examine it.",
    "Being wrong is an opportunity to learn.",
    "The path you choose can change as you learn."
  ],
  "quotes": [
    "A small step can open a surprising door.",
    "Begin with what you have, not what you wish you had.",
    "Make space for the things that make life meaningful.",
    "A setback is information, not your identity.",
    "The first draft gives the second draft a chance.",
    "Consistency includes coming back after a pause.",
    "A quiet beginning is still a beginning.",
    "Learn at a pace that lets you understand.",
    "Build a life with room for wonder.",
    "A flexible plan can travel farther than a rigid one.",
    "Celebrate what you learned along the way.",
    "Every new skill begins with not knowing.",
    "Courage can be as simple as asking for help.",
    "Small discoveries deserve attention.",
    "The best next step is one you can actually take.",
    "A mistake is not the end of the story.",
    "Good work grows from care, not constant pressure.",
    "Rest and progress belong in the same story.",
    "Make something because you are curious.",
    "A different route may lead to a better view."
  ],
  "playful": [
    "Breaking news: the fox council approves snacks.",
    "I am conducting important research on cushions.",
    "My tails have formed a committee.",
    "Do you think a cloud would make a good scarf?",
    "I have misplaced my imaginary teacup.",
    "A butterfly just applied for my job.",
    "I am fluent in leaf rustling.",
    "Official forest forecast: scattered sparkles.",
    "I would make a terrible umbrella.",
    "My paws are reviewing the laws of gravity.",
    "Somewhere, a squirrel is making a very serious plan.",
    "The moon owes me one imaginary biscuit.",
    "I have declared this a fluff-friendly zone.",
    "My tail has a mind of its own.",
    "The stars declined my invitation to tea.",
    "Tiny fox, enormous imagination."
  ],
  "creative": [
    "What would today look like as a movie scene?",
    "A little sketch might spark a new idea.",
    "Try describing a familiar thing in an unfamiliar way.",
    "What question would you ask a character in your story?",
    "A new melody can change the mood of a room.",
    "What would you invent with a blank notebook?",
    "Imagine a world with one unusual rule.",
    "A tiny idea can become an entire story.",
    "What is something beautiful you noticed today?",
    "Try a new angle on something familiar.",
    "A little experiment is a form of discovery.",
    "What colour would you give this moment?"
  ],
  "reflection": [
    "What was one thing you enjoyed today?",
    "What is something you learned recently?",
    "Is there anything you would like to approach differently?",
    "What made you curious today?",
    "Which small moment would you like to remember?",
    "What is one thing you appreciate right now?",
    "What helped you feel focused recently?",
    "What would make the rest of today more enjoyable?",
    "Did anything surprise you today?",
    "What is one idea you want to explore sometime?"
  ],
  "rest": [
    "Rest Mode is a good time to slow down.",
    "A quiet day can be meaningful too.",
    "No need to turn a break into another task.",
    "Make room for a little comfort.",
    "The forest has quiet seasons too.",
    "Enjoy your time away from the checklist.",
    "A little fox nap sounds just right.",
    "Let your plans wait while you rest."
  ],
  "progress": [
    "A new discovery deserves a moment of appreciation.",
    "Your completed missions tell a story of practice.",
    "Notice the progress you have already made.",
    "A constellation is built one little light at a time.",
    "Enjoy the skills you are developing.",
    "A completed chapter is worth remembering.",
    "You can be proud of what you have learned.",
    "There is more to your story than a number."
  ],
  "firstDay": [
    "A new month, a fresh chapter.",
    "Happy first of the month! What would you like to explore?",
    "A new calendar page brings room for new ideas."
  ],
  "lastDay": [
    "The month is closing. What will you remember?",
    "Take a moment to appreciate this month’s little moments.",
    "A new month is just around the corner."
  ],
  "midMonth": [
    "Halfway through the month! A gentle check-in.",
    "The middle of the month is a good time to review your plans.",
    "There is room to adjust the rest of the month."
  ]
};
export const KITSUNE_FESTIVAL_LINES = {
  "newYear": [
    "Happy New Year! A new chapter begins.",
    "May this year bring curiosity, kindness and joy.",
    "A whole new year of little discoveries awaits."
  ],
  "republic": [
    "Happy Republic Day! Here’s to liberty, equality and fraternity.",
    "Wishing you a thoughtful Republic Day.",
    "May we celebrate the values of our Constitution."
  ],
  "shivaji": [
    "Remembering Chhatrapati Shivaji Maharaj on his birth anniversary.",
    "Shiv Jayanti wishes! Remembering leadership and courage.",
    "A day to reflect on Shivaji Maharaj’s legacy."
  ],
  "ambedkar": [
    "Remembering Dr. Ambedkar and the importance of equality.",
    "A day to appreciate education, dignity and justice.",
    "Ambedkar Jayanti: may knowledge open doors for everyone."
  ],
  "maharashtra": [
    "Happy Maharashtra Day!",
    "Wishing you a joyful Maharashtra Day.",
    "A day to celebrate Maharashtra’s culture and heritage."
  ],
  "independence": [
    "Happy Independence Day! May freedom and kindness flourish.",
    "Wishing you a peaceful Independence Day.",
    "Today we remember the value of freedom."
  ],
  "gandhi": [
    "Remembering Gandhi and the power of nonviolence.",
    "A day to reflect on truth and peaceful action.",
    "Gandhi Jayanti: may kindness guide our choices."
  ],
  "christmas": [
    "Merry Christmas! May your day be warm and joyful.",
    "A little Christmas sparkle from the forest.",
    "Wishing you a peaceful and happy Christmas."
  ],
  "christmasEve": [
    "Happy Christmas Eve! Enjoy the little lights.",
    "The forest is glowing with festive warmth.",
    "A peaceful Christmas Eve to you."
  ],
  "yearEnd": [
    "The final page of the year. What a story!",
    "Happy New Year’s Eve! Enjoy the moment.",
    "A year of memories, and a new chapter ahead."
  ],
  "sankranti": [
    "Happy Makar Sankranti! May your day be bright.",
    "A sky full of kites sounds wonderful. Happy Sankranti!",
    "Wishing you sweetness and joy this Sankranti."
  ],
  "shivratri": [
    "Wishing you a peaceful Maha Shivratri.",
    "May Maha Shivratri bring calm and reflection.",
    "A quiet festival greeting from the forest. Happy Maha Shivratri."
  ],
  "holi": [
    "Happy Holi! A little colour makes the forest brighter.",
    "Wishing you a joyful, colourful Holi.",
    "Even my tails are imagining festival colours. Happy Holi!"
  ],
  "gudi": [
    "Happy Gudi Padwa! Wishing you a bright new beginning.",
    "May this Marathi New Year bring joyful discoveries.",
    "Gudi Padwa wishes from your little forest fox."
  ],
  "eid": [
    "Eid Mubarak! Wishing you peace and joy.",
    "May your Eid be filled with kindness and togetherness.",
    "Warm Eid greetings from the forest."
  ],
  "ram": [
    "Happy Ram Navami! Wishing you peace and joy.",
    "May Ram Navami bring reflection and kindness.",
    "Warm wishes on Ram Navami."
  ],
  "mahavir": [
    "Wishing you a peaceful Mahavir Jayanti.",
    "May compassion and nonviolence guide the day.",
    "Warm Mahavir Jayanti greetings."
  ],
  "easter": [
    "Happy Easter! Wishing you a joyful day.",
    "A springtime greeting of hope and renewal. Happy Easter!",
    "May your Easter be peaceful and bright."
  ],
  "buddha": [
    "Wishing you peace on Buddha Purnima.",
    "A moment for mindfulness and compassion.",
    "Warm Buddha Purnima wishes from the forest."
  ],
  "rakhi": [
    "Happy Raksha Bandhan! Celebrate the bonds you cherish.",
    "Wishing you and your loved ones a joyful Rakhi.",
    "A little festive sparkle for Raksha Bandhan."
  ],
  "janmashtami": [
    "Happy Janmashtami! May your day be filled with joy.",
    "Wishing you a peaceful Krishna Janmashtami.",
    "A little flute-inspired forest magic. Happy Janmashtami!"
  ],
  "ganesh": [
    "Happy Ganesh Chaturthi! Wishing you wisdom and joy.",
    "Ganpati Bappa Morya! May your festival be joyful.",
    "A little festival magic for Ganesh Chaturthi."
  ],
  "onam": [
    "Happy Onam! Wishing you warmth and togetherness.",
    "A floral greeting from the forest. Happy Onam!",
    "May Onam bring joy to your home."
  ],
  "dussehra": [
    "Happy Dussehra! May goodness and wisdom flourish.",
    "Wishing you a joyful Vijayadashami.",
    "A new beginning and a little festival sparkle. Happy Dussehra!"
  ],
  "diwali": [
    "Happy Diwali! May your day be filled with light and joy.",
    "The forest is imagining a thousand little lamps. Happy Diwali!",
    "Wishing you a peaceful festival of lights."
  ],
  "bhaiduj": [
    "Happy Bhai Dooj! Celebrate your cherished connections.",
    "Warm Bhai Dooj greetings from the forest.",
    "Wishing you a joyful Bhai Dooj."
  ],
  "gurunanak": [
    "Wishing you a peaceful Guru Nanak Jayanti.",
    "May kindness and service brighten the day.",
    "Warm Gurpurab wishes from the forest."
  ],
  "vasant": [
    "Happy Vasant Panchami! Celebrate learning and creativity.",
    "A little springtime inspiration for Vasant Panchami.",
    "Wishing you a bright Vasant Panchami."
  ],
  "vaisakhi": [
    "Happy Vaisakhi! Wishing you joy and renewal.",
    "A warm harvest-season greeting from the forest.",
    "May Vaisakhi bring a little extra sunshine."
  ]
};
export const KITSUNE_FIXED_DATES = {
  "01-01": "newYear",
  "01-26": "republic",
  "02-19": "shivaji",
  "04-14": "ambedkar",
  "05-01": "maharashtra",
  "08-15": "independence",
  "10-02": "gandhi",
  "12-24": "christmasEve",
  "12-25": "christmas",
  "12-31": "yearEnd"
};
export const KITSUNE_FESTIVAL_DATES = {
  "2026": {
    "01-14": "sankranti",
    "01-23": "vasant",
    "02-15": "shivratri",
    "03-03": "holi",
    "03-04": "holi",
    "03-19": "gudi",
    "03-21": "eid",
    "03-26": "ram",
    "03-31": "mahavir",
    "04-05": "easter",
    "05-01": "buddha",
    "05-27": "eid",
    "08-26": "onam",
    "08-28": "rakhi",
    "09-04": "janmashtami",
    "09-14": "ganesh",
    "10-20": "dussehra",
    "11-08": "diwali",
    "11-11": "bhaiduj",
    "11-24": "gurunanak"
  },
  "2027": {
    "01-14": "sankranti",
    "02-11": "vasant",
    "03-06": "shivratri",
    "03-10": "eid",
    "03-22": "holi",
    "03-23": "holi",
    "03-28": "easter",
    "04-07": "gudi",
    "04-14": "vaisakhi",
    "04-15": "ram",
    "04-19": "mahavir",
    "05-17": "eid",
    "05-20": "buddha",
    "08-17": "rakhi",
    "08-25": "janmashtami",
    "09-04": "ganesh",
    "09-12": "onam",
    "10-09": "dussehra",
    "10-29": "diwali",
    "10-31": "bhaiduj",
    "11-14": "gurunanak"
  }
};
export function kitsuneTimePeriod(date=new Date()) {
    const h=date.getHours();
    return h<5?'lateNight':h<7?'dawn':h<12?'morning':h<17?'afternoon':h<21?'evening':'night';
}
export function kitsuneOccasions(date=new Date()) {
    const md=String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
    return [...new Set([KITSUNE_FESTIVAL_DATES[date.getFullYear()]?.[md],KITSUNE_FIXED_DATES[md]].filter(Boolean))];
}
export function kitsuneDialoguePool({date=new Date(),startup=false,rest=false,progress=false,random=Math.random}={}) {
    const d=KITSUNE_DIALOGUES, time=d[kitsuneTimePeriod(date)], weekday=d[['sunday','monday','tuesday','wednesday','thursday','friday','saturday'][date.getDay()]];
    const occasions=kitsuneOccasions(date), festival=occasions.flatMap(k=>KITSUNE_FESTIVAL_LINES[k]||[]);
    const day=date.getDate(), last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
    const calendar=day===1?d.firstDay:day===last?d.lastDay:day===15?d.midMonth:[];
    if(startup)return festival.length?festival:rest?d.rest:[...time,...time,...weekday,...calendar];
    const r=random();
    if(festival.length&&r<.18)return festival;
    if(rest)return [...d.rest,...time,...d.playful];
    if(r<.22)return time;
    if(r<.34)return [...weekday,...calendar];
    if(r<.48)return d.philosophy;
    if(r<.62)return d.quotes;
    if(r<.75)return d.playful;
    if(r<.86)return d.creative;
    if(r<.94)return d.reflection;
    return progress?d.progress:d.playful;
}
export function pickKitsuneLine(pool,recent=[],random=Math.random){
    const choices=[...new Set(pool)].filter(t=>!recent.includes(t));
    const options=choices.length?choices:[...new Set(pool)].filter(t=>t!==recent.at(-1));
    const usable=options.length?options:pool;
    return usable[Math.floor(random()*usable.length)]||'';
}

const KEY='standout_kitsune_v1';
// Track visible app use, not mission completion or streaks.
const LAST_SEEN_KEY='standout_kitsune_last_seen_v1';
const DAY_MS=86400000;
export function inactiveDays(lastSeen,now=Date.now()){
    if(typeof lastSeen!=='number'||!Number.isFinite(lastSeen)||lastSeen<=0||lastSeen>now)return 0;
    return Math.floor((now-lastSeen)/DAY_MS);
}
export function comebackMessage(days){
    if(days===1)return 'Welcome back! A day away, a fresh page today.';
    if(days<7)return `Welcome back after ${days} days! A little fox celebration for a fresh start.`;
    if(days<30)return `Welcome back after ${days} days! New adventures, at your own pace.`;
    return `Welcome back after ${days} days! The stars are still yours to explore.`;
}
// Same warning window as the mission scheduler. Read-only; no reward changes.
const DEADLINE_WINDOW=2*60*60*1000;
const GOAL_DEADLINE_WINDOW=72*60*60*1000;
export function nextUrgentMission(missions,now=Date.now()){
    return Array.from(missions).filter(n=>n.dataset.completed!=='true'&&n.dataset.deadline)
        .map(n=>({node:n,deadline:Date.parse(n.dataset.deadline),name:n.querySelector('.mission-text')?.textContent?.trim()||'Mission',hardcore:n.dataset.hardcore==='true'}))
        .filter(m=>Number.isFinite(m.deadline)&&m.deadline>now&&m.deadline-now<=DEADLINE_WINDOW)
        .sort((a,b)=>a.deadline-b.deadline||Number(b.hardcore)-Number(a.hardcore))[0]||null;
}
// Goals are stored in goalsData; use the live array when available.
function currentGoals(){const data=Array.isArray(window.goalsData)?window.goalsData:read('goalsData',[]);return Array.isArray(data)?data:[];}
export function nextUrgentGoal(goals,now=Date.now()){
    const rank={High:3,Medium:2,Low:1};
    return (Array.isArray(goals)?goals:[]).filter(g=>g&&typeof g==='object'&&!g.achieved&&g.id!=null&&g.deadline)
        .map(g=>({id:String(g.id),deadline:Date.parse(g.deadline),name:String(g.title||'Goal'),priority:rank[g.priority]||0}))
        .filter(g=>Number.isFinite(g.deadline)&&g.deadline>now&&g.deadline-now<=GOAL_DEADLINE_WINDOW)
        .sort((a,b)=>a.deadline-b.deadline||b.priority-a.priority)[0]||null;
}
export function goalDeadlineCountdown(deadline,now=Date.now()){
    const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
    const days=Math.floor(seconds/86400);
    const clock=[Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
    return days?`${days}d ${clock}`:clock;
}
export function deadlineCountdown(deadline,now=Date.now()){
    const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
    return [Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}}
function values(o){return o&&typeof o==='object'?Object.values(o):[];}
function count(o){return values(o).length;}
function num(n){return Math.max(0,Math.floor(Number(n)||0));}
export function missionTotal(history,counter){return Math.max(num(counter),values(history).reduce((sum,d)=>sum+num(d?.completed),0));}
const prefs=()=>{const p=read(KEY,{});return {name:typeof p?.name==='string'?p.name.slice(0,28):'Kitsune',visible:p?.visible!==false,motion:p?.motion!==false,reactions:p?.reactions!==false,bubbles:p?.bubbles!==false,sound:p?.sound===true,volume:Math.min(1,Math.max(0,Number(p?.volume??.35)||0)),costume:['auto','none','winter','lights','stories','birthday'].includes(p?.costume)?p.costume:'auto',spontaneous:p?.spontaneous!==false,unlocked:Math.min(8,num(p?.unlocked))};};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(cls,text,fn){const n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;}
let serial=0;
function fox(stage){const id='ks'+(++serial);const n=el('div','ks-fox');n.setAttribute('aria-hidden','true');n.dataset.form=String(stage+1);const tails=Array.from({length:stage+1},(_,i)=>{const a=stage===0?-38:-100+i*155/stage;return `<g transform="rotate(${a} 119 153)"><path class="ks-tail" style="--delay:${i*-.18}s" d="M119 156 C89 144 88 105 104 72 C113 53 130 38 128 20 C151 38 156 64 146 92 C135 116 151 145 119 156Z" fill="url(#${id}t)" stroke="#a1b6b1" stroke-width=".8"/></g>`;}).join('');n.innerHTML=`<svg viewBox="0 0 260 230" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}t" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#aebdb9"/><stop offset=".58" stop-color="#f4f5ee"/><stop offset="1" stop-color="var(--ks-accent)"/></linearGradient><linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#b7c7c3"/></linearGradient></defs><ellipse class="ks-ground" cx="133" cy="202" rx="54" ry="8" fill="var(--ks-accent)" opacity=".15"/><g class="ks-halo" fill="none" stroke="var(--ks-accent)"><ellipse cx="130" cy="125" rx="95" ry="87" stroke-dasharray="3 8"/><ellipse cx="130" cy="199" rx="75" ry="12"/></g><g class="ks-body">${tails}<ellipse cx="132" cy="155" rx="39" ry="38" fill="url(#${id}f)"/><ellipse cx="113" cy="185" rx="13" ry="9" fill="#e9eee8"/><ellipse cx="153" cy="185" rx="13" ry="9" fill="#e9eee8"/><g class="ks-head"><path d="M93 95 Q69 59 78 29 Q103 43 119 78 M151 78 Q176 43 192 29 Q200 64 176 101" fill="#f6f5ef" stroke="#c6d3cc"/><path d="M91 77 L83 43 Q107 60 108 80 M163 80 L187 43 L182 79" fill="var(--ks-accent)" opacity=".65"/><path d="M80 113 Q76 77 130 73 Q179 72 185 110 L198 119 L178 126 L184 134 L158 141 Q132 154 103 141 L77 132 L85 124 L70 119Z" fill="url(#${id}f)"/><path d="M131 82 Q145 91 131 104 Q116 93 131 82" fill="var(--ks-accent)"/><g class="ks-eyes" fill="#263d38"><path d="M94 112 Q106 102 118 113 Q106 120 94 112 M143 113 Q155 102 168 110 Q155 120 143 113"/></g><path d="M94 124 L108 128 M155 128 L170 122" stroke="var(--ks-accent)" stroke-width="3" stroke-linecap="round"/><path d="M124 125 Q132 120 139 125 L132 131Z" fill="#263d38"/><path d="M132 131 Q125 138 120 133 M132 131 Q138 138 144 133" fill="none" stroke="#42534e" stroke-width="1.5"/><g class="ks-face-alt"><ellipse cx="106" cy="112" rx="6" ry="9"/><ellipse cx="155" cy="112" rx="6" ry="9"/><circle cx="108" cy="109" r="2" fill="white"/><circle cx="157" cy="109" r="2" fill="white"/></g><g class="ks-face-happy" fill="none" stroke="#263d38" stroke-width="3" stroke-linecap="round"><path d="M94 113Q106 99 118 113 M143 113Q155 99 168 113"/></g><g class="ks-face-determined" fill="none" stroke="#263d38" stroke-width="3" stroke-linecap="round"><path d="M94 106L118 113 M143 113L168 106"/></g><g class="ks-face-star" fill="var(--ks-accent)"><path d="M106 101l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z M155 101l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></g><ellipse class="ks-mouth" cx="132" cy="135" rx="5" ry="7" fill="#263d38"/><g class="ks-costume ks-winter"><path d="M102 76Q123 17 159 65L173 77Z" fill="#ba3e49"/><path d="M99 76H170" stroke="#fff" stroke-width="9"/><circle cx="158" cy="55" r="7" fill="#fff"/></g><g class="ks-costume ks-birthday"><path d="M111 74L135 25 157 74Z" fill="#e2b65d" stroke="var(--ks-accent)"/><circle cx="135" cy="25" r="5" fill="var(--ks-accent)"/></g><g class="ks-costume ks-stories"><path d="M107 78L98 46 120 64 132 48 146 64 165 46 157 78Z" fill="#d5b36c" stroke="var(--ks-accent)"/></g></g><path d="M101 143 Q132 158 163 141 L158 154 Q133 170 106 154Z" fill="#263c39" stroke="var(--ks-accent)"/><circle cx="133" cy="158" r="8" fill="#c6b98b"/><circle cx="133" cy="158" r="5" fill="var(--ks-accent)"/><g class="ks-form-art" fill="var(--ks-accent)" stroke="var(--ks-accent)"><path class="ks-f2" d="M113 158L94 181 112 177 120 159Z" opacity=".7"/><path class="ks-f3" d="M132 62l4 7-4 7-4-7Z"/><g class="ks-f4" fill="none"><path d="M104 154Q132 178 162 153" stroke-width="2"/></g><path class="ks-f5" d="M104 151L82 190 113 181 132 158Z" opacity=".55"/><g class="ks-f6" fill="#d1b578"><path d="M99 148l-13 14 17 7 9-16Z M165 148l13 14-17 7-9-16Z"/></g><g class="ks-f7"><path d="M80 63l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z M190 85l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/></g><path class="ks-f8" d="M110 77L105 55 122 65 132 49 144 65 160 55 155 77Z" fill="#d1b578"/><ellipse class="ks-f9" cx="132" cy="48" rx="39" ry="10" fill="none" stroke-width="2"/></g><g class="ks-costume ks-lights" fill="#e8b659"><circle cx="103" cy="158" r="5"/><circle cx="161" cy="158" r="5"/><path d="M132 173q-10-8 0-19q10 11 0 19Z"/></g></g><g class="ks-prop" fill="var(--ks-accent)"><g class="ks-butterfly"><path d="M201 75q-22-24-18 1q4 12 18 4q14 8 18-4q4-25-18-1Z"/><path d="M201 70v15" stroke="#263d38"/></g><path class="ks-leaf" d="M202 57q22 0 14 23q-20 5-14-23Z"/><circle class="ks-orb" cx="204" cy="102" r="10"/><g class="ks-dream"><path d="M201 50l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z"/></g><ellipse class="ks-paw" cx="174" cy="148" rx="12" ry="8" fill="#e9eee8"/></g><g class="ks-sparks" fill="var(--ks-accent)"><path d="M36 90l4 -8 4 8 -4 8Z M212 64l4 -8 4 8 -4 8Z M218 156l3 -6 3 6 -3 6Z"/><circle cx="53" cy="167" r="3"/><circle cx="198" cy="105" r="2"/></g><g class="ks-card" transform="translate(192 140) rotate(12)"><rect width="29" height="40" rx="3" fill="#263c39" stroke="var(--ks-accent)"/><path d="M14 7L23 20 14 33 5 20Z" fill="var(--ks-accent)"/></g><text class="ks-z" x="192" y="62" fill="var(--ks-accent)" font-size="18">z Z</text></svg>`;return decoratePortal(decorateFox(n));}
function snapshot(){const history=window.missionHistory||read('missionHistory',{}), focus=read('standout_focus_v1',{}), season=read('standoutSeasonState',{});return {missions:missionTotal(history,window.completedMissionCount??read('completedMissionCount',0)), goals:values(read('goalsData',[])).filter(g=>g?.achieved).length,cards:count(read('ownedCards',{})),focus:focus?.active?.status==='running'&&focus?.active?.phase==='focus',focusDone:count(focus?.history),legend:[...document.querySelectorAll('#skill-list .skill')].filter(n=>num(n.dataset.xp)>=1000).length,season:season?.seasonId,rewards:values(season?.rewards).filter(r=>r?.claimed).length,achievements:values(read('achievements',[])).filter(a=>a?.unlocked).length,activeMissions:document.querySelectorAll('#mission-list li').length,theme:getComputedStyle(document.documentElement).getPropertyValue('--premium-accent')+'|'+getComputedStyle(document.body).getPropertyValue('--so-button')};}
export function reactionFor(a,b){if(stageFor(b.missions)>stageFor(a.missions))return 'evolution';if(b.legend>a.legend)return 'legend';if(b.cards>a.cards)return 'card';if(b.goals>a.goals)return 'goal';if(b.achievements>a.achievements)return 'legend';if(b.rewards>a.rewards)return 'celebrate';if(b.focusDone>a.focusDone)return 'celebrate';if(b.missions>a.missions)return 'celebrate';if(b.season&&a.season&&b.season!==a.season)return 'portal';if(b.theme!==a.theme)return 'portal';if(b.activeMissions>a.activeMissions)return 'curious';return null;}
function init(){const anchor=document.getElementById('globalAddBtn');if(!anchor||document.getElementById('kitsune-companion'))return;let p=prefs(), prev=snapshot(),stage=Math.max(p.unlocked,stageFor(prev.missions)),timer,clickTimer,mode='idle';const root=el('div','ks-root');root.id='kitsune-companion';const mascot=el('button','ks-mascot');mascot.type='button';mascot.setAttribute('aria-label','Talk to Kitsune; hold for settings');let press=null,holdTimer,lastTap=0;const POSITION_KEY='standout_kitsune_position_v1';const storedPosition=read(POSITION_KEY,null);let customPosition=storedPosition&&Number.isFinite(storedPosition.x)&&Number.isFinite(storedPosition.y)?{x:Math.max(0,Math.min(1,storedPosition.x)),y:Math.max(0,Math.min(1,storedPosition.y))}:null;function savePosition(){try{if(customPosition)localStorage.setItem(POSITION_KEY,JSON.stringify(customPosition));else localStorage.removeItem(POSITION_KEY);}catch{}}function cancelPress(){clearTimeout(holdTimer);press=null;delete root.dataset.dragging;}function tap(){unlockAudio();const now=Date.now();if(clickTimer&&now-lastTap<320){clearTimeout(clickTimer);clickTimer=null;react('spin',2200,true);return;}lastTap=now;clearTimeout(clickTimer);clickTimer=setTimeout(()=>{clickTimer=null;react('curious',1800,true);},280);}mascot.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;cancelPress();press={id:e.pointerId,x:e.clientX,y:e.clientY,held:false,dragging:false,left:parseFloat(root.style.left)||0,top:parseFloat(root.style.top)||0};try{mascot.setPointerCapture(e.pointerId);}catch{}unlockAudio();holdTimer=setTimeout(()=>{if(!press||press.dragging)return;press.held=true;clearTimeout(clickTimer);clickTimer=null;open();},600);});mascot.style.touchAction='none';mascot.addEventListener('pointermove',e=>{if(!press||e.pointerId!==press.id||press.held)return;const dx=e.clientX-press.x,dy=e.clientY-press.y;if(!press.dragging&&Math.hypot(dx,dy)>10){press.dragging=true;clearTimeout(holdTimer);clearTimeout(clickTimer);clickTimer=null;lastTap=0;root.dataset.dragging='true';hideBubble();}if(!press.dragging)return;const {maxX,maxY}=positionBounds();customPosition={x:Math.max(0,Math.min(1,(press.left+dx-8)/Math.max(1,maxX-8))),y:Math.max(0,Math.min(1,(press.top+dy-8)/Math.max(1,maxY-8)))};position();});mascot.addEventListener('pointerup',e=>{if(!press||press.id!==e.pointerId)return;const {held,dragging}=press;if(dragging)savePosition();cancelPress();if(!held&&!dragging)tap();});function endCancelledPress(){if(press?.dragging)savePosition();cancelPress();}mascot.addEventListener('pointercancel',endCancelledPress);mascot.addEventListener('lostpointercapture',endCancelledPress);mascot.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)tap();});mascot.addEventListener('contextmenu',e=>{e.preventDefault();cancelPress();clearTimeout(clickTimer);clickTimer=null;open();});mascot.addEventListener('keydown',e=>{if(e.key==='F2'||e.key==='ContextMenu'){e.preventDefault();open();}});const hidden=button('ks-hidden','Companion',open);const bubble=el('div','ks-bubble');bubble.hidden=true;bubble.setAttribute('role','status');bubble.setAttribute('aria-live','polite');// Hide before inserting into the DOM, including before entering the browser top layer.
let entering=p.visible&&p.reactions;
let entryBody=null;
if(entering){
    root.dataset.entering='true';
    root.style.setProperty('opacity','0','important');
    root.style.setProperty('visibility','hidden','important');
    root.style.setProperty('transition','none','important');
}
root.append(bubble,mascot,hidden);document.body.append(root);
let bubbleTimer,lastBubble=-Infinity,lastText='',recentDialogue=[],nextIdle=Date.now()+45000;
let comebackDays=0, lastSeenWritten=0;
// Inspect the previous timestamp before updating it. A visible heartbeat prevents
// a long-running foreground session from being mistaken for an absence.
function recordPresence(check=false){
    if(document.hidden)return;
    const now=Date.now();
    if(check){
        const days=inactiveDays(read(LAST_SEEN_KEY,null),now);
        if(days>0&&p.visible&&p.reactions)comebackDays=days;
    }
    try{localStorage.setItem(LAST_SEEN_KEY,JSON.stringify(now));lastSeenWritten=now;}catch{}
}
recordPresence(true);
let greetingAt=null,missionReminderDone=false,goalReminderDone=false,deadlineInterval=null,nextReminderAt=0;
function releaseEntry(){
    if(!entering)return;
    entering=false;
    delete root.dataset.entering;
    root.style.removeProperty('opacity');
    root.style.removeProperty('visibility');
    if(!entryBody)root.style.removeProperty('transition');
}
function finishEntryMotion(){
    if(!entryBody)return;
    for(const prop of ['animation-delay','animation-duration','animation-fill-mode'])entryBody.style.removeProperty(prop);
    entryBody=null;
    root.style.removeProperty('transition');
}
function showDeadlineReminder(){
    if(comebackDays>0||(missionReminderDone&&goalReminderDone)||greetingAt===null||Date.now()-greetingAt<4700||Date.now()<nextReminderAt||document.readyState!=='complete'||blocked()||!p.visible||!p.reactions||!p.bubbles||active||pending||!bubble.hidden)return;
    let item=null,kind='mission';
    if(!missionReminderDone){
        missionReminderDone=true;
        item=nextUrgentMission(document.querySelectorAll('#mission-list li'));
    }
    if(!item&&!goalReminderDone){
        goalReminderDone=true;kind='goal';item=nextUrgentGoal(currentGoals());
    }
    if(!item)return;
    const isGoal=kind==='goal';
    const label=el('div','',isGoal?'Heads up! Goal due soon:':'Heads up! Mission due soon:');
    const name=el('strong','',item.name);
    name.style.display='block';name.style.margin='4px 0';name.style.overflowWrap='anywhere';
    const format=()=> (isGoal?goalDeadlineCountdown(item.deadline):deadlineCountdown(item.deadline))+' left';
    const clock=el('div','',format());
    clock.setAttribute('aria-hidden','true');clock.style.fontVariantNumeric='tabular-nums';clock.style.fontWeight='600';clock.style.color='var(--ks-accent)';
    const accessible=el('span','',clock.textContent);accessible.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
    bubble.replaceChildren(label,name,clock,accessible);
    bubble.hidden=false;lastBubble=Date.now();
    const valid=()=>{
        if(!isGoal)return item.node.isConnected&&item.node.dataset.completed!=='true'&&Date.parse(item.node.dataset.deadline)===item.deadline;
        const g=currentGoals().find?.(g=>g&&String(g.id)===item.id);
        return Boolean(g&&!g.achieved&&Date.parse(g.deadline)===item.deadline&&String(g.title||'Goal')===item.name);
    };
    const update=()=>{
        if(blocked()||!p.visible||!p.bubbles||!p.reactions||!valid()||Date.now()>=item.deadline){hideBubble();return;}
        const text=format();if(clock.textContent!==text)clock.textContent=text;
    };
    deadlineInterval=setInterval(update,250);
    bubbleTimer=setTimeout(hideBubble,10000);
}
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
Object.assign(lines,{butterfly:['A tiny butterfly!'],sneeze:['Achoo! Sparkles everywhere.'],yawn:['Even magic needs a nap.'],ear:['Did I hear a snack?'],groom:['Fluff maintenance in progress.'],leaf:['A leaf! A tiny flying treasure.'],trick:['Now you see me...'],wave:['Paw-five!'],chase:['My tail is remarkably fast.'],stretch:['A little stretch feels lovely.'],dream:['Imagine a sky full of lanterns.'],orb:['A tiny star, just for fun.']});
const rare=['butterfly','sneeze','yawn','ear','groom','leaf','trick','wave','chase','stretch','dream','orb'];
function costume(){return p.costume==='auto'?(new Date().getMonth()===11?'winter':'none'):p.costume;}
function hideBubble(){delete bubble.dataset.comeback;clearTimeout(bubbleTimer);if(deadlineInterval!==null){clearInterval(deadlineInterval);deadlineInterval=null;nextReminderAt=Date.now()+500;}bubble.hidden=true;}
// Native modal dialogs live above ordinary z-index layers. A manual popover
// is a real top-layer element; mount it inside the active modal to avoid inertness.
let layerHost=null;const modalOrder=[];
function exclusiveScreen(){return Boolean(document.getElementById('welcomeIntro')||document.querySelector('#kitsune-dialog[open]'));}
function cardPreviewOpen(){return Boolean(document.querySelector('#ownedCardPreview[open]'));}
function syncLayer(){const suppressed=exclusiveScreen();const inCardPreview=cardPreviewOpen();root.dataset.suppressed=String(suppressed);root.dataset.cardPreview=String(inCardPreview);if(suppressed||inCardPreview){try{root.hidePopover?.();}catch{}if(root.parentNode!==document.body)document.body.append(root);layerHost=document.body;return;}const modals=[...document.querySelectorAll('dialog[open]')].filter(d=>{try{return d.matches(':modal');}catch{return true;}});for(let i=modalOrder.length-1;i>=0;i--)if(!modals.includes(modalOrder[i]))modalOrder.splice(i,1);for(const d of modals)if(!modalOrder.includes(d))modalOrder.push(d);const host=modalOrder.at(-1)||document.body;const changed=layerHost!==host||root.parentNode!==host;if(changed){try{root.hidePopover?.();}catch{}host.append(root);layerHost=host;}if(typeof root.showPopover==='function'){root.setAttribute('popover','manual');try{if(!root.matches(':popover-open'))root.showPopover();}catch{}}}
function blocked(){return document.hidden||root.hidden||prev.focus||exclusiveScreen();}
let pending=null,active=null,clearSince=0,audio=null,voices=[];
const priority={evolution:10,legend:9,card:8,goal:7,'spirit-awaken':6,'spirit-restore':5,'spirit-shield':4,celebrate:3,portal:3,curious:2,spin:2};
function enqueue(item){if(!pending||(priority[item.m]||1)>=(priority[pending.m]||1))pending=item;}
function unlockAudio(){if(!p.sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}}
window.addEventListener('pointerdown',unlockAudio,{passive:true});
function silence(){for(const v of voices){try{v.stop();}catch{}}voices=[];}
function chime(m){if(!p.sound||p.volume<=0||!audio||audio.state!=='running'||blocked())return;silence();const notes=m==='evolution'?[523,659,784,1047]:m==='sneeze'?[360,210]:m==='curious'?[660,880]:m==='card'?[1047,1319,1568]:m==='spin'||m==='chase'?[440,660,440]:m==='goal'?[523,659,784]:m==='yawn'?[440,330]:m==='legend'?[392,523,784,1047]:[523,784];notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.09;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p.volume*.09,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);g.connect(audio.destination);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+.2);});}
function gate(){if(!p.visible||(!p.reactions&&!pending?.manual&&!active?.manual)){comebackDays=0;releaseEntry();pending=null;active=null;clearTimeout(timer);timer=null;hideBubble();silence();apply(base());}if(blocked()){clearSince=0;root.dataset.paused='true';hideBubble();silence();if(active){enqueue(active);active=null;clearTimeout(timer);timer=null;apply(base());}return;}if(!clearSince)clearSince=Date.now();if(Date.now()-clearSince<300)return;root.dataset.paused='false';
    // Opening is a dedicated event, never displaced by a reward or theme update.
    if(entering&&!active){
        if(document.readyState!=='complete')return;
        play({m:'portal',ms:1800,manual:false,startup:true});
        return;
    }
    if(comebackDays>0&&!active&&!entering&&greetingAt!==null&&Date.now()-greetingAt>=4700&&bubble.hidden){
        const days=comebackDays;comebackDays=0;
        play({m:'celebrate',ms:2200,manual:false,comeback:days});return;
    }
    if((comebackDays>0&&greetingAt!==null)||bubble.dataset.comeback==='true')return;
    if(pending&&!active){const item=pending;pending=null;play(item);}else showDeadlineReminder();}
function positionBounds(){const w=root.offsetWidth||mascot.offsetWidth||76,h=mascot.offsetHeight||root.offsetHeight||76;return {w,h,maxX:Math.max(8,innerWidth-w-8),maxY:Math.max(8,innerHeight-h-8)};}function position(){syncLayer();const r=anchor.getBoundingClientRect(),style=getComputedStyle(anchor);const show=r.width>0&&r.height>0&&style.visibility!=='hidden'&&style.display!=='none';root.hidden=false;const {w,h,maxX,maxY}=positionBounds();const x=customPosition?8+customPosition.x*(maxX-8):show?r.left+(r.width-w)/2:innerWidth-w-16;const y=customPosition?8+customPosition.y*(maxY-8):show?r.top-h+3:innerHeight-h-80;root.style.left=Math.max(8,Math.min(maxX,x))+'px';root.style.top=Math.max(8,Math.min(maxY,y))+'px';root.style.zIndex=cardPreviewOpen()?'10':'2147483647';root.style.opacity=cardPreviewOpen()?'.32':'';}
function speak(m,force=false,customText=null,isComeback=false,context=false,startup=false){
    if(!p.bubbles||!p.visible||blocked()||(!force&&Date.now()-lastBubble<15000))return;
    hideBubble();
    const pool=context?kitsuneDialoguePool({startup,rest:momentum.getState().restMode||momentum.getState().energy===0,progress:prev.missions>0}):lines[m]||lines.idle;
    lastText=customText??pickKitsuneLine(pool,recentDialogue);
    recentDialogue.push(lastText);if(recentDialogue.length>12)recentDialogue.shift();
    bubble.textContent=lastText;if(isComeback)bubble.dataset.comeback='true';bubble.hidden=false;lastBubble=Date.now();if(greetingAt===null)greetingAt=lastBubble;
    clearTimeout(bubbleTimer);bubbleTimer=setTimeout(hideBubble,isComeback?6500:context?Math.max(4200,Math.min(7500,lastText.length*65)):4200);
}
const dialog=el('dialog','ks-dialog');dialog.id='kitsune-dialog';dialog.setAttribute('aria-label','Kitsune companion');document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});function base(){return prev.focus?'focus':momentum.getState().restMode||momentum.getState().energy===0||new Date().getHours()>=22||new Date().getHours()<6?'rest':'idle';}function apply(m){if(m!=='portal')finishEntryMotion();mode=m;for(const n of [root,dialog]){n.dataset.state=m;n.dataset.motion=String(p.motion);}}function play(item){if(!p.visible||(!p.reactions&&!item.manual))return;active=item;clearTimeout(timer);apply(base());void root.offsetWidth;
    if(item.startup&&p.motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        // Let the equipped portal open first; backwards fill keeps the fox hidden during the delay.
        entryBody=mascot.querySelector('.ks-body');
        if(entryBody){
            entryBody.style.setProperty('animation-delay','300ms');
            entryBody.style.setProperty('animation-duration','1300ms');
            entryBody.style.setProperty('animation-fill-mode','both');
        }
    }
    apply(item.m);
    // Commit the animation's initial style while the entire companion is still hidden.
    void root.offsetWidth;
    releaseEntry();
    if(item.startup&&greetingAt===null)greetingAt=Date.now();
    speak(item.m,item.manual||!rare.includes(item.m),item.comeback?comebackMessage(item.comeback):item.text||null,Boolean(item.comeback),Boolean(item.startup||(item.manual&&item.m==='curious'&&Math.random()<.85)),Boolean(item.startup));chime(item.m);timer=setTimeout(()=>{timer=null;active=null;apply(base());gate();},item.ms);}
function react(m,ms=1800,manual=false){if((!p.reactions&&!manual)||!p.visible)return;const item={m,ms,manual};if(manual&&!entering&&!blocked()){pending=null;active=null;clearTimeout(timer);timer=null;play(item);return;}enqueue(item);gate();}
function render(){if(active){enqueue(active);active=null;}clearTimeout(timer);timer=null;mascot.replaceChildren(fox(stage));mascot.hidden=!p.visible;hidden.hidden=p.visible;if(!p.visible||!p.bubbles)hideBubble();mascot.title=`${p.name||'Kitsune'} · ${FORMS[stage][1]}`;apply(base());root.dataset.costume=costume();dialog.dataset.costume=costume();paintSpirit();position();}function save(){try{localStorage.setItem(KEY,JSON.stringify(p));}catch{status.textContent='Preferences could not be saved on this device.';}render();}const status=el('p','ks-status');let profileTab='spirit';
function paintSpirit(){const s=momentum.getState();const dormant=s.energy===0?Math.min(1,stage+1):0;for(const host of [root,dialog]){host.dataset.spiritState=s.restMode?'resting':s.energy>=90?'radiant':s.energy>=60?'awakened':s.energy>=30?'resting':'dormant';for(const fox of host.querySelectorAll('.ks-fox')){const tails=[...fox.querySelectorAll('.ks-tail')];tails.forEach((tail,i)=>{tail.dataset.spiritDormant=String(dormant>0&&i>=tails.length-dormant);});}}}
function spiritIcon(kind){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d',kind==='streak'?'M12 3c1 4 5 5 5 10a5 5 0 1 1-10 0c0-3 2-4 3-6 0 3 2 4 2 4 2-3 1-6 0-8Z':kind==='shield'?'M12 3 21 7v5c0 4-4 7-9 9-5-2-9-5-9-9V7l9-4Z':'M8 4h8v6a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v6m-4 0h8');n.append(p);return n;}
function buildSpiritPane(pane){
 const s=momentum.getState(),h=momentum.getHistory(),today=dateKey();const wasOpen=pane.querySelector('.ks-spirit-journey')?.open??false;const focusKey=document.activeElement?.dataset?.spiritControl;
 const head=el('div','ks-spirit-head');head.append(el('span','','SPIRIT ENERGY · '+spiritState(s.energy,s.restMode)),el('strong','',`${Math.round(s.energy)}/100`));
 const track=el('div','ks-spirit-track'),fill=el('div','ks-spirit-fill');fill.style.width=`${s.energy}%`;track.append(fill);track.setAttribute('role','progressbar');track.setAttribute('aria-label','Spirit Energy');track.setAttribute('aria-valuenow',String(s.energy));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
 const stats=el('div','ks-spirit-stats');for(const [kind,value,label] of [['streak',s.momentum,'Day streak'],['shield',s.shields,'Shields'],['best',s.bestMomentum,'Best streak']]){const item=el('div','ks-spirit-stat');item.append(spiritIcon(kind),el('strong','',String(value)),el('span','',label));stats.append(item);}
 const proof=el('p','ks-spirit-note',`${s.totalProofDays} lifetime proof days`);
 const control=(label,checked,key,fn)=>{const row=button('ks-spirit-control ks-spirit-switch',label,()=>{const current=momentum.getState();const next=!(key==='rest'?current.restMode:current.autoShields);fn(next);const updated=momentum.getState();const value=key==='rest'?updated.restMode:updated.autoShields;row.setAttribute('aria-checked',String(value));});row.setAttribute('role','switch');row.setAttribute('aria-label',label);row.setAttribute('aria-checked',String(checked));row.dataset.spiritControl=key;const track=el('span','ks-spirit-switch-track');track.setAttribute('aria-hidden','true');track.append(el('span','ks-spirit-switch-thumb'));row.append(track);return row;};
 const rest=control('Rest Mode',s.restMode,'rest',v=>momentum.setRestMode(v));const auto=control('Auto shields',s.autoShields,'auto',v=>momentum.setAutoShields(v));
 rest.title='Free rest; protects energy and streak without spending shields.';auto.title='Use one shield to protect an inactive day after the grace day.';
 const buy=button('ks-spirit-buy','Shield shop · 10 IP',()=>{dialog.close();window.buyShieldPoints?.();});buy.dataset.spiritControl='buy';
 const journey=el('details','ks-spirit-journey');journey.open=wasOpen;journey.append(el('summary','','Spirit Journey'));const calendar=el('div','ks-spirit-calendar');
 for(let i=27;i>=0;i--){const d=addDays(today,-i),record=h[d],kind=record?.status||(record?'record':'empty');const day=el('div','ks-spirit-day',String(Number(d.slice(-2))));day.dataset.kind=kind;const label={active:'Mission proof',shield:'Shield protected',rest:'Rest Mode',grace:'Grace day',activity:'Other activity',quiet:'Quiet day',record:'Historical record',empty:'No record'}[kind]||'Historical record';day.title=`${d} · ${label}${record?` · streak ${record.momentum}`:''}`;day.setAttribute('aria-label',day.title);calendar.append(day);}
 const legend=el('div','ks-spirit-legend');for(const text of ['Filled · proof','Outlined · rest / shield / grace','Faint · earlier record'])legend.append(el('span','',text));journey.append(calendar,legend,proof);const controls=el('div','ks-spirit-controls');controls.append(rest,auto);
 pane.replaceChildren(head,track,stats,controls,buy,journey);
 if(focusKey)pane.querySelector(`[data-spirit-control="${focusKey}"]`)?.focus({preventScroll:true});
}
function onSpiritChange(e){paintSpirit();const pane=dialog.querySelector('.ks-spirit-pane');if(pane)buildSpiritPane(pane);const d=e.detail||{};if(!p.visible||!p.reactions||entering)return;let item=null;if(d.milestone)item={m:'spirit-awaken',ms:2400,text:`${d.milestone} day milestone! A little moment to celebrate.`};else if(d.energyAfter>d.energyBefore){const full=d.energyAfter===100;item={m:full||d.energyBefore===0?'spirit-awaken':'spirit-restore',ms:full?2400:1800,text:full?'Radiant again!':d.energyBefore===0?'A little magic returns.':'A little more starlight.'};}else if(d.shieldUsed)item={m:'spirit-shield',ms:1800,text:'A spirit shield protected a quiet day.'};if(item){enqueue(item);gate();}}
window.addEventListener('standout:spirit-change',onSpiritChange);
window.addEventListener('standout:open-spirit',()=>open('spirit'));
function open(view='spirit'){if(document.getElementById('welcomeIntro'))return;hideBubble();dialog.replaceChildren();const panel=el('div','ks-panel');const close=button('ks-close','×',()=>dialog.close());close.setAttribute('aria-label','Close companion');const name=el('h2','ks-name',p.name||'Kitsune');const sub=el('p','ks-sub',`${FORMS[stage][1]} · ${stage+1}/9 tails`);const progress=el('p','ks-progress',stage===8?'Celestial unlocked':`${prev.missions.toLocaleString()} / ${FORMS[stage+1][0].toLocaleString()} · ${FORMS[stage+1][1]}`);const bar=el('progress','ks-bar');bar.max=stage===8?1:FORMS[stage+1][0];bar.value=stage===8?1:Math.min(prev.missions,bar.max);const label=el('label','ks-setting','Name');const input=el('input','ks-input');input.maxLength=28;input.value=p.name;label.append(input);input.addEventListener('change',()=>{p.name=input.value.trim()||'Kitsune';name.textContent=p.name;save();});panel.append(close,fox(stage),name,sub,progress,bar);const spiritPane=el('div','ks-spirit-pane'),customizePane=el('div','ks-customize-pane');spiritPane.id='ks-spirit-pane';customizePane.id='ks-customize-pane';const nav=el('div','ks-profile-nav');const customizeButton=button('ks-profile-nav-button','Customization',()=>selectView('customize'));customizeButton.setAttribute('aria-controls',customizePane.id);const backButton=button('ks-profile-nav-button ks-profile-back','‹ Back to Spirit',()=>selectView('spirit'));backButton.setAttribute('aria-controls',spiritPane.id);nav.append(customizeButton,backButton);function selectView(tab){profileTab=tab;dialog.dataset.ksTab=tab;spiritPane.hidden=tab!=='spirit';customizePane.hidden=tab!=='customize';customizeButton.hidden=tab!=='spirit';backButton.hidden=tab!=='customize';dialog.scrollTop=0;}panel.append(spiritPane,nav,customizePane);buildSpiritPane(spiritPane);selectView(view==='customize'?'customize':'spirit');customizePane.append(label);for(const [key,text] of [['visible','Show companion'],['motion','Animations'],['reactions','Event reactions'],['bubbles','Speech bubbles'],['spontaneous','Spontaneous animations'],['sound','Sound effects']]){const l=el('label','ks-setting',text),c=el('input');c.type='checkbox';c.checked=p[key];c.addEventListener('change',()=>{p[key]=c.checked;save();});l.append(c);customizePane.append(l);}const costumeLabel=el('label','ks-setting','Costume'),select=el('select','ks-input');for(const [v,t] of [['auto','Automatic (December winter)'],['none','Default'],['winter','Winter Festival'],['lights','Festival of Lights'],['stories','God of Stories'],['birthday','Birthday']]){const opt=el('option','',t);opt.value=v;select.append(opt);}select.value=p.costume;select.onchange=()=>{p.costume=select.value;save();};costumeLabel.append(select);customizePane.append(costumeLabel);const collections=el('div','ks-collection-actions');const refreshPreview=()=>{mascot.replaceChildren(fox(stage));const preview=panel.querySelector('.ks-fox');if(preview)preview.replaceWith(fox(stage));paintSpirit();};collections.append(button('ks-input ks-accessory-entry','Accessories',()=>openTreasures('accessory',refreshPreview)),button('ks-input ks-accessory-entry','Portals',()=>openTreasures('portal',refreshPreview)));customizePane.prepend(collections);const resetPosition=button('ks-spirit-buy','Reset companion position',()=>{customPosition=null;savePosition();position();});customizePane.append(resetPosition);const vl=el('label','ks-setting','Sound volume'),range=el('input');range.type='range';range.min=0;range.max=1;range.step=.05;range.value=p.volume;range.onchange=()=>{p.volume=Number(range.value);save();};vl.append(range);customizePane.append(vl);const list=el('details','ks-roadmap');list.append(el('summary','','Evolution roadmap'));FORMS.forEach((f,i)=>list.append(el('p','',`${i+1} · ${f[1]} — ${f[0].toLocaleString()} missions${i<=stage?' ✓':''}`)));customizePane.append(list,status);dialog.append(panel);paintSpirit();apply(mode);if(!dialog.open)dialog.showModal();position();gate();}function tick(){if(document.hidden)return;if(Date.now()-lastSeenWritten>=30000)recordPresence(false);position();const next=snapshot();const newStage=Math.max(stage,p.unlocked,stageFor(next.missions));let r=reactionFor(prev,next);if(r==='evolution'&&newStage===stage)r='celebrate';prev=next;if(newStage!==stage){stage=newStage;p.unlocked=stage;try{localStorage.setItem(KEY,JSON.stringify(p));}catch{}render();if(dialog.open)open(profileTab);}if(r&&!(entering&&r==='portal'))react(r,r==='evolution'?4500:1800);else if(!timer||mode==='idle'||mode==='rest'||mode==='focus')apply(base());gate();if(Date.now()>=nextIdle){nextIdle=Date.now()+90000+Math.random()*60000;if(p.reactions&&base()==='idle'&&!blocked()&&!active&&!pending&&!comebackDays&&bubble.hidden){if(p.spontaneous&&Math.random()<.45)react(rare[Math.floor(Math.random()*rare.length)],2200);else speak('idle',false,null,false,Math.random()<.85);}}}p.unlocked=stage;try{localStorage.setItem(KEY,JSON.stringify(p));}catch{}render();position();gate();setInterval(()=>{syncLayer();gate();},100);new MutationObserver(()=>{position();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});document.addEventListener('visibilitychange',gate);dialog.addEventListener('close',()=>{position();gate();});window.addEventListener('resize',position);window.addEventListener('scroll',position,{passive:true});if(typeof ResizeObserver!=='undefined')new ResizeObserver(position).observe(anchor);new MutationObserver(position).observe(anchor,{attributes:true,attributeFilter:['style','class','hidden']});setInterval(tick,1200);document.addEventListener('visibilitychange',()=>{if(!document.hidden){recordPresence(true);tick();gate();}});window.addEventListener('pageshow',e=>{if(e.persisted&&!document.hidden){recordPresence(true);tick();gate();}});window.addEventListener('standout:focus-change',tick);window.addEventListener('standout:focus-finished',tick);}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();}
