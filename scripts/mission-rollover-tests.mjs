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
    return { dataset: { missionId: 'test', repeat: 'daily', repeatKey: '2026-11-27', deadline: '2026-11-27T18:00', completed: 'false', ...extra }, classList: { remove() {} }, querySelector: selector => nodes[selector] };
}
function setup(extra = {}, { points = 100, count = 0, date = '2026-11-27', time = '2026-11-28T08:00:00+05:30', disabled = false } = {}) {
    clock = new RealDate(time).getTime();
    store.clear(); notifications = []; saved = [];
    missions = [mission(extra, 'Overdue', disabled)];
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
li = setup({deadline:'2026-11-30T18:00'}); scheduler.checkMissedDeadlines(); fresh(li,100,'2026-11-30T18:00'); repeated(100);
console.log('PASS: 14 mission rollover scenarios (including repeat checks and simulated reloads).');
