import {featureSoundMode, playFeatureTone, stopFeatureTone} from './sound/sound.js';
import { momentum, spiritState, dateKey, addDays } from './momentum/momentum.js';
import {openTreasures,decoratePortal} from './treasures/ui.js';
import {decorateFox} from './treasures/accessories.js';
import {equippedCosmetic} from './treasures/model.js';
// StandOut Kitsune — cosmetic only; no writes to mission, skill or reward data.
export const FORMS = Object.freeze([[0,'Awakening'],[25,'Wanderer'],[100,'Spirit'],[250,'Mystic'],[500,'Ascended'],[750,'Guardian'],[1000,'Eternal'],[1500,'Divine'],[2000,'Celestial']]);
export function stageFor(n){return FORMS.reduce((stage,f,i)=>Number(n)>=f[0]?i:stage,0);}

export const COMPANION_FORMS = Object.freeze({
  kitsune: FORMS,
  sheshnag: Object.freeze([[0,'Earth Bearer'],[25,'Trihood'],[100,'Fivefold Guardian'],[250,'Sevenfold Sheshnag'],[500,'Gilded Naga'],[750,'Crowned Guardian'],[1000,'World Bearer'],[1500,'Celestial Naga'],[2000,'Ananta']]),
  gidorrah: Object.freeze([[0,'Awakening'],[25,'Twin Storm'],[100,'Three-headed Storm'],[250,'Armored Titan'],[500,'Gilded Wings'],[750,'Tempest Sovereign'],[1000,'Thunder Sovereign'],[1500,'King of Monsters'],[2000,'Alpha Storm']])
});
export const COMPANION_META = Object.freeze({
  kitsune: Object.freeze({key:'kitsune',label:'Kitsune',defaultName:'Kitsune',forms:COMPANION_FORMS.kitsune,stageUnit:'tails'}),
  sheshnag: Object.freeze({key:'sheshnag',label:'Sheshnag',defaultName:'Sheshnag',forms:COMPANION_FORMS.sheshnag,stageUnit:'forms'}),
  gidorrah: Object.freeze({key:'gidorrah',label:'Gidorrah',defaultName:'Gidorrah',forms:COMPANION_FORMS.gidorrah,stageUnit:'forms'})
});
export function companionKey(value){return Object.prototype.hasOwnProperty.call(COMPANION_META,value)?value:'kitsune';}
export function companionMeta(value){return COMPANION_META[companionKey(value)];}
export function companionForms(value){return companionMeta(value).forms;}
export function defaultCompanionName(value){return companionMeta(value).defaultName;}


export const COMPANION_COSTUMES = Object.freeze({
 kitsune: [['auto','Automatic (December winter)'],['none','Default'],['winter','Winter Festival'],['lights','Festival of Lights'],['stories','God of Stories'],['birthday','Birthday']],
 sheshnag: [['none','Emerald Ananta'],['ivory','Ivory Sovereign'],['obsidian','Obsidian Naga'],['sapphire','Ocean Guardian'],['festival','Festival of Lights'],['cosmic','Cosmic Ananta']],
 gidorrah: [['none','Golden Titan'],['obsidian','Obsidian Emperor'],['frost','Frost Dragon'],['crimson','Crimson Storm'],['celestial','Celestial Emperor'],['mecha','Mecha Titan']]
});
export function validCostume(kind,value){return COMPANION_COSTUMES[companionKey(kind)].some(([v])=>v===value)?value:kind==='kitsune'?'auto':'none';}
export function companionHeadCount(kind,stage){return kind==='sheshnag'?[1,3,5,7,7,7,7,7,7][stage]:kind==='gidorrah'?[1,2,3,3,3,3,3,3,3][stage]:stage+1;}
function readCostumes(p){const result={};for(const kind of Object.keys(COMPANION_COSTUMES))result[kind]=validCostume(kind,p?.costumes?.[kind]??(kind==='kitsune'?p?.costume:undefined));return result;}
const CP_PALETTES={
 sheshnag:{none:['#c3f4cf','#438d6b','#17483f','#092b29','#d4e4a1','#63986a','#215446','#ffe0a0'],ivory:['#fff8e6','#c9d5ce','#77908e','#384b52','#fff3cd','#deded2','#7f9e9b','#e6b967'],obsidian:['#a8b4ce','#48576a','#1f2c3a','#0b1220','#a7b8c8','#53647b','#182634','#e7c96b'],sapphire:['#c1efff','#478dc4','#254e91','#11274e','#c7dafa','#6598d1','#2f4d8d','#93f7ff'],festival:['#fff1a3','#b59140','#6b411f','#342619','#ffdf8a','#d0a047','#7e402a','#ffb66e'],cosmic:['#c5bbff','#7667b7','#352969','#191534','#e0c8ff','#8e7fc8','#443b7d','#b7f4ff']},
 gidorrah:{none:['#ffe9a8','#d7a03e','#966025','#4c2d13','#9e5d20','#df9b49','#4e2a16','#ffe0a0'],obsidian:['#b9b1a5','#5e5b60','#31323a','#121721','#292835','#75605a','#171b25','#ffcf69'],frost:['#e4fbff','#8bd0e9','#477fba','#244563','#46759e','#b2e5f5','#294561','#bafaff'],crimson:['#ffd09a','#d66f42','#9c3237','#501e2b','#842d3b','#dd7650','#4c202a','#ffb666'],celestial:['#fff5dd','#c3b1ff','#7967bd','#3b3064','#635198','#c7c1f3','#342b56','#d5eaff'],mecha:['#e9f0f4','#a2b6c2','#526c7c','#283b4a','#425b70','#9bb3c7','#253746','#8df9ff']}
};
function cpPalette(kind,costume){return CP_PALETTES[kind][costume]||CP_PALETTES[kind].none;}
function cpCrown(gem,scale=1){return `<g class="cp-ornament" transform="scale(${scale})"><path d="M-13-16L-17-29L-6-23L0-35L6-23L17-29L13-16Z" fill="#e5b959" stroke="#563a1a" stroke-width="1.5"/><path d="M-12-17H12" stroke="#fff1b4" stroke-width="2"/><path d="M0-29L4-23L0-19L-4-23Z" fill="${gem}" stroke="#fff3d0" stroke-width=".7"/></g>`;}
function cpRing(gem){return `<g class="cp-ornament"><path d="M-11 29Q0 34 11 29L12 34Q0 40-12 34Z" fill="#d6a442" stroke="#63431b"/><path d="M0 32L4 36L0 41L-4 36Z" fill="${gem}" stroke="#ffe6a0"/></g>`;}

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
const prefs=()=>{const p=read(KEY,{}),kind=companionKey(p?.companion);return {companion:kind,name:typeof p?.name==='string'?p.name.slice(0,28):defaultCompanionName(kind),visible:p?.visible!==false,motion:p?.motion!==false,reactions:p?.reactions!==false,bubbles:p?.bubbles!==false,sound:p?.sound===true,volume:Math.min(1,Math.max(0,Number(p?.volume??.35)||0)),costume:readCostumes(p).kitsune,costumes:readCostumes(p),spontaneous:p?.spontaneous!==false,unlocked:Math.min(8,num(p?.unlocked))};};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(cls,text,fn){const n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;}
let serial=0;

