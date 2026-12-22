import {renderMonthlyAttention} from './attention.js';

import {readFocus,stats,duration} from './focus/model.js';
import {dateKey,historyRows,record,list} from './legacy/model.js';
const monthRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
export function extendedMonthMetrics(year,month,source={}) {
 const prefix=`${year}-${String(month+1).padStart(2,'0')}`;
 const end=new Date(year,month+1,0).getDate(), from=prefix+'-01', to=prefix+'-'+String(end).padStart(2,'0');
 const rows=historyRows(source.history??window.missionHistory??monthRead('missionHistory',{})).filter(r=>r.key.startsWith(prefix));
 const events=rows.flatMap(r=>r.events.filter(e=>e.status==='completed'));
 const focus=stats(source.focus??readFocus().history,{from,to});
 const dated=(items,field,eligible=()=>true)=>list(items).filter(x=>eligible(x)&&dateKey(x[field]).startsWith(prefix));
 const masteries=source.masteries??monthRead('standout_masteries',[]);
 const treasures=record(source.treasures??monthRead('standout_treasures_v1',{}));
 const season=record(source.season??monthRead('standoutSeasonState',{}));
 const cards=Object.values(record(source.cards??monthRead('ownedCards',{})));
 const weeks=Array.from({length:Math.ceil(end/7)},(_,i)=>({label:`${i*7+1}–${Math.min(end,(i+1)*7)}`,missions:0,focusMinutes:0}));
 // Monthly-only legacy buckets cannot be allocated to a specific week.
 for(const r of rows){if(r.key.length===10){const i=Math.floor((Number(r.key.slice(8))-1)/7);if(weeks[i])weeks[i].missions+=r.completed;}}
 for(const [day,ms] of Object.entries(focus.days)){const i=Math.floor((Number(day.slice(8))-1)/7);if(weeks[i])weeks[i].focusMinutes+=ms/60000;}
 return {missions:rows.reduce((sum,r)=>sum+r.completed,0),missed:rows.reduce((sum,r)=>sum+r.missed,0),
   dailyChallenges:events.filter(e=>e.type==='daily-challenge'||e.missionId==='daily-challenge').length,
   hardcoreMissions:events.filter(e=>e.type==='hardcore').length,recurringMissions:events.filter(e=>e.type==='recurring').length,
   focusMinutes:focus.total/60000,focusSessions:focus.rows.length,longestFocusMinutes:focus.rows.reduce((max,r)=>Math.max(max,r.durationMs/60000),0),focusDays:Object.keys(focus.days).length,focusTotal:focus.total,subjects:focus.subjects,
   masteries:dated(masteries,'completedAt',m=>m.completed===true).length,
   masteryMilestones:dated(list(masteries).flatMap(m=>list(m.milestones)),'completedAt',m=>m.completed===true).length,
   cards:dated(cards,'mintedAt').length,achievements:dated(source.achievements??monthRead('achievements',[]),'unlockedAt',a=>a.unlocked===true).length,
   badges:dated(source.badges??monthRead('earnedBadges',[]),'earnedAt').length,
   treasures:Object.values(record(treasures.owned)).filter(date=>dateKey(date).startsWith(prefix)).length,
   seasonRewards:Object.values(record(season.rewards)).filter(r=>r?.claimed===true&&dateKey(r.claimedAt).startsWith(prefix)).length,
   weeks,daysInMonth:end};
}
// The detailed report is a visible part of Monthly Summary, not a closed accordion.
export function analysisTimeline(year,month,history,focusHistory,limit){
 const daysInMonth=new Date(year,month+1,0).getDate();
 const prefix=`${year}-${String(month+1).padStart(2,'0')}`;
 const n=Math.max(0,Math.min(daysInMonth,limit??daysInMonth));
 const days=Array.from({length:n},(_,i)=>({day:i+1,completed:0,missed:0,focusMs:0,net:0}));
 let undated=0;
 for(const r of historyRows(history)){if(!r.key.startsWith(prefix))continue;if(r.key.length!==10){undated+=r.completed+r.missed;continue;}const day=days[Number(r.key.slice(8))-1];if(day){day.completed+=r.completed;day.missed+=r.missed;day.net+=r.net;}}
 const focus=stats(focusHistory,{from:prefix+'-01',to:prefix+'-'+String(n).padStart(2,'0')});
 if(n)for(const [key,ms] of Object.entries(focus.days)){const day=days[Number(key.slice(8))-1];if(day)day.focusMs+=ms;}
 const total=days.reduce((acc,d)=>({completed:acc.completed+d.completed,missed:acc.missed+d.missed,focusMs:acc.focusMs+d.focusMs,net:acc.net+d.net}),{completed:0,missed:0,focusMs:0,net:0});
 const active=days.filter(d=>d.completed||d.focusMs).length;
 return {days,total,active,undated,focus,daysInMonth};
}
// Separate, compact analytical panels. Existing summary and legacy report remain intact.
function renderExtendedSummary(year,month,host){
 if(!host)return;
 host.querySelector('#monthlyExtendedDetails')?.remove();
 const summaryText=host.querySelector('#monthlySummaryText');if(summaryText)summaryText.hidden=true;
 let panel=document.getElementById('monthlyExtendedSummary');
 if(!panel){panel=document.createElement('div');panel.id='monthlyExtendedSummary';}
 // A sibling, rather than a large nested summary card.
 if(host.nextElementSibling!==panel)host.after(panel);
 panel.replaceChildren();panel.removeAttribute('style');
 if(!document.getElementById('so-monthly-analysis-style')){
   const style=document.createElement('style');style.id='so-monthly-analysis-style';style.textContent=`
   #monthlyExtendedSummary{--analysis-accent:var(--so-text,var(--premium-accent,var(--report-blue,#4f8cff)));--analysis-edge:var(--report-border,rgba(255,255,255,.08));color:var(--report-text,currentColor);display:grid;gap:12px;width:100%;max-width:760px;min-width:0;margin:0 auto 20px;font:inherit;box-sizing:border-box;}
   #monthlyExtendedSummary *{box-sizing:border-box;min-width:0;}
   #monthlyExtendedSummary .so-analysis-panel{display:grid;gap:14px;padding:16px;background:var(--report-card,var(--so-panel,#111720));border:1px solid var(--analysis-edge);border-radius:12px;overflow:hidden;}
   #monthlyExtendedSummary .so-analysis-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;}
   #monthlyExtendedSummary .so-analysis-head h4{margin:0;font-size:15px;line-height:1.25;font-weight:650;letter-spacing:-.02em;color:inherit;}
   #monthlyExtendedSummary .so-analysis-meta{color:var(--report-muted,#a6b0bf);font-size:10px;font-weight:400;line-height:1.4;text-align:right;}
   #monthlyExtendedSummary .so-analysis-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px;}
   #monthlyExtendedSummary .so-analysis-cell{display:grid;gap:4px;align-content:start;}
   #monthlyExtendedSummary .so-analysis-value{font-size:clamp(16px,4.4vw,23px);font-weight:650;line-height:1.15;letter-spacing:-.035em;color:var(--analysis-accent);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}
   #monthlyExtendedSummary .so-analysis-label{font-size:10px;line-height:1.35;color:var(--report-muted,#a6b0bf);overflow-wrap:anywhere;}
   #monthlyExtendedSummary .so-analysis-chart{display:grid;gap:7px;padding-top:12px;border-top:1px solid var(--analysis-edge);}
   #monthlyExtendedSummary .so-analysis-chart h5{font-size:11px;font-weight:600;margin:0;line-height:1.3;color:inherit;}
   #monthlyExtendedSummary .so-analysis-chart svg{display:block;width:100%;height:auto;max-height:180px;overflow:visible;}
   #monthlyExtendedSummary .so-analysis-legend{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:10px;color:var(--report-muted,#a6b0bf);}
   #monthlyExtendedSummary .so-analysis-legend span{display:inline-flex;align-items:center;gap:5px;}
   #monthlyExtendedSummary .so-analysis-legend i{display:inline-block;width:15px;height:0;border-top:2px solid var(--analysis-accent);}
   #monthlyExtendedSummary .so-analysis-legend i.dashed{border-top:2px dashed var(--report-muted,#a6b0bf);}
   #monthlyExtendedSummary .so-analysis-bars{display:grid;gap:8px;}
   #monthlyExtendedSummary .so-analysis-bar-row{display:grid;grid-template-columns:minmax(64px,1fr) minmax(36px,1.5fr) auto;align-items:center;gap:8px;font-size:10px;line-height:1.35;}
   #monthlyExtendedSummary .so-analysis-bar-row span{overflow-wrap:anywhere;}
   #monthlyExtendedSummary .so-analysis-track{height:5px;background:color-mix(in srgb,currentColor 10%,transparent);border-radius:4px;overflow:hidden;}
   #monthlyExtendedSummary .so-analysis-track i{display:block;height:100%;background:var(--analysis-accent);border-radius:4px;}
   #monthlyExtendedSummary .so-analysis-empty,#monthlyExtendedSummary .so-analysis-foot{margin:0;color:var(--report-muted,#a6b0bf);font-size:10px;line-height:1.5;}
   #monthlyExtendedSummary .so-analysis-foot{padding:0 3px;}
   #monthlyExtendedSummary .so-analysis-hero{display:flex;align-items:center;gap:12px;}
   #monthlyExtendedSummary .so-analysis-ring{flex:0 0 64px;width:64px;height:64px;display:grid;place-items:center;border-radius:50%;background:conic-gradient(var(--analysis-accent) var(--analysis-rate),color-mix(in srgb,currentColor 10%,transparent) 0);}
   #monthlyExtendedSummary .so-analysis-ring>span{width:52px;height:52px;display:grid;place-items:center;border-radius:50%;background:var(--report-card,#111720);font-size:14px;font-weight:650;font-variant-numeric:tabular-nums;}
   #monthlyExtendedSummary .so-analysis-ring-wrap{display:grid;justify-items:center;gap:5px;}
   #monthlyExtendedSummary .so-analysis-hero>.so-analysis-grid{flex:1;grid-template-columns:repeat(2,minmax(0,1fr));}
   @media(min-width:600px){#monthlyExtendedSummary .so-analysis-panel{padding:20px;}#monthlyExtendedSummary .so-analysis-chart svg{max-height:210px;}#monthlyExtendedSummary .so-analysis-grid{gap:14px 12px;}}
   @media(max-width:350px){#monthlyExtendedSummary .so-analysis-panel{padding:12px;}#monthlyExtendedSummary .so-analysis-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
   `;document.head.append(style);
 }
 const make=(tag,cls='',txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
 const history=window.missionHistory??monthRead('missionHistory',{}),focusHistory=readFocus().history;
 const today=dateKey(Date.now()),prefix=`${year}-${String(month+1).padStart(2,'0')}`,current=prefix===today.slice(0,7),future=prefix>today.slice(0,7);
 const m=extendedMonthMetrics(year,month),p=new Date(year,month-1,1);
 const elapsed=future?0:current?Number(today.slice(8)):m.daysInMonth;
 const t=analysisTimeline(year,month,history,focusHistory,elapsed);
 const previous=analysisTimeline(p.getFullYear(),p.getMonth(),history,focusHistory,current?elapsed:undefined);
 const goals=list(window.goalsData??monthRead('goalsData',[])).filter(g=>g.achieved===true&&dateKey(g.achievedAt).startsWith(prefix)).length;
 const actualDays=t.days.filter(d=>d.completed||d.focusMs),completions=t.total.completed,missed=t.total.missed;
 const rate=completions+missed?Math.round(100*completions/(completions+missed)):null;
 const fmtH=ms=>`${(ms/3600000).toFixed(1)}h`,unit=ms=>duration(ms),signed=n=>`${n>0?'+':''}${n}`;
 const empty=(text)=>make('p','so-analysis-empty',text);
 const section=(name,meta='')=>{const card=make('div','so-analysis-panel'),head=make('div','so-analysis-head');head.append(make('h4','',name));if(meta)head.append(make('span','so-analysis-meta',meta));card.append(head);panel.append(card);return card;};
 const grid=items=>{const g=make('div','so-analysis-grid');for(const [value,label] of items){const c=make('div','so-analysis-cell');c.append(make('strong','so-analysis-value',value),make('span','so-analysis-label',label));g.append(c);}return g;};
 const ns='http://www.w3.org/2000/svg',accent='var(--analysis-accent)',muted='var(--report-muted,currentColor)';
 const chart=(host,heading,series,{format=n=>String(Math.round(n)),days=m.daysInMonth}={})=>{
   const wrap=make('div','so-analysis-chart');wrap.append(make('h5','',heading));
   const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 140');svg.setAttribute('role','img');svg.setAttribute('aria-label',`${heading}: ${series.map(s=>s.name).join(', ')}`);
   const add=(tag,attrs,txt)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!==undefined)n.textContent=txt;svg.append(n);return n;};
   const max=Math.max(1,...series.flatMap(s=>s.values.filter(Number.isFinite))),x=i=>34+273*i/Math.max(1,days-1),y=v=>112-99*v/max;
   for(const f of [0,.5,1]){const yy=y(max*f);add('line',{x1:34,y1:yy,x2:307,y2:yy,stroke:'currentColor','stroke-opacity':.10});add('text',{x:28,y:yy+3,'text-anchor':'end',fill:muted,'font-size':9},format(max*f));}
   for(const i of [...new Set([0,Math.floor((days-1)/2),days-1])])add('text',{x:x(i),y:130,'text-anchor':'middle',fill:muted,'font-size':9},i+1);
   series.forEach((s,j)=>{const values=s.values,points=values.map((v,i)=>Number.isFinite(v)?{i,v}:null).filter(Boolean),path=values.map((v,i)=>Number.isFinite(v)?`${i===0||!Number.isFinite(values[i-1])?'M':'L'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`:'').join(' ');if(!points.length)return;const color=j===0?accent:muted;
     if(j===0&&!s.dashed&&points.length>1&&points.length===points.at(-1).i-points[0].i+1){add('path',{d:`${path} L${x(points.at(-1).i)} 112 L${x(points[0].i)} 112 Z`,fill:accent,opacity:.075});}
     add('path',{d:path,fill:'none',stroke:color,'stroke-width':j===0?2:1.6,'stroke-dasharray':s.dashed?'5 4':'none','stroke-linecap':'round','stroke-linejoin':'round'});
     const last=points.at(-1);add('circle',{cx:x(last.i),cy:y(last.v),r:2.5,fill:color});
   });
   wrap.append(svg);if(series.length>1){const legend=make('div','so-analysis-legend');for(const s of series){const text=make('span');text.append(make('i',s.dashed?'dashed':''),make('span','',s.name));legend.append(text);}wrap.append(legend);}host.append(wrap);
 };
 const bars=(host,heading,entries,formatter)=>{const wrap=make('div','so-analysis-chart');wrap.append(make('h5','',heading));const group=make('div','so-analysis-bars'),max=Math.max(1,...entries.map(e=>e[1]));for(const [label,value] of entries){const row=make('div','so-analysis-bar-row'),track=make('div','so-analysis-track'),bar=make('i');bar.style.width=`${Math.max(0,Math.min(100,value/max*100))}%`;track.append(bar);row.append(make('span','',label),track,make('span','',formatter(value)));group.append(row);}wrap.append(group);host.append(wrap);};
 const completionRate=rate===null?'—':rate+'%';
 const overview=section('Overview',current?`${elapsed} / ${m.daysInMonth} days`:String(m.daysInMonth));
 const hero=make('div','so-analysis-hero'),ring=make('div','so-analysis-ring');
 ring.style.setProperty('--analysis-rate',`${rate??0}%`);
 ring.setAttribute('aria-label',`Dated completion rate: ${rate===null?'unavailable':rate+'%'}`);
 ring.append(make('span','',completionRate));
 const ringWrap=make('div','so-analysis-ring-wrap');
 ringWrap.append(ring,make('span','so-analysis-label','Completion'));
 hero.append(ringWrap,grid([[m.missions,'Done'],[unit(m.focusTotal),'Focus'],[`${t.active}/${elapsed||m.daysInMonth}`,'Active days'],[signed(t.total.net),'IP']]));
 overview.append(hero);
 if(elapsed&&!future){
   const streaks=t.days.filter(d=>d.completed||d.focusMs);
   const strongest=t.focus.subjects[0];
   if(streaks.length){
     const best=[...streaks].sort((a,b)=>b.completed-a.completed||b.focusMs-a.focusMs)[0];
     const info=[[`${best.day}`,'Best day'],[String(best.completed),'Best count']];
     if(strongest)info.push([strongest[0],'Top focus'],[`${Math.round(strongest[1]/Math.max(1,t.total.focusMs)*100)}%`,'Share']);
     overview.append(grid(info));
   }
 }

 const mission=section('Mission performance');
 mission.append(grid([[m.missions,'Completed'],[m.missed,'Missed'],[m.recurringMissions,'Recurring'],[m.hardcoreMissions,'Hardcore'],[m.dailyChallenges,'Challenges'],[`${t.active}`,'Active days']]));
 if(elapsed&&!future){
   chart(mission,'Daily missions',[{name:'Completed',values:t.days.map(d=>d.completed)},{name:'Missed',values:t.days.map(d=>d.missed),dashed:true}],{days:elapsed});
   const weeks=Array.from({length:Math.ceil(elapsed/7)},(_,i)=>[`${i*7+1}–${Math.min(elapsed,i*7+7)}`,t.days.slice(i*7,i*7+7).reduce((n,d)=>n+d.completed,0)]);
   bars(mission,'Weekly pace',weeks,String);
 }

 const focus=section('Focus performance');
 focus.append(grid([[unit(m.focusTotal),'Focus time'],[m.focusSessions,'Sessions'],[m.focusDays,'Focus days'],[unit(m.focusSessions?m.focusTotal/m.focusSessions:0),'Avg. session'],[unit(m.longestFocusMinutes*60000),'Longest session'],[t.focus.subjects[0]?.[0]||'—','Top subject']]));
 if(elapsed&&!future){
   chart(focus,'Daily focus',[{name:'Focus',values:t.days.map(d=>d.focusMs/3600000)}],{days:elapsed,format:n=>`${Number(n.toFixed(1))}h`});
   if(t.focus.subjects.length)bars(focus,'By subject',t.focus.subjects.slice(0,6),fmtH);
 }

 const attention=make('div','so-analysis-panel so-att-dashboard');
 attention.id='soMonthlyAttentionCard';
 panel.append(attention);
 renderMonthlyAttention(attention);

 const growth=section('Personal growth');
 growth.append(grid([[goals,'Goals'],[m.masteries,'Masteries'],[m.masteryMilestones,'Milestones'],[m.achievements,'Achievements'],[m.dailyChallenges,'Challenges'],[(completions&&t.active)?(completions/t.active).toFixed(1):'0.0','Missions / day']]))

 const intelligence=section('Intelligence',current?'Live month':'Review');
 const compare=(a,b,format)=>`${a>=b?'+':'−'}${format(Math.abs(a-b))}`;
 if(previous.active||previous.total.missed){
   intelligence.append(grid([[compare(completions,previous.total.completed,String),'Vs previous · done'],[compare(t.total.focusMs,previous.total.focusMs,fmtH),'Vs previous · focus'],[compare(t.active,previous.active,String),'Vs previous · active']]));
 } else intelligence.append(grid([['—','Vs previous · done'],['—','Vs previous · focus'],['—','Vs previous · active']]));
 if(current&&elapsed<m.daysInMonth&&elapsed>=3&&t.active>=2){
   const cumulative=field=>{let sum=0;return t.days.map(d=>sum+=d[field]);};
   const actual=cumulative('completed'),factual=cumulative('focusMs').map(ms=>ms/3600000);
   const projected=values=>Array.from({length:m.daysInMonth},(_,i)=>i<elapsed-1?null:values.at(-1)+(i-elapsed+1)*values.at(-1)/elapsed);
   intelligence.append(grid([[Math.round(completions/elapsed*m.daysInMonth),'Est. done'],[fmtH(t.total.focusMs/elapsed*m.daysInMonth),'Est. focus']]));
   chart(intelligence,'Mission outlook',[{name:'Recorded',values:actual},{name:'Estimated',values:projected(actual),dashed:true}]);
   chart(intelligence,'Focus outlook',[{name:'Recorded',values:factual},{name:'Estimated',values:projected(factual),dashed:true}],{format:n=>`${Number(n.toFixed(1))}h`});
 } else if(current&&elapsed<m.daysInMonth){
   intelligence.append(empty('Prediction unlocks after 3 days and 2 active days.'));
 }

 const rewards=section('Rewards');
 rewards.append(grid([[m.cards,'Cards'],[m.badges,'Badges'],[m.treasures,'Treasures'],[m.seasonRewards,'Season rewards']]));
 if(m.badges||m.cards||m.treasures||m.seasonRewards){
   bars(rewards,'Collection spread',[['Cards',m.cards],['Badges',m.badges],['Treasures',m.treasures],['Season',m.seasonRewards]],String);
 }
 panel.append(make('p','so-analysis-foot','Order: Overview → Mission → Focus → Attention → Growth → Intelligence → Rewards.'));
}

