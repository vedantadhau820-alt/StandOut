import { createSkill, removeSkillRecord, cumulativeXP } from './skills.js';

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
function init() {
    const root = document.getElementById('skill-tree-root');
    const list = document.getElementById('skill-list');
    if (!root || !list) return;
    let selected = null;
    let signature = '';
    let opened = false;
    let expanded = false;
    function read() {
        return Array.from(list.querySelectorAll('.skill')).map((el, i) => ({
            el, i, name: el.querySelector('strong')?.textContent.trim() || 'Skill',
            xp: totalXP(el.dataset.level ?? el.querySelector('.skill-level')?.textContent.match(/\d+/)?.[0], el.dataset.xp), priority: el.dataset.prioritySkill === 'true'
        })).sort((a,b)=>Number(b.priority)-Number(a.priority)||a.i-b.i);
    }
    function render(force = false) {
        const skills = read();
        const next = JSON.stringify(skills.map(s => [s.name, s.xp, s.priority]));
        if (!force && signature === next && (!skills.length || skills.some(s => s.el === selected))) return;
        signature = next;
        if (!skills.some(s => s.el === selected)) selected = skills[0]?.el || null;
        const active = skills.find(s => s.el === selected);
        const panel = element('div', 'st-panel');
        const head = element('div', 'st-head');
        const heading = element('div');
        heading.append(element('span', 'st-eyebrow', 'PERSONAL PROGRESSION'), element('h2', 'st-title', 'Skill Tree'));
        head.append(heading, button('st-action', '+ Skill', () => window.openModal?.('skill')));
        panel.append(head, element('p', 'st-muted', 'Build your own branches through completed, linked missions.'));
        if (!active) {
            const empty = element('div','st-empty');
            empty.append(element('strong','','Your journey starts here'), element('p','st-muted','Create a custom skill or add five starter branches. You can link them when creating missions.'));
            panel.append(empty);
        } else {
            const diagram = element('div','st-diagram');
            diagram.append(element('div','st-origin','◆'));
            const branches = element('div','st-branches');
            branches.setAttribute('aria-label','Skill branches');
            const visibleSkills = expanded ? skills : skills.slice(0, 1);
            for (const skill of visibleSkills) {
                const branch = button('st-branch','',()=>{selected=skill.el;opened=true;render(true);});
                branch.dataset.skillIndex=String(skill.i);
                branch.setAttribute('aria-haspopup','dialog');
                branch.append(element('span','st-branch-icon',skill.priority?'★':'◇'),element('span','st-branch-name',skill.name),element('small','',`${skill.xp} XP${skill.xp>=1000?' · Legend':''}`),element('span','st-view','View progression ›'));
                branches.append(branch);
            }
            if (skills.length>1) {
                const toggle = button('st-expand','',()=>{expanded=!expanded;render(true);root.querySelector('.st-expand')?.focus({preventScroll:true});});
                toggle.setAttribute('aria-expanded',String(expanded));
                toggle.setAttribute('aria-controls','st-branch-list');
                toggle.append(element('span','',expanded?'Show less':`Show all skills (${skills.length})`),element('span','st-chevron',expanded?'⌃':'⌄'));
                branches.id='st-branch-list';
                diagram.append(branches,toggle);
            } else diagram.append(branches);
            panel.append(diagram);
            const dialog = element('dialog','st-dialog');
            dialog.setAttribute('aria-labelledby','st-dialog-title');
            const detail = element('div','st-detail');
            const title = element('div','st-detail-head');
            const name = element('h3','',active.name); name.id='st-dialog-title';
            const close = button('st-close','×',()=>dialog.close()); close.setAttribute('aria-label','Close skill details'); close.autofocus=true;
            const header = element('div','st-dialog-header'); header.append(element('span','st-eyebrow','SKILL PROGRESSION'),close);
            title.append(name,element('strong','st-accent',`${active.xp} XP`));detail.append(header,title);
            const nextNode = milestones.find(([xp])=>active.xp<xp);
            detail.append(element('p','st-muted',nextNode?`${nextNode[0]-active.xp} XP to ${nextNode[1]}`:'Legend achieved. XP continues to accumulate.'));
            const track = element('div','st-track');const fill = element('div','st-fill');fill.style.width=`${Math.min(100,active.xp/(nextNode?.[0]||1000)*100)}%`;track.append(fill);detail.append(track);
            const nodes = element('ol','st-nodes');
            for (const [xp,name] of milestones) {
                const unlocked = active.xp>=xp;
                const node=element('li',`st-node${unlocked?' is-unlocked':''}${nextNode?.[0]===xp?' is-next':''}`);
                const mark=element('span','st-node-mark',unlocked?'✓':'◇');mark.setAttribute('aria-hidden','true');
                const copy=element('div');copy.append(element('strong','',name),element('small','',`${xp} XP · ${unlocked?'Unlocked':'Locked'}`));node.append(mark,copy);nodes.append(node);
            }
            detail.append(nodes);
            const footer = element('div','st-remove-area');
            const remove = button('st-remove','',()=>{
                footer.replaceChildren(element('p','st-muted',`Remove ${active.name}? Its XP will be lost and linked missions will be unlinked.`),
                    button('st-action','Cancel',()=>footer.replaceChildren(remove,priority)),
                    button('st-remove st-confirm','Confirm removal',()=>{
                        opened=false; dialog.close(); removeSkillRecord(active.el); render(true);
                    }));
            });
            remove.append(element('span','st-remove-icon','−'), element('span','','Remove skill'));
            const priority = button('st-action',active.priority?'★ Priority skill':'☆ Priority skill',(event)=>{
                event.preventDefault();event.stopPropagation();
                const enable=!active.priority;
                for(const s of skills)delete s.el.dataset.prioritySkill;
                if(enable)active.el.dataset.prioritySkill='true';
                // Close before replacing the modal; old dialog close events cannot reset the new view.
                opened=false; expanded=false; selected=active.el;
                if(dialog.open)dialog.close();
                try{window.saveData?.();}catch(error){console.warn('Could not save priority skill',error);}
                signature=''; render(true);
                root.querySelector('.st-branch')?.focus({preventScroll:true});
            });
            priority.setAttribute('aria-pressed',String(active.priority));priority.style.marginLeft='auto';if(active.priority)priority.style.borderColor='var(--st-accent,currentColor)';
            priority.title=active.priority?'Remove priority':'Show this skill first in the tree';
            footer.append(remove,priority); detail.append(footer); dialog.append(detail); panel.append(dialog);
            dialog.addEventListener('click',event=>{if(event.target===dialog) dialog.close();});
            dialog.addEventListener('close',()=>{if(!dialog.isConnected)return; opened=false;(root.querySelector(`.st-branch[data-skill-index="${active.i}"]`) || root.querySelector('.st-expand'))?.focus({preventScroll:true});});
        }
        const missing = starters.filter(name=>!skills.some(s=>s.name.toLowerCase()===name.toLowerCase()));
        if (missing.length) panel.append(button('st-starter','Add starter branches',()=>{
            for(const name of missing) createSkill(name);
            window.saveData?.();render(true);
        }));
        panel.append(element('p','st-foot','Each eligible linked mission earns 1 Skill XP. Skill XP is separate from Improvement Points.'));
        if (!active) opened=false;
        root.replaceChildren(panel);
        if(opened) panel.querySelector('.st-dialog')?.showModal();
    }
    new MutationObserver(()=>render()).observe(list,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-xp','data-level','data-priority-skill']});
    render(true);
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