function fox(stage){const id='ks'+(++serial);const n=el('div','ks-fox');n.setAttribute('aria-hidden','true');n.dataset.form=String(stage+1);n.dataset.kind='kitsune';const tails=Array.from({length:stage+1},(_,i)=>{const a=stage===0?-38:-100+i*155/stage;return `<g transform="rotate(${a} 119 153)"><path class="ks-tail" style="--delay:${i*-.18}s" d="M119 156 C89 144 88 105 104 72 C113 53 130 38 128 20 C151 38 156 64 146 92 C135 116 151 145 119 156Z" fill="url(#${id}t)" stroke="#a1b6b1" stroke-width=".8"/></g>`;}).join('');n.innerHTML=`<svg viewBox="0 0 260 230" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}t" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#aebdb9"/><stop offset=".58" stop-color="#f4f5ee"/><stop offset="1" stop-color="var(--ks-accent)"/></linearGradient><linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#b7c7c3"/></linearGradient></defs><ellipse class="ks-ground" cx="133" cy="202" rx="54" ry="8" fill="var(--ks-accent)" opacity=".15"/><g class="ks-halo" fill="none" stroke="var(--ks-accent)"><ellipse cx="130" cy="125" rx="95" ry="87" stroke-dasharray="3 8"/><ellipse cx="130" cy="199" rx="75" ry="12"/></g><g class="ks-body">${tails}<ellipse cx="132" cy="155" rx="39" ry="38" fill="url(#${id}f)"/><ellipse cx="113" cy="185" rx="13" ry="9" fill="#e9eee8"/><ellipse cx="153" cy="185" rx="13" ry="9" fill="#e9eee8"/><g class="ks-head"><path d="M93 95 Q69 59 78 29 Q103 43 119 78 M151 78 Q176 43 192 29 Q200 64 176 101" fill="#f6f5ef" stroke="#c6d3cc"/><path d="M91 77 L83 43 Q107 60 108 80 M163 80 L187 43 L182 79" fill="var(--ks-accent)" opacity=".65"/><path d="M80 113 Q76 77 130 73 Q179 72 185 110 L198 119 L178 126 L184 134 L158 141 Q132 154 103 141 L77 132 L85 124 L70 119Z" fill="url(#${id}f)"/><path d="M131 82 Q145 91 131 104 Q116 93 131 82" fill="var(--ks-accent)"/><g class="ks-eyes" fill="#263d38"><path d="M94 112 Q106 102 118 113 Q106 120 94 112 M143 113 Q155 102 168 110 Q155 120 143 113"/></g><path d="M94 124 L108 128 M155 128 L170 122" stroke="var(--ks-accent)" stroke-width="3" stroke-linecap="round"/><path d="M124 125 Q132 120 139 125 L132 131Z" fill="#263d38"/><path d="M132 131 Q125 138 120 133 M132 131 Q138 138 144 133" fill="none" stroke="#42534e" stroke-width="1.5"/><g class="ks-face-alt"><ellipse cx="106" cy="112" rx="6" ry="9"/><ellipse cx="155" cy="112" rx="6" ry="9"/><circle cx="108" cy="109" r="2" fill="white"/><circle cx="157" cy="109" r="2" fill="white"/></g><g class="ks-face-happy" fill="none" stroke="#263d38" stroke-width="3" stroke-linecap="round"><path d="M94 113Q106 99 118 113 M143 113Q155 99 168 113"/></g><g class="ks-face-determined" fill="none" stroke="#263d38" stroke-width="3" stroke-linecap="round"><path d="M94 106L118 113 M143 113L168 106"/></g><g class="ks-face-star" fill="var(--ks-accent)"><path d="M106 101l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z M155 101l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></g><ellipse class="ks-mouth" cx="132" cy="135" rx="5" ry="7" fill="#263d38"/><g class="ks-costume ks-winter"><path d="M102 76Q123 17 159 65L173 77Z" fill="#ba3e49"/><path d="M99 76H170" stroke="#fff" stroke-width="9"/><circle cx="158" cy="55" r="7" fill="#fff"/></g><g class="ks-costume ks-birthday"><path d="M111 74L135 25 157 74Z" fill="#e2b65d" stroke="var(--ks-accent)"/><circle cx="135" cy="25" r="5" fill="var(--ks-accent)"/></g><g class="ks-costume ks-stories"><path d="M107 78L98 46 120 64 132 48 146 64 165 46 157 78Z" fill="#d5b36c" stroke="var(--ks-accent)"/></g></g><path d="M101 143 Q132 158 163 141 L158 154 Q133 170 106 154Z" fill="#263c39" stroke="var(--ks-accent)"/><circle cx="133" cy="158" r="8" fill="#c6b98b"/><circle cx="133" cy="158" r="5" fill="var(--ks-accent)"/><g class="ks-form-art" fill="var(--ks-accent)" stroke="var(--ks-accent)"><path class="ks-f2" d="M113 158L94 181 112 177 120 159Z" opacity=".7"/><path class="ks-f3" d="M132 62l4 7-4 7-4-7Z"/><g class="ks-f4" fill="none"><path d="M104 154Q132 178 162 153" stroke-width="2"/></g><path class="ks-f5" d="M104 151L82 190 113 181 132 158Z" opacity=".55"/><g class="ks-f6" fill="#d1b578"><path d="M99 148l-13 14 17 7 9-16Z M165 148l13 14-17 7-9-16Z"/></g><g class="ks-f7"><path d="M80 63l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z M190 85l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/></g><path class="ks-f8" d="M110 77L105 55 122 65 132 49 144 65 160 55 155 77Z" fill="#d1b578"/><ellipse class="ks-f9" cx="132" cy="48" rx="39" ry="10" fill="none" stroke-width="2"/></g><g class="ks-costume ks-lights" fill="#e8b659"><circle cx="103" cy="158" r="5"/><circle cx="161" cy="158" r="5"/><path d="M132 173q-10-8 0-19q10 11 0 19Z"/></g></g><g class="ks-prop" fill="var(--ks-accent)"><g class="ks-butterfly"><path class="ks-butterfly-wing" d="M201 75q-22-24-18 1q4 12 18 4q14 8 18-4q4-25-18-1Z" fill="var(--ks-accent)" stroke="#f8e9cd" stroke-width="1.2"/><path d="M201 70v15" stroke="#263d38"/></g><path class="ks-leaf" d="M202 57q22 0 14 23q-20 5-14-23Z"/><circle class="ks-orb" cx="204" cy="102" r="10"/><g class="ks-dream"><path d="M201 50l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z"/></g><g class="ks-play-prop ks-play-ball"><g transform="translate(204 180) scale(1.28) translate(-204 -180)"><circle cx="204" cy="180" r="13" fill="#d6a96b" stroke="#f6e4b9" stroke-width="1.6"/><path d="M192 175Q204 181 216 175M194 187Q204 181 214 187M204 167Q198 180 204 193" fill="none" stroke="#73534e" stroke-width="1.5"/><circle cx="200" cy="174" r="3" fill="#fff" opacity=".6"/></g></g><g class="ks-play-prop ks-play-fireflies">${[[43,116],[218,91],[55,65],[200,151],[148,37]].map(([x,y],i)=>`<g style="--play-delay:${i*.13}s"><circle cx="${x}" cy="${y}" r="9" fill="#f2d78c" opacity=".17"/><circle cx="${x}" cy="${y}" r="3" fill="#ffe8a1"/></g>`).join('')}</g><g class="ks-play-prop ks-play-petals">${[42,83,155,211,234].map((x,i)=>`<path style="--play-delay:${i*.13}s" d="M${x} ${32+i%2*20}q-12 -8 -10 5q2 9 10 8q8 -6 0 -13Z" fill="#e8a8c0" stroke="#ffe5eb" stroke-width=".6"/>`).join('')}</g><g class="ks-play-prop ks-play-crane" stroke="#c5dfe8" stroke-width="1.3" stroke-linejoin="round"><path d="M208 52L180 64 195 42 202 56 221 39 215 61 233 54 218 70 199 69Z" fill="#f2eee0"/><path d="M202 56L199 69 218 70 215 61Z" fill="#a3bdcd"/></g><g class="ks-play-prop ks-play-stars">${[95,132,169].map((x,i)=>`<g style="--play-delay:${i*.15}s"><path d="M${x} 49l4 9 10 1-8 6 2 10-8-5-8 5 2-10-8-6 10-1Z" fill="#eed196" stroke="#fff1c9" stroke-width=".8"/></g>`).join('')}</g><g class="ks-play-prop ks-play-bubbles">${[[199,145,9],[217,131,13],[187,112,7],[67,116,10]].map(([x,y,r],i)=>`<circle style="--play-delay:${i*.2}s" cx="${x}" cy="${y}" r="${r}" fill="var(--ks-accent)" fill-opacity=".13" stroke="#cce9f3" stroke-width="1.4"/>`).join('')}</g><ellipse class="ks-paw" cx="174" cy="148" rx="12" ry="8" fill="#e9eee8"/></g><g class="ks-sparks" fill="var(--ks-accent)"><path d="M36 90l4 -8 4 8 -4 8Z M212 64l4 -8 4 8 -4 8Z M218 156l3 -6 3 6 -3 6Z"/><circle cx="53" cy="167" r="3"/><circle cx="198" cy="105" r="2"/></g><g class="ks-card" transform="translate(192 140) rotate(12)"><rect width="29" height="40" rx="3" fill="#263c39" stroke="var(--ks-accent)"/><path d="M14 7L23 20 14 33 5 20Z" fill="var(--ks-accent)"/></g><text class="ks-z" x="192" y="62" fill="var(--ks-accent)" font-size="18">z Z</text></svg>`;return decoratePortal(decorateFox(n));}

