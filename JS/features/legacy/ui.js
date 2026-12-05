import {loadMediaStyle,playSavedIntro,saveLocalClip,getLocalClip,clearLocalClip,stopProfileIntro} from "./profile-media.js";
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
function open(next){if(!dialog)return;mode=next;editing=false;slide=0;year=null;if(!dialog.open){returnFocus=document.activeElement;dialog.showModal();}render();dialog.scrollTop=0;if(next==='profile')void playSavedIntro(read(PROFILE_KEY,{}),content.firstElementChild);}
function render(){const data=snapshot();heading.textContent=mode==='profile'?'Legacy Profile':'StandOut Wrapped';content.replaceChildren();if(mode==='profile')renderProfile(data);else renderWrapped(data);}
function renderProfile(data){
 const owned=ownedCatalogue(data.cards,data.catalogue),ids=owned.map(c=>c.id),p=normalizeProfile(read(PROFILE_KEY,{}),ids,read('pinnedCards',[])),stats=profileStats(data),byId=new Map(owned.map(c=>[c.id,c]));
 if(editing){renderEditor(p,owned,stats);return;}
 const banner=el('div',`so-profile-hero so-banner-${p.banner}`);
 const identity=el('div','so-profile-identity');
 const avatar=add(el('div',`so-profile-avatar so-frame-${p.frame}`),image(byId.get(p.avatar)?.image||'icon.jpeg','Profile avatar'));
 add(identity,avatar,add(el('div','so-profile-name'),el('span','so-legacy-kicker','STANDOUT / LEGACY'),el('h2','',p.name),el('p','so-profile-title',p.title)));
 add(banner,el('div','so-profile-orb'),identity,el('p','so-profile-bio',p.bio||'Every journey leaves a legacy.'),el('span','so-profile-since',stats.firstYear?`Records since ${stats.firstYear}`:'Your journey starts here'));
 if(p.introClip!=='none')banner.append(button('Replay intro',()=>void playSavedIntro(p,banner),'so-legacy-btn so-profile-replay'));
 add(content,banner,add(el('div','so-legacy-row'),button('Edit profile',()=>{editing=true;render();},'so-legacy-btn primary'),button('View Wrapped ↗',()=>open('wrapped'))));
 content.append(button('Profile intro video',()=>{editing=true;render();$('soProfileIntroEditor')?.scrollIntoView({block:'center'});},'so-legacy-btn so-full-width'));
 content.append(button('✦  Open Trophy Room',()=>import('../personalization/trophy.js').then(m=>m.openTrophyRoom()).catch(()=>window.customAlert?.('Could not open Trophy Room.')),'so-legacy-btn so-full-width so-trophy-entry'));
 add(content,add(el('div','so-legacy-stats'),stat('Improvement Points',fmt(data.balance)),stat('Cards owned',fmt(stats.cards)),stat('Achievements',fmt(stats.achievements.length)),stat('Badges',fmt(stats.badges.length)),stat('Goals achieved',fmt(stats.goals)),stat('Masteries',fmt(stats.masteries))));
 const gallery=el('div','so-profile-cards');
 for(const id of p.featured){const c=byId.get(id);if(c)add(gallery,add(el('div','so-profile-card'),image(c.image,String(c.title||id),'so-profile-card-art'),el('strong','',c.title||id),el('small','',`Grade ${String(c.grade||'—').toUpperCase()}`)));}
 const galleryPanel=panel('Featured collection');if(p.featured.length)galleryPanel.append(gallery);else galleryPanel.append(note(owned.length?'Choose up to three owned cards in Edit profile.':'Your owned cards will be available to showcase here.'));content.append(galleryPanel);
 const badges=el('div','so-profile-badges');for(const b of stats.badges)add(badges,add(el('div','so-profile-badge'),image(b.artwork,String(b.title||'Badge')),el('span','',b.title||'Badge')));content.append(panel('Badge collection',stats.badges.length?badges:note('No badges earned yet.')));
 const awards=el('div','so-profile-awards');for(const a of stats.achievements)add(awards,add(el('div','so-profile-award'),el('span','','✦'),add(el('div'),el('strong','',a.title||'Achievement'),el('small','',a.unlockedAt||''))));content.append(panel('Achievements',stats.achievements.length?awards:note('Your unlocked achievements will appear here.')));
 if(data.season.seasonId)content.append(panel('Current saved season',add(el('div','so-legacy-stats'),stat('Season',data.season.seasonId),stat('Level',fmt(num(data.season.level))))));
 content.append(note('Private on this device. Profile changes do not affect your points, cards or mission progress. Included in the existing complete backup.'));
}
function field(label,input){return add(el('label','so-legacy-field'),el('span','',label),input);}
function renderEditor(p,owned,stats){
 const form=el('form','so-legacy-editor');const name=el('input','so-legacy-input');name.maxLength=36;name.value=p.name;name.required=true;
 const bio=el('textarea','so-legacy-input');bio.maxLength=180;bio.rows=3;bio.value=p.bio;
 const titles=[...new Set([...TITLES,...stats.achievements.map(a=>String(a.title||'').slice(0,64)).filter(Boolean),p.title])];
 const title=select(titles.map(t=>[t,t]),p.title,'Profile title');
 const banner=select(THEMES.map(t=>[t,themeName(t)]),p.banner,'Banner theme');const frame=select(THEMES.map(t=>[t,themeName(t)]),p.frame,'Avatar frame');
 const avatar=select([['','StandOut logo'],...owned.map(c=>[c.id,String(c.title||c.id)])],p.avatar,'Avatar artwork');
 add(form,el('h3','','Customize your legacy'),field('Display name',name),field('Title',title),field('Bio',bio),add(el('div','so-legacy-grid2'),field('Banner style',banner),field('Avatar frame',frame)),field('Avatar',avatar));
 const preview=el('div',`so-editor-preview so-banner-${p.banner}`);const previewAvatar=add(el('div',`so-profile-avatar so-frame-${p.frame}`),image(owned.find(c=>c.id===p.avatar)?.image||'icon.jpeg','Avatar preview'));add(preview,previewAvatar,el('span','','Banner & frame preview'));form.append(preview);
 banner.addEventListener('change',()=>preview.className=`so-editor-preview so-banner-${banner.value}`);frame.addEventListener('change',()=>previewAvatar.className=`so-profile-avatar so-frame-${frame.value}`);avatar.addEventListener('change',()=>previewAvatar.replaceChildren(image(owned.find(c=>c.id===avatar.value)?.image||'icon.jpeg','Avatar preview')));

 loadMediaStyle();
 const intro=select([['none','No intro'],['welcome','StandOut welcome'],['custom','My video']],p.introClip,'Profile intro');
 const videoFile=el('input','so-legacy-input so-intro-file');videoFile.type='file';videoFile.accept='video/mp4,video/webm,.mp4,.webm';videoFile.id='soProfileVideoFile';videoFile.setAttribute('aria-label','Choose profile video');
 const fileLabel=field('Upload your video (MP4 / WebM, up to 30 MB)',videoFile);
 const videoStatus=note('Choose a video, then save your profile.');videoStatus.setAttribute('role','status');
 videoFile.addEventListener('change',()=>{if(videoFile.files?.[0]){intro.value='custom';videoStatus.textContent=`Selected: ${videoFile.files[0].name}. Save profile to apply.`;}});
 let removeOnSave=false;
 const removeVideo=button('Remove saved video',()=>{removeOnSave=true;videoFile.value='';intro.value='none';videoStatus.textContent='Video will be removed when you save.';});
 videoFile.addEventListener('change',()=>{if(videoFile.files?.[0])removeOnSave=false;});
 void getLocalClip().then(clip=>{if(clip?.name&&form.isConnected&&!videoFile.files?.length&&!removeOnSave)videoStatus.textContent=`Saved video: ${clip.name}`;}).catch(()=>{if(form.isConnected)videoStatus.textContent='Video storage unavailable. Try reopening StandOut.';});
 const introPanel=el('div','so-intro-editor');introPanel.id='soProfileIntroEditor';
 add(introPanel,el('h3','','Profile intro'),field('Play on profile open',intro),fileLabel,videoStatus,note('Saved offline on this device. Custom videos are not included in normal backups.'),removeVideo);
 form.append(introPanel);

 const chosen=new Set(p.featured),grid=el('div','so-editor-cards'),countLabel=note(`${chosen.size} / 3 selected`);countLabel.setAttribute('aria-live','polite');
 for(const c of owned){const check=el('input');check.type='checkbox';check.checked=chosen.has(c.id);check.addEventListener('change',()=>{if(check.checked&&chosen.size>=3){check.checked=false;countLabel.textContent='Choose at most 3 cards.';return;}if(check.checked)chosen.add(c.id);else chosen.delete(c.id);countLabel.textContent=`${chosen.size} / 3 selected`;});add(grid,add(el('label','so-editor-card'),image(c.image,'','so-editor-card-img'),add(el('span'),check,el('span','',c.title||c.id))));}
 add(form,el('h3','','Featured cards'),countLabel,owned.length?grid:note('No owned cards yet.'));
 const msg=note('');msg.setAttribute('role','status');const save=el('button','so-legacy-btn primary','Save profile');save.type='submit';add(form,msg,add(el('div','so-legacy-row'),button('Cancel',()=>{editing=false;render();}),save));
 form.addEventListener('submit',async e=>{e.preventDefault();if(save.disabled)return;save.disabled=true;save.textContent='Saving…';try{if(intro.value==='custom'){if(videoFile.files?.[0])await saveLocalClip(videoFile.files[0]);else if(removeOnSave||!(await getLocalClip())?.blob)throw new Error('Choose a video first.');}else if(removeOnSave)await clearLocalClip();const latest=snapshot(),ids=ownedCatalogue(latest.cards,latest.catalogue).map(c=>c.id);const next=normalizeProfile({name:name.value,title:title.value,bio:bio.value,banner:banner.value,frame:frame.value,avatar:avatar.value,featured:[...chosen],introClip:intro.value},ids);localStorage.setItem(PROFILE_KEY,JSON.stringify(next));editing=false;render();}catch(error){msg.textContent=error?.message||'Could not save your profile.';}finally{save.disabled=false;save.textContent='Save profile';}});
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
function init(){
 if($('soLegacyDialog'))return;
 const trigger=$('monthlyBadgeNavBt'),counters=$('missionProgressCounters');if(!trigger||!counters)return;
 dialog=el('dialog','so-legacy-dialog');dialog.id='soLegacyDialog';dialog.setAttribute('aria-labelledby','soLegacyHeading');heading=el('h2','','Legacy Profile');heading.id='soLegacyHeading';const close=button('×',()=>dialog.close(),'so-legacy-close');close.setAttribute('aria-label','Close');content=el('div','so-legacy-content');add(dialog,add(el('div','so-legacy-top'),add(el('div'),el('span','so-legacy-kicker','STAND OUT'),heading),close),content);document.body.append(dialog);
 dialog.addEventListener('close',()=>{stopProfileIntro();content.replaceChildren();if(returnFocus instanceof HTMLElement)returnFocus.focus();});
 // The old logo ID intentionally stays unchanged. Its existing badge button is separate.
 trigger.setAttribute('role','button');trigger.tabIndex=0;trigger.setAttribute('aria-label','Open Legacy Profile');trigger.setAttribute('aria-haspopup','dialog');trigger.addEventListener('click',()=>open('profile'));trigger.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open('profile');}});
 const current=Number(dateKey(new Date()).slice(0,4));const banner=button('',()=>open('wrapped'),'so-wrapped-shortcut');banner.id='soWrappedShortcut';banner.setAttribute('aria-haspopup','dialog');add(banner,el('span','so-wrapped-icon','✦'),add(el('span','so-wrapped-copy'),el('strong','','StandOut Wrapped'),el('small','',`Your ${current} story, in review`)),el('span','so-wrapped-arrow','›'));counters.after(banner);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