/* =========================================================
   MONTHLY REPORT — MISSION TYPE PERFORMANCE
========================================================= */

function getMonthMetrics(year, month) {
    const calculate = window.StandOutCore?.missionHistory?.calculateMonthMetrics ||
        window.calculateMonthMetrics;

    if (typeof calculate !== "function") {
        return { completed: 0, missed: 0, activeDays: 0, improvementPoints: 0, consistency: 0 };
    }

    return calculate(year, month);
}

function resolveReportMonth(year, month) {
    const now = new Date();
    return {
        year: Number.isInteger(year) ? year : now.getFullYear(),
        month: Number.isInteger(month) ? month : now.getMonth()
    };
}


function calculateMissionTypePerformance(year, month) {

    const monthPrefix =
        `${year}-${String(month + 1).padStart(2, "0")}`;

    const result = {
        hardcore: 0,
        recurring: 0,
        oneTime: 0
    };

    Object.keys(window.missionHistory)
        .filter(date =>
            date.startsWith(monthPrefix)
        )
        .forEach(date => {

            const day =
                window.missionHistory[date];

            const events =
                Array.isArray(day.events)
                    ? day.events
                    : [];

            events.forEach(event => {

                if (event.type === "hardcore") {
                    result.hardcore++;
                }

                else if (
                    event.type === "recurring"
                ) {
                    result.recurring++;
                }

                else if (event.type === "one-time") {
                    result.oneTime++;
                }

            });

        });

    return result;
}
/* =========================================================
   MONTHLY REPORT — DAILY CONSISTENCY DATA
========================================================= */