// Detailed, original vector interpretations. No external assets required.
function sheshnag(stage,costume="none"){
 const id='ks'+(++serial), n=el('div','ks-fox');n.setAttribute('aria-hidden','true');n.dataset.form=String(stage+1);n.dataset.kind='sheshnag';n.dataset.costume=costume;const pal=cpPalette('sheshnag',costume),gem=pal[7],count=companionHeadCount('sheshnag',stage);
 const allHeads=[[-102,117,-24,.80],[-73,88,-17,.88],[-39,68,-9,.96],[0,63,0,1.08],[39,68,9,.96],[73,88,17,.88],[102,117,24,.80]];
 const indices=Array.from({length:count},(_,i)=>i+(7-count)/2),heads=indices.map(i=>allHeads[i]);
 const necks=heads.map(([x,y,r,s],i)=>`<path d="M160 237 Q${160+(x===0?18:x*.83)} 197 ${160+x} ${y+29}" fill="none" stroke="#263c31" stroke-width="${26*s}" stroke-linecap="round"/><path d="M160 237 Q${160+(x===0?18:x*.83)} 197 ${160+x} ${y+29}" fill="none" stroke="url(#${id}body)" stroke-width="${21*s}" stroke-linecap="round"/><path d="M160 237 Q${160+(x===0?18:x*.83)} 197 ${160+x} ${y+29}" fill="none" stroke="url(#${id}scales)" stroke-width="${17*s}" stroke-linecap="round"/>`).join('');
 const h=(i)=>{const [x,y,r,s]=heads[i];return `<g class="cp-cobra-head" data-head="${i+1}" transform="translate(${160+x} ${y}) rotate(${r}) scale(${s})"><path d="M0-22C-12-29-34-21-35 0C-36 20-20 34-11 45L11 45C20 34 36 20 35 0C34-21 12-29 0-22Z" fill="url(#${id}hood)" stroke="#344f37" stroke-width="1.6"/><path d="M-9-16Q-28-19-28 1Q-27 18-13 33M9-16Q28-19 28 1Q27 18 13 33" fill="none" stroke="#c9be79" stroke-width="2.7" opacity=".9"/><path d="M-11-8Q-21-14-24-3Q-25 9-13 13M11-8Q21-14 24-3Q25 9 13 13" fill="none" stroke="#263b30" stroke-width="3"/><path d="M-32 1Q-22 23-12 37M32 1Q22 23 12 37" fill="none" stroke="#e0d89b" stroke-width=".8" opacity=".7"/><path d="M-11-17Q0-25 11-17L15-5L10 10Q0 17-10 10L-15-5Z" fill="url(#${id}face)" stroke="#384b31" stroke-width="1.4"/><path d="M-12-8L-3-4L-6 0L-12-2ZM12-8L3-4L6 0L12-2Z" fill="${gem}"/><path d="M-8-6l1 5M8-6l-1 5" stroke="#101b19" stroke-width="2.4"/><path d="M-8 5Q0 9 8 5M-4 2h.2M4 2h.2" stroke="#354432" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M-8 14Q0 19 8 14L10 33Q0 37-10 33Z" fill="#c3b67c"/><path d="M-8 19Q0 23 8 19M-9 25Q0 29 9 25M-10 31Q0 34 10 31" stroke="#8a8355" stroke-width=".9" fill="none"/><path d="M-14-14L-24-7M14-14L24-7M-15 5L-22 10M15 5L22 10" fill="none" stroke="${gem}" stroke-width="1.3" opacity=".8"/>${stage>=4?cpRing(gem):''}${stage>=5&&x!==0?cpCrown(gem,.82):''}${stage>=6?`<path class="cp-ornament" d="M-30-2Q-31 17-16 33M30-2Q31 17 16 33" stroke="${gem}" stroke-width="2.3" fill="none"/>`:''}${stage>=7?`<path class="cp-ornament" d="M0-14L4-9L0-5L-4-9Z" fill="${gem}" stroke="#fff2c6"/>`:''}</g>`;};
 const hoodOrder=Array.from({length:count},(_,i)=>i).sort((a,b)=>Math.abs(b-(count-1)/2)-Math.abs(a-(count-1)/2)).map(h).join('');
 n.innerHTML=`<svg viewBox="0 -10 320 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}body" x1="0" x2="1" y1=".1" y2=".9"><stop stop-color="${pal[0]}"/><stop offset=".34" stop-color="${pal[1]}"/><stop offset=".7" stop-color="${pal[2]}"/><stop offset="1" stop-color="${pal[3]}"/></linearGradient><linearGradient id="${id}hood" x1="0" x2=".9" y1="0" y2="1"><stop stop-color="${pal[4]}"/><stop offset=".38" stop-color="${pal[5]}"/><stop offset=".7" stop-color="${pal[6]}"/><stop offset="1" stop-color="${pal[3]}"/></linearGradient><linearGradient id="${id}face" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${pal[0]}"/><stop offset=".48" stop-color="${pal[1]}"/><stop offset="1" stop-color="${pal[2]}"/></linearGradient><pattern id="${id}scales" width="9" height="7" patternUnits="userSpaceOnUse"><path d="M0 0Q4.5 7 9 0M-4.5 3.5Q0 10.5 4.5 3.5M4.5 3.5Q9 10.5 13.5 3.5" fill="none" stroke="#233e30" stroke-opacity=".46" stroke-width=".8"/></pattern><radialGradient id="${id}earth" cx=".32" cy=".25" r=".8"><stop stop-color="#a1ddf3"/><stop offset=".45" stop-color="#377fb5"/><stop offset="1" stop-color="#142e60"/></radialGradient><clipPath id="${id}globe"><circle cx="160" cy="25" r="25"/></clipPath></defs><ellipse cx="160" cy="272" rx="106" ry="10" fill="#829b71" opacity=".19"/><g class="ks-halo" stroke="var(--ks-accent)" fill="none"><ellipse cx="160" cy="146" rx="145" ry="129" stroke-dasharray="2 9" opacity="${.15+stage*.035}"/></g><g class="ks-body"><path d="M171 236C218 226 267 240 266 258C265 279 206 284 147 277C89 271 46 258 55 241C63 226 113 224 166 238" fill="none" stroke="#293e30" stroke-width="23" stroke-linecap="round"/><path d="M171 236C218 226 267 240 266 258C265 279 206 284 147 277C89 271 46 258 55 241C63 226 113 224 166 238" fill="none" stroke="url(#${id}body)" stroke-width="19" stroke-linecap="round"/><path d="M171 236C218 226 267 240 266 258C265 279 206 284 147 277C89 271 46 258 55 241C63 226 113 224 166 238" fill="none" stroke="url(#${id}scales)" stroke-width="17"/><path d="M164 239C108 252 83 241 90 228C102 210 195 211 226 229C240 245 206 260 160 259C113 258 81 251 76 244" fill="none" stroke="#354e36" stroke-width="21" stroke-linecap="round"/><path d="M164 239C108 252 83 241 90 228C102 210 195 211 226 229C240 245 206 260 160 259C113 258 81 251 76 244" fill="none" stroke="url(#${id}body)" stroke-width="17" stroke-linecap="round"/><path d="M164 239C108 252 83 241 90 228C102 210 195 211 226 229C240 245 206 260 160 259C113 258 81 251 76 244" fill="none" stroke="url(#${id}scales)" stroke-width="14"/>${necks}${hoodOrder}${costume==='festival'||costume==='cosmic'||costume==='ivory'?`<g class="cp-costume-ornament" fill="${gem}" stroke="#fff0b5" stroke-width=".7">${[0,1,2,3,4].map(i=>`<path d="M${100+i*30} 245l5 8-5 8-5-8Z"/>`).join('')}</g>`:''}${stage>=4?`<g class="cp-ornament" stroke="${gem}" fill="none"><path d="M80 250Q160 277 240 250" stroke-width="3"/><path d="M95 259Q160 281 225 259" stroke-width="1.3"/><path d="M160 267l7 6-7 6-7-6Z" fill="${gem}"/></g>`:''}<g class="cp-earth"><circle cx="160" cy="25" r="28" fill="#91c7ff" opacity=".14"/><circle cx="160" cy="25" r="25" fill="url(#${id}earth)" stroke="#b8e6f2" stroke-width="1.2"/><g clip-path="url(#${id}globe)"><path d="M138 11l9-7 9 1 4 5-5 4-2 7-8 3-4-5-6-2ZM150 25l8 2 7 6-2 8-6 9-5-7 1-7-5-5ZM169 4l8 3 3 5-4 4-5-2-7 4-5-5 5-5ZM170 18l12 1 5 7-7 1-5 4-5-5-8 0 0-5ZM179 34l7-1 4 6-10 4-5-3Z" fill="#91b46a"/><path d="M139 13q8-7 18-4M160 17q15 5 24 0M146 38q14 6 22 3" stroke="#effaff" stroke-opacity=".55" stroke-width="2.2" fill="none" stroke-linecap="round"/></g><path d="M141 13a23 23 0 0 1 19-10" fill="none" stroke="#e7faff" stroke-width="1.8" stroke-linecap="round"/>${stage>=8?`<g class="cp-ornament" stroke="${gem}" fill="none"><ellipse cx="160" cy="25" rx="45" ry="11" transform="rotate(-18 160 25)" stroke-width="1.7"/><circle cx="197" cy="12" r="3" fill="${gem}"/><circle cx="160" cy="25" r="31" stroke-dasharray="2 5"/></g>`:''}</g></g><g class="ks-sparks" fill="var(--ks-accent)"><path d="M30 166l4-7 4 7-4 7ZM282 166l4-7 4 7-4 7Z"/><circle cx="84" cy="48" r="2"/><circle cx="236" cy="48" r="2"/></g></svg>`;
 return decoratePortal(n);
}
function gidorrah(stage,costume="none"){
 const id='ks'+(++serial),n=el('div','ks-fox');n.setAttribute('aria-hidden','true');n.dataset.form=String(stage+1);n.dataset.kind='gidorrah';n.dataset.costume=costume;const pal=cpPalette('gidorrah',costume),gem=pal[7],count=companionHeadCount('gidorrah',stage);
 const wing=`<path d="M145 205Q107 126 32 35L14 11Q11 62 20 105L30 154Q47 127 61 144L77 177Q90 149 105 169L122 208Z" fill="url(#${id}membrane)" stroke="#634315" stroke-width="2.6" stroke-linejoin="round"/><path d="M139 200Q93 101 14 11M139 200Q56 83 20 105M139 200Q83 123 30 154M139 200Q91 142 77 177M139 200L105 169" fill="none" stroke="#a4752d" stroke-width="2.8" stroke-linecap="round"/><path d="M145 205Q107 126 32 35L14 11" stroke="url(#${id}gold)" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M13 11L20 0L26 26" fill="#edc477" stroke="#654318" stroke-width="1"/>`;
 const necks=['M152 191C112 170 69 140 81 93C85 76 98 65 96 46','M160 181C150 141 181 106 160 60L160 30','M168 191C208 170 251 140 239 93C235 76 222 65 224 46'];
 const active=count===1?[1]:count===2?[0,2]:[0,1,2];
 const neckArt=active.map(i=>necks[i]).map((d,i)=>`<path d="${d}" stroke="#594019" stroke-width="29" fill="none" stroke-linecap="round"/><path d="${d}" stroke="url(#${id}gold)" stroke-width="25" fill="none" stroke-linecap="round"/><path d="${d}" stroke="url(#${id}scales)" stroke-width="23" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#f5d58a" opacity=".45" stroke-width="4" fill="none" stroke-linecap="round" transform="translate(${i===2?-7:7} 0)"/>`).join('');
 const head=(x,y,flip,s,i)=>`<g class="cp-dragon-head" data-head="${i}" transform="translate(${x} ${y}) scale(${flip*s} ${s})"><path d="M-4-8L-17-30L-8-25L2-10L6-28L12-34L15-12L24-24L23-6L31-14L27 0" fill="#d5ab5e" stroke="#6e491c" stroke-width="1.4" stroke-linejoin="round"/><path d="M-9-10Q2-21 17-12L30-2L34 4L23 10L9 9L-2 20L-13 9Z" fill="url(#${id}gold)" stroke="#5b3d15" stroke-width="1.7"/><path d="M-10 1L-20 6L-11 10L-19 18L-7 16L-4 25L3 12" fill="#c79243" stroke="#674317" stroke-width="1.2"/><path d="M4 1L24 4L30 3L28 6L15 10L4 7Z" fill="#694317"/><path d="M4-7L15-5L10 0L4-2Z" fill="${gem}" stroke="#6c4518" stroke-width="1"/><path d="M9-5v4" stroke="#281818" stroke-width="2"/><path d="M27 0l3 1" stroke="#54371a" stroke-width="1.5" stroke-linecap="round"/><path d="M-4-10L0-4M-6-3L-2 2M1 11L-3 16" fill="none" stroke="#80541e" stroke-width="1"/>${stage>=5?`<g transform="translate(3 -10) scale(.65)">${cpCrown(gem)}</g>`:''}${stage>=3?`<path class="cp-ornament" d="M-10 10L-3 18L4 12" fill="none" stroke="${gem}" stroke-width="2"/>`:''}</g>`;
 const tail1='M160 225C111 251 55 264 37 240C24 222 39 207 52 215',tail2='M164 225C212 251 267 267 283 240C295 220 280 209 267 215';
 const tails=[tail1,tail2].map(d=>`<path d="${d}" fill="none" stroke="#523814" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#${id}gold)" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#${id}scales)" stroke-width="9"/>`).join('');
 const leg=`<path d="M145 197Q119 200 117 225L107 252L94 260L98 265L117 263L128 256L136 232L155 218Z" fill="url(#${id}gold)" stroke="#594019" stroke-width="2"/><path d="M145 197Q119 200 117 225L107 252L94 260L98 265L117 263L128 256L136 232L155 218Z" fill="url(#${id}scales)"/><path d="M96 260l-8 8 12-3M109 261l-4 9 10-6M120 258l1 9 6-10" fill="#f1d99a" stroke="#674317" stroke-width="1.1"/>`;
 n.innerHTML=`<svg viewBox="0 -35 320 317" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}gold" x1="0" x2="1" y1="0" y2=".65"><stop stop-color="${pal[0]}"/><stop offset=".28" stop-color="${pal[1]}"/><stop offset=".62" stop-color="${pal[2]}"/><stop offset="1" stop-color="${pal[3]}"/></linearGradient><linearGradient id="${id}membrane" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${pal[4]}"/><stop offset=".42" stop-color="${pal[5]}"/><stop offset="1" stop-color="${pal[6]}"/></linearGradient><pattern id="${id}scales" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 0Q4 7 8 0M-4 3.5Q0 10.5 4 3.5M4 3.5Q8 10.5 12 3.5" stroke="#694519" stroke-opacity=".6" stroke-width=".85" fill="none"/></pattern></defs><ellipse cx="160" cy="268" rx="115" ry="10" fill="#d2ab63" opacity=".16"/><g class="ks-halo" fill="none" stroke="var(--ks-accent)" opacity="${.15+stage*.03}"><ellipse cx="160" cy="135" rx="144" ry="129" stroke-dasharray="3 10"/></g><g class="ks-body"><g class="cp-wing cp-wing-left">${wing}</g><g class="cp-wing cp-wing-right" transform="translate(320 0) scale(-1 1)">${wing}</g>${tails}<path d="M45 213l16-3-5 7 9 5-15 2ZM275 213l-16-3 5 7-9 5 15 2Z" fill="#bb8743" stroke="#654318" stroke-width="1.2"/>${leg}<g transform="translate(320 0) scale(-1 1)">${leg}</g><path d="M140 162Q160 146 180 162Q192 190 183 219L170 244Q160 252 150 244L137 219Q128 192 140 162Z" fill="url(#${id}gold)" stroke="#604019" stroke-width="2"/><path d="M140 162Q160 146 180 162Q192 190 183 219L170 244Q160 252 150 244L137 219Q128 192 140 162Z" fill="url(#${id}scales)"/><path d="M150 185Q160 176 170 185L176 211L166 238Q160 245 154 238L144 211Z" fill="#d8b477" stroke="#9a6b32" stroke-width="1.2"/><path d="M147 195Q160 201 173 195M145 204Q160 210 175 204M147 214Q160 220 173 214M151 225Q160 231 169 225" fill="none" stroke="#8f622a" stroke-width="1.1"/>${stage>=3?`<g class="cp-ornament" fill="${gem}" stroke="#70491e" stroke-width="1.2"><path d="M139 181L160 169L181 181L176 196L160 207L144 196Z"/><path d="M160 177L169 188L160 200L151 188Z" fill="${pal[3]}"/></g>`:''}${stage>=4?`<g class="cp-ornament" fill="none" stroke="${gem}" stroke-width="2.5"><path d="M28 63Q77 97 112 165M292 63Q243 97 208 165"/><path d="M41 123L65 112L97 161M279 123L255 112L223 161"/></g>`:''}${stage>=6?`<g class="cp-ornament" stroke="${gem}" fill="none" stroke-width="1.6"><path d="M28 171L42 160L36 183L57 173M292 171L278 160L284 183L263 173"/><path d="M122 227l10 5-5 13M198 227l-10 5 5 13"/></g>`:''}${stage>=7?`<g class="cp-ornament" fill="${gem}" stroke="#624317"><path d="M110 235l-7 12 14-4 7-12ZM210 235l7 12-14-4-7-12Z"/></g>`:''}${stage>=8?`<g class="cp-ornament" fill="none" stroke="${gem}" stroke-width="2"><ellipse cx="160" cy="118" rx="145" ry="105" stroke-dasharray="3 8"/><path d="M35 35l10 16-8 9 16 11M285 35l-10 16 8 9-16 11"/></g>`:''}${costume==='mecha'||costume==='celestial'?`<g class="cp-costume-ornament" fill="${gem}" stroke="${pal[3]}"><path d="M150 218L160 208L170 218L160 230Z"/><path d="M51 85L69 101L62 105ZM269 85L251 101L258 105Z"/></g>`:''}${neckArt}${stage>=3?`<g class="cp-ornament" fill="${gem}" stroke="${pal[3]}" stroke-width="1.4"><path d="M144 192L160 203L176 192L172 216L160 229L148 216Z"/><path d="M160 207L166 215L160 223L154 215Z" fill="${pal[2]}" stroke="#fff4c4"/></g>`:''}${active.includes(0)?head(96,46,-1,.9,1):''}${active.includes(2)?head(224,46,1,.9,3):''}${active.includes(1)?head(160,30,1,1.02,2):''}</g><g class="ks-sparks" fill="#eec971"><path d="M53 110l5-11 3 8 7-2-11 14-1-9ZM263 111l5-11 3 8 7-2-11 14-1-9Z"/><circle cx="160" cy="80" r="2"/></g></svg>`;
 return decoratePortal(n);
}

