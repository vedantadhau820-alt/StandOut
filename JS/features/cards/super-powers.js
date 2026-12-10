// StandOut: reusable Super Card powers. All dates use IST calendar days.
export const SUPER_POWERS = Object.freeze({
  'spirit-blessing': Object.freeze({type:'spirit-blessing',label:'Spirit Blessing',description:'30% off Kitsune accessories and portals every Saturday',day:6,rate:.30,kinds:['accessory','portal']}),
  'celestial-favor': Object.freeze({type:'celestial-favor',label:'Celestial Favor',description:'30% off constellation shapes every Monday',day:1,rate:.30,kinds:['shape']}),
  'royal-privilege': Object.freeze({type:'royal-privilege',label:'Royal Privilege',description:'15% off profile frames, banners and purchasable titles every Friday',day:5,rate:.15,kinds:['frame','banner','title']}),
  'eternal-companion': Object.freeze({type:'eternal-companion',label:'Eternal Companion',description:'Exclusive Eternal Companion costume while active'})
});
export function superDefinition(card) {
  if(card?.specialCard!==true || !Object.hasOwn(SUPER_POWERS,card.specialPower))return null;
  return SUPER_POWERS[card.specialPower];
}
function today(){const override=window.__standoutSpecialCardTestDate;if(typeof override==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(override)){const d=new Date(override+'T00:00:00Z');if(Number.isFinite(+d)&&d.toISOString().slice(0,10)===override)return override;}
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const part=k=>p.find(x=>x.type===k)?.value;return `${part('year')}-${part('month')}-${part('day')}`;}
function ownedCards(){try{const stored=localStorage.getItem('ownedCards');return stored===null?(window.ownedCards||{}):JSON.parse(stored)||{};}catch{return {};}}
export function hasSuperPower(type,date=today()) {
  if(!Object.hasOwn(SUPER_POWERS,type))return false;
  return Object.entries(ownedCards()).some(([id,data])=>{
    const a=data?.specialActivation;
    return Boolean(data?.mintedAt&&a?.powerType===type&&a.activatedAt&&a.expiresAt&&date>=a.activatedAt&&date<a.expiresAt);
  });
}
export function superTreasureRate(kind,date=today()) {
  const day=new Date(date+'T00:00:00Z').getUTCDay();
  return Math.max(0,...Object.values(SUPER_POWERS).filter(p=>p.day===day&&p.kinds?.includes(kind)&&hasSuperPower(p.type,date)).map(p=>p.rate));
}
export function superTreasureCost(kind,base,other=base){return Math.min(other,Math.round(base*(1-superTreasureRate(kind))));}
