import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(), htmlPath=path.join(root,'index.html'), swPath=path.join(root,'service-worker.js');
const modulePath='JS/features/first-journey.js';
const html=fs.readFileSync(htmlPath,'utf8'),sw=fs.readFileSync(swPath,'utf8');
if(!fs.existsSync(path.join(root,modulePath)))throw Error('Extract the patch into the StandOut project root first.');
if(!/<\/body\s*>/i.test(html)||!/\bconst\s+APP_SHELL\s*=\s*\[/.test(sw)||!/\bconst\s+CACHE_NAME\s*=\s*(['"])[^'"\r\n]+\1\s*;/.test(sw))throw Error('Could not identify the existing HTML/service-worker layout. No files changed. Use the manual instructions.');
const nextHtml=html.includes(`src="${modulePath}"`)||html.includes(`src='${modulePath}'`)?html:html.replace(/<\/body\s*>/i,`    <script type="module" src="${modulePath}"></script>\n</body>`);
let nextSW=sw;if(!sw.includes(`"/${modulePath}"`)&&!sw.includes(`'/${modulePath}'`))nextSW=sw.replace(/\bconst\s+APP_SHELL\s*=\s*\[/,m=>`${m}\n  "/${modulePath}",`);
nextSW=nextSW.replace(/(\bconst\s+CACHE_NAME\s*=\s*)(['"])([^'"\r\n]+)\2(\s*;)/,(_,a,q,v,end)=>`${a}${q}${v.endsWith('-journey.1')?v:v+'-journey.1'}${q}${end}`);
for(const [file,old,next] of [[htmlPath,html,nextHtml],[swPath,sw,nextSW]])if(old!==next){const backup=file+'.first-journey.bak';if(!fs.existsSync(backup))fs.writeFileSync(backup,old,{flag:'wx'});fs.writeFileSync(file,next);}
console.log('First Journey installed. Existing features and service-worker fetch logic preserved. Keep .first-journey.bak files out of deployment.');
