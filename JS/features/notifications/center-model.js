/** Notification-only scheduling, preferences and read-only summaries. */
export const PREFS_KEY = 'standoutNotificationPreferencesV2';
export const SEEN_KEY = 'standoutNotificationEventsV2';
export const BACKUP_KEY = 'standoutLastBackupDownloadAt';
export const OPTIONS = [
 ['missions','Mission alerts','Deadline and overdue reminders'], ['goals','Goal alerts','Deadlines and achievements'],
 ['reminders','Timers & countdowns','Ending soon and completed'], ['briefing','Daily briefing','Your first opening each day'],
 ['challenge','Daily challenge','New daily challenge available'], ['resolution','Monthly resolution','New month planning'],
 ['seasons','Season updates','Season start, ending and rewards'], ['cards','Card drops','New catalogue releases and limited cards'],
 ['rewards','Achievements & badges','Unlocked achievements, badges and masteries'],
 ['reports','Reports & Wrapped','Monthly and annual recaps'], ['summary','Daily summary','Your recorded activity at your chosen time'],
 ['anniversary','Anniversary','StandOut journey anniversary'], ['backup','Backup reminder','Optional periodic backup reminder'],
 ['events','Announcements & updates','App updates and configured special events'], ['greetings','Smart greetings','Morning, afternoon and evening'],
 ['popups','Smart pop-ups','Temporary on-screen alerts'], ['sounds','Notification sound','Short optional sound for new alerts']
];
export function preferences(raw={}) {
 const result={}; for(const [key] of OPTIONS)result[key]=typeof raw?.[key]==='boolean'?raw[key]:!['summary','backup','sounds'].includes(key);
 result.summaryTime=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(raw?.summaryTime)?raw.summaryTime:'20:00';
 result.backupDays=[7,14,30].includes(Number(raw?.backupDays))?Number(raw.backupDays):7;
 return result;
}
export function preferenceGroup(title='') {
 const t=String(title).toLowerCase();
 if(/good morning|good afternoon|good evening/.test(t))return 'greetings';
 if(/daily briefing/.test(t))return 'briefing';
 if(/daily summary/.test(t))return 'summary';
 if(/daily challenge/.test(t))return 'challenge';
 if(/monthly resolution/.test(t))return 'resolution';
 if(/wrapped|monthly report/.test(t))return 'reports';
 if(/anniversary/.test(t))return 'anniversary';
 if(/backup/.test(t))return 'backup';
 if(/season|reward claimed|unclaimed rewards/.test(t))return 'seasons';
 if(/card drop|limited edition card|new card|marketplace|monthly drop/.test(t))return 'cards';
 if(/achievement|badge|mastery/.test(t))return 'rewards';
 if(/mission|hardcore/.test(t))return 'missions';
 if(/goal/.test(t))return 'goals';
 if(/countdown|timer/.test(t))return 'reminders';
 return 'events';
}
const dateFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
export function dayKey(value=new Date()) {if(value==null||value==='')return '';if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))return value;const date=new Date(value);if(!Number.isFinite(date.getTime()))return '';const p=Object.fromEntries(dateFormatter.formatToParts(date).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
const list=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const ms=v=>v==null||v===''?NaN:new Date(v).getTime();
const count=v=>Math.max(0,Number(v)||0);
const DAY=86400000;
export function briefing(data,now=new Date()) {
 const day=dayKey(now), history=record(data.history), goals=list(data.goals), missions=list(data.missions);
 const today=missions.filter(m=>!m.completed&&(!m.deadline||dayKey(m.deadline)===day));
 const upcoming=goals.filter(g=>!g.achieved&&ms(g.deadline)>=+now&&ms(g.deadline)<=+now+7*DAY).length;
 const active=data.season?.id&&ms(data.season.start)<=+now&&+now<=ms(data.season.end);
 const rewards=active&&data.seasonState?.seasonId===data.season.id?Object.values(record(data.seasonState.rewards)).filter(r=>r?.unlocked&&!r.claimed).length:0;
 let completed=0,missed=0,net=0;
 for(const [key,row] of Object.entries(history)){
  const events=list(row?.events);const dated=events.filter(e=>dayKey(e.timestamp)===day);
  if(events.length){completed+=dated.filter(e=>e.status==='completed').length;missed+=dated.filter(e=>e.status==='missed').length;net+=dated.reduce((s,e)=>s+(Number(e.pointsDelta)||0),0);}
  else if(key===day){completed+=count(row?.completed);missed+=count(row?.missed);net+=Number(row?.pointsDelta)||0;}
 }
 return {day,pending:today.length,upcoming,challenge:data.challenge?.date===day?(data.challenge.completed?'Completed':'Available'):'Not loaded',challengeText:data.challenge?.date===day?String(data.challenge.challenge||''):'',rewards,seasonDays:active?Math.ceil((ms(data.season.end)-+now)/DAY):null,balance:count(data.balance),completed,missed,net};
}
export function initialSnapshot(data) {
 const ids=arr=>list(arr).map(x=>String(x.id??x.title??'')).filter(Boolean);
 return {badges:ids(data.badges),masteries:ids(list(data.masteries).filter(x=>x.completed)),cards:ids(data.catalogue)};
}
// Each candidate has a stable key independent of inbox deletion. No past badge/card
// flood on first installation. Date-based announcements reflect current eligibility.
export function candidates(data,now=new Date(),prior=null,prefs=preferences()) {
 const b=briefing(data,now), day=b.day, month=day.slice(0,7), year=Number(day.slice(0,4));
 const events=[]; const add=(key,title,msg,toast=false)=>events.push({key,title,msg,toast});
 add(`brief:${day}`,'Daily Briefing',`${b.pending} pending missions today • ${b.upcoming} goals due within 7 days • Challenge: ${b.challenge} • ${b.rewards} unclaimed season rewards • ${b.balance} IP`);
 if(b.challenge==='Available')add(`challenge:${day}`,'Daily Challenge Available',b.challengeText||'Your daily challenge is ready.');
 const localMonth=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
 if(now.getDate()===1 || data.dropSeen===localMonth)add(`monthly-drop:${localMonth}`,'Monthly Drop','Your monthly StandOut drop is available.');
 if(now.getDate()<=5&&!data.resolutions?.[localMonth]?.text)add(`resolution:${localMonth}`,'Monthly Resolution','A new month is here. Set your resolution if you want to.');
 if(Object.keys(record(data.history)).some(k=>k<month&&/^\d{4}-\d{2}/.test(k))){const previous=new Date(Date.UTC(year,Number(month.slice(5))-2,1)).toISOString().slice(0,7);if(Object.keys(record(data.history)).some(k=>k.startsWith(previous)))add(`report:${previous}`,'Monthly Report Ready',`Your ${previous} activity report is ready to view.`);}
 if(day.slice(5,7)==='12')add(`wrapped-preview:${year}`,'StandOut Wrapped Ready',`Explore your ${year} year-in-review so far.`);
 if(Object.keys(record(data.history)).some(k=>k.startsWith(`${year-1}-`))||list(data.goals).some(g=>dayKey(g.achievedAt).startsWith(`${year-1}-`))||list(data.masteries).some(m=>dayKey(m.completedAt).startsWith(`${year-1}-`))||list(data.badges).some(b=>dayKey(b.earnedAt).startsWith(`${year-1}-`))||Object.values(record(data.owned)).some(c=>dayKey(c?.mintedAt).startsWith(`${year-1}-`)))add(`wrapped-final:${year-1}`,'StandOut Wrapped Ready',`Your ${year-1} year-in-review is available.`);
 const s=data.season;
 if(s?.id&&ms(s.start)<=+now&&+now<=ms(s.end)){
  add(`season:start:${s.id}`,'New Season',`${s.name} is active. Explore the season whenever you like.`);
  if(ms(s.end)-+now<=3*DAY)add(`season:end:${s.id}`,'Season Ending Soon',`${s.name} ends within three days.`);
  if(b.rewards)add(`season:unclaimed:${s.id}:${Object.keys(record(data.seasonState?.rewards)).filter(k=>data.seasonState.rewards[k]?.unlocked).sort().join(',')}`,'Unclaimed Rewards',`${b.rewards} season reward${b.rewards===1?' is':'s are'} available.`);
 }
 if(prior){
  const oldBadges=new Set(Array.isArray(prior.badges)?prior.badges:[]),oldMasteries=new Set(Array.isArray(prior.masteries)?prior.masteries:[]),oldCards=new Set(Array.isArray(prior.cards)?prior.cards:[]);
  for(const x of list(data.badges))if(!oldBadges.has(String(x.id??x.title)))add(`badge:${x.id??x.title}:${x.earnedAt||''}`,'Badge Unlocked',String(x.title||'A new badge'),true);
  for(const x of list(data.masteries))if(x.completed&&!oldMasteries.has(String(x.id??x.title)))add(`mastery:${x.id??x.title}:${x.completedAt||''}`,'Mastery Completed',String(x.title||x.name||'A mastery'),true);
  const fresh=list(data.catalogue).filter(c=>!oldCards.has(String(c.id??c.title))&&!c.custom&&!c.seasonReward&&(!c.limited||ms(c.expiresAt)>+now));
  if(fresh.length)add(`drop:${fresh.map(c=>c.id).sort().join(',')}`,'New Card Drop',`${fresh.length} new card${fresh.length===1?'':'s'}: ${fresh.slice(0,4).map(c=>c.title).join(', ')}${fresh.length>4?'…':''}`);
 }
 const limited=list(data.catalogue).filter(c=>c.limited&&!c.seasonReward&&!c.custom&&ms(c.expiresAt)>+now);
 const available=limited.filter(c=>!record(data.owned)[c.id]);
 if(available.length)add(`limited:${limited.map(c=>`${c.id}:${c.expiresAt}`).sort().join(',')}`,'Limited Edition Cards',`${available.length} limited edition cards are available. View Marketplace if interested.`);
 const dates=[...Object.keys(record(data.history)).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)),...list(data.goals).map(g=>dayKey(g.createdAt)),...list(data.badges).map(x=>dayKey(x.earnedAt)),...Object.values(record(data.owned)).map(x=>dayKey(x?.mintedAt))].filter(Boolean).sort();
 const first=dates[0];if(first&&first.slice(5)===day.slice(5)&&Number(first.slice(0,4))<year)add(`anniversary:${year}`,'StandOut Anniversary',`Today marks ${year-Number(first.slice(0,4))} year(s) since your earliest recorded activity.`);
 // Time-of-day choices use the device clock; the activity bucket follows the app's IST calendar.
 const clock=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
 if(prefs.summary&&clock>=prefs.summaryTime)add(`summary:${localMonth}-${String(now.getDate()).padStart(2,'0')}`,'Daily Summary',`${b.completed} recorded completions • ${b.missed} recorded misses • ${b.pending} pending today. Take time to rest, too.`);
 if(prefs.backup&&Number.isFinite(ms(data.backupAt||data.installedAt))&&+now-ms(data.backupAt||data.installedAt)>=prefs.backupDays*DAY)add(`backup:${data.backupAt||data.installedAt}:${Math.floor((+now-ms(data.backupAt||data.installedAt))/(prefs.backupDays*DAY))}`,'Backup Reminder','Consider downloading a StandOut backup from Account.');
 for(const e of list(data.announcements))if(e.id&&e.title&&ms(e.start)<=+now&&(!e.end||+now<=ms(e.end)))add(`event:${e.id}`,'Event Announcement',`${e.title}${e.message?' — '+e.message:''}`);
 // A recorded missed occurrence settled silently at rollover is shown as a summary, not a new penalty.
 const settled=[];for(const [key,row] of Object.entries(record(data.history)))for(const e of list(row?.events))if(e.status==='missed'&&dayKey(e.timestamp)===day&&key<day&&key.length===10)settled.push(e);
 if(settled.length)add(`rollover:${day}:${settled.map(e=>e.key||e.mission).sort().join(',')}`,'Mission Rollover Summary',`${settled.length} earlier mission occurrence(s) settled. Check your refreshed missions.`);
 return events;
}
