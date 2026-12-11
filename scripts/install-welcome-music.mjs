import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const htmlPath=path.join(root,'index.html'), swPath=path.join(root,'service-worker.js');
const js='JS/features/welcome-music.js', css='CSS/welcome-music.css', track='Music/welcome-theme.mp3';
for(const f of [htmlPath,swPath,path.join(root,js),path.join(root,css)]) if(!fs.existsSync(f)) throw Error(`Missing ${f}. Extract into the project root.`);
let html=fs.readFileSync(htmlPath,'utf8'), sw=fs.readFileSync(swPath,'utf8');
if(!html.includes(css)){if(!/<\/head\s*>/i.test(html))throw Error('Missing head');html=html.replace(/<\/head\s*>/i,`    <link rel="stylesheet" href="${css}">\n</head>`);}
if(!html.includes(js)){if(!/<\/body\s*>/i.test(html))throw Error('Missing body');html=html.replace(/<\/body\s*>/i,`    <script type="module" src="${js}"></script>\n</body>`);}
const appShell=/\bconst\s+APP_SHELL\s*=\s*\[/;
const cacheName=/\bconst\s+CACHE_NAME\s*=\s*(["'])(.*?)\1\s*;/;
if(!appShell.test(sw)||!cacheName.test(sw))throw Error('Unsupported service worker format. No files modified.');
const hasTrack=fs.existsSync(path.join(root,track));
const entries=[js,css,...(hasTrack?[track]:[])].filter(f=>!sw.includes(`"/${f}"`)&&!sw.includes(`'/${f}'`));
if(entries.length)sw=sw.replace(appShell,m=>m+'\n'+entries.map(f=>`  "/${f}",`).join('\n'));
sw=sw.replace(cacheName,(_,q,name)=>`const CACHE_NAME = ${q}${name.replace(/-welcome-disc-\d+$/,'')}-welcome-disc-${Date.now()}${q};`);
for(const [f,data] of [[htmlPath,html],[swPath,sw]]){if(!fs.existsSync(f+'.before-welcome-music.bak'))fs.copyFileSync(f,f+'.before-welcome-music.bak');fs.writeFileSync(f,data);}
console.log('Welcome music installed. Existing files preserved except index/service-worker insertions.');
if(!hasTrack)console.log('Add Music/welcome-theme.mp3 and rerun this installer to include the track in the offline cache.');
