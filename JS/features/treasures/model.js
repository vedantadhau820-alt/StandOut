/* STANDOUT SUPER POWERS */
/* NIYATI INTEGRATION */
import {treasureCost as niyatiTreasureCost} from "../niyati/model.js";
import {superTreasureCost} from "../cards/super-powers.js";
const treasureCost = (kind,base) => superTreasureCost(kind,base,niyatiTreasureCost(kind,base));
import {points} from '../economy/points.js';
import {historyRows} from '../legacy/model.js';
export const KEY='standout_treasures_v1';
export const ACCESSORIES=[['scarf','Wanderer’s Scarf',15,'neck'],['headphones','Tiny Headphones',20,'head'],['butterfly','Butterfly Companion',25,'companion'],['samurai','Samurai Hat',30,'head'],['pendant','Lunar Pendant',35,'neck'],['crown','Emerald Crown',50,'head'],['aura','Cosmic Aura',75,'aura'],['wings','Celestial Wings',100,'back'],['halo','Infinity Halo',150,'aura'],["moon-crown", "Crown of the Crescent", 70, "head"],["starlight", "Astral Circlet", 90, "head"],["fox-mask", "Moonlit Fox Mask", 45, "face"],["monocle", "Scholar’s Monocle", 25, "face"],["void-cloak", "Cloak of the Void", 85, "back"],["petal-cape", "Sakura Mantle", 45, "back"],["sun-medal", "Solar Medallion", 50, "neck"],["rune-collar", "Runic Collar", 60, "neck"],["aurora", "Aurora Veil", 85, "aura"],["orbit", "Saturn’s Orbit", 95, "aura"],["mini-moon", "Pocket Moon", 55, "companion"],["lantern", "Spirit Lantern", 40, "companion"],["little-star", "Wandering Star", 45, "companion"],["tail-stars", "Stardust Tails", 60, "tail"],["tail-petals", "Sakura Tails", 40, "tail"],["tail-rings", "Celestial Tail Rings", 80, "tail"],["glasses", "Stargazer Glasses", 30, "face"],["top-hat", "Midnight Magician", 55, "head"]];
export const RETIRED_SCROLLS=[["patience", "The Citadel of Choice"], ["curiosity", "The Art of the Question"], ["balance", "The Architecture of Attention"], ["draft", "The Invisible Workshop"], ["courage", "The Compass of Character"], ["perspective", "The Cave of Shadows"], ["stars", "The Light of Ancient Worlds"], ["time", "The Arrow of Time"], ["rest", "The Art of Incubation"], ["imagine", "The Library of Possible Worlds"], ["learning", "The Three Arts of Learning"], ["fox", "The Map and the Territory"], ["fluff", "The Hidden Mathematics of Chance"], ["legend", "The Tree of Life"], ["portal", "The Power of Abstraction"], ["infinity", "The Hotel of Infinity"], ["paradox", "The Ship of Identity"], ["proof", "The Language of Proof"], ["memory", "The Illusion of Knowing"], ["systems", "The Dominoes of a System"], ["scale", "The Geometry of Scale"], ["language", "The Precision of Language"], ["story", "The Shape of a Story"], ["uncertainty", "The Temple of Doubt"]];
export const PORTALS=[["rift", "Emerald Rift", 30, "Emerald runes and unfolding energy"], ["void", "The Void", 60, "A contracting dark vortex"], ["golden", "Golden Gate", 45, "Radiant rays and expanding light"], ["time", "Time Rift", 50, "Counter-rotating clockwork rings"], ["eclipse", "Crimson Eclipse", 65, "Crossing eclipse arcs"], ["singularity", "Singularity", 90, "Collapsing orbital space"], ["sakura", "Sakura Passage", 40, "A drifting petal passage"], ["nine-gate", "Gate of Nine Stars", 0, "Included with Lore IV"]];
export const FRAMES=[["celestial", "Celestial Dominion", 50, "Orbiting celestial stars"], ["void", "Void Sovereign", 65, "Interwoven orbital arcs"], ["asgard", "Realmkeeper", 45, "Engraved geometric frame"], ["lotus", "Lotus Ascendant", 35, "Petal-shaped ornament"], ["phoenix", "Phoenix Eternal", 70, "Radiant wings"], ["rune", "Rune of Eternity", 55, "Runic sigils"], ["archive", "Keeper of the First Light", 0, "Included with Lore VIII"], ["astral", "Astral Imperium", 85, "Eight pointed star jewels"], ["obsidian", "Obsidian Throne", 80, "Faceted obsidian crest"], ["seraph", "Seraph of the Dawn", 95, "Layered radiant wings"], ["dragon", "Dragon’s Oath", 100, "Twin serpentine ornaments"], ["shogun", "Shogun of the Eclipse", 75, "Architectural crest"], ["chrono", "Chronos Regalia", 90, "Clockwork engravings"], ["infinity-frame", "Infinite Sovereign", 120, "Interlocking infinity arcs"], ["sakura-frame", "Sakura Dynasty", 60, "Cherry blossom engravings"], ["crown-frame", "Crown of Creation", 110, "Royal crest and diamonds"], ["nebula", "Nebula Ascension", 95, "Celestial orbit trails"]];
export const RETIRED_FRAMES=[["moon","Lunar Monarch"]];
export const BANNERS=[["first-light", "First Light", 35, "Sunrise over the horizon"], ["event-horizon", "Event Horizon", 75, "A luminous black hole"], ["jade-sanctum", "Jade Sanctum", 55, "Emerald mountains and shrine"], ["sakura-dawn", "Sakura Dawn", 45, "Petals over a misty valley"], ["cursed-era", "The Cursed Era", 65, "Fractured moon and dark mist"], ["golden-realm", "The Golden Realm", 65, "A distant golden citadel"], ["ocean-depth", "Abyssal Kingdom", 50, "Deep ocean and light rays"], ["starfall", "Kingdom of Stars", 80, "A sky of falling stars"], ["midnight", "Midnight Cinema", 45, "City lights and film grain"], ["nine-realms", "The Nine Realms", 100, "Nine celestial lights"]];
export const LORE=[["lore-01", "I · Before the First Star", 15, "Origins", "Before there was a sky, there was a lantern with no flame. A traveller arrived carrying a notebook of unfinished plans. When the traveller returned to record the first completed deed, a white spark appeared above the lantern. The lantern keeper learned that memory could become light. A single spark was not a verdict on the traveller; it was simply a record that something had happened. The keeper named the growing sky StandOut.", "The First Archivist · Fragment I", "", "The lantern was built to remember, not to judge."]];
export const SCROLLS=LORE;
export const TITLES = [

    ['peshwa',
     'Peshwa',
     '500 completed missions',
     s => s.missions >= 500],

    ['ekarat',
     'Ekarat',
     '2,000 completed missions',
     s => s.missions >= 2000],

    ['swarat',
     'Swarat',
     '1,000 completed missions',
     s => s.missions >= 1000],

    ['durgpal',
     'Durgpal',
     '100 focus sessions',
     s => s.focus >= 100],

    ['rathi',
     'Rathi',
     '100 completed missions',
     s => s.missions >= 100],

    ['maharathi',
     'MahaRathi',
     '1,500 completed missions',
     s => s.missions >= 1500],

    ['god-of-stories',
     'The GOD of Stories',
     '100 IP',
     100],

    ['honoured-one',
     'The Honoured One',
     'Kitsune final form',
     s => s.stage >= 8],

    ['vendar',
     'Vendar',
     '50 achieved goals',
     s => s.goals >= 50],

    ['bhupati',
     'Bhupati',
     '150 IP',
     150]

];
export function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}}
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
export function state(){const p=obj(read(KEY,{}));return {owned:obj(p.owned),equipped:obj(p.equipped),shape:typeof p.shape==='string'?p.shape:'',shapeChanges:Array.isArray(p.shapeChanges)?p.shapeChanges:[]};}
export function save(p){if(window.reloadAfterAlert)throw Error('Restore in progress.');localStorage.setItem(KEY,JSON.stringify(p));}
export const balance=()=>points.getBalance();
const stamp=()=>new Date().toISOString();
export function transact(cost,mutate){if(window.reloadAfterAlert)return 'Restore in progress.';if(!Number.isInteger(cost)||cost<0)return 'Invalid cost.';if(balance()<cost)return 'Not enough Improvement Points.';const before=localStorage.getItem(KEY),p=state();try{if(!mutate(p))return 'Already owned or selected.';save(p);try{if(!points.spend(cost))throw Error('Not enough Improvement Points.');}catch(e){if(before===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,before);throw e;}window.dispatchEvent(new Event('standout:treasures'));return '';}catch(e){return e.message||'Could not save purchase.';}}
export function own(kind,id,cost){const item=({accessory:ACCESSORIES,scroll:SCROLLS,title:TITLES,portal:PORTALS,frame:FRAMES,banner:BANNERS}[kind]||[]).find(x=>x[0]===id);const price=kind==='title'?item?.[3]:item?.[2];if(!Number.isInteger(price)||cost!==price||((kind==='portal'||kind==='frame')&&price===0))return 'Invalid purchase.';return transact(treasureCost(kind,cost),p=>{const key=kind+':'+id;if(p.owned[key])return false;p.owned[key]=stamp();if(kind==='scroll'&&id==='lore-04')p.owned['portal:nine-gate']??=p.owned[key];if(kind==='scroll'&&id==='lore-08')p.owned['frame:archive']??=p.owned[key];return true;});}
export function equip(slot,id){if(!ACCESSORIES.some(x=>x[3]===slot&&(!id||x[0]===id)))return 'Invalid accessory slot.';return transact(0,p=>{if(id&&!p.owned['accessory:'+id])return false;if((p.equipped[slot]||'')===id)return false;p.equipped[slot]=id;return true;});}
export function titleProgress(){const rows=historyRows(read('missionHistory',{}));const dates=rows.map(r=>Date.parse(r.key)).filter(Number.isFinite);const skills=[...document.querySelectorAll('#skill-list .skill')].filter(n=>Number(n.dataset.xp)>=100).length;const goals=read('goalsData',[]),focus=read('standout_focus_v1',{});return {missions:Math.max(Number(read('completedMissionCount',0))||0,rows.reduce((a,r)=>a+r.completed,0)),skills,focus:Array.isArray(focus?.history)?focus.history.length:0,stage:Number(read('standout_kitsune_v1',{})?.unlocked)||0,age:dates.length?Math.floor((Date.now()-Math.min(...dates))/86400000):0,cards:Object.values(obj(read('ownedCards',{}))).filter(Boolean).length,goals:Array.isArray(goals)?goals.filter(g=>g?.achieved).length:0};}
export function unlockTitles(){const p=state(),s=titleProgress();let changed=false;for(const [id,, ,rule] of TITLES)if(typeof rule==='function'&&rule(s)&&!p.owned['title:'+id]){p.owned['title:'+id]=stamp();changed=true;}if(changed){try{save(p);}catch{ return state();}}return p;}
export function availableTitles(){const p=unlockTitles();return TITLES.filter(([id])=>p.owned['title:'+id]).map(t=>t[1]);}

const TITLE_RENAMES={};
export function migrateProfileTitle(profile){
 if(!profile||typeof profile.title!=='string')return profile;
 const owned=state().owned;
 for(const [id,aliases] of Object.entries(TITLE_RENAMES)){const name=TITLES.find(t=>t[0]===id)?.[1];if(name&&profile.title!==name&&aliases.includes(profile.title)&&owned['title:'+id])return {...profile,title:name};}
 return profile;
}

export function equipCosmetic(kind,id){const items=kind==='portal'?PORTALS:kind==='frame'?FRAMES:kind==='banner'?BANNERS:null;if(!items||id&&!items.some(x=>x[0]===id))return 'Invalid cosmetic.';return transact(0,p=>{if(id&&!p.owned[kind+':'+id])return false;if((p.equipped[kind]||'')===id)return false;p.equipped[kind]=id;return true;});}
export function equippedCosmetic(kind){const p=state();const id=p.equipped[kind];const items=kind==='portal'?PORTALS:kind==='frame'?FRAMES:kind==='banner'?BANNERS:[];return id&&p.owned[kind+':'+id]&&items.some(x=>x[0]===id)?id:'';}
