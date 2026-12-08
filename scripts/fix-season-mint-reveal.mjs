import fs from 'node:fs';
import path from 'node:path';
const file = path.resolve('JS/features/cards/marketplace.js');
if (!fs.existsSync(file)) throw new Error('Run this command from the StandOut project root.');
const source = fs.readFileSync(file, 'utf8');
const start = source.indexOf('function showMintedCard(card) {');
const end = source.indexOf('function closeMintedCard(', start);
if (start < 0 || end < 0) throw new Error('Mint reveal function not found; no changes made.');
const body = source.slice(start, end);
const old = String.raw`/^(https?:\/\/|\.\.?\/|Images\/)/i`;
const fixed = String.raw`/^(https?:\/\/|\.\.?\/|Images\/|\/?assets\/cards\/)/i`;
if (body.includes(fixed)) {
    console.log('Mint reveal already accepts season artwork. No changes needed.');
} else {
    if (body.split(old).length !== 2) throw new Error('Expected image path check not found exactly once; no changes made.');
    const backup = `${file}.before-mint-reveal-fix.bak`;
    if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
    fs.writeFileSync(file, source.slice(0,start) + body.replace(old,fixed) + source.slice(end));
    console.log('Fixed season artwork in Card Mint Reveal. Original file backed up.');
}
console.log('Bump the service worker CACHE_NAME and redeploy.');