function calculateDailyConsistency(year, month) {

    const daysInMonth =
        new Date(
            year,
            month + 1,
            0
        ).getDate();



    const result = [];

    for (let day = 1; day <= daysInMonth; day++) {

        const dateKey =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const dayData =
            window.missionHistory[dateKey];

        const completed =
            Number(dayData?.completed) || 0;

        const missed =
            Number(dayData?.missed) || 0;

        const total =
            completed + missed;

        const consistency =
            total > 0
                ? Math.round(
                    (completed / total) * 100
                )
                : null;

        result.push({
            day,
            date: dateKey,
            completed,
            missed,
            consistency
        });
    }

    return result;
}

/* =========================================================
   MONTHLY REPORT — MISSION PERFORMANCE
========================================================= */

function calculateMissionPerformance(year, month) {

    const monthPrefix =
        `${year}-${String(month + 1).padStart(2, "0")}`;

    const performance = {
        completed: 0,
        missed: 0,
        total: 0,
        completionRate: 0
    };

    Object.keys(window.missionHistory)
        .filter(date => date.startsWith(monthPrefix))
        .forEach(date => {

            const day =
                window.missionHistory[date];

            performance.completed +=
                Number(day.completed) || 0;

            performance.missed +=
                Number(day.missed) || 0;
        });


    performance.total =
        performance.completed +
        performance.missed;


    if (performance.total > 0) {

        performance.completionRate =
            Math.round(
                (
                    performance.completed /
                    performance.total
                ) * 100
            );

    }


    return performance;
}
/* =========================================================
   MONTHLY REPORT — MONTH OVERVIEW
========================================================= */


