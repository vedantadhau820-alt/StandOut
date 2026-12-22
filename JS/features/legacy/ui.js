import {availableTitles,migrateProfileTitle} from '../treasures/model.js';
import {openTreasures,decorateFrame,decorateBanner} from '../treasures/ui.js';
import {readFocus,stats as focusStats,duration as focusDuration,dayKey as focusDayKey} from '../focus/model.js';
import {PROFILE_KEY,THEMES,TITLES,MONTHS,record,list,num,dateKey,wrapped,years,ownedCatalogue,normalizeProfile,profileStats} from './model.js';

const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
const fmt=n=>new Intl.NumberFormat().format(n);
const signed=n=>`${n>0?'+':''}${fmt(n)}`;
function el(tag,cls='',text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
function add(parent,...nodes){parent.append(...nodes.filter(Boolean));return parent;}
function button(text,action,cls='so-legacy-btn'){const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;}
function select(options,value,label,onChange){const s=el('select','so-legacy-input');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=el('option','',t);o.value=v;s.append(o);}s.value=value;if(onChange)s.addEventListener('change',()=>onChange(s.value));return s;}
function panel(title,...nodes){return add(el('div','so-legacy-panel'),el('h3','',title),...nodes);}
function note(text){return el('p','so-legacy-muted',text);}
function stat(title,value){return add(el('div','so-legacy-stat'),el('strong','',value),el('span','',title));}
function snapshot(){return {history:record(window.missionHistory??read('missionHistory',{})),goals:list(window.goalsData??read('goalsData',[])),masteries:list(read('standout_masteries',[])),badges:list(read('earnedBadges',[])),achievements:list(window.achievementsData??read('achievements',[])),cards:record(window.ownedCards??read('ownedCards',{})),catalogue:list(window.cardCatalog),season:record(read('standoutSeasonState',{})),balance:num(window.completedMissions??localStorage.getItem('completedMissions'))};}
function safeImage(value){if(typeof value!=='string'||!value||value.length>2_000_000||/[\u0000-\u001f\u007f]/.test(value))return '';if(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value))return value;try{const u=new URL(value,document.baseURI);if(['http:','https:'].includes(u.protocol)&&u.origin===location.origin)return value;}catch{}return '';}
function image(source,alt,cls=''){const url=safeImage(source);if(!url)return el('span',`${cls} so-legacy-art-fallback`,'✦');const img=el('img',cls);img.src=url;img.alt=alt;img.loading='lazy';img.addEventListener('error',()=>img.replaceWith(el('span',`${cls} so-legacy-art-fallback`,'✦')),{once:true});return img;}
const themeName=v=>v[0].toUpperCase()+v.slice(1);
let dialog,content,heading,mode='profile',year=null,slide=0,editing=false,returnFocus=null;
function open(next){if(!dialog)return;mode=next;editing=false;slide=0;year=null;if(!dialog.open){returnFocus=document.activeElement;dialog.showModal();}render();dialog.scrollTop=0;}
function render(){const data=snapshot();heading.textContent=mode==='profile'?'Legacy Profile':'StandOut Wrapped';content.replaceChildren();content.classList.toggle('so-legacy-overview',mode==='profile'&&!editing);if(mode==='profile')renderProfile(data);else renderWrapped(data);}
function renderProfile(data){
 const raw=read(PROFILE_KEY,{}),migrated=migrateProfileTitle(raw);if(migrated!==raw){try{localStorage.setItem(PROFILE_KEY,JSON.stringify(migrated));}catch{}}
 const owned=ownedCatalogue(data.cards,data.catalogue),ids=owned.map(c=>c.id),p=normalizeProfile(migrated,ids,read('pinnedCards',[])),stats=profileStats(data),byId=new Map(owned.map(c=>[c.id,c]));
 if(editing){heading.textContent='Edit profile';renderEditor(p,owned,stats);return;}
 const banner=el('div',`so-profile-hero so-banner-${p.banner}`);
 decorateBanner(banner);
 const identity=el('div','so-profile-identity');
 const avatar=add(el('div',`so-profile-avatar so-frame-${p.frame}`),image(byId.get(p.avatar)?.image||'icon.jpeg','Profile avatar'));
 decorateFrame(avatar);
 add(identity,avatar,add(el('div','so-profile-name'),el('h2','',p.name),el('p','so-profile-title',p.title)));
 const bio=el('p','so-profile-bio',p.bio);if(p.bio)bio.title=p.bio;
 add(banner,el('div','so-profile-orb'),identity,bio,el('span','so-profile-since',stats.firstYear?`Records since ${stats.firstYear}`:''));
 content.append(banner);
 // The Attention module anchors after the first .so-legacy-stats element.
 // Keep the statistics and actions in that single anchor group.
 const topGroup=el('div','so-legacy-stats so-profile-top-group');
 const metrics=add(el('div','so-legacy-overview-stats'),stat('IP',fmt(data.balance)),stat('Cards',fmt(stats.cards)),stat('Achievements',fmt(stats.achievements.length)),stat('Badges',fmt(stats.badges.length)),stat('Goals',fmt(stats.goals)),stat('Masteries',fmt(stats.masteries)));
 metrics.setAttribute('aria-label','Profile statistics');topGroup.append(metrics);
 const actions=el('div','so-profile-actions');
 actions.append(
  button('Edit profile',()=>{editing=true;render();},'so-legacy-btn so-profile-action'),
  button('Trophy Room',()=>import('../personalization/trophy.js').then(m=>m.openTrophyRoom()).catch(()=>window.customAlert?.('Could not open Trophy Room.')),'so-legacy-btn so-profile-action so-trophy-entry'),
  button('Wrapped',()=>open('wrapped'),'so-legacy-btn so-profile-action'),
  button('Titles',()=>openTreasures('title',()=>render()),'so-legacy-btn so-profile-action'),
  button('Frames',()=>openTreasures('frame',()=>render()),'so-legacy-btn so-profile-action'),
  button('Banners',()=>openTreasures('banner',()=>render()),'so-legacy-btn so-profile-action')
 );
 topGroup.append(actions);content.append(topGroup);
 const gallery=el('div','so-profile-cards');
 for(const id of p.featured){const c=byId.get(id);if(c)add(gallery,add(el('div','so-profile-card'),image(c.image,String(c.title||id),'so-profile-card-art'),el('strong','',c.title||id),el('small','',`Grade ${String(c.grade||'—').toUpperCase()}`)));}
 const galleryPanel=el('section','so-legacy-panel so-profile-featured');
 galleryPanel.append(add(el('div','so-profile-section-head'),el('h3','','Featured cards'),button(gallery.childElementCount?'Edit':'Choose',()=>{editing=true;render();},'so-legacy-btn so-profile-inline')));
 if(gallery.childElementCount)galleryPanel.append(gallery);else galleryPanel.append(note(owned.length?'No featured cards':'No cards yet'));
 content.append(galleryPanel);
 // Fold long collections without changing their contents or limiting access.
 const fold=(label,count,child)=>{const section=el('details','so-profile-fold');const summary=add(el('summary'),el('span','',label),el('small','',fmt(count)));section.append(summary,child);return section;};
 const badges=el('div','so-profile-badges');for(const b of stats.badges)add(badges,add(el('div','so-profile-badge'),image(b.artwork,String(b.title||'Badge')),el('span','',b.title||'Badge')));
 content.append(fold('Badges',stats.badges.length,stats.badges.length?badges:note('No badges yet')));
 const awards=el('div','so-profile-awards');for(const a of stats.achievements)add(awards,add(el('div','so-profile-award'),el('span','','✦'),add(el('div'),el('strong','',a.title||'Achievement'),el('small','',a.unlockedAt||''))));
 content.append(fold('Achievements',stats.achievements.length,stats.achievements.length?awards:note('No achievements yet')));
 if(data.season.seasonId)content.append(add(el('div','so-profile-season'),el('span','','Season'),el('strong','',data.season.seasonId),el('span','',`Lv. ${fmt(num(data.season.level))}`)));
}
function field(label,input){return add(el('label','so-legacy-field'),el('span','',label),input);}
function renderEditor(p,owned,stats){
 const form=el('form','so-legacy-editor');const name=el('input','so-legacy-input');name.maxLength=36;name.value=p.name;name.required=true;
 const bio=el('textarea','so-legacy-input');bio.maxLength=180;bio.rows=3;bio.value=p.bio;
 const titles=[...new Set([...TITLES,...availableTitles(),...stats.achievements.map(a=>String(a.title||'').slice(0,64)).filter(Boolean),p.title])];
 const title=select(titles.map(t=>[t,t]),p.title,'Profile title');
 const banner=select(THEMES.map(t=>[t,themeName(t)]),p.banner,'Banner theme');const frame=select(THEMES.map(t=>[t,themeName(t)]),p.frame,'Avatar frame');
 const avatar=select([['','StandOut logo'],...owned.map(c=>[c.id,String(c.title||c.id)])],p.avatar,'Avatar artwork');
 add(form,field('Display name',name),field('Title',title),field('Bio',bio),add(el('div','so-legacy-grid2'),field('Banner style',banner),field('Avatar frame',frame)),field('Avatar',avatar));
 const preview=el('div',`so-editor-preview so-banner-${p.banner}`);const previewAvatar=add(el('div',`so-profile-avatar so-frame-${p.frame}`),image(owned.find(c=>c.id===p.avatar)?.image||'icon.jpeg','Avatar preview'));add(preview,previewAvatar,el('span','','Banner & frame preview'));form.append(preview);
 banner.addEventListener('change',()=>preview.className=`so-editor-preview so-banner-${banner.value}`);frame.addEventListener('change',()=>previewAvatar.className=`so-profile-avatar so-frame-${frame.value}`);avatar.addEventListener('change',()=>previewAvatar.replaceChildren(image(owned.find(c=>c.id===avatar.value)?.image||'icon.jpeg','Avatar preview')));
 const chosen=new Set(p.featured),grid=el('div','so-editor-cards'),countLabel=note(`${chosen.size} / 3 selected`);countLabel.setAttribute('aria-live','polite');
 for(const c of owned){const check=el('input');check.type='checkbox';check.checked=chosen.has(c.id);check.addEventListener('change',()=>{if(check.checked&&chosen.size>=3){check.checked=false;countLabel.textContent='Choose at most 3 cards.';return;}if(check.checked)chosen.add(c.id);else chosen.delete(c.id);countLabel.textContent=`${chosen.size} / 3 selected`;});add(grid,add(el('label','so-editor-card'),image(c.image,'','so-editor-card-img'),add(el('span'),check,el('span','',c.title||c.id))));}
 add(form,el('h3','','Featured cards'),countLabel,owned.length?grid:note('No owned cards yet.'));
 const msg=note('');msg.setAttribute('role','status');const save=el('button','so-legacy-btn primary','Save profile');save.type='submit';add(form,msg,add(el('div','so-legacy-row'),button('Cancel',()=>{editing=false;render();}),save));
 form.addEventListener('submit',e=>{e.preventDefault();const latest=snapshot(),ids=ownedCatalogue(latest.cards,latest.catalogue).map(c=>c.id);const next=normalizeProfile({name:name.value,title:title.value,bio:bio.value,banner:banner.value,frame:frame.value,avatar:avatar.value,featured:[...chosen]},ids);try{localStorage.setItem(PROFILE_KEY,JSON.stringify(next));editing=false;render();}catch{msg.textContent='Could not save your profile. Please check available storage.';}});
 content.append(form);
}
function slidesFor(w){return [
 {label:'01 / Your story',big:String(w.year),title:'Your year in StandOut',body:'Every small step becomes part of a bigger story.',symbol:'✦'},
 {label:'02 / The journey',big:fmt(w.completed),title:'Recorded activities completed',body:`Including ${fmt(w.challenges)} recorded daily challenges. ${fmt(w.activeDays)} known activity days.`,symbol:'◈'},
 {label:'03 / Highlights',big:w.bestMonth===null?'—':MONTHS[w.bestMonth].toUpperCase(),title:'Most active recorded month',body:w.top?`Most completed recorded mission: ${w.top[0]} · ${fmt(w.top[1])} times.`:'No named mission completions recorded.',symbol:'◉'},
 {label:'04 / Milestones',big:fmt(w.goals.length+w.masteries.length),title:'Goals & masteries achieved',body:`${w.goals.length} goals · ${w.masteries.length} masteries.`,symbol:'◇'},
 {label:'05 / The collection',big:fmt(w.cards.length),title:'Dated card acquisitions',body:`${w.badges.length} badges · ${w.achievements.length} dated achievements unlocked.`,symbol:'✧'},
 {label:'06 / The next chapter',big:signed(w.net),title:'Recorded activity IP change',body:'This is the net change in saved activity history, not your total IP balance or every reward and purchase.',symbol:'∞'}];}