function renderCompanion(stage,kind='kitsune',costume='none'){return (kind==='sheshnag'?sheshnag:kind==='gidorrah'?gidorrah:fox)(stage,costume);}

function snapshot(){const history=window.missionHistory||read('missionHistory',{}), focus=read('standout_focus_v1',{}), season=read('standoutSeasonState',{});return {missions:missionTotal(history,window.completedMissionCount??read('completedMissionCount',0)), goals:values(read('goalsData',[])).filter(g=>g?.achieved).length,cards:count(read('ownedCards',{})),focus:focus?.active?.status==='running'&&focus?.active?.phase==='focus',focusDone:count(focus?.history),legend:[...document.querySelectorAll('#skill-list .skill')].filter(n=>num(n.dataset.xp)>=1000).length,season:season?.seasonId,rewards:values(season?.rewards).filter(r=>r?.claimed).length,achievements:values(read('achievements',[])).filter(a=>a?.unlocked).length,activeMissions:document.querySelectorAll('#mission-list li').length,theme:getComputedStyle(document.documentElement).getPropertyValue('--premium-accent')+'|'+getComputedStyle(document.body).getPropertyValue('--so-button')};}
export function reactionFor(a,b){if(stageFor(b.missions)>stageFor(a.missions))return 'evolution';if(b.legend>a.legend)return 'legend';if(b.cards>a.cards)return 'card';if(b.goals>a.goals)return 'goal';if(b.achievements>a.achievements)return 'legend';if(b.rewards>a.rewards)return 'celebrate';if(b.focusDone>a.focusDone)return 'celebrate';if(b.missions>a.missions)return 'celebrate';if(b.season&&a.season&&b.season!==a.season)return 'portal';if(b.theme!==a.theme)return 'portal';if(b.activeMissions>a.activeMissions)return 'curious';return null;}
// StandOut cinematic companion: isolated styles, no extra assets or state.
const TAP_PLAYS=['butterfly','ball','fireflies','petals','paper-crane','star-juggle','bubble-play','wave','stretch','chase','ear','curious'];
function shuffledPlays(){const a=[...TAP_PLAYS];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function installCinematicStyles(){if(document.getElementById('ks-cinematic-style'))return;const style=el('style');style.id='ks-cinematic-style';style.textContent=`
.ks-fox:is([data-kind=sheshnag],[data-kind=gidorrah])>svg{overflow:visible;width:100%;height:auto;display:block;}
#kitsune-companion[data-motion=true]:is([data-state=idle],[data-state=curious],[data-state=celebrate]) .ks-fox:is([data-kind=sheshnag],[data-kind=gidorrah])>svg{animation:cp-breathe 4s ease-in-out infinite;transform-origin:50% 94%;}
#kitsune-companion[data-motion=true][data-state=evolution] .ks-fox:is([data-kind=sheshnag],[data-kind=gidorrah]) .cp-ornament{animation:cp-awaken 1s ease-in-out 3;}
@keyframes cp-awaken{0%,100%{opacity:1}50%{opacity:.55;filter:drop-shadow(0 0 4px #fbe39a)}}
@keyframes cp-breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@media(prefers-reduced-motion:reduce){#kitsune-companion .ks-fox>svg{animation:none!important;}}

.ks-cinematic{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;box-sizing:border-box;margin:0!important;padding:0!important;border:0!important;background:transparent!important;overflow:hidden!important;pointer-events:none!important;z-index:2147483647!important;isolation:isolate;color:var(--ks-accent);}
.ks-cinematic::backdrop{background:transparent!important;pointer-events:none!important;}
.ks-cinematic *{pointer-events:none!important;}
.ks-cinematic-shade{position:absolute;inset:0;background:radial-gradient(ellipse at center,color-mix(in srgb,var(--ks-accent) 10%,#080c13) 0%,#050810ec 65%,#030509f5 100%);}
.ks-cinematic-gate{position:absolute;left:50%;top:50%;width:min(96vw,92dvh);aspect-ratio:1;transform:translate(-50%,-50%);color:var(--ks-accent);filter:drop-shadow(0 0 18px color-mix(in srgb,var(--ks-accent) 55%,transparent));}
.ks-cinematic-gate>svg{width:100%;height:100%;display:block;overflow:visible;color:inherit;}
.ks-cinematic-gate :is(.tr-gate-rotor,.tr-gate-runes,.tr-gate-particles){transform-box:view-box;transform-origin:50% 50%;animation:ks-cinematic-turn 4s linear infinite;}
.ks-cinematic-gate .tr-gate-runes{animation-direction:reverse;animation-duration:5s;}
.ks-cinematic-gate .tr-gate-flash{opacity:0;}
.ks-cinematic-gate .tr-gate-pulse{opacity:.2;}
.ks-cinematic-traveller{position:absolute;left:0;top:0;transform-origin:top left;will-change:transform,opacity;filter:drop-shadow(0 0 12px color-mix(in srgb,var(--ks-accent) 35%,transparent));}
.ks-cinematic-traveller .ks-fox{width:100%;}
.ks-cinematic-traveller .ks-fox>svg{width:100%;height:auto;display:block;overflow:visible;}
.ks-cinematic-traveller .ks-body{animation:none!important;opacity:1!important;}
.ks-cinematic-traveller .ks-tail[data-spirit-dormant=true]{opacity:.22;filter:saturate(.3);}
.ks-cinematic-traveller .ks-z,.ks-cinematic-traveller .ks-halo{opacity:0!important;}
.ks-cinematic-particle{position:absolute;left:50%;top:50%;width:3px;height:3px;border-radius:50%;background:var(--ks-accent);box-shadow:0 0 8px var(--ks-accent);opacity:0;}
@keyframes ks-cinematic-turn{to{transform:rotate(120deg)}}
#kitsune-companion[data-motion=true][data-state=butterfly] .ks-butterfly{display:inline;transform-box:view-box;transform-origin:0 0;animation:ks-play-butterfly 3.8s ease-in-out both;}
#kitsune-companion[data-motion=true][data-state=butterfly] .ks-butterfly-wing{transform-box:fill-box;transform-origin:center;animation:ks-play-flap .19s ease-in-out infinite alternate;}
#kitsune-companion[data-motion=true][data-state=butterfly] .ks-head{animation:ks-play-follow 3.8s ease-in-out both;}
#kitsune-companion .ks-play-prop{display:none;}
#kitsune-companion[data-motion=true][data-state=ball] .ks-play-ball{display:inline;transform-box:view-box;transform-origin:0 0;animation:ks-play-ball 3.5s ease-in-out both;}
#kitsune-companion[data-motion=true][data-state=ball] .ks-body{animation:ks-play-hop 3.5s ease-in-out both;}
#kitsune-companion[data-motion=true][data-state=ball] .ks-paw{display:inline;animation:ks-wave .7s ease-in-out 4;}
#kitsune-companion[data-motion=true][data-state=fireflies] .ks-play-fireflies,#kitsune-companion[data-motion=true][data-state=petals] .ks-play-petals,#kitsune-companion[data-motion=true][data-state=paper-crane] .ks-play-crane,#kitsune-companion[data-motion=true][data-state=star-juggle] .ks-play-stars,#kitsune-companion[data-motion=true][data-state=bubble-play] .ks-play-bubbles{display:inline;}
#kitsune-companion .ks-play-fireflies>g{transform-box:view-box;transform-origin:0 0;animation:ks-play-glow 3.7s ease-in-out both;animation-delay:var(--play-delay,0s);}
#kitsune-companion .ks-play-petals>path{animation:ks-play-petal 3.5s ease-in-out both;animation-delay:var(--play-delay,0s);transform-box:fill-box;transform-origin:center;}
#kitsune-companion .ks-play-crane{transform-box:view-box;transform-origin:0 0;animation:ks-play-crane 3.7s ease-in-out both;}
#kitsune-companion .ks-play-stars>g{transform-box:fill-box;transform-origin:center;animation:ks-play-juggle 1.2s ease-in-out 3;animation-delay:var(--play-delay,0s);}
#kitsune-companion .ks-play-bubbles>circle{transform-box:fill-box;transform-origin:center;animation:ks-play-bubble 3s ease-out both;animation-delay:var(--play-delay,0s);}
#kitsune-companion:is([data-state=fireflies],[data-state=petals],[data-state=paper-crane],[data-state=star-juggle],[data-state=bubble-play])[data-motion=true] .ks-head{animation:ks-play-follow 3.6s ease-in-out both;}
#kitsune-companion:is([data-state=ball],[data-state=star-juggle])[data-motion=true] .ks-face-happy{display:inline;}
#kitsune-companion:is([data-state=ball],[data-state=star-juggle])[data-motion=true] .ks-eyes{display:none;}
@keyframes ks-play-butterfly{0%{opacity:0;transform:translate(25px,20px)}12%{opacity:1}28%{transform:translate(-65px,-42px)}48%{transform:translate(-155px,12px)}69%{transform:translate(-90px,58px)}88%{opacity:1;transform:translate(0,-15px)}100%{opacity:0;transform:translate(38px,-55px)}}
@keyframes ks-play-flap{from{transform:scaleX(.32)}to{transform:scaleX(1)}}
@keyframes ks-play-follow{0%,100%{transform:none}25%{transform:rotate(-10deg)}50%{transform:rotate(10deg)}75%{transform:rotate(-6deg)}}
@keyframes ks-play-ball{0%{opacity:0;transform:translate(35px,-12px)}12%{opacity:1;transform:translate(0,0)}27%{transform:translate(-37px,-60px)}44%{transform:translate(-79px,0)}59%{transform:translate(-119px,-50px)}73%{transform:translate(-147px,0)}87%{opacity:1;transform:translate(-118px,-25px)}100%{opacity:0;transform:translate(-175px,0)}}
@keyframes ks-play-hop{0%,100%{transform:none}20%,55%{transform:translateY(0) scale(1.03,.92)}30%{transform:translate(-5px,-15px) rotate(-5deg)}65%{transform:translate(-9px,-12px) rotate(5deg)}80%{transform:none}}
@keyframes ks-play-glow{0%,100%{opacity:0;transform:translate(0,15px)}20%,65%{opacity:1}45%{transform:translate(-25px,-35px)}80%{transform:translate(15px,-58px)}}
@keyframes ks-play-petal{0%{opacity:0;transform:translate(15px,-38px) rotate(-35deg)}15%,65%{opacity:1}100%{opacity:0;transform:translate(-25px,105px) rotate(120deg)}}
@keyframes ks-play-crane{0%{opacity:0;transform:translate(55px,20px)}15%{opacity:1}45%{transform:translate(-70px,-26px)}75%{opacity:1;transform:translate(-145px,5px)}100%{opacity:0;transform:translate(-190px,-35px)}}
@keyframes ks-play-juggle{0%,100%{opacity:.15;transform:translateY(0) rotate(0)}50%{opacity:1;transform:translateY(-40px) rotate(130deg)}}
@keyframes ks-play-bubble{0%{opacity:0;transform:scale(.35) translateY(8px)}15%{opacity:.85}80%{opacity:.65}100%{opacity:0;transform:translate(17px,-85px) scale(1.25)}}
@media(prefers-reduced-motion:reduce){.ks-cinematic{display:none!important}#kitsune-companion .ks-play-prop{display:none!important}}
`;document.head.append(style);}
function init(){const anchor=document.getElementById('globalAddBtn');if(!anchor||document.getElementById('kitsune-companion'))return;installCinematicStyles();let p=prefs(), prev=snapshot(),stage=Math.max(p.unlocked,stageFor(prev.missions)),timer,clickTimer,mode='idle';const root=el('div','ks-root');root.id='kitsune-companion';const mascot=el('button','ks-mascot');mascot.type='button';mascot.setAttribute('aria-label','Talk to companion; hold for settings');let press=null,holdTimer,lastTap=0;const POSITION_KEY='standout_kitsune_position_v1';const storedPosition=read(POSITION_KEY,null);let customPosition=storedPosition&&Number.isFinite(storedPosition.x)&&Number.isFinite(storedPosition.y)?{x:Math.max(0,Math.min(1,storedPosition.x)),y:Math.max(0,Math.min(1,storedPosition.y))}:null;function savePosition(){try{if(customPosition)localStorage.setItem(POSITION_KEY,JSON.stringify(customPosition));else localStorage.removeItem(POSITION_KEY);}catch{}}function cancelPress(){clearTimeout(holdTimer);press=null;delete root.dataset.dragging;}let tapBag=[],lastPlay='';function nextTapPlay(){if(!tapBag.length){tapBag=shuffledPlays();if(tapBag[0]===lastPlay&&tapBag.length>1)[tapBag[0],tapBag[1]]=[tapBag[1],tapBag[0]];}return lastPlay=tapBag.shift();}function tap(){if(entering||entryScene)return;unlockAudio();const now=Date.now();if(clickTimer&&now-lastTap<320){clearTimeout(clickTimer);clickTimer=null;react('spin',2200,true);return;}lastTap=now;clearTimeout(clickTimer);clickTimer=setTimeout(()=>{clickTimer=null;const m=p.motion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?nextTapPlay():'curious';react(m,TAP_PLAYS.indexOf(m)<7?4000:2200,true);},280);}mascot.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;cancelPress();press={id:e.pointerId,x:e.clientX,y:e.clientY,held:false,dragging:false,left:parseFloat(root.style.left)||0,top:parseFloat(root.style.top)||0};try{mascot.setPointerCapture(e.pointerId);}catch{}unlockAudio();holdTimer=setTimeout(()=>{if(!press||press.dragging)return;press.held=true;clearTimeout(clickTimer);clickTimer=null;open();},600);});mascot.style.touchAction='none';mascot.addEventListener('pointermove',e=>{if(!press||e.pointerId!==press.id||press.held)return;const dx=e.clientX-press.x,dy=e.clientY-press.y;if(!press.dragging&&Math.hypot(dx,dy)>10){press.dragging=true;clearTimeout(holdTimer);clearTimeout(clickTimer);clickTimer=null;lastTap=0;root.dataset.dragging='true';hideBubble();}if(!press.dragging)return;const {maxX,maxY}=positionBounds();customPosition={x:Math.max(0,Math.min(1,(press.left+dx-8)/Math.max(1,maxX-8))),y:Math.max(0,Math.min(1,(press.top+dy-8)/Math.max(1,maxY-8)))};position();});mascot.addEventListener('pointerup',e=>{if(!press||press.id!==e.pointerId)return;const {held,dragging}=press;if(dragging)savePosition();cancelPress();if(!held&&!dragging)tap();});function endCancelledPress(){if(press?.dragging)savePosition();cancelPress();}mascot.addEventListener('pointercancel',endCancelledPress);mascot.addEventListener('lostpointercapture',endCancelledPress);mascot.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)tap();});mascot.addEventListener('contextmenu',e=>{e.preventDefault();cancelPress();clearTimeout(clickTimer);clickTimer=null;open();});mascot.addEventListener('keydown',e=>{if(e.key==='F2'||e.key==='ContextMenu'){e.preventDefault();open();}});const hidden=button('ks-hidden','Companion',open);const bubble=el('div','ks-bubble');bubble.hidden=true;bubble.setAttribute('role','status');bubble.setAttribute('aria-live','polite');// Hide before inserting into the DOM, including before entering the browser top layer.
let entering=p.visible&&p.reactions;
let entryScene=null;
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
    root.style.removeProperty('transition');
}
function finishEntryMotion(){
    if(!entryScene)return;
    const scene=entryScene;entryScene=null;clearTimeout(scene.departure);
    for(const a of scene.animations)a.cancel();
    try{scene.overlay.hidePopover?.();}catch{}
    scene.overlay.remove();mascot.style.removeProperty('visibility');
}
function cinematicEntrance(){
    if(!equippedCosmetic('portal')||!p.motion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||typeof Element.prototype.animate!=='function'||blocked()||cardPreviewOpen()||document.querySelector('dialog[open]'))return false;
    position();const target=mascot.querySelector('.ks-fox');if(!target)return false;
    const rect=target.getBoundingClientRect();if(!rect.width||!rect.height)return false;
    const overlay=el('div','ks-cinematic');overlay.setAttribute('aria-hidden','true');overlay.dataset.costume=root.dataset.costume||costume();overlay.dataset.state='idle';overlay.dataset.motion='true';
    const accent=getComputedStyle(root).getPropertyValue('--ks-accent').trim()||'#86c9a8';overlay.style.setProperty('--ks-accent',accent);
    const shade=el('div','ks-cinematic-shade'),gateArt=el('div','ks-cinematic-gate'),traveller=el('div','ks-cinematic-traveller');
    const copy=fox(stage);const portal=copy.querySelector('.tr-live-portal');
    if(!portal)return false; // No default gate: only an owned, equipped portal may appear.
    portal.classList.remove('tr-live-portal');for(const k of ['x','y','width','height'])portal.removeAttribute(k);gateArt.append(portal);
    const tails=target.querySelectorAll('.ks-tail');copy.querySelectorAll('.ks-tail').forEach((tail,i)=>{if(tails[i]?.dataset.spiritDormant)tail.dataset.spiritDormant=tails[i].dataset.spiritDormant;});
    traveller.append(copy);overlay.append(shade,gateArt);const particles=[];for(let i=0;i<22;i++){const dot=el('i','ks-cinematic-particle');overlay.append(dot);particles.push(dot);}overlay.append(traveller);
    document.body.append(overlay);if(typeof overlay.showPopover==='function'){overlay.setAttribute('popover','manual');try{overlay.showPopover();}catch{overlay.removeAttribute('popover');}}
    mascot.style.visibility='hidden';const scene={overlay,animations:[],departure:null};entryScene=scene;
    const anim=(n,frames,opts)=>{const a=n.animate(frames,{fill:'both',...opts});scene.animations.push(a);return a;};
    const span=Math.min(innerWidth,innerHeight),w=Math.min(235,span*.49),h=w*230/260,centerX=(innerWidth-w)/2,centerY=(innerHeight-h)/2;
    traveller.style.width=w+'px';const at=(x,y,scale=1)=>`translate(${x}px,${y}px) scale(${scale})`;
    anim(shade,[{opacity:0},{opacity:1,offset:.23},{opacity:1,offset:.55},{opacity:0}],{duration:2400,easing:'ease-in-out'});
    anim(gateArt,[{opacity:0,transform:'translate(-50%,-50%) scale(.12) rotate(-20deg)'},{opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(0deg)',offset:.30},{opacity:1,transform:'translate(-50%,-50%) scale(1.06) rotate(8deg)',offset:.55},{opacity:0,transform:'translate(-50%,-50%) scale(.18) rotate(32deg)'}],{duration:2200,easing:'ease-in-out'});
    anim(traveller,[{opacity:0,transform:at(centerX+w*.37,centerY+h*.45,.26)},{opacity:1,transform:at(centerX+w*.11,centerY+h*.08,.78),offset:.6},{opacity:1,transform:at(centerX,centerY)}],{duration:850,delay:420,easing:'cubic-bezier(.18,.75,.2,1)'});
    particles.forEach((dot,i)=>{const a=i*Math.PI*2/particles.length,dist=span*(.28+(i%4)*.065);anim(dot,[{opacity:0,transform:'translate(0,0)'},{opacity:.6,offset:.28},{opacity:0,transform:`translate(${Math.cos(a)*dist}px,${Math.sin(a)*dist}px)`}],{duration:1700,delay:180+(i%5)*65,easing:'ease-out'});});
    scene.departure=setTimeout(()=>{if(entryScene!==scene)return;position();const r=target.getBoundingClientRect();const finalScale=r.width/w;
      anim(traveller,[{opacity:1,transform:at(centerX,centerY)},{opacity:1,transform:at(centerX+(r.left-centerX)*.33,centerY+(r.top-centerY)*.18,.77),offset:.35},{opacity:1,transform:at(r.left,r.top,finalScale)}],{duration:1100,easing:'cubic-bezier(.4,0,.2,1)'});
    },1300);
    return true;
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
Object.assign(lines,{ball:['A little game of bounce!'],fireflies:['Look, little lanterns in the air.'],petals:['A little blossom drift.'], 'paper-crane':['A tiny paper traveller.'], 'star-juggle':['Three little stars, up they go!'], 'bubble-play':['A tiny cloud of bubbles.']});
const rare=['butterfly','sneeze','yawn','ear','groom','leaf','trick','wave','chase','stretch','dream','orb'];
function costume(){const value=validCostume(p.companion,p.costumes[p.companion]);return value==='auto'?(new Date().getMonth()===11?'winter':'none'):value;}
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
function silence(){stopFeatureTone('kitsune');for(const v of voices){try{v.stop();}catch{}}voices=[];}
function chime(m){if(!p.sound||p.volume<=0||blocked())return;silence();const mode=featureSoundMode('kitsune');if(mode==='none')return;if(mode==='custom'){void playFeatureTone('kitsune',{volume:p.volume});return;}if(!audio||audio.state!=='running')return;const notes=m==='evolution'?[523,659,784,1047]:m==='sneeze'?[360,210]:m==='curious'?[660,880]:m==='card'?[1047,1319,1568]:m==='spin'||m==='chase'?[440,660,440]:m==='goal'?[523,659,784]:m==='yawn'?[440,330]:m==='legend'?[392,523,784,1047]:[523,784];notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.09;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p.volume*.09,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);g.connect(audio.destination);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+.2);});}
function gate(){if(entryScene&&(cardPreviewOpen()||document.querySelector('dialog[open]'))&&!blocked()){clearTimeout(timer);timer=null;active=null;apply(base());}if(!p.visible||(!p.reactions&&!pending?.manual&&!active?.manual)){comebackDays=0;releaseEntry();pending=null;active=null;clearTimeout(timer);timer=null;hideBubble();silence();apply(base());}if(blocked()){clearSince=0;root.dataset.paused='true';hideBubble();silence();if(active){if(!active.startup)enqueue(active);active=null;clearTimeout(timer);timer=null;apply(base());}return;}if(!clearSince)clearSince=Date.now();if(Date.now()-clearSince<300)return;root.dataset.paused='false';
    // Opening is a dedicated event, never displaced by a reward or theme update.
    if(entering&&!active){
        if(document.readyState!=='complete'||cardPreviewOpen()||document.querySelector('dialog[open]'))return;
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
const dialog=el('dialog','ks-dialog');dialog.id='kitsune-dialog';dialog.setAttribute('aria-label','StandOut companion');document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});function base(){return prev.focus?'focus':momentum.getState().restMode||momentum.getState().energy===0||new Date().getHours()>=22||new Date().getHours()<6?'rest':'idle';}function apply(m){if(m!=='portal')finishEntryMotion();mode=m;for(const n of [root,dialog]){n.dataset.state=m;n.dataset.motion=String(p.motion);}}function play(item){if(!p.visible||(!p.reactions&&!item.manual))return;
    if(item.m==='portal'&&!equippedCosmetic('portal'))item={...item,m:base()};
    active=item;clearTimeout(timer);apply(base());void root.offsetWidth;
    const say=()=>{if(item.startup&&greetingAt===null)greetingAt=Date.now();speak(item.m,item.manual||!rare.includes(item.m),item.comeback?comebackMessage(item.comeback):item.text||null,Boolean(item.comeback),Boolean(item.startup||(item.manual&&Math.random()<.55)),Boolean(item.startup));chime(item.m);};
    if(item.m==='portal'&&cinematicEntrance()){
        // No local portal or duplicate fox during the flight. The real mascot stays at its saved coordinates.
        apply('portal');hideBubble();timer=setTimeout(()=>{timer=null;active=null;apply(base());releaseEntry();say();gate();},2420);return;
    }
    apply(item.m);releaseEntry();say();timer=setTimeout(()=>{timer=null;active=null;apply(base());gate();},item.ms);
}
function react(m,ms=1800,manual=false){if((!p.reactions&&!manual)||!p.visible)return;const item={m,ms,manual};if(manual&&!entering&&!blocked()){pending=null;active=null;clearTimeout(timer);timer=null;play(item);return;}enqueue(item);gate();}