function renderMonthlyReport(selectedYear, selectedMonth) {

    const now = new Date();

    // Default to the current month on first load.
    const year = selectedYear ?? now.getFullYear();
    const month = selectedMonth ?? now.getMonth();

    const metrics = getMonthMetrics(year, month);

    const monthName = new Date(year, month, 1)
        .toLocaleDateString([], {
            month: "long",
            year: "numeric"
        });

    // Update the displayed month title.
    const titleElement = document.getElementById("monthlySummaryTitle");
    if (titleElement) {
        titleElement.textContent = monthName;
    }

    // Update the summary metrics.
    const consistencyElement = document.getElementById("monthlyConsistency");
    const completedElement = document.getElementById("monthlyCompleted");
    const missedElement = document.getElementById("monthlyMissed");
    const activeDaysElement = document.getElementById("monthlyActiveDays");
    const pointsElement = document.getElementById("monthlyImprovementPoints");

    if (consistencyElement) consistencyElement.textContent = `${metrics.consistency}%`;
    if (completedElement) completedElement.textContent = metrics.completed;
    if (missedElement) missedElement.textContent = metrics.missed;
    if (activeDaysElement) activeDaysElement.textContent = metrics.activeDays;
    if (pointsElement) pointsElement.textContent = metrics.improvementPoints;

    // Render the visible new analysis before optional legacy sections.
    renderExtendedSummary(year,month,document.getElementById("monthlySummaryText")?.closest(".monthly-summary-card")||document.querySelector("#monthlyReport .monthly-summary-card"));
    // Keep every existing report section in sync with the selected month.
    renderMonthlyActivityCalendar(year, month);
    renderMonthlyConsistencyChart(year, month);
    renderMonthlyMissionPerformance(year, month);
    renderMonthlyMomentum(year, month);
    renderMonthlyMomentumChart(year, month);
    renderMonthlyGoalsProgress(year, month);
    renderMonthlyInsights(year, month);
    renderMonthlySummary(year, month, true);
    renderMonthlyDailyChallenges(year, month);

    // Keep the dropdown synchronized with the displayed report.
    const monthSelect = document.getElementById("monthlyReportMonthSelect");
    if (monthSelect) {
        const selectedValue = `${year}-${String(month + 1).padStart(2, "0")}`;
        if (monthSelect.value !== selectedValue) {
            monthSelect.value = selectedValue;
        }
    }
}

/* =========================================================
   MONTHLY REPORT — MONTH SELECTOR & NAVIGATION
========================================================= */

