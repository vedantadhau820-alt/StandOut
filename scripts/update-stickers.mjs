// Run from any directory: builds the official catalogue from project-root stickers/.
import {readdir,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const folder=fileURLToPath(new URL('../stickers/',import.meta.url));
await mkdir(folder,{recursive:true});
const files=(await readdir(folder,{withFileTypes:true})).filter(f=>f.isFile()&&f.name.length<=180&&!/[\\/\u0000-\u001f\u007f]/.test(f.name)&&/\.(png|webp|jpe?g|gif|avif)$/i.test(f.name)).map(f=>f.name).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'}));
await writeFile(path.join(folder,'standout-catalog.json'),JSON.stringify(files,null,2)+'\n');
console.log(`Official stickers: ${files.length}`);
console.log('For offline caching, add these paths to the existing service worker (catalogue in APP_SHELL, images in BACKGROUND_ASSETS):');
console.log(JSON.stringify('/stickers/standout-catalog.json')+',');
for(const f of files)console.log(JSON.stringify('/stickers/'+encodeURIComponent(f))+',');