function render(){
    if(active){enqueue(active);active=null;}
    clearTimeout(timer);timer=null;
    const meta=companionMeta(p.companion), forms=meta.forms;
    mascot.replaceChildren(renderCompanion(stage,p.companion,costume()));
    mascot.hidden=!p.visible;
    hidden.hidden=p.visible;
    if(!p.visible||!p.bubbles)hideBubble();
    mascot.title=`${p.name||meta.defaultName} · ${forms[stage][1]}`;
    apply(base());
    root.dataset.costume=costume();
    root.dataset.companion=p.companion;
    dialog.dataset.costume=costume();
    dialog.dataset.companion=p.companion;
    paintSpirit();
    position();
}
function save(){
    try{localStorage.setItem(KEY,JSON.stringify(p));}
    catch{status.textContent='Preferences could not be saved on this device.';}
    render();
}
const status=el('p','ks-status');let profileTab='spirit';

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

function open(view='spirit'){
    if(document.getElementById('welcomeIntro'))return;
    hideBubble();
    dialog.replaceChildren();
    const meta=companionMeta(p.companion), forms=meta.forms;
    const panel=el('div','ks-panel');
    const close=button('ks-close','×',()=>dialog.close());
    close.setAttribute('aria-label','Close companion');
    const name=el('h2','ks-name',p.name||meta.defaultName);
    const sub=el('p','ks-sub',`${forms[stage][1]} · ${p.companion==='kitsune'?`${stage+1}/9 tails`:`${companionHeadCount(p.companion,stage)} ${companionHeadCount(p.companion,stage)===1?'head':'heads'} · Form ${stage+1}/9`}`);
    const progress=el('p','ks-progress',stage===8?'Final evolution unlocked':`${prev.missions.toLocaleString()} / ${forms[stage+1][0].toLocaleString()} · ${forms[stage+1][1]}`);
    const bar=el('progress','ks-bar');
    bar.max=stage===8?1:forms[stage+1][0];
    bar.value=stage===8?1:Math.min(prev.missions,bar.max);
    const label=el('label','ks-setting','Name');
    const input=el('input','ks-input');
    input.maxLength=28;
    input.value=p.name;
    label.append(input);
    input.addEventListener('change',()=>{
        p.name=input.value.trim()||defaultCompanionName(p.companion);
        name.textContent=p.name;
        save();
    });
    panel.append(close,renderCompanion(stage,p.companion,costume()),name,sub,progress,bar);
    const spiritPane=el('div','ks-spirit-pane'),customizePane=el('div','ks-customize-pane');
    spiritPane.id='ks-spirit-pane';
    customizePane.id='ks-customize-pane';
    const nav=el('div','ks-profile-nav');
    const customizeButton=button('ks-profile-nav-button','Customization',()=>selectView('customize'));
    customizeButton.setAttribute('aria-controls',customizePane.id);
    const backButton=button('ks-profile-nav-button ks-profile-back','‹ Back to Spirit',()=>selectView('spirit'));
    backButton.setAttribute('aria-controls',spiritPane.id);
    nav.append(customizeButton,backButton);
    function selectView(tab){profileTab=tab;dialog.dataset.ksTab=tab;spiritPane.hidden=tab!=='spirit';customizePane.hidden=tab!=='customize';customizeButton.hidden=tab!=='spirit';backButton.hidden=tab!=='customize';dialog.scrollTop=0;}
    panel.append(spiritPane,nav,customizePane);
    buildSpiritPane(spiritPane);
    selectView(view==='customize'?'customize':'spirit');
    const companionLabel=el('label','ks-setting','Companion');
    const companionSelect=el('select','ks-input');
    [['kitsune','Kitsune'],['sheshnag','Sheshnag · Earth Bearer'],['gidorrah','Gidorrah · King of Monsters']].forEach(([value,text])=>{const opt=el('option','',text);opt.value=value;companionSelect.append(opt);});
    companionSelect.value=p.companion;
    companionSelect.onchange=()=>{
        const previousDefault=defaultCompanionName(p.companion);
        const preserveCustomName=(p.name||'').trim() && (p.name||'').trim()!==previousDefault;
        p.companion=companionKey(companionSelect.value);
        if(!preserveCustomName)p.name=defaultCompanionName(p.companion);
        save();
        open('customize');
    };
    companionLabel.append(companionSelect);
    customizePane.append(companionLabel,label);
    for(const [key,text] of [['visible','Show companion'],['motion','Animations'],['reactions','Event reactions'],['bubbles','Speech bubbles'],['spontaneous','Spontaneous animations'],['sound','Sound effects']]){
        const l=el('label','ks-setting',text),c=el('input');c.type='checkbox';c.checked=p[key];c.addEventListener('change',()=>{p[key]=c.checked;save();});l.append(c);customizePane.append(l);
    }
    const costumeLabel=el('label','ks-setting','Costume');
    const select=el('select','ks-input');
    for(const [v,t] of COMPANION_COSTUMES[p.companion]){const opt=el('option','',t);opt.value=v;select.append(opt);}
    select.value=p.costumes[p.companion];
    select.onchange=()=>{p.costumes[p.companion]=validCostume(p.companion,select.value);p.costume=p.costumes.kitsune;save();const preview=panel.querySelector('.ks-fox');if(preview)preview.replaceWith(renderCompanion(stage,p.companion,costume()));paintSpirit();};
    costumeLabel.append(select);
    customizePane.append(costumeLabel);
    
    const collections=el('div','ks-collection-actions');
    const refreshPreview=()=>{
        mascot.replaceChildren(renderCompanion(stage,p.companion,costume()));
        const preview=panel.querySelector('.ks-fox');
        if(preview)preview.replaceWith(renderCompanion(stage,p.companion,costume()));
        paintSpirit();
    };
    if(p.companion==='kitsune')collections.append(button('ks-input ks-accessory-entry','Accessories',()=>openTreasures('accessory',refreshPreview)));collections.append(button('ks-input ks-accessory-entry','Portals',()=>openTreasures('portal',refreshPreview)));
    customizePane.prepend(collections);
    const resetPosition=button('ks-spirit-buy','Reset companion position',()=>{customPosition=null;savePosition();position();});
    customizePane.append(resetPosition);
    const vl=el('label','ks-setting','Sound volume'),range=el('input');
    range.type='range';range.min=0;range.max=1;range.step=.05;range.value=p.volume;range.onchange=()=>{p.volume=Number(range.value);save();};
    vl.append(range);
    customizePane.append(vl);
    const list=el('details','ks-roadmap');
    list.append(el('summary','','Evolution roadmap'));
    forms.forEach((f,i)=>list.append(el('p','',`${i+1} · ${f[1]} — ${f[0].toLocaleString()} missions${p.companion==='kitsune'?'':` · ${companionHeadCount(p.companion,i)} ${companionHeadCount(p.companion,i)===1?'head':'heads'}`}${i<=stage?' ✓':''}`)));
    customizePane.append(list,status);
    dialog.append(panel);
    paintSpirit();
    apply(mode);
    if(!dialog.open)dialog.showModal();
    position();
    gate();
}
function tick(){
if(document.hidden)return;if(Date.now()-lastSeenWritten>=30000)recordPresence(false);position();const next=snapshot();const newStage=Math.max(stage,p.unlocked,stageFor(next.missions));let r=reactionFor(prev,next);if(r==='evolution'&&newStage===stage)r='celebrate';prev=next;if(newStage!==stage){stage=newStage;p.unlocked=stage;try{localStorage.setItem(KEY,JSON.stringify(p));}catch{}render();if(dialog.open)open(profileTab);}if(r&&!(entering&&r==='portal'))react(r,r==='evolution'?4500:1800);else if(!timer||mode==='idle'||mode==='rest'||mode==='focus')apply(base());gate();if(Date.now()>=nextIdle){nextIdle=Date.now()+90000+Math.random()*60000;if(p.reactions&&base()==='idle'&&!blocked()&&!active&&!pending&&!comebackDays&&bubble.hidden){if(p.spontaneous&&Math.random()<.45)react(rare[Math.floor(Math.random()*rare.length)],2200);else speak('idle',false,null,false,Math.random()<.85);}}}p.unlocked=stage;try{localStorage.setItem(KEY,JSON.stringify(p));}catch{}render();position();gate();setInterval(()=>{syncLayer();gate();},100);new MutationObserver(()=>{position();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});document.addEventListener('visibilitychange',gate);dialog.addEventListener('close',()=>{position();gate();});window.addEventListener('resize',()=>{position();if(entryScene){clearTimeout(timer);timer=null;const wasStartup=active?.startup;active=null;apply(base());releaseEntry();if(wasStartup&&greetingAt===null){greetingAt=Date.now();speak('portal',true,null,false,true,true);}gate();}});window.addEventListener('scroll',position,{passive:true});if(typeof ResizeObserver!=='undefined')new ResizeObserver(position).observe(anchor);new MutationObserver(position).observe(anchor,{attributes:true,attributeFilter:['style','class','hidden']});setInterval(tick,1200);document.addEventListener('visibilitychange',()=>{if(!document.hidden){recordPresence(true);tick();gate();}});window.addEventListener('pageshow',e=>{if(e.persisted&&!document.hidden){recordPresence(true);tick();gate();}});window.addEventListener('standout:focus-change',tick);window.addEventListener('standout:focus-finished',tick);}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();}
