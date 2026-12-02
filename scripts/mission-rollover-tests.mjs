import assert from 'node:assert/strict';

// Simulate the app's persisted DOM and clock without touching live data.
process.env.TZ = 'Asia/Kolkata';
const RealDate = Date;
let clock = new RealDate('2026-11-28T08:00:00+05:30').getTime();
globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [clock])); }
    static now() { return clock; }
};
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,String(v)) };
let missions = [], saved = [], notifications = [], callbacks = {};
const counter = { textContent: '' };
globalThis.window = {
    localStorage, setInterval: cb => { callbacks.poll = cb; return 1; },
    addEventListener: (name, cb) => { callbacks[name] = cb; },
    pushNotification: (...args) => notifications.push(args),
    saveData: () => { saved = missions.map(li => ({ dataset: {...li.dataset}, overdue: li.querySelector('.overdueMark').textContent, disabled: li.querySelector('.complete-btn').disabled })); }
};
globalThis.document = {
    readyState: 'complete', hidden: false,
    querySelectorAll: () => missions, getElementById: () => counter,
    createElement: () => ({textContent: ''}),
    addEventListener: (name,cb) => { callbacks[name] = cb; }
};
const { dailyCycle } = await import('../JS/features/data/daily-cycle.js');
const { missionHistoryFeature } = await import('../JS/features/missions/history.js');
const { missionScheduler: scheduler } = await import('../JS/features/missions/scheduler.js');
window.getTodayKey = dailyCycle.getTodayKey;
window.enforceDailyReset = dailyCycle.enforceDailyReset;
window.recordMissionPerformance = missionHistoryFeature.recordMissionPerformance;
function mission(extra = {}, overdue = 'Overdue', disabled = false) {
    const mark = { textContent: overdue, replaceChildren(node) { this.textContent = node?.textContent || ''; } };
    const button = { disabled, style: {} };
    const nodes = { '.mission-text': { textContent: 'Test' }, '.deadlineDisplay': {}, '.overdueMark': mark, '.complete-btn': button };
    return { dataset: { missionId: 'test', repeat: 'daily', repeatKey: '2026-11-27', deadline: '2026-11-27T18:00', completed: 'false', ...extra }, classList: { remove() {}, add() {} }, querySelector: selector => nodes[selector] };
}
function setup(extra = {}, { points = 100, count = 0, date = '2026-11-27', time = '2026-11-28T08:00:00+05:30', disabled = false, overdue = 'Overdue' } = {}) {
    clock = new RealDate(time).getTime();
    store.clear(); notifications = []; saved = [];
    missions = [mission(extra, overdue, disabled)];
    window.completedMissions = points; window.dailyImprovementCount = count; window.lastImprovementDate = date;
    window.missionHistory = {};
    localStorage.setItem('completedMissions',points); localStorage.setItem('lastImprovementDate',date); localStorage.setItem('dailyImprovementCount',count);
    return missions[0];
}
function fresh(li, points, deadline='2026-11-28T18:00', key='2026-11-28') {
    assert.equal(window.completedMissions, points); assert.equal(Number(localStorage.getItem('completedMissions')),points);
    assert.equal(li.dataset.deadline,deadline); assert.equal(li.dataset.repeatKey,key);
    assert.equal(li.dataset.completed,'false'); assert.equal(li.dataset.deducted,undefined);
    assert.equal(li.dataset.hardcorePunished,undefined); assert.equal(li.querySelector('.overdueMark').textContent,'');
    assert.equal(li.querySelector('.complete-btn').disabled,false); assert.equal(window.dailyImprovementCount,0);
    assert.equal(saved[0].dataset.deadline,deadline);
}
function repeated(points) {
    scheduler.checkMissedDeadlines(); scheduler.refreshRecurringMissions();
    assert.equal(window.completedMissions,points);
    missions = saved.map(s => mission(s.dataset,s.overdue,s.disabled));
    scheduler.checkMissedDeadlines(); assert.equal(window.completedMissions,points);
}
// Verify the day helper uses its supplied date, including the IST boundary.
assert.equal(dailyCycle.getTodayKey(new RealDate('2026-11-27T18:29:00Z')), '2026-11-27');
assert.equal(dailyCycle.getTodayKey(new RealDate('2026-11-27T18:30:00Z')), '2026-11-28');
// The real bootstrap initializes dailyCycle before loading saved missions.
// This must not register an independent load handler or replace scheduler polling.
const pollBefore = callbacks.poll;
const loadBefore = callbacks.load;
setup({}, {count:10});
dailyCycle.initialize();
assert.equal(callbacks.poll, pollBefore);
assert.equal(callbacks.load, loadBefore);
assert.equal(window.lastImprovementDate, '2026-11-27');
assert.equal(window.dailyImprovementCount, 10);
let li = setup({ deducted: 'true', overdueNotified: 'true' },{points:99});
scheduler.refreshRecurringMissions(); fresh(li,99); repeated(99);
li = setup(); scheduler.refreshRecurringMissions(); fresh(li,99); repeated(99);
assert.equal(window.missionHistory['2026-11-27'].pointsDelta,-1);
li = setup({hardcore:'true',deducted:'true',hardcorePunished:'true'},{points:95}); scheduler.checkMissedDeadlines(); fresh(li,95); repeated(95);
li = setup({hardcore:'true'}); scheduler.checkMissedDeadlines(); fresh(li,95); repeated(95); assert.equal(window.missionHistory['2026-11-27'].pointsDelta,-5);
li = setup({}, {count:10}); scheduler.checkMissedDeadlines(); fresh(li,100); repeated(100); assert.equal(window.missionHistory['2026-11-27'].pointsDelta,0);
li = setup({completed:'true'},{disabled:true}); scheduler.checkMissedDeadlines(); fresh(li,100); repeated(100);
li = setup({repeatKey:'2026-11-24',deadline:'2026-11-24T18:00'},{date:'2026-11-24'}); scheduler.checkMissedDeadlines(); fresh(li,99); repeated(99);
li = setup({repeatKey:'2026-11-28',deducted:'true'},{points:99}); scheduler.checkMissedDeadlines(); fresh(li,99); repeated(99);
li = setup({repeat:'none',repeatKey:'once'}); scheduler.checkMissedDeadlines(); assert.equal(li.dataset.deadline,'2026-11-27T18:00'); assert.equal(li.querySelector('.overdueMark').textContent,'Overdue'); assert.equal(li.dataset.deducted,'true'); repeated(99);
li = setup({deducted:'true'},{points:99,time:'2026-11-28T20:00:00+05:30'}); scheduler.checkMissedDeadlines(); assert.equal(li.dataset.deadline,'2026-11-28T18:00'); assert.equal(window.completedMissions,98); repeated(98);
li = setup({deducted:'true'},{points:99,time:'2026-11-27T23:00:00+05:30'}); scheduler.checkMissedDeadlines(); clock = new RealDate('2026-11-28T00:00:00+05:30').getTime(); callbacks.focus(); fresh(li,99); clock = new RealDate('2026-11-28T18:00:00+05:30').getTime(); callbacks.poll(); assert.equal(window.completedMissions,98); repeated(98);
li = setup({repeat:'weekly',repeatKey:'2026-11-08',deadline:'2026-11-13T18:00'},{date:'2026-11-13',time:'2026-11-29T08:00:00+05:30'}); scheduler.checkMissedDeadlines(); fresh(li,99,'2026-12-04T18:00','2026-11-29'); repeated(99);
li = setup({repeat:'monthly',repeatKey:'2026-10',deadline:'2026-10-31T18:00'},{date:'2026-10-31'}); scheduler.checkMissedDeadlines(); fresh(li,99,'2026-11-30T18:00','2026-11'); repeated(99);
// Future deadlines must keep their own period instead of today's key.
li = setup({deadline:'2026-11-30T18:00'}, {overdue:''}); scheduler.checkMissedDeadlines(); fresh(li,100,'2026-11-30T18:00','2026-11-30'); repeated(100);