function initializeMonthlyReportSelector() {
    const monthSelect = document.getElementById("monthlyReportMonthSelect");
    const previousButton = document.getElementById("previousReportMonth");
    const nextButton = document.getElementById("nextReportMonth");

    if (!monthSelect) return;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Find the earliest month recorded in mission history.
    const historyDates = [...Object.keys(window.missionHistory || {}),
        ...readFocus().history.map(s=>dateKey(s.endedAt)),
        ...list(window.goalsData??monthRead('goalsData',[])).map(g=>dateKey(g.achievedAt)),
        ...list(monthRead('standout_masteries',[])).map(m=>dateKey(m.completedAt)),
        ...Object.values(record(monthRead('ownedCards',{}))).map(c=>dateKey(c?.mintedAt)),
        ...list(monthRead('earnedBadges',[])).map(b=>dateKey(b.earnedAt)),
        ...list(monthRead('achievements',[])).map(a=>dateKey(a.unlockedAt)),
        ...Object.values(record(record(monthRead('standout_treasures_v1',{})).owned)).map(dateKey)]
        .filter(date => /^\d{4}-(0[1-9]|1[0-2])(?:-\d{2})?$/.test(date)&&Number(date.slice(0,4))>=1900&&date.slice(0,7)<=`${currentYear}-${String(currentMonth+1).padStart(2,'0')}`)
        .sort();

    let firstYear = currentYear;
    let firstMonth = currentMonth;

    if (historyDates.length > 0) {
        const [year, month] = historyDates[0].split("-").map(Number);
        firstYear = year;
        firstMonth = month - 1;
    }

    // Build options from the earliest recorded month to the current month.
    monthSelect.replaceChildren();

    for (
        let date = new Date(firstYear, firstMonth, 1);
        date <= new Date(currentYear, currentMonth, 1);
        date.setMonth(date.getMonth() + 1)
    ) {
        const year = date.getFullYear();
        const month = date.getMonth();
        const option = document.createElement("option");

        option.value = `${year}-${String(month + 1).padStart(2, "0")}`;
        option.textContent = date.toLocaleDateString([], {
            month: "long",
            year: "numeric"
        });

        monthSelect.appendChild(option);
    }

    function showSelectedMonth() {
        const [year, month] = monthSelect.value.split("-").map(Number);

        if (Number.isInteger(year) && Number.isInteger(month)) {
            renderMonthlyReport(year, month - 1);
        }

        updateNavigationButtons();
    }

    function updateNavigationButtons() {
        const selectedIndex = monthSelect.selectedIndex;

        if (previousButton) {
            previousButton.disabled = selectedIndex <= 0;
        }

        if (nextButton) {
            nextButton.disabled =
                selectedIndex === -1 ||
                selectedIndex >= monthSelect.options.length - 1;
        }
    }

    monthSelect.addEventListener("change", showSelectedMonth);

    if (previousButton) {
        previousButton.addEventListener("click", () => {
            if (monthSelect.selectedIndex > 0) {
                monthSelect.selectedIndex--;
                showSelectedMonth();
            }
        });
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => {
            if (monthSelect.selectedIndex < monthSelect.options.length - 1) {
                monthSelect.selectedIndex++;
                showSelectedMonth();
            }
        });
    }

    // Open the current month by default.
    monthSelect.value =
        `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;

    updateNavigationButtons();
    renderMonthlyReport(currentYear, currentMonth);
}

function getMonthlyMomentumHistory(year, month) {

    const history = (window.Momentum?.getHistory?.()||{});

    const prefix =
        `${year}-${String(month + 1).padStart(2, "0")}`;

    return Object.entries(history)
        .filter(([date]) =>
            date.startsWith(prefix)
        )
        .map(([date, data]) => ({
            date: date,
            momentum: Number(data.momentum) || 0
        }))
        .sort((a, b) =>
            a.date.localeCompare(b.date)
        );
}

function generateMonthlyInsights(year, month) {

    const metrics =
        getMonthMetrics(year, month);

    const performance =
        calculateMissionPerformance(year, month);

    const goals =
        calculateMonthlyGoalMetrics(year, month);

    const insights = [];


    /* =========================
       MISSION PERFORMANCE
    ========================= */

    if (performance.total > 0) {

        if (performance.completionRate >= 80) {

            insights.push({
                type: "positive",
                title: "Strong execution",
                text:
                    `You completed ${performance.completionRate}% of your recorded missions.`
            });

        } else if (
            performance.completionRate >= 50
        ) {

            insights.push({
                type: "neutral",
                title: "Decent execution",
                text:
                    `You completed ${performance.completionRate}% of your recorded missions.`
            });

        } else {

            insights.push({
                type: "warning",
                title: "Execution gap",
                text:
                    `You completed ${performance.completionRate}% of your recorded missions.`
            });

        }

    }


    /* =========================
       CONSISTENCY
    ========================= */

    if (metrics.consistency >= 80) {

        insights.push({
            type: "positive",
            title: "Highly consistent",
            text:
                `Your monthly consistency reached ${metrics.consistency}%.`
        });

    } else if (
        metrics.consistency >= 50
    ) {

        insights.push({
            type: "neutral",
            title: "Room to improve consistency",
            text:
                `Your monthly consistency was ${metrics.consistency}%.`
        });

    } else {

        insights.push({
            type: "warning",
            title: "Consistency needs attention",
            text:
                `Your monthly consistency was ${metrics.consistency}%.`
        });

    }


    /* =========================
       GOALS
    ========================= */

    if (goals.total > 0) {

        if (goals.completionRate === 100) {

            insights.push({
                type: "positive",
                title: "Goals completed",
                text:
                    `You completed all ${goals.total} of your monthly goals.`
            });

        } else {

            insights.push({
                type: "neutral",
                title: "Goal progress",
                text:
                    `You completed ${goals.completed} of ${goals.total} goals.`
            });

        }

    }


    /* =========================
       MOMENTUM
    ========================= */

    if (
        metrics.activeDays > 0 &&
        metrics.momentum !== undefined
    ) {

        insights.push({
            type: "positive",
            title: "Momentum built",
            text:
                `Your current Momentum is ${metrics.momentum}.`
        });

    }


    return insights;
}

/* =========================================================
   MONTHLY REPORT — MOMENTUM METRICS
========================================================= */

function calculateMonthlyMomentum(year, month) {

    const prefix =
        `${year}-${String(month + 1).padStart(2, "0")}`;

    const history =
        (window.Momentum?.getHistory?.()||{});

    const entries =
        Object.entries(history)
            .filter(([date]) =>
                date.startsWith(prefix)
            )
            .sort(
                ([a], [b]) =>
                    a.localeCompare(b)
            );


    const result = {
        started: 0,
        peak: 0,
        ended: 0,
        longest: 0,
        history: []
    };


    if (entries.length === 0) {
        return result;
    }


    /* =========================
       HISTORY
    ========================= */

    result.history =
        entries.map(
            ([date, data]) => ({
                date,
                momentum:
                    Number(data.momentum) || 0,
                energy:
                    Number(data.energy) || 0
            })
        );


    /* =========================
       STARTED
    ========================= */

    result.started =
        result.history[0].momentum;


    /* =========================
       ENDED
    ========================= */

    result.ended =
        result.history[
            result.history.length - 1
        ].momentum;


    /* =========================
       PEAK
    ========================= */

    result.peak =
        Math.max(
            ...result.history.map(
                item => item.momentum
            )
        );


    /* =========================
       LONGEST
    ========================= */

    let currentStreak = 0;

    result.history.forEach(
        item => {

            if (item.momentum > 0) {

                currentStreak =
                    item.momentum;

                result.longest =
                    Math.max(
                        result.longest,
                        currentStreak
                    );

            } else {

                currentStreak = 0;

            }

        }
    );


    return result;
}

/* =========================================================
   MONTHLY REPORT — DAILY CHALLENGES
========================================================= */

/* =========================================================
   MONTHLY REPORT — DAILY CHALLENGE METRICS
========================================================= */

function calculateMonthlyDailyChallenges(year, month) {

    const monthPrefix =
        `${year}-${String(month + 1).padStart(2, "0")}`;

    const daysInMonth =
        new Date(
            year,
            month + 1,
            0
        ).getDate();

    const now = new Date();

    const isCurrentMonth =
        year === now.getFullYear() &&
        month === now.getMonth();

    const totalDays =
        isCurrentMonth
            ? now.getDate()
            : daysInMonth;

    let completed = 0;
    let points = 0;

    Object.keys(window.missionHistory)
        .filter(date =>
            date.startsWith(monthPrefix)
        )
        .forEach(date => {

            const events =
                Array.isArray(
                    window.missionHistory[date]?.events
                )
                    ? window.missionHistory[date].events
                    : [];

            events.forEach(event => {

                if (
                    event.type === "daily-challenge" &&
                    event.status === "completed"
                ) {

                    completed++;

                    points +=
                        Number(
                            event.pointsDelta
                        ) || 0;

                }

            });

        });


    return {
        completed,
        total: totalDays,
        points,
        rate:
            totalDays > 0
                ? Math.round(
                    (completed / totalDays) * 100
                )
                : 0
    };
}

/* =========================================================
   MONTHLY REPORT — DAILY CHALLENGE UI
========================================================= */

function renderMonthlyDailyChallenges(year, month) {

    const data =
        calculateMonthlyDailyChallenges(
            year,
            month
        );


    const count =
        document.getElementById(
            "monthlyDailyChallengeCount"
        );

    const progress =
        document.getElementById(
            "monthlyDailyChallengeProgress"
        );

    const rate =
        document.getElementById(
            "monthlyDailyChallengeRate"
        );

    const points =
        document.getElementById(
            "monthlyDailyChallengePoints"
        );

    const message =
        document.getElementById(
            "monthlyDailyChallengeMessage"
        );


    if (count) {

        count.textContent =
            `${data.completed} / ${data.total}`;

    }


    if (progress) {

        progress.style.width =
            `${Math.min(data.rate, 100)}%`;

    }


    if (rate) {

        rate.textContent =
            `${data.rate}%`;

    }


    if (points) {

        points.textContent =
            `+${data.points} IP`;

    }


    if (message) {

        if (data.completed === 0) {

            message.textContent =
                "No Daily Challenges completed yet.";

        } else if (
            data.completed === data.total
        ) {

            message.textContent =
                "You conquered every Daily Challenge this month.";

        } else if (
            data.rate >= 75
        ) {

            message.textContent =
                "Excellent consistency. You kept showing up.";

        } else if (
            data.rate >= 50
        ) {

            message.textContent =
                "Good work. Keep building the habit.";

        } else {

            message.textContent =
                "Every challenge conquered is progress.";

        }

    }

}

function generateMonthlySummary(year, month) {

    const metrics =
        getMonthMetrics(year, month);

    const performance =
        calculateMissionPerformance(year, month);

    const goals =
        calculateMonthlyGoalMetrics(year, month);

    const dailyChallenges =
        calculateMonthlyDailyChallenges(
            year,
            month
        );

    const monthName =
        new Date(year, month, 1)
            .toLocaleDateString([], {
                month: "long"
            });



    let opening;

    if (performance.total === 0) {

        opening =
            `${monthName} doesn't have enough recorded data for a meaningful summary.`;

    } else if (performance.completionRate >= 80) {

        opening =
            `${monthName} was a strong execution month.`;

    } else if (performance.completionRate >= 50) {

        opening =
            `${monthName} was a moderately productive month.`;

    } else {

        opening =
            `${monthName} was a challenging month.`;
    }


    let consistencyInsight;

    if (performance.total === 0) {

        consistencyInsight =
            `There isn't enough recorded activity to evaluate consistency.`;

    } else if (metrics.consistency >= 80) {

        consistencyInsight =
            `You maintained strong consistency at ${metrics.consistency}%.`;

    } else if (metrics.consistency >= 50) {

        consistencyInsight =
            `Your consistency was ${metrics.consistency}%, leaving room to build a stronger routine.`;

    } else {

        consistencyInsight =
            `Your consistency was ${metrics.consistency}%, making consistency the biggest area to improve.`;
    }

    let goalInsight = "";

    if (goals.total > 0) {

        if (goals.completionRate === 100) {

            goalInsight =
                `You completed all ${goals.total} of your goals.`;

        } else {

            goalInsight =
                `You completed ${goals.completed} of ${goals.total} goals.`;
        }

    }

    let dailyChallengeInsight = "";

    if (dailyChallenges.completed === 1) {

        dailyChallengeInsight =
            "You completed 1 Daily Challenge this month.";

    } else if (dailyChallenges.completed > 1) {

        dailyChallengeInsight =
            `You completed ${dailyChallenges.completed} Daily Challenges this month.`;

    }


    return {
        month: monthName,
        opening,
        completionRate:
            performance.completionRate,
        consistency:
            metrics.consistency,
        completedMissions:
            performance.completed,
        missedMissions:
            performance.missed,
        goalsCompleted:
            goals.completed,
        goalsTotal:
            goals.total,
        summary:
            `${opening} You completed ${performance.completionRate}% of your recorded missions. ${consistencyInsight} ${dailyChallengeInsight} ${goalInsight}`
    };
}
/* =========================================================
   MONTHLY REPORT — MISSION PERFORMANCE UI
========================================================= */

