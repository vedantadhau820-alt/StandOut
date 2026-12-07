// Updated for the Spirit profile: the legacy dashboard no longer exists.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const kit=await readFile(new URL('JS/features/kitsune.js',root),'utf8');
const model=await readFile(new URL('JS/features/momentum/momentum.js',root),'utf8');
const css=await readFile(new URL('CSS/momentum.css',root),'utf8');
assert.doesNotMatch(model,/createMissionHeader\(|createCore\(|createPanel\(/);
const pane=kit.slice(kit.indexOf('function buildSpiritPane('),kit.indexOf('function onSpiritChange('));
assert.ok(pane.length>1000);
assert.doesNotMatch(pane,/\.innerHTML\s*=/);
for(const label of ['Day streak','Shields','Best streak','Spirit Journey','Rest Mode','Shield shop'])assert.ok(pane.includes(label),label);
assert.match(kit,/customizePane\.append\(list,status\)/);
assert.match(css,/#kitsune-dialog \.ks-spirit-tabs/);
assert.match(kit,/data-spirit-control/);
console.log('PASS: Spirit DOM structure, text-safe controls, removed Momentum dashboard, preserved customization');
