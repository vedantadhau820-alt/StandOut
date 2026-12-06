import assert from 'node:assert/strict';
import { greetingForTime, createDailyGreetingChecker } from '../JS/features/notifications/notifications.js';
const at = (h, m = 0, day = 5) => new Date(2026, 11, day, h, m);
for (const [h,m,p] of [[0,0,null],[4,59,null],[5,0,'morning'],[11,59,'morning'],[12,0,'afternoon'],[16,59,'afternoon'],[17,0,'evening'],[21,59,'evening'],[22,0,null],[23,59,null]]) {
    assert.equal(greetingForTime(at(h,m))?.period ?? null,p);
}
const data = new Map();
const local = {getJSON:(k,d)=>data.has(k)?JSON.parse(data.get(k)):d,setJSON:(k,v)=>data.set(k,JSON.stringify(v))};
let date=at(9), visible=false; const delivered=[];
const setup=()=>createDailyGreetingChecker({local,now:()=>date,canShow:()=>visible,show:(...v)=>delivered.push(v)});
let check=setup();
assert.equal(check(),false); assert.equal(data.size,0); // welcome intro / hidden app
visible=true; assert.equal(check(),true); assert.equal(check(),false);
check=setup(); assert.equal(check(),false); // simulated reload, same saved data
assert.deepEqual(delivered[0],['Good Morning!','Hey, Ready To Conquer The Day?']);
date=at(12); assert.equal(check(),true); assert.equal(check(),false);
assert.deepEqual(delivered[1],['Good Afternoon!','Are You Winning?']);
date=at(17); assert.equal(check(),true); assert.equal(check(),false);
assert.deepEqual(delivered[2],['Good Evening!','You Can Still Do It?']);
date=at(23); assert.equal(check(),false);
date=at(13,0,6); assert.equal(check(),true); assert.equal(delivered.length,4); // no morning catch-up
date=at(9,0,7); assert.equal(check(),true); assert.equal(delivered.length,5);
const fails=createDailyGreetingChecker({local:{getJSON(){throw Error('storage unavailable')}},now:()=>at(8),show:()=>assert.fail('unexpected toast')});
assert.equal(fails(),false);
console.log('PASS: ten time boundaries, visibility/intro guard, three greeting texts, once-per-period reload persistence, new day, missed periods, storage failure.');