function renderMonthlyMissionPerformance(year, month) {

    const performance =
        calculateMissionPerformance(
            year,
            month
        );

    const rate =
        document.getElementById(
            "missionCompletionRate"
        );

    const completed =
        document.getElementById(
            "missionPerformanceCompleted"
        );

    const missed =
        document.getElementById(
            "missionPerformanceMissed"
        );

    const total =
        document.getElementById(
            "missionPerformanceTotal"
        );


    if (rate) {
        rate.textContent =
            `${performance.completionRate}%`;
    }

    if (completed) {
        completed.textContent =
            performance.completed;
    }

    if (missed) {
        missed.textContent =
            performance.missed;
    }

    if (total) {
        total.textContent =
            performance.total;
    }

    const types =
        calculateMissionTypePerformance(
            year,
            month
        );

    const hardcore =
        document.getElementById(
            "missionHardcoreCount"
        );

    const recurring =
        document.getElementById(
            "missionRecurringCount"
        );

    const oneTime =
        document.getElementById(
            "missionOneTimeCount"
        );

    if (hardcore) {
        hardcore.textContent =
            types.hardcore;
    }

    if (recurring) {
        recurring.textContent =
            types.recurring;
    }

    if (oneTime) {
        oneTime.textContent =
            types.oneTime;
    }
}

function renderMonthlyMomentumChart(year, month) {

    const container =
        document.getElementById(
            "monthlyMomentumChart"
        );

    if (!container) {
        return;
    }

    const history =
        getMonthlyMomentumHistory(
            year,
            month
        );

    container.replaceChildren();


    const yAxis =
        document.getElementById(
            "momentumGraphYAxis"
        );

    const xAxis =
        document.getElementById(
            "momentumGraphXAxis"
        );

    const peakLabel =
        document.getElementById(
            "monthlyMomentumPeakLabel"
        );


    if (yAxis) {
        yAxis.replaceChildren();
    }

    if (xAxis) {
        xAxis.replaceChildren();
    }


    /* =========================================
       EMPTY STATE
    ========================================= */

    if (history.length === 0) {

        const emptyState = document.createElement("div");
        emptyState.className = "momentum-graph-empty";
        emptyState.textContent = "No Momentum data for this month.";
        container.replaceChildren(emptyState);

        return;
    }


    /* =========================================
       VALUES
    ========================================= */

    const values =
        history.map(
            item => Number(item.momentum) || 0
        );


    const maxMomentum =
        Math.max(...values, 1);


    const graphMax =
        Math.max(
            1,
            Math.ceil(maxMomentum / 5) * 5
        );


    /* =========================================
       PEAK LABEL
    ========================================= */

    if (peakLabel) {

        peakLabel.textContent =
            `Peak ${maxMomentum}`;

    }


    /* =========================================
       Y AXIS
    ========================================= */

    if (yAxis) {

        const steps = 4;

        for (
            let i = steps;
            i >= 0;
            i--
        ) {

            const value =
                Math.round(
                    (graphMax / steps) * i
                );

            const label =
                document.createElement("span");

            label.textContent = value;

            yAxis.appendChild(label);
        }
    }


    /* =========================================
       SVG
    ========================================= */

    const width = 1000;
    const height = 300;

    const paddingTop = 18;
    const paddingBottom = 18;
    const paddingLeft = 8;
    const paddingRight = 8;

    const graphWidth =
        width -
        paddingLeft -
        paddingRight;

    const graphHeight =
        height -
        paddingTop -
        paddingBottom;


    const points =
        history.map(
            (item, index) => {

                const x =
                    history.length === 1
                        ? width / 2
                        : paddingLeft +
                        (
                            index /
                            (history.length - 1)
                        ) *
                        graphWidth;


                const y =
                    paddingTop +
                    graphHeight -
                    (
                        item.momentum /
                        graphMax
                    ) *
                    graphHeight;


                return {
                    x,
                    y,
                    date: item.date,
                    momentum: item.momentum
                };

            }
        );


    const svg =
        document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );


    svg.setAttribute(
        "viewBox",
        `0 0 ${width} ${height}`
    );

    svg.setAttribute(
        "preserveAspectRatio",
        "none"
    );


    /* =========================================
       GRID
    ========================================= */

    const gridSteps = 4;

    for (
        let i = 0;
        i <= gridSteps;
        i++
    ) {

        const y =
            paddingTop +
            (
                graphHeight /
                gridSteps
            ) *
            i;


        const line =
            document.createElementNS(
                "http://www.w3.org/2000/svg",
                "line"
            );


        line.setAttribute(
            "x1",
            0
        );

        line.setAttribute(
            "x2",
            width
        );

        line.setAttribute(
            "y1",
            y
        );

        line.setAttribute(
            "y2",
            y
        );

        line.setAttribute(
            "class",
            "momentum-grid-line"
        );


        svg.appendChild(line);
    }


    /* =========================================
       AREA
    ========================================= */

    const areaPoints = [
        `${points[0].x},${height}`,
        ...points.map(
            point =>
                `${point.x},${point.y}`
        ),
        `${points[points.length - 1].x},${height}`
    ];


    const area =
        document.createElementNS(
            "http://www.w3.org/2000/svg",
            "polygon"
        );


    area.setAttribute(
        "points",
        areaPoints.join(" ")
    );

    area.setAttribute(
        "class",
        "momentum-chart-area-fill"
    );


    svg.appendChild(area);


    /* =========================================
       LINE
    ========================================= */

    const line =
        document.createElementNS(
            "http://www.w3.org/2000/svg",
            "polyline"
        );


    line.setAttribute(
        "points",
        points
            .map(
                point =>
                    `${point.x},${point.y}`
            )
            .join(" ")
    );


    line.setAttribute(
        "class",
        "momentum-chart-line"
    );


    svg.appendChild(line);


    /* =========================================
       POINTS
    ========================================= */

    points.forEach(
        point => {

            const circle =
                document.createElementNS(
                    "http://www.w3.org/2000/svg",
                    "circle"
                );


            circle.setAttribute(
                "cx",
                point.x
            );

            circle.setAttribute(
                "cy",
                point.y
            );

            circle.setAttribute(
                "r",
                "5"
            );

            circle.setAttribute(
                "class",
                "momentum-chart-point"
            );


            svg.appendChild(circle);

        }
    );


    container.appendChild(svg);


    /* =========================================
       X AXIS
    ========================================= */

    if (xAxis) {

        const labels = [];


        if (history.length <= 5) {

            history.forEach(
                item => {

                    labels.push(item);

                }
            );

        } else {

            labels.push(
                history[0]
            );

            labels.push(
                history[
                Math.floor(
                    history.length / 2
                )
                ]
            );

            labels.push(
                history[
                history.length - 1
                ]
            );

        }


        labels.forEach(
            item => {

                const label =
                    document.createElement(
                        "span"
                    );


                const date =
                    new Date(
                        item.date + "T00:00:00"
                    );


                label.textContent =
                    date.toLocaleDateString(
                        [],
                        {
                            day: "numeric",
                            month: "short"
                        }
                    );


                xAxis.appendChild(
                    label
                );

            }
        );

    }

}