// Cross-midnight tests use the actual completion function, scheduler, and
// persisted DOM flags. Start with the legacy creation-date key to test repair.
const { missionCompletion } = await import('../JS/features/missions/completion.js');
window.checkMissedDeadlines = scheduler.checkMissedDeadlines;
const overnight = {repeatKey:'2026-11-30', deadline:'2026-12-01T01:00'};
const nov30 = {date:'2026-11-30',time:'2026-11-30T22:00:00+05:30',overdue:''};
function at(time) { clock = new RealDate(time).getTime(); scheduler.checkMissedDeadlines(); }
for (const hardcore of ['false','true']) {
    // Complete on November 30; retain completion across midnight, past due
    // time, and reload. The December 2 instance is independent.
    li = setup({...overnight,hardcore},nov30);
    missionCompletion.completeMission({closest:()=>li});
    assert.equal(window.completedMissions,101);
    assert.equal(li.dataset.repeatKey,'2026-12-01');
    assert.equal(li.dataset.completed,'true');
    assert.equal(window.missionHistory['2026-12-01'].completed,1);
    at('2026-12-01T00:00:00+05:30');
    assert.equal(window.dailyImprovementCount,0);
    at('2026-12-01T02:00:00+05:30');
    assert.equal(window.completedMissions,101);
    assert.equal(li.dataset.completed,'true');
    assert.equal(li.dataset.deadline,overnight.deadline);
    assert.equal(li.querySelector('.complete-btn').disabled,true);
    assert.equal(li.dataset.deducted,undefined);
    repeated(101);
    li = missions[0];
    at('2026-12-02T00:00:00+05:30');
    fresh(li,101,'2026-12-02T01:00','2026-12-02');
    at('2026-12-02T02:00:00+05:30');
    repeated(hardcore==='true'?96:100);

    // Closed at midnight, opened after the first deadline: charge once,
    // keep overdue through December 1, then refresh December 2.
    li = setup({...overnight,hardcore}, {...nov30,time:'2026-12-01T02:00:00+05:30'});
    scheduler.refreshRecurringMissions();
    const balance=hardcore==='true'?95:99;
    assert.equal(li.dataset.repeatKey,'2026-12-01');
    assert.equal(li.dataset.deadline,overnight.deadline);
    assert.equal(li.dataset.deducted,'true');
    assert.equal(li.querySelector('.overdueMark').textContent,'Overdue');
    repeated(balance);
    li=missions[0];
    at('2026-12-02T00:00:00+05:30');
    fresh(li,balance,'2026-12-02T01:00','2026-12-02');

    // Legacy completed data must be repaired even if the first launch is
    // already after the deadline; no new reward or penalty is created.
    li=setup({...overnight,hardcore,completed:'true'}, {...nov30,points:101,disabled:true,time:'2026-12-01T02:00:00+05:30'});
    scheduler.refreshRecurringMissions();
    assert.equal(li.dataset.completed,'true');
    assert.equal(li.dataset.repeatKey,'2026-12-01');
    assert.equal(li.dataset.deducted,undefined);
    repeated(101);
}
// Preserve undated recurrence behavior and future weekly/monthly occurrences.
li=setup({deadline:'',completed:'true'},{disabled:true}); scheduler.checkMissedDeadlines(); fresh(li,100,'');
li=setup({repeat:'weekly',repeatKey:'2026-11-22',deadline:'2026-11-29T01:00',completed:'true'}, {date:'2026-11-28',time:'2026-11-29T02:00:00+05:30',disabled:true,overdue:''});
scheduler.checkMissedDeadlines(); assert.equal(li.dataset.completed,'true'); assert.equal(li.dataset.repeatKey,'2026-11-29'); repeated(100);
li=setup({...overnight,repeat:'monthly',repeatKey:'2026-11',completed:'true'}, {...nov30,time:'2026-12-01T02:00:00+05:30',disabled:true});
scheduler.checkMissedDeadlines(); assert.equal(li.dataset.completed,'true'); assert.equal(li.dataset.repeatKey,'2026-12'); repeated(100);
console.log('PASS: 23 mission rollover scenarios, IST boundary and bootstrap ordering checks.');

