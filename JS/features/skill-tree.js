import { createSkill, removeSkillRecord, cumulativeXP, getSkillXP } from './skills.js';

export const milestones = Object.freeze([
    [1, 'First step'], [5, 'Foundation'], [15, 'Practice'],
    [30, 'Momentum'], [100, 'Milestone'], [200, 'Specialist'],
    [350, 'Expert'], [500, 'Master'], [750, 'Grandmaster'], [1000, 'Legend']
]);
const starters = ['Knowledge', 'Creativity', 'Focus', 'Wellbeing', 'Social'];
export function totalXP(level, xp) {
    return cumulativeXP(level, xp);
}
function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
}
function button(cls, text, action) {
    const el = element('button', cls, text);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
}
// Presentation only. Skill storage, XP thresholds and linking stay in skills.js.
function progress(xp) {
    const achieved = milestones.filter(([threshold]) => xp >= threshold);
    const next = milestones[achieved.length] || null;
    return { rank: achieved.at(-1)?.[1] || 'Not started', next,
        percent: next ? Math.max(0, Math.min(100, xp / next[0] * 100)) : 100,
        count: achieved.length };
}
function bar(info, xp) {
    const track = element('div','st-track st-card-track');
    track.setAttribute('role','progressbar');
    track.setAttribute('aria-label', info.next ? `XP towards ${info.next[1]}` : 'Milestones complete');
    track.setAttribute('aria-valuemin','0');
    track.setAttribute('aria-valuemax',String(info.next?.[0] || 1000));
    track.setAttribute('aria-valuenow',String(Math.min(xp,info.next?.[0] || 1000)));
    const fill=element('div','st-fill'); fill.style.width=`${info.percent}%`; track.append(fill); return track;
}
function makeJourney(xp) {
    const info=progress(xp), wrap=element('div','st-journey'), ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 88 520'); svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true'); svg.setAttribute('class','st-journey-line');
    for(let i=0;i<milestones.length-1;i++) {
        const x=i%2?66:22, nextX=i%2?22:66, y=26+i*52;
        const path=document.createElementNS(ns,'path');
        path.setAttribute('d',`M ${x} ${y} C ${x} ${y+26}, ${nextX} ${y+26}, ${nextX} ${y+52}`);
        path.setAttribute('class',xp>=milestones[i+1][0]?'st-path-done':i===info.count-1?'st-path-next':'st-path-future');
        svg.append(path);
    }
    const rows=element('ol','st-journey-rows'); rows.setAttribute('aria-label','Skill milestones in order');
    milestones.forEach(([threshold,name],i)=>{
        const done=xp>=threshold, next=info.next?.[0]===threshold;
        const row=element('li',`st-journey-row ${i%2?'st-right':'st-left'}${done?' is-unlocked':''}${next?' is-next':''}`);
        const mark=element('span','st-journey-mark',done?'✓':next?'◇':'·'); mark.setAttribute('aria-hidden','true');
        const label=element('div','st-journey-label');
        label.append(element('strong','',name),element('small','',`${threshold.toLocaleString('en-IN')} XP${next?' · Next':''}`));
        const state=element('span','st-sr-only',done?'Unlocked':next?'Next milestone':'Locked');
        if(next)row.setAttribute('aria-current','step');
        row.append(mark,label,state); rows.append(row);
    });
    wrap.append(svg,rows); return wrap;
}
function ensureCardStyle() {
    if(document.getElementById('st-cards-journey-style'))return;
    const style=element('style');style.id='st-cards-journey-style';style.textContent=`
#skill-tree-root {--st-accent:var(--premium-accent,var(--so-button,#60a5fa));--st-text:var(--premium-text,var(--so-text,#f5f7fb));--st-panel:var(--premium-surface,var(--so-panel,#111827));--st-muted:color-mix(in srgb,var(--st-text) 68%,transparent);--st-line:color-mix(in srgb,var(--st-text) 14%,transparent);--st-tint:color-mix(in srgb,var(--st-accent) 10%,transparent);}
#skill-tree-root .st-panel{padding:clamp(12px,3vw,18px);}
#skill-tree-root .st-title{font-size:20px;margin:0;line-height:1.3;letter-spacing:-.025em;}
#skill-tree-root .st-card-list{display:grid;gap:8px;margin-top:12px;min-width:0;}
#skill-tree-root .st-card-list .st-branch.st-skill-card{width:100%;display:grid;grid-template-columns:minmax(0,1fr);gap:9px;text-align:left;justify-items:stretch;align-items:stretch;padding:11px 12px;border:1px solid var(--st-line);border-radius:8px;background:var(--st-tint);min-width:0;box-shadow:none;}
#skill-tree-root .st-skill-card:hover{border-color:var(--st-accent);}
#skill-tree-root .st-card-top{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:9px;min-width:0;}
#skill-tree-root .st-card-icon{width:30px;height:30px;border:1px solid var(--st-line);border-radius:6px;display:grid;place-items:center;color:var(--st-accent);font-size:17px;line-height:1;}
#skill-tree-root .st-card-copy{display:grid;gap:2px;min-width:0;}
#skill-tree-root .st-card-name{font-size:14px;font-weight:650;overflow-wrap:anywhere;line-height:1.25;}
#skill-tree-root .st-card-rank{font-size:11px;color:var(--st-muted);line-height:1.3;}
#skill-tree-root .st-card-xp{font-size:12px;color:var(--st-accent);font-weight:650;text-align:right;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;max-width:110px;}
#skill-tree-root .st-card-track{height:4px;width:100%;border-radius:2px;}
#skill-tree-root .st-card-bottom{display:flex;justify-content:space-between;align-items:center;gap:5px;font-size:10px;color:var(--st-muted);line-height:1.3;}
#skill-tree-root .st-card-bottom .st-card-arrow{color:var(--st-accent);font-size:18px;line-height:1;}
#skill-tree-root .st-dialog{width:min(440px,calc(100% - 24px));max-height:calc(100dvh - 24px);}
#skill-tree-root .st-dialog .st-detail{padding:16px;}
#skill-tree-root .st-dialog-header{margin-bottom:7px;}
#skill-tree-root .st-dialog .st-detail-head h3{font-size:22px;line-height:1.2;overflow-wrap:anywhere;min-width:0;margin:0;}
#skill-tree-root .st-name-group{display:flex;align-items:center;gap:7px;min-width:0;}
#skill-tree-root .st-rename{display:inline-grid;place-items:center;flex:none;width:32px;height:32px;padding:0;margin:0;border:0;border-radius:5px;background:transparent;box-shadow:none;color:var(--st-accent);cursor:pointer;transform:none;}
#skill-tree-root .st-rename svg{width:16px;height:16px;display:block;pointer-events:none;}
#skill-tree-root .st-rename:hover,#skill-tree-root .st-rename:focus-visible{background:var(--st-tint);outline:1px solid var(--st-accent);}
#skill-tree-root .st-dialog .st-detail-head .st-accent{font-size:15px;white-space:normal;text-align:right;overflow-wrap:anywhere;}
#skill-tree-root .st-journey-summary{margin:12px 0 5px;padding:11px 12px;display:grid;gap:8px;border:1px solid var(--st-line);border-radius:7px;background:var(--st-tint);}
#skill-tree-root .st-journey-summary-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;}
#skill-tree-root .st-journey-summary-top strong{color:var(--st-accent);font-size:13px;}
#skill-tree-root .st-journey-summary small{font-size:11px;color:var(--st-muted);}
#skill-tree-root .st-journey{position:relative;height:520px;margin:5px 0 0;}
#skill-tree-root .st-journey-line{position:absolute;left:50%;top:0;transform:translateX(-50%);width:88px;height:520px;pointer-events:none;overflow:visible;}
#skill-tree-root .st-journey-line path{fill:none;stroke-width:1.8;stroke-linecap:round;}
#skill-tree-root .st-path-done{stroke:var(--st-accent);opacity:.85;}
#skill-tree-root .st-path-next{stroke:var(--st-accent);stroke-dasharray:3 4;opacity:.65;}
#skill-tree-root .st-path-future{stroke:var(--st-line);stroke-dasharray:3 5;}
#skill-tree-root .st-journey-rows{display:grid;grid-template-rows:repeat(10,52px);list-style:none;margin:0;padding:0;position:relative;}
#skill-tree-root .st-journey-row{display:grid;grid-template-columns:minmax(0,1fr) 88px minmax(0,1fr);align-items:center;position:relative;min-width:0;margin:0;padding:0;}
#skill-tree-root .st-journey-mark{grid-column:2;grid-row:1;justify-self:start;margin-left:7px;width:30px;height:30px;display:grid;place-items:center;border:1px solid var(--st-line);border-radius:50%;background:var(--st-panel);color:var(--st-muted);font-size:15px;font-weight:650;z-index:1;line-height:1;}
#skill-tree-root .st-right .st-journey-mark{margin-left:51px;}
#skill-tree-root .st-journey-row.is-unlocked .st-journey-mark{color:var(--st-accent);border-color:var(--st-accent);background:var(--st-panel);}
#skill-tree-root .st-journey-row.is-next .st-journey-mark{border:2px solid var(--st-accent);color:var(--st-accent);box-shadow:0 0 0 4px var(--st-tint);}
#skill-tree-root .st-journey-label{grid-column:1;grid-row:1;text-align:right;display:grid;gap:2px;min-width:0;padding-right:0;}
#skill-tree-root .st-right .st-journey-label{grid-column:3;text-align:left;}
#skill-tree-root .st-journey-label strong{font-size:12px;font-weight:650;line-height:1.2;overflow-wrap:anywhere;}
#skill-tree-root .st-journey-label small{font-size:10px;line-height:1.2;}
#skill-tree-root .st-journey-row:not(.is-unlocked):not(.is-next) .st-journey-label{color:var(--st-muted);}
#skill-tree-root .st-journey-row.is-next .st-journey-label strong{color:var(--st-accent);}
#skill-tree-root .st-sr-only{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
#skill-tree-root .st-remove-area{margin-top:8px;padding-top:9px;}
#skill-tree-root .st-remove-area .st-action{min-height:40px;}
@media(max-width:350px){#skill-tree-root .st-dialog .st-detail{padding:12px;}#skill-tree-root .st-journey-label strong{font-size:11px;}#skill-tree-root .st-card-list .st-branch.st-skill-card{padding:10px;}}
`;document.head.append(style);
}
function init() {
    const root = document.getElementById('skill-tree-root');
    if (!root || !document.getElementById('skill-list')) return;
    ensureCardStyle();
    let selected = null, selectedName = '', previousNodes = [];
    let signature = '';
    let opened = false;
    function read() {
        return Array.from(document.querySelectorAll('#skill-list .skill')).map((el, i) => ({
            el, i, name: el.querySelector('strong')?.textContent.trim() || 'Skill',
            xp: getSkillXP(el)
        }));
    }
    function render(force = false) {
        const skills = read();
        const next = JSON.stringify(skills.map(s => [s.name, s.xp]));
        if (!force && signature === next && previousNodes.length === skills.length && skills.every((s,i)=>s.el===previousNodes[i])) return;
        signature = next; previousNodes=skills.map(s=>s.el);
        if (!skills.some(s => s.el === selected)) selected = skills.find(s=>s.name===selectedName)?.el || skills[0]?.el || null;
        const active = skills.find(s => s.el === selected);
        selectedName=active?.name||'';
        const panel = element('div', 'st-panel');
        const head = element('div', 'st-head');
        const heading = element('div');
        heading.append(element('h2', 'st-title', 'Skill Tree'));
        head.append(heading, button('st-action', '+ Skill', () => window.openModal?.('skill')));
        panel.append(head);
        if (!active) {
            const empty = element('div','st-empty');
            empty.append(element('strong','','Your journey starts here'), element('p','st-muted','Add a skill, then link it to your missions.'));
            panel.append(empty);
        } else {
            const branches = element('div','st-card-list');
            branches.setAttribute('aria-label','Skills');
            for (const skill of skills) {
                const info=progress(skill.xp);
                const branch = button('st-branch st-skill-card','',()=>{selected=skill.el;opened=true;render(true);});
                branch.dataset.skillIndex=String(skill.i);
                branch.setAttribute('aria-haspopup','dialog');
                const icon=element('span','st-card-icon','◇');icon.setAttribute('aria-hidden','true');
                const copy=element('div','st-card-copy');copy.append(element('strong','st-card-name',skill.name),element('span','st-card-rank',info.rank));
                const top=element('div','st-card-top');top.append(icon,copy,element('span','st-card-xp',`${skill.xp.toLocaleString('en-IN')} XP`));
                const bottom=element('div','st-card-bottom');const arrow=element('span','st-card-arrow','›');arrow.setAttribute('aria-hidden','true');
                bottom.append(element('span','',info.next?`${info.next[0]-skill.xp} XP to ${info.next[1]}`:'All milestones unlocked'),arrow);
                branch.append(top,bar(info,skill.xp),bottom);
                branches.append(branch);
            }
            panel.append(branches);
            const dialog = element('dialog','st-dialog');
            dialog.setAttribute('aria-labelledby','st-dialog-title');
            const detail = element('div','st-detail');
            const title = element('div','st-detail-head');
            const name = element('h3','',active.name); name.id='st-dialog-title';
            const close = button('st-close','×',()=>dialog.close()); close.setAttribute('aria-label','Close skill details'); close.autofocus=true;
            const header = element('div','st-dialog-header'); header.append(element('span','st-eyebrow','SKILL JOURNEY'),close);
            const rename = button('st-rename','',()=>{
                if (typeof window.openModal !== 'function') return;
                opened=false;
                dialog.close();
                window.openModal('edit-skill', active.el);
            });
            rename.setAttribute('aria-label',`Rename ${active.name}`);
            rename.title='Rename skill';
            const pencil=document.createElementNS('http://www.w3.org/2000/svg','svg');
            pencil.setAttribute('viewBox','0 0 24 24'); pencil.setAttribute('fill','none');
            pencil.setAttribute('stroke','currentColor'); pencil.setAttribute('stroke-width','1.8');
            pencil.setAttribute('stroke-linecap','round'); pencil.setAttribute('stroke-linejoin','round');
            pencil.setAttribute('aria-hidden','true');
            const pencilPath=document.createElementNS('http://www.w3.org/2000/svg','path');
            pencilPath.setAttribute('d','M12 20H4v-4L16 4a2.83 2.83 0 0 1 4 4L8 20 M14.5 5.5l4 4');
            pencil.append(pencilPath); rename.append(pencil);
            const nameGroup=element('div','st-name-group'); nameGroup.append(name,rename);
            title.append(nameGroup,element('strong','st-accent',`${active.xp.toLocaleString('en-IN')} XP`));detail.append(header,title);
            const info=progress(active.xp);
            const summary=element('div','st-journey-summary');
            const overview=element('div','st-journey-summary-top');overview.append(element('strong','',info.rank),element('small','',`${info.count} / ${milestones.length} milestones`));
            summary.append(overview,bar(info,active.xp),element('small','',info.next?`Next: ${info.next[1]} · ${info.next[0]-active.xp} XP remaining`:'Legend achieved · XP continues'));
            detail.append(summary,makeJourney(active.xp));
            const footer = element('div','st-remove-area');
            const remove = button('st-remove','',()=>{
                footer.replaceChildren(element('p','st-muted',`Remove ${active.name}? Its XP will be lost and linked missions will be unlinked.`),
                    button('st-action','Cancel',()=>footer.replaceChildren(remove)),
                    button('st-remove st-confirm','Confirm removal',()=>{
                        opened=false; dialog.close(); removeSkillRecord(active.el); render(true);
                    }));
            });
            remove.append(element('span','st-remove-icon','−'), element('span','','Remove skill'));
            footer.append(remove); detail.append(footer); dialog.append(detail); panel.append(dialog);
            dialog.addEventListener('click',event=>{if(event.target===dialog) dialog.close();});
            dialog.addEventListener('close',()=>{if(!dialog.isConnected || !opened)return; opened=false;root.querySelector(`.st-branch[data-skill-index="${active.i}"]`)?.focus({preventScroll:true});});
        }
        const missing = starters.filter(name=>!skills.some(s=>s.name.toLowerCase()===name.toLowerCase()));
        if (missing.length) panel.append(button('st-starter','Add starter skills',()=>{
            for(const name of missing) createSkill(name);
            window.saveData?.();render(true);
        }));
        panel.append(element('p','st-foot','Eligible linked missions earn 1 Skill XP.'));
        if (!active) opened=false;
        root.replaceChildren(panel);
        if(opened) panel.querySelector('.st-dialog')?.showModal();
    }
    // Observe the backing list, including a replacement during restore/hydration.
    let observedList=null;
    const observer=new MutationObserver(()=>render());
    const attach=()=>{const list=document.getElementById('skill-list');if(list===observedList)return;observer.disconnect();observedList=list;if(list)observer.observe(list,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-xp','data-level']});render();};
    attach();
    new MutationObserver(attach).observe(document.body,{childList:true,subtree:true});
    render(true);
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