function getMonthlyEnergyHistory(year, month) {

    const history = (window.Momentum?.getHistory?.()||{});

    const prefix =
        `${year}-${String(month + 1).padStart(2, "0")}`;

    return Object.entries(history)
        .filter(([date]) =>
            date.startsWith(prefix)
        )
        .map(([date, data]) => ({
            date: date,
            energy: Number(data.energy) || 0
        }))
        .sort((a, b) =>
            a.date.localeCompare(b.date)
        );
}
/* =========================================================
   MONTHLY REPORT — MOMENTUM JOURNEY UI
========================================================= */

function renderMonthlyMomentum(year, month) {

    ({ year, month } = resolveReportMonth(year, month));

    const momentum =
        calculateMonthlyMomentum(
            year,
            month
        );


    const ended =
        document.getElementById(
            "monthlyMomentumEnded"
        );

    const started =
        document.getElementById(
            "monthlyMomentumStarted"
        );

    const peak =
        document.getElementById(
            "monthlyMomentumPeak"
        );

    const endedStat =
        document.getElementById(
            "monthlyMomentumEndedStat"
        );

    const longest =
        document.getElementById(
            "monthlyMomentumLongest"
        );


    if (ended) {
        ended.textContent =
            momentum.ended;
    }

    if (started) {
        started.textContent =
            momentum.started;
    }

    if (peak) {
        peak.textContent =
            momentum.peak;
    }

    if (endedStat) {
        endedStat.textContent =
            momentum.ended;
    }

    if (longest) {
        longest.textContent =
            `${momentum.longest} ${momentum.longest === 1
                ? "DAY"
                : "DAYS"
            }`;
    }

}

function renderMonthlyInsights(year, month) {

    const container =
        document.getElementById(
            "monthlyInsights"
        );

    if (!container) {
        return;
    }

    const insights =
        generateMonthlyInsights(
            year,
            month
        );

    container.replaceChildren();


    if (insights.length === 0) {

        const emptyState = document.createElement("div");
        emptyState.className = "monthly-insight-empty";
        emptyState.textContent = "Not enough data to generate insights yet.";
        container.appendChild(emptyState);

        return;
    }


    const fragment = document.createDocumentFragment();
    const allowedInsightTypes = new Set(["positive", "neutral", "warning"]);

    insights.forEach(insight => {

        const item = document.createElement("div");
        const insightType = allowedInsightTypes.has(insight.type)
            ? insight.type
            : "neutral";
        item.className = `monthly-insight monthly-insight-${insightType}`;

        const indicator = document.createElement("div");
        indicator.className = "monthly-insight-indicator";

        const content = document.createElement("div");
        content.className = "monthly-insight-content";

        const title = document.createElement("strong");
        title.textContent = String(insight.title ?? "");

        const description = document.createElement("span");
        description.textContent = String(insight.text ?? "");

        content.append(title, description);
        item.append(indicator, content);
        fragment.appendChild(item);

    });

    container.replaceChildren(fragment);

}

function renderMonthlySummary(year, month, analysisAlreadyRendered=false) {

    ({ year, month } = resolveReportMonth(year, month));

    const summary =
        generateMonthlySummary(
            year,
            month
        );

    const title =
        document.getElementById(
            "monthlySummaryTitle"
        );

    const text =
        document.getElementById(
            "monthlySummaryText"
        );

    const completion =
        document.getElementById(
            "monthlySummaryCompletion"
        );

    const consistency =
        document.getElementById(
            "monthlySummaryConsistency"
        );

    const goals =
        document.getElementById(
            "monthlySummaryGoals"
        );


    if (title) {
        title.textContent =
            summary.month;
    }


    if (text) {
        text.textContent = summary.summary;
        text.hidden = true;
    }


    if (completion) {
        completion.textContent =
            `${summary.completionRate}%`;
    }


    if (consistency) {
        consistency.textContent =
            `${summary.consistency}%`;
    }


    if (goals) {
        goals.textContent =
            `${summary.goalsCompleted}/${summary.goalsTotal}`;
    }
    if(!analysisAlreadyRendered)renderExtendedSummary(year,month,text?.closest('.monthly-summary-card')||document.querySelector("#monthlyReport .monthly-summary-card"));
}
/* =========================================================
   MONTHLY REPORT — ACTIVITY CALENDAR
========================================================= */