function renderWrapped(data){
 const options=[...new Set([...years(data),...readFocus().history.map(s=>Number(focusDayKey(s.endedAt).slice(0,4)))])].sort((a,b)=>b-a);if(!options.includes(year))year=options[0];const w=wrapped(data,year),focus=focusStats(readFocus().history,{from:`${year}-01-01`,to:`${year}-12-31`});w.focus=focus;const slides=slidesFor(w);if(focus.rows.length)slides.splice(5,0,{label:"06 / Focus",big:focusDuration(focus.total),title:"Recorded focus time",body:`${focus.rows.length} sessions · Top activity: ${focus.subjects[0]?.[0]||"—"}`,symbol:"◷"});if(focus.rows.length)slides[6].label="07 / The next chapter";if(slide>=slides.length)slide=0;const s=slides[slide];
 const yearLabel=year===Number(dateKey(new Date()).slice(0,4))?'Year to date':'Year in review';
 add(content,add(el('div','so-legacy-row'),add(el('div'),el('span','so-legacy-kicker','YOUR STORY'),el('p','so-legacy-muted',yearLabel)),select(options.map(y=>[String(y),String(y)]),String(year),'Recap year',v=>{year=Number(v);slide=0;render();})));
 const stage=add(el('div',`so-wrap-stage so-wrap-tone-${slide}`),el('div','so-wrap-ornament'),el('span','so-legacy-kicker',s.label),el('span','so-wrap-symbol',s.symbol),el('strong','so-wrap-number',s.big),el('h2','',s.title),el('p','',s.body));stage.setAttribute('aria-live','polite');content.append(stage);
 const dots=el('div','so-wrap-dots');slides.forEach((item,i)=>{const b=button('',()=>{slide=i;render();},`so-wrap-dot${i===slide?' selected':''}`);b.setAttribute('aria-label',item.label);b.setAttribute('aria-pressed',String(i===slide));dots.append(b);});
 const prev=button('‹',()=>{slide--;render();});prev.setAttribute('aria-label','Previous slide');prev.disabled=slide===0;
 const next=button(slide===slides.length-1?'Replay ↻':'Next ›',()=>{slide=slide===slides.length-1?0:slide+1;render();},'so-legacy-btn primary');add(content,add(el('div','so-legacy-row'),prev,dots,next));
 const chart=el('div','so-wrap-chart'),max=Math.max(1,...w.months.map(m=>m.completed));w.months.forEach((m,i)=>{const fill=el('div','so-wrap-bar');fill.style.height=`${m.completed/max*100}%`;const col=add(el('div','so-wrap-month'),el('small','',fmt(m.completed)),add(el('div','so-wrap-track'),fill),el('small','',MONTHS[i]));col.title=`${MONTHS[i]}: ${m.completed} recorded completions`;chart.append(col);});
 add(content,panel('Your year, month by month',chart),add(el('div','so-legacy-stats'),stat('Recorded completions',fmt(w.completed)),stat('Known active days',fmt(w.activeDays)),stat('Goals achieved',fmt(w.goals.length)),stat('Cards acquired',fmt(w.cards.length))));
 const milestones=el('div','so-profile-awards');for(const [items,label] of [[w.goals,'Goal'],[w.masteries,'Mastery'],[w.achievements,'Achievement'],[w.badges,'Badge']])for(const item of items)add(milestones,add(el('div','so-profile-award'),el('span','','✦'),add(el('div'),el('strong','',item.title||label),el('small','',label))));
 content.append(panel('Your milestones',milestones.childNodes.length?milestones:note('No dated milestones saved for this year.')));
 const ownedById=new Map(ownedCatalogue(data.cards,data.catalogue).map(c=>[c.id,c]));const acquired=el('div','so-profile-cards');for(const [id] of w.cards){const c=ownedById.get(id);if(c)add(acquired,add(el('div','so-profile-card'),image(c.image,c.title||id,'so-profile-card-art'),el('strong','',c.title||id)));else acquired.append(note(id));}if(w.cards.length)content.append(panel('Cards acquired',acquired));
 if(focus.rows.length)content.append(panel('Your focus time',add(el('div','so-legacy-stats'),stat('Recorded focus',focusDuration(focus.total)),stat('Sessions',fmt(focus.rows.length)),stat('Top activity',focus.subjects[0]?.[0]||'—'))));
 if(!focus.rows.length&&!w.completed&&!w.missed&&!w.goals.length&&!w.masteries.length&&!w.cards.length&&!w.badges.length&&!w.achievements.length)content.append(note('No dated records for this year yet. Saved activity will appear here automatically.'));
 content.append(button('Download yearly recap',()=>download(w),'so-legacy-btn primary so-full-width'),note('Based on retained records. Activities follow the existing occurrence dates (including early completions); known active days use recorded dates where possible. Older undated records are excluded from annual totals.'));
}
function download(w){const body=[`STANDOUT WRAPPED — ${w.year}`,`Recorded completions: ${w.completed}`,`Recorded focus time: ${focusDuration(w.focus?.total||0)}`,`Focus sessions: ${w.focus?.rows.length||0}`,`Recorded daily challenges: ${w.challenges}`,`Known active days: ${w.activeDays}`,`Goals achieved: ${w.goals.length}`,`Masteries completed: ${w.masteries.length}`,`Dated cards acquired: ${w.cards.length}`,`Badges: ${w.badges.length}`,`Achievements: ${w.achievements.length}`,`Recorded activity IP change: ${signed(w.net)}`,`Most active recorded month: ${w.bestMonth===null?'—':MONTHS[w.bestMonth]}`,`Top recorded mission: ${w.top?.[0]||'—'}`,'',...w.months.map((m,i)=>`${MONTHS[i]}: ${m.completed} recorded completions, ${signed(m.net)} recorded IP change`),'','Based on retained occurrence records; undated historical data is excluded.'].join('\n');const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=url;a.download=`StandOut-Wrapped-${w.year}.txt`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
// Daily quotes — supplied by the app owner. Edit only this array to add quotes.
const DAILY_QUOTES = Object.freeze([
    "I don't know how, but I will",
    "Even If There's 1% Chance",
    "Smooth Sea Never Made A Sailor",
    "Not Every Closed Door Is Locked, Push",
    "Until It's Done Tell None",
    "Until Death All Defeats Are Psychological",
    "Victim Have Graves, Survivor Have Scars",
    "His Worry Was About Tommorow And He Died Today",
    "The Magic You Are Looking For Is In The Work You Are Avoiding",
    "You Have Two Lives, And Second Begins, When You Realize You Have Only One",
    "I Have No Prime, I'll Evolve Until I Die",
    "If You Are Drowned To The Bottom Of Ocean Don't Come Without A Pearl.",
    "Everything Is Possible Just Believe In Yourself",
    "A Lot Will Go Wrong Before Everything Goes Right",
    "When You Ask Krishn For A Crown, He Gives You War To Win First"
]);
export function isWrappedWeek(date){return date.getMonth()===11&&date.getDate()>=25;}
export function dailyQuote(date){
 const day=Math.round((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(2026,11,8))/86400000);
 return DAILY_QUOTES[((day%DAILY_QUOTES.length)+DAILY_QUOTES.length)%DAILY_QUOTES.length];
}
function init(){
 if($('soLegacyDialog'))return;
 const trigger=$('monthlyBadgeNavBt'),counters=$('missionProgressCounters');if(!trigger||!counters)return;
 dialog=el('dialog','so-legacy-dialog');dialog.id='soLegacyDialog';dialog.setAttribute('aria-labelledby','soLegacyHeading');heading=el('h2','','Legacy Profile');heading.id='soLegacyHeading';const close=button('×',()=>dialog.close(),'so-legacy-close');close.setAttribute('aria-label','Close');content=el('div','so-legacy-content');add(dialog,add(el('div','so-legacy-top'),add(el('div'),el('span','so-legacy-kicker','STAND OUT'),heading),close),content);document.body.append(dialog);
 dialog.addEventListener('close',()=>{content.replaceChildren();if(returnFocus instanceof HTMLElement)returnFocus.focus();});
 // The old logo ID intentionally stays unchanged. Its existing badge button is separate.
 trigger.setAttribute('role','button');trigger.tabIndex=0;trigger.setAttribute('aria-label','Open Legacy Profile');trigger.setAttribute('aria-haspopup','dialog');trigger.addEventListener('click',()=>open('profile'));trigger.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open('profile');}});
 // Keep the original shortcut's sizing, theme and placement in both modes.
 const banner=button('',()=>{if(isWrappedWeek(new Date()))open('wrapped');},'so-wrapped-shortcut');
 banner.id='soWrappedShortcut';
 const icon=el('span','so-wrapped-icon','✦'),subtitle=el('small'),copy=add(el('span','so-wrapped-copy'),el('strong','','StandOut Wrapped'),subtitle),arrow=el('span','so-wrapped-arrow','›');
 const quote=el('span','so-daily-quote');
 quote.style.cssText='position:absolute;inset:4px 12px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:clamp(10px,3.25vw,12px);font-weight:600;line-height:1.25;overflow-wrap:anywhere;pointer-events:none;';
 banner.style.position='relative';
 add(banner,icon,copy,arrow,quote);counters.after(banner);
 let shownKey='';
 function refreshShortcut(){
   const now=new Date(),key=`${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
   if(shownKey===key)return;shownKey=key;
   const recap=isWrappedWeek(now);
   subtitle.textContent=`Your ${now.getFullYear()} story, in review`;
   // Invisible original children still establish the identical box height.
   for(const node of [icon,copy,arrow]){node.style.visibility=recap?'':'hidden';if(recap)node.removeAttribute('aria-hidden');else node.setAttribute('aria-hidden','true');}
   quote.style.display=recap?'none':'flex';
   banner.dataset.mode=recap?'wrapped':'quote';
   banner.style.cursor=recap?'':'default';banner.style.pointerEvents=recap?'':'none';
   banner.tabIndex=recap?0:-1;
   if(recap){banner.removeAttribute('aria-disabled');banner.removeAttribute('aria-label');banner.setAttribute('aria-haspopup','dialog');quote.textContent='';}
   else{quote.textContent='"'+dailyQuote(now)+'"';banner.removeAttribute('aria-haspopup');banner.setAttribute('aria-disabled','true');banner.setAttribute('aria-label',quote.textContent);}
 }
 refreshShortcut();
 // Also refresh if the app is left open overnight or resumed after midnight.
 setInterval(refreshShortcut,15000);
 document.addEventListener('visibilitychange',refreshShortcut);
 window.addEventListener('pageshow',refreshShortcut);
 window.addEventListener('focus',refreshShortcut);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