// Exercise the actual creation and editing handlers against a lightweight DOM.
const { missionManagement } = await import('../JS/features/missions/management.js');
clock = new RealDate(nov30.time).getTime();
const fields = new Map();
const setField = (key,value,checked=false) => fields.set(key,{value,checked});
function element() {
    return {dataset:{},children:[],textContent:'',className:'',
        append(...nodes){this.children.push(...nodes);},
        appendChild(node){this.children.push(node);return node;},
        replaceChildren(...nodes){this.children=nodes;},
        addEventListener(){},
        querySelector(selector){
            for (const child of this.children) {
                if (child.className===selector.slice(1)) return child;
                const nested=child.querySelector(selector); if(nested)return nested;
            }
            return null;
        }};
}
const list=element();
fields.set('mission-list',list);
document.createElement=element;
document.getElementById=key=>fields.get(key);
Object.assign(globalThis,{getRepeatKey:scheduler.getRepeatKey,closeModal(){},saveData(){},isPastDateTime:value=>new Date(value).getTime()<=Date.now(),customAlert:message=>assert.fail(message)});
setField('missionInput','Overnight mission');
setField('missionDeadline',overnight.deadline);
setField('linkedSkill','');
setField('hardcoreToggle','',false);
setField('missionRepeat','daily');
missionManagement.addMission();
li=list.children[0];
assert.equal(li.dataset.repeatKey,'2026-12-01');
window.missionBeingEdited=li;
setField('editMissionInput','Edited mission');
setField('editMissionDeadline','2026-12-03T01:00');
setField('editMissionRepeat','daily');
missionManagement.updateMission();
assert.equal(li.dataset.repeatKey,'2026-12-03');
assert.equal(li.dataset.deadline,'2026-12-03T01:00');
setField('hardcoreToggle','',true);
missionManagement.addMission();
li=list.children[1];
assert.equal(li.dataset.repeatKey,'2026-12-01');
window.missionBeingEdited=li;
missionManagement.updateMission();
assert.equal(li.dataset.deadline,overnight.deadline);
assert.equal(li.dataset.repeatKey,'2026-12-01');
setField('hardcoreToggle','',false);
setField('missionDeadline','');
missionManagement.addMission();
assert.equal(list.children[2].dataset.repeatKey,'2026-11-30');
console.log('PASS: creation/editing handlers preserve effective deadline periods (normal, Hardcore, and undated).');