function renderMonthlyActivityCalendar(year, month) {

    const container =
        document.getElementById(
            "monthlyActivityCalendar"
        );

    if (!container) return;

    container.replaceChildren();


    /* =========================
       MONTH INFORMATION
    ========================= */

    const firstDay =
        new Date(
            year,
            month,
            1
        );

    const daysInMonth =
        new Date(
            year,
            month + 1,
            0
        ).getDate();


    /*
     * JavaScript:
     *
     * Sunday = 0
     * Monday = 1
     * ...
     *
     * Our calendar starts Monday.
     */
    const firstWeekday =
        (firstDay.getDay() + 6) % 7;


    /* =========================
       WEEKDAY HEADERS
    ========================= */

    const weekdays = [
        "MON",
        "TUE",
        "WED",
        "THU",
        "FRI",
        "SAT",
        "SUN"
    ];

    weekdays.forEach(day => {

        const header =
            document.createElement("div");

        header.className =
            "calendar-weekday";

        header.textContent =
            day;

        container.appendChild(header);

    });


    /* =========================
       EMPTY CELLS
    ========================= */

    for (
        let i = 0;
        i < firstWeekday;
        i++
    ) {

        const empty =
            document.createElement("div");

        empty.className =
            "calendar-day calendar-empty";

        container.appendChild(empty);

    }


    /* =========================
       DAYS
    ========================= */

    const today =
        getISTDate();

    const todayKey =
        today.toISOString()
            .slice(0, 10);


    for (
        let day = 1;
        day <= daysInMonth;
        day++
    ) {

        const dateKey =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const dayData =
            window.missionHistory[dateKey];


        const cell =
            document.createElement("div");

        cell.className =
            "calendar-day";


        /* =========================
           DAY NUMBER
        ========================= */

        const number =
            document.createElement("span");

        number.className =
            "calendar-day-number";

        number.textContent =
            day;

        cell.appendChild(number);


        /* =========================
           ACTIVITY STATE
        ========================= */

        const events =
            dayData &&
                Array.isArray(dayData.events)
                ? dayData.events
                : [];


        const hasCompleted =
            events.some(
                event =>
                    event.status === "completed"
            );

        const hasMissed =
            events.some(
                event =>
                    event.status === "missed"
            );


        if (hasCompleted && hasMissed) {

            cell.classList.add(
                "calendar-partial"
            );

        }
        else if (hasCompleted) {

            cell.classList.add(
                "calendar-active"
            );

        }
        else if (hasMissed) {

            cell.classList.add(
                "calendar-missed"
            );

        }
        else {

            cell.classList.add(
                "calendar-no-activity"
            );

        }

        /* =========================
           TODAY
        ========================= */

        if (dateKey === todayKey) {

            cell.classList.add(
                "calendar-today"
            );

        }


        container.appendChild(cell);

    }

}

function calculateMonthlyGoalMetrics(year, month) {

    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 1);

    const goals = window.goalsData.filter(goal => {

        const deadline =
            goal.deadline
                ? new Date(goal.deadline)
                : null;

        const achievedAt =
            goal.achievedAt
                ? new Date(goal.achievedAt)
                : null;

        return (
            (deadline && deadline >= start && deadline < end) ||
            (achievedAt && achievedAt >= start && achievedAt < end)
        );
    });

    const completed =
        goals.filter(goal => goal.achieved).length;

    const active =
        goals.filter(goal =>
            !goal.achieved &&
            new Date(goal.deadline) >= new Date()
        ).length;

    const missed =
        goals.filter(goal =>
            !goal.achieved &&
            goal.deadline &&
            new Date(goal.deadline) < new Date()
        ).length;

    const total = goals.length;

    const completionRate =
        total > 0
            ? Math.round((completed / total) * 100)
            : 0;

    return {
        completed,
        active,
        missed,
        total,
        completionRate
    };
}
/* =========================================================
   MONTHLY REPORT — CONSISTENCY GRAPH
========================================================= */

function renderMonthlyConsistencyChart(year, month) {

    const container =
        document.getElementById(
            "monthlyConsistencyChart"
        );

    if (!container) return;

    container.replaceChildren();

    const data =
        calculateDailyConsistency(
            year,
            month
        );


    /* =========================
       CHART
    ========================= */

    const chart =
        document.createElement("div");

    chart.className =
        "consistency-chart-inner";


    /* =========================
       Y AXIS
    ========================= */

    const yAxis =
        document.createElement("div");

    yAxis.className =
        "consistency-y-axis";

    [100, 75, 50, 25, 0]
        .forEach(value => {

            const label =
                document.createElement("span");

            label.textContent =
                value + "%";

            yAxis.appendChild(label);

        });


    chart.appendChild(yAxis);


    /* =========================
       GRAPH AREA
    ========================= */

    const graph =
        document.createElement("div");

    graph.className =
        "consistency-graph-area";


    /* =========================
       GRID
    ========================= */

    [100, 75, 50, 25, 0]
        .forEach(value => {

            const line =
                document.createElement("div");

            line.className =
                "consistency-grid-line";

            line.style.bottom =
                `${value}%`;

            graph.appendChild(line);

        });


    /* =========================
       SVG
    ========================= */

    const svg =
        document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );

    svg.classList.add(
        "consistency-svg"
    );

    svg.setAttribute(
        "viewBox",
        `0 0 ${data.length * 20} 100`
    );

    svg.setAttribute(
        "preserveAspectRatio",
        "none"
    );


    /* =========================
       POINTS
    ========================= */

    const points = [];

    data.forEach((item, index) => {

        if (item.consistency === null) {
            return;
        }

        const x =
            index * 20 + 10;

        const y =
            100 - item.consistency;

        points.push({
            x,
            y,
            item
        });

    });


    /* =========================
       LINE
    ========================= */

    if (points.length > 1) {

        const path =
            document.createElementNS(
                "http://www.w3.org/2000/svg",
                "polyline"
            );

        path.setAttribute(
            "points",
            points
                .map(point =>
                    `${point.x},${point.y}`
                )
                .join(" ")
        );

        path.classList.add(
            "consistency-line"
        );

        svg.appendChild(path);

    }


    /* =========================
       POINT DOTS
    ========================= */

    points.forEach(point => {

        const circle =
            document.createElementNS(
                "http://www.w3.org/2000/svg",
                "circle"
            );

        circle.setAttribute(
            "cx",
            point.x
        );

        circle.setAttribute(
            "cy",
            point.y
        );

        circle.setAttribute(
            "r",
            "2"
        );

        circle.classList.add(
            "consistency-point"
        );

        svg.appendChild(circle);

    });


    graph.appendChild(svg);


    /* =========================
       X AXIS
    ========================= */

    const xAxis =
        document.createElement("div");

    xAxis.className =
        "consistency-x-axis";

    data.forEach(item => {

        const label =
            document.createElement("span");

        /*
         * Only show useful labels.
         */
        if (
            item.day === 1 ||
            item.day % 7 === 0 ||
            item.day === data.length
        ) {
            label.textContent =
                item.day;
        }

        xAxis.appendChild(label);

    });

    graph.appendChild(xAxis);

    chart.appendChild(graph);

    container.appendChild(chart);
}

function getMonthlyGoalProgress(year, month) {

    const metrics =
        calculateMonthlyGoalMetrics(
            year,
            month
        );

    return {
        ...metrics,
        progress: metrics.completionRate
    };
}

function renderMonthlyGoalsProgress(year, month) {

    const metrics =
        getMonthlyGoalProgress(
            year,
            month
        );

    const progressValue =
        document.getElementById(
            "monthlyGoalsProgressValue"
        );

    const completedText =
        document.getElementById(
            "monthlyGoalsCompletedText"
        );

    const progressBar =
        document.getElementById(
            "monthlyGoalsProgressBar"
        );

    const completed =
        document.getElementById(
            "monthlyGoalsCompleted"
        );

    const missed =
        document.getElementById(
            "monthlyGoalsMissed"
        );

    const active =
        document.getElementById(
            "monthlyGoalsActive"
        );


    if (progressValue) {
        progressValue.textContent =
            `${metrics.progress}%`;
    }


    if (completedText) {
        completedText.textContent =
            `${metrics.completed} of ${metrics.total}`;
    }


    if (progressBar) {
        progressBar.style.width =
            `${metrics.progress}%`;
    }


    if (completed) {
        completed.textContent =
            metrics.completed;
    }


    if (missed) {
        missed.textContent =
            metrics.missed;
    }


    if (active) {
        active.textContent =
            metrics.active;
    }

}


export const monthlyReport = Object.freeze({
    initializeMonthlyReportSelector,
    renderMonthlyReport,
    renderMonthlySummary,
    renderMonthlyMomentum
});
