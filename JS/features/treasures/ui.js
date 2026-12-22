import {ACCESSORIES,SCROLLS,TITLES,PORTALS,FRAMES,BANNERS,LORE,equipCosmetic,equippedCosmetic,state,balance,own,equip,unlockTitles,read} from './model.js';
import {accessoryArt} from './accessories.js';
import {SHAPES,currentShape,changeShape,ownedShapes,SHAPE_PRICE,shapePosition} from './shapes.js';
const ns='http://www.w3.org/2000/svg';
const node=(tag,cls='',txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const add=(n,...c)=>(n.append(...c),n);
const btn=(text,fn,cls='tr-button')=>{const e=node('button',cls,text);e.type='button';e.onclick=fn;return e;};
function css(){if(document.getElementById('treasures-css'))return;const l=node('link');l.id='treasures-css';l.rel='stylesheet';l.href='CSS/treasures.css';document.head.append(l);}
const marks={scarf:'≈',headphones:'♫',butterfly:'✿',samurai:'⌂',pendant:'☾',crown:'♛',aura:'✧',wings:'❧',halo:'∞'};
function accessoryPreview(id,slot){const wrap=node('span','tr-icon tr-accessory-preview');const svg=document.createElementNS(ns,'svg');const boxes={head:'65 12 140 100',face:'76 75 120 85',neck:'90 133 85 63',back:'25 38 215 184',aura:'0 15 260 205',companion:'172 15 75 85',tail:'0 12 120 160'};svg.setAttribute('viewBox',boxes[slot]||'0 0 260 230');svg.setAttribute('aria-hidden','true');svg.innerHTML=accessoryArt(id);wrap.append(svg);return wrap;}
const shapeArtCache=new Map();
function art(id){const s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 340 245');s.setAttribute('aria-hidden','true');let dots=shapeArtCache.get(id);if(!dots){dots=Array.from({length:1000},(_,i)=>{const {x,y}=shapePosition(i,id);return `M${(x/3+170).toFixed(2)} ${(y/3+122).toFixed(2)}h.01`;}).join(' ');shapeArtCache.set(id,dots);}const p=document.createElementNS(ns,'path');p.setAttribute('d',dots);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.35');p.setAttribute('stroke-linecap','round');s.append(p);return s;}


const cosmeticPaths={
 rift:'<circle cx="50" cy="50" r="42" stroke-dasharray="3 5"/><circle cx="50" cy="50" r="35"/><path d="M50 4L55 13 50 22 45 13Z M96 50L87 55 78 50 87 45Z M50 96L45 87 50 78 55 87Z M4 50L13 45 22 50 13 55Z"/>',
 void:'<circle cx="50" cy="50" r="40" stroke-dasharray="60 12 8 10"/><circle cx="50" cy="50" r="34" stroke-dasharray="18 7"/><circle cx="50" cy="50" r="45" opacity=".35"/>',
 golden:'<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="41"/>'+Array.from({length:12},(_,i)=>`<path d="M50 3V15" transform="rotate(${i*30} 50 50)"/>`).join(''),
 time:'<circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="35" stroke-dasharray="2 6"/><path d="M50 6V20 M94 50H80 M50 94V80 M6 50H20 M50 50V27 M50 50L66 59"/>',
 eclipse:'<path d="M18 80A42 42 0 0 1 77 13A35 35 0 0 0 18 80Z M82 20A42 42 0 0 1 23 87A35 35 0 0 0 82 20Z"/><circle cx="50" cy="50" r="42" stroke-dasharray="1 8"/>',
 singularity:'<ellipse cx="50" cy="50" rx="46" ry="29" transform="rotate(-35 50 50)"/><ellipse cx="50" cy="50" rx="45" ry="28" transform="rotate(35 50 50)"/><circle cx="50" cy="50" r="33" stroke-dasharray="8 4"/>',
 sakura:'<circle cx="50" cy="50" r="36" stroke-dasharray="2 5"/>'+Array.from({length:8},(_,i)=>`<path d="M50 3Q63 9 50 21Q37 9 50 3Z" transform="rotate(${i*45} 50 50)"/>`).join(''),
 'nine-gate':'<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="44" stroke-dasharray="2 6"/>'+Array.from({length:9},(_,i)=>`<path d="M50 1L53 9 60 11 53 13 50 21 47 13 40 11 47 9Z" transform="rotate(${i*40} 50 50)"/>`).join(''),
};
// Original vector artwork; each render gets unique gradient IDs.
let artSerial=0;
const radial=(count,markup)=>Array.from({length:count},(_,i)=>`<g transform="rotate(${i*360/count} 50 50)">${markup}</g>`).join('');
function portalArt(id,cls=''){
 const uid='trp'+(++artSerial),svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');svg.setAttribute('class',cls+' tr-portal-art');svg.dataset.design=id;
 const motif={rift:'<path d="M50 3L54 10 50 17 46 10Z"/>',void:'<path d="M35 8Q50 0 65 8L60 14Q50 9 40 14Z"/>',golden:'<path d="M50 1L54 12 50 20 46 12Z"/>',time:'<path d="M50 3V11 M46 7H54"/>',eclipse:'<path d="M42 4Q50 0 58 4Q50 9 42 4Z"/>',singularity:'<path d="M47 4L50 1 53 4 50 9Z"/>',sakura:'<path d="M50 1Q60 4 50 15Q40 4 50 1Z"/>','nine-gate':'<path d="M50 1L52 7 59 9 52 11 50 18 48 11 41 9 48 7Z"/>'}[id]||'';
 const count={rift:6,void:5,golden:12,time:12,eclipse:2,singularity:8,sakura:10,'nine-gate':9}[id]||8;
 const outer=cosmeticPaths[id]||'';
 svg.innerHTML=`<defs><radialGradient id="${uid}g"><stop offset="0" stop-color="#050810" stop-opacity=".96"/><stop offset=".65" stop-color="#080b14" stop-opacity=".8"/><stop offset=".85" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient><radialGradient id="${uid}b"><stop stop-color="#fff" stop-opacity=".4"/><stop offset=".2" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
 <circle class="tr-gate-glow" cx="50" cy="50" r="49" fill="url(#${uid}g)"/><g class="tr-gate-back" fill="none" stroke="currentColor" stroke-width=".65"><circle cx="50" cy="50" r="46" stroke-opacity=".35" stroke-dasharray="1 3"/><circle cx="50" cy="50" r="39" stroke-opacity=".6"/><path d="M50 12A38 38 0 0 1 88 50M50 88A38 38 0 0 1 12 50" stroke-width="2.2"/></g><g class="tr-gate-rotor" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round">${outer}</g><g class="tr-gate-runes" fill="currentColor" fill-opacity=".5" stroke="currentColor" stroke-width=".65">${radial(count,motif)}</g><g class="tr-gate-particles" fill="currentColor">${radial(13,'<circle cx="50" cy="2.5" r=".9"/><path d="M50 13v3" stroke="currentColor" stroke-width=".6"/>')}</g><circle class="tr-gate-pulse" cx="50" cy="50" r="36" fill="none" stroke="currentColor" stroke-width="1.2"/><circle class="tr-gate-flash" cx="50" cy="50" r="42" fill="url(#${uid}b)"/>`;
 return svg;
}
function portalFoxPreview(){
 const original=document.querySelector('#kitsune-companion .ks-fox > svg');if(!original)return null;
 const svg=original.cloneNode(true),uid='tr-preview-fox-'+(++artSerial)+'-',ids=new Map();
 svg.querySelectorAll('.tr-live-portal').forEach(n=>n.remove());
 for(const n of svg.querySelectorAll('[id]')){ids.set(n.id,uid+n.id);n.id=uid+n.id;}
 for(const n of [svg,...svg.querySelectorAll('*')])for(const attr of [...n.attributes]){let value=attr.value;for(const [old,id] of ids){value=value.replaceAll(`url(#${old})`,`url(#${id})`);if(value===`#${old}`)value=`#${id}`;}if(value!==attr.value)n.setAttribute(attr.name,value);}
 svg.setAttribute('class','tr-preview-fox');svg.setAttribute('aria-hidden','true');return svg;
}
// Original cinematic profile artwork, stored locally in compact WebP files.
const bannerColors=Object.freeze({
 'first-light':'#252d3e','event-horizon':'#131021','jade-sanctum':'#102a24',
 'sakura-dawn':'#33233d','cursed-era':'#251219','golden-realm':'#302617',
 'ocean-depth':'#0a2336','starfall':'#141a32',midnight:'#161b24','nine-realms':'#20263e'
});
// Hand-tuned material and highlight colors for the cinematic artwork.
const bannerFramePalettes=Object.freeze({
 'first-light':['#302635','#cf9660','#fff0c8','#ffcf89'],
 'event-horizon':['#180e36','#8257c5','#e9d8ff','#bcb0ff'],
 'jade-sanctum':['#142e29','#438a69','#e0f1be','#a5e5be'],
 'sakura-dawn':['#442941','#b676a5','#ffebf0','#ffbdcf'],
 'cursed-era':['#390f18','#ac3743','#ffd1aa','#fa7168'],
 'golden-realm':['#433014','#c69845','#fff3c5','#ffd47d'],
 'ocean-depth':['#102b3d','#2697b3','#d3faff','#73e2e9'],
 'starfall':['#162345','#587ac5','#e5efff','#9ebdff'],
 midnight:['#1a2639','#567caa','#f2e8c6','#ffc98b'],
 'nine-realms':['#24254b','#6f87c3','#e3edff','#eac483']
});
const baseBannerFramePalettes=Object.freeze({
 emerald:bannerFramePalettes['jade-sanctum'],
 gold:bannerFramePalettes['golden-realm'],
 violet:bannerFramePalettes['event-horizon']
});
function activeBannerFramePalette(){
 const banner=equippedCosmetic('banner');
 if(Object.hasOwn(bannerFramePalettes,banner))return bannerFramePalettes[banner];
 const theme=read('standoutLegacyProfileV1',{})?.banner;
 return Object.hasOwn(baseBannerFramePalettes,theme)?baseBannerFramePalettes[theme]:null;
}
export function bannerArt(id,cls=''){
 if(!Object.hasOwn(bannerColors,id))return node('span',cls);
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 1200 320');
 svg.setAttribute('preserveAspectRatio','xMaxYMid slice');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('class',cls+' tr-banner-art');
 const backdrop=document.createElementNS(ns,'rect');
 backdrop.setAttribute('width','1200');backdrop.setAttribute('height','320');
 backdrop.setAttribute('fill',bannerColors[id]);
 const image=document.createElementNS(ns,'image');
 image.setAttribute('width','1200');image.setAttribute('height','320');
 image.setAttribute('preserveAspectRatio','xMaxYMid slice');
 // Resolve against module URL so subdirectory deployments (e.g. GitHub Pages) work.
 image.setAttribute('href',new URL('../../../assets/banners/'+id+'.webp',import.meta.url).href);
 svg.append(backdrop,image);
 return svg;
}
export function decorateBanner(banner){
 css();
 const id=equippedCosmetic('banner');
 if(!Object.hasOwn(bannerColors,id))return banner;
 const palette=bannerFramePalettes[id];
 banner.classList.add('tr-banner-equipped','tr-banner-fit');
 banner.dataset.treasureBanner=id;
 banner.style.setProperty('--tr-banner-dark',bannerColors[id]);
 banner.style.setProperty('--tr-banner-accent',palette[3]);
 banner.style.setProperty('--tr-banner-highlight',palette[2]);
 const artwork=bannerArt(id,'tr-live-banner');
 artwork.setAttribute('preserveAspectRatio','xMidYMid meet');
 artwork.querySelector('image')?.setAttribute('preserveAspectRatio','xMidYMid meet');
 banner.prepend(artwork);
 return banner;
}

// Profile jewelry collection — original artwork, transparent portrait aperture.
// Each frame uses an isolated set of gradient IDs so multiple avatars can coexist.
function profileFrameArt(id,cls=''){
 const uid='trf'+(++artSerial),svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 100 100');
 svg.setAttribute('class',cls+' tr-jewelry-frame');
 svg.setAttribute('aria-hidden','true');
 svg.dataset.frameDesign=id;
 const palettes={
  celestial:['#493119','#c99b50','#fff0bb','#95d9ff'],
  void:['#190d32','#6741ae','#e1bdff','#af83ff'],
  asgard:['#34291f','#9a784f','#eed2a0','#fbe79b'],
  lotus:['#442038','#ba7297','#ffe1e9','#ffadd3'],
  phoenix:['#58200d','#df682d','#fff1a3','#ff993f'],
  rune:['#10272e','#379a9f','#ddfff3','currentColor'],
  archive:['#35313a','#a4aab5','#f8f2df','currentColor'],
  astral:['#1c3157','#618fd9','#e5faff','#81c7ff'],
  obsidian:['#11151d','#4c5564','#b9c3cf','#9adef0'],
  seraph:['#594322','#c9a66a','#fffced','#fff4bd'],
  dragon:['#102d22','#328c72','#c5edd6','#72f7a4'],
  shogun:['#350d19','#a63a47','#ffc1a5','#f8c67c'],
  chrono:['#392918','#b87c3c','#f8e6b7','#96f6de'],
  'infinity-frame':['#231550','#7559bc','#eee2ff','#65ddff'],
  'sakura-frame':['#52293e','#d48cab','#fff2ee','#ffc0d7'],
  'crown-frame':['#513718','#c79c4d','#fff0b0','#e1b1ff'],
  nebula:['#192e43','#5376b8','#e2f5ff','#84e8dc']
 };
 const [dark,mid,light,gem]=activeBannerFramePalette()||palettes[id]||palettes.celestial;
 const metal='url(#'+uid+'m)',shade='url(#'+uid+'s)',jewel='url(#'+uid+'j)';
 const cut=(r,a)=>{const rad=(a-90)*Math.PI/180;return [(50+r*Math.cos(rad)).toFixed(2),(50+r*Math.sin(rad)).toFixed(2)];};
 const pt=(r,a)=>cut(r,a).join(' ');
 const arc=(r,a,b)=>'M'+pt(r,a)+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+pt(r,b);
 const poly=(n,r,angle=0)=>Array.from({length:n},(_,i)=>pt(r,angle+i*360/n)).join(' ');
 const ring=(r,w,f,opacity=1)=>'<circle cx="50" cy="50" r="'+r+'" fill="none" stroke="'+f+'" stroke-width="'+w+'" opacity="'+opacity+'"/>';
 const path=(d,f=metal,s=dark,w=.35)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
 const trace=(d,c=light,w=.5,o=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" opacity="'+o+'"/>';
 const rotate=(a,s)=>'<g transform="rotate('+a+' 50 50)">'+s+'</g>';
 const repeat=(n,fn,offset=0)=>Array.from({length:n},(_,i)=>rotate(offset+i*360/n,fn(i))).join('');
 const diamond=(x,y,w,h,f=jewel)=>path('M'+x+' '+(y-h)+' L'+(x+w)+' '+y+' '+x+' '+(y+h)+' '+(x-w)+' '+y+'Z',f,dark,.45)+trace('M'+(x-w)+' '+y+'L'+x+' '+(y-h)+'L'+(x+1)+' '+y,light,.45,.85);
 const shard=()=>path('M50 1 L56 10 50 15 44 10Z',jewel,dark,.7)+trace('M50 1 L50 12 M44 10 L50 12 56 10',light,.65);
 const rivet=(x,y,r=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+dark+'" stroke="'+light+'" stroke-width=".35"/>';
 const plate=(a,b,r=47,inner=40)=>path('M'+pt(r,a)+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+pt(r,b)+' L'+pt(inner,b)+' A'+inner+' '+inner+' 0 '+(b-a>180?1:0)+' 0 '+pt(inner,a)+'Z',metal,dark,.7)+trace(arc(r-.8,a+2,b-2),light,.55,.8);
 const base=ring(42,6,dark)+ring(42,4.9,metal)+ring(39.5,.7,light,.9)+ring(44.4,.8,light,.55);
 const wings=(flame=false)=>{
  // Tapered overlapping feathers, each with a metal bevel and a bright spine.
  let left='';
  for(let i=0;i<5;i++){
   const x=10+i*1.3,y=18+i*9,tx=Math.max(1,4+i*1.4),ty=y-9,ex=21+i*.5,ey=y+13;
   left+=path('M'+ex+' '+ey+' Q'+(x-3)+' '+(y+10)+' '+tx+' '+ty+' Q'+(x+9)+' '+(y+1)+' '+(ex+3)+' '+(ey-4)+'Z',i%2?shade:metal,dark,.5)+trace('M'+tx+' '+ty+' Q'+(x+4)+' '+(y+7)+' '+ex+' '+ey,light,.55,.8);
  }
  return left+'<g transform="translate(100 0) scale(-1 1)">'+left+'</g>'+diamond(50,8,5,7,flame?jewel:metal)+diamond(50,92,3.2,5);
 };
 const leaf=path('M50 2 Q61 10 53 17 L50 13 47 17 Q39 10 50 2Z',metal,dark,.55)+trace('M50 3V14',light,.6);
 const petal=path('M50 3 C45 -1 40 4 43 10 Q44 13 50 17 Q56 13 57 10 C60 4 55 -1 50 3Z',jewel,dark,.45)+trace('M50 5L50 12 M47 7L50 11 53 7',light,.55);
 let ornament='';
 switch(id){
  case 'celestial':
   ornament=repeat(4,()=>plate(-28,28,46.2,40))+repeat(4,()=>diamond(50,5,3.6,4.4)+rivet(50,12,.85),45)+repeat(4,()=>trace(arc(47,-15,15),gem,.9,.9));break;
  case 'void':
   ornament=repeat(2,()=>path('M50 2 C76 3 97 25 98 51 C87 29 69 20 50 15 Q36 9 50 2Z',shade,dark,.8)+trace('M50 3 C79 7 96 28 97 47',gem,1.1)+diamond(50,9,3.7,5),-38)+repeat(2,()=>trace(arc(46,5,80),gem,1.1,.7),52);break;
  case 'asgard':
   ornament='<polygon points="'+poly(8,48,22.5)+'" fill="'+metal+'" stroke="'+dark+'" stroke-width="1.2"/><polygon points="'+poly(8,44,22.5)+'" fill="'+shade+'" stroke="'+light+'" stroke-width=".65"/>'+repeat(4,()=>path('M42 4H58L63 9 57 15H43L37 9Z')+rivetsBar(),45);break;
  case 'lotus':
   ornament=repeat(8,()=>leaf)+repeat(4,()=>diamond(50,6,2.8,4,gem),22.5)+ring(44.5,.8,gem,.7);break;
  case 'phoenix':
   ornament=wings(true)+repeat(2,()=>path('M50 1L53 7 55 4 56 12 50 16 44 12 45 4 47 7Z',jewel,dark,.6));break;
  case 'rune':
   ornament=repeat(4,()=>path('M35 8L39 4H61L65 8 62 13H54L50 9 46 13H38Z',shade,dark,.6)+trace('M39 8H45L50 4 55 8H61',gem,1.1)+rivetDummy(),0);break;
  case 'archive':
   ornament=repeat(2,()=>Array.from({length:5},(_,i)=>rotate(i*12-24,path('M50 3 Q59 4 55 12 Q49 15 46 9Z',metal,dark,.45)+trace('M50 5L53 11',light,.5))).join(''),90)+diamond(50,5,4.2,4.5)+diamond(50,95,3,3.7);break;
  case 'astral':
   ornament=repeat(8,()=>shard())+repeat(8,()=>trace(arc(46,-9,9),gem,.75,.85),22.5);break;
  case 'obsidian':
   ornament='<polygon points="'+poly(8,48)+'" fill="'+shade+'" stroke="'+light+'" stroke-width=".75"/>'+repeat(8,()=>path('M50 2L64 7 60 13 50 11 40 13 36 7Z',metal,dark,.6)+trace('M37 7L50 3 63 7',light,.55,.8));break;
  case 'seraph':
   ornament=wings(false)+ring(46,.7,light,.65)+path('M38 9L50 1 62 9 58 12 50 8 42 12Z',metal,dark,.45);break;
  case 'dragon':
   ornament=repeat(2,()=>path('M50 3 Q68 2 80 14 L88 10 86 23 95 24 89 34 80 30 76 21 63 17 50 13Z',metal,dark,.8)+path('M81 16L88 13 84 22Z',jewel,dark,.5)+trace('M54 7Q72 7 80 17',light,.65))+repeat(12,()=>path('M50 4L53 8 50 12 47 8Z',shade,dark,.4),15);break;
  case 'shogun':
   ornament=repeat(2,()=>plate(-45,45,46.3,40),90)+path('M24 11Q50 4 76 11 L72 16 59 12 50 16 41 12 28 16Z',metal,dark,.75)+path('M33 10L37 3 47 9 50 0 53 9 63 3 67 10 50 15Z',shade,dark,.55)+diamond(50,7,3,4);break;
  case 'chrono':
   ornament=repeat(16,()=>path('M47 4L48 1H52L53 4 53 9H47Z',metal,dark,.45))+ring(45.8,1,light,.8)+repeat(4,()=>diamond(50,8,2.4,3,gem));break;
  case 'infinity-frame':
   ornament=repeat(4,()=>path('M50 2Q66 2 72 9L67 13Q57 8 50 12Q43 8 33 13L28 9Q34 2 50 2Z',metal,dark,.7)+trace('M32 9Q42 3 50 7Q58 3 68 9',gem,.8),45)+repeat(4,()=>diamond(50,4,3,4));break;
  case 'sakura-frame':
   ornament=repeat(5,()=>petal,18)+repeat(5,()=>diamond(50,5,1.8,2.7,metal),54)+ring(45.9,.65,gem,.8);break;
  case 'crown-frame':
   ornament=path('M22 18L18 4 32 10 40 2 46 8 50 0 54 8 60 2 68 10 82 4 78 18 60 13 50 16 40 13Z',metal,dark,.65)+diamond(50,7,4.7,5)+repeat(2,()=>diamond(50,6,3.8,5),90)+path('M33 89L50 98 67 89 62 85 50 91 38 85Z',metal,dark,.6);break;
  case 'nebula':
   ornament=repeat(3,()=>path('M50 2 Q73 1 87 20 Q75 13 66 15 Q58 9 47 13 L44 8Z',jewel,dark,.5)+trace('M50 3Q72 3 84 17',light,.65,.9)+diamond(50,6,2.4,3.7),20)+repeat(6,()=>rivet(50,3.4,.75),5);break;
 }
 function rivetsBar(){return rivet(44,8,1.2)+rivet(56,8,1.2)+diamond(50,8,2.5,3,gem);}
 function rivetDummy(){return rivet(39,10,.75)+rivet(61,10,.75);}
 svg.innerHTML='<defs>'+
 '<linearGradient id="'+uid+'m" x1="0%" y1="0%" x2="90%" y2="100%"><stop stop-color="'+light+'"/><stop offset=".22" stop-color="'+mid+'"/><stop offset=".4" stop-color="'+dark+'"/><stop offset=".55" stop-color="'+light+'"/><stop offset=".74" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient>'+
 '<linearGradient id="'+uid+'s" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="'+mid+'"/><stop offset=".48" stop-color="'+dark+'"/><stop offset=".77" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient>'+
 '<linearGradient id="'+uid+'j" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="'+light+'"/><stop offset=".42" stop-color="'+gem+'"/><stop offset=".58" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient>'+
 // Everything inside r=39 is cut away, even for large crests and facets.
 '<mask id="'+uid+'cut" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="white"/><circle cx="50" cy="50" r="39" fill="black"/></mask></defs>'+
 '<g mask="url(#'+uid+'cut)">'+base+ornament+ring(39.65,.45,light,.7)+'</g>';
 return svg;
}

export function cosmeticArt(id,cls=''){if(FRAMES.some(x=>x[0]===id))return profileFrameArt(id,cls);const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');svg.setAttribute('class',cls);svg.innerHTML=`<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${Object.hasOwn(cosmeticPaths,id)?cosmeticPaths[id]:''}</g>`;return svg;}
export function decoratePortal(fox){const id=equippedCosmetic('portal');if(!PORTALS.some(x=>x[0]===id))return fox;const svg=fox.querySelector('svg');if(!svg)return fox;const nested=portalArt(id,'tr-live-portal');nested.setAttribute('x','28');nested.setAttribute('y','10');nested.setAttribute('width','204');nested.setAttribute('height','204');nested.dataset.design=id;svg.insertBefore(nested,svg.querySelector('.ks-halo')||svg.children[1]||null);return fox;}
export function decorateFrame(avatar){const id=equippedCosmetic('frame');if(!FRAMES.some(x=>x[0]===id))return avatar;avatar.classList.add('tr-framed');avatar.dataset.treasureFrame=id;avatar.append(cosmeticArt(id,'tr-live-frame'));return avatar;}

let live=null;
export function openTreasures(kind='scroll',onChange=()=>{}){if(live?.open)return;css();const dialog=node('dialog','tr-dialog');dialog.id='standout-treasures-dialog';dialog.setAttribute('aria-label','StandOut treasures');const title=node('h2','','Treasures'),money=node('span','tr-money'),body=node('div','tr-body'),message=node('p','tr-status');message.setAttribute('role','status');const back=document.activeElement;let selected=kind==='shape'?currentShape():'',unrolled='',confirming='',filter='all';
const close=btn('×',()=>dialog.close(),'tr-close');close.setAttribute('aria-label','Close treasures');const header=add(node('div','tr-header'),add(node('div'),node('span','tr-kicker','STANDOUT / TREASURES'),title),money,close);dialog.append(header,body,message);document.body.append(dialog);live=dialog;
function update(){money.textContent=`${balance().toLocaleString()} IP`;}
function result(error,success){message.textContent=error||success;update();if(!error){if(kind==='shape'){dialog.addEventListener('close',()=>onChange(),{once:true});dialog.close();return;}onChange();render();}}
function confirmBuy(label,cost,action,anchor){body.querySelector('.tr-confirm')?.remove();confirming=label;const panel=node('div','tr-confirm');panel.append(node('strong','',label),node('p','',`Spend ${cost} IP? Balance afterwards: ${Math.max(0,balance()-cost).toLocaleString()} IP.`),add(node('div','tr-actions'),btn('Cancel',()=>{confirming='';panel.remove();anchor?.querySelector('button')?.focus({preventScroll:true});}),btn('Confirm',()=>{confirming='';const error=action();panel.remove();result(error,'Added to your collection.');},'tr-button tr-primary')));if(anchor)anchor.after(panel);else body.append(panel);panel.scrollIntoView({block:'nearest'});}
function row(name,meta,icon,...actions){return add(node('div','tr-item'),(typeof icon==='string'?node('span','tr-icon',icon):icon),add(node('div','tr-info'),node('strong','',name),node('small','',meta)),add(node('div','tr-actions'),...actions));}
function buy(kind,id,name,cost){const b=btn(`${cost} IP`,()=>confirmBuy(name,cost,()=>own(kind,id,cost),b.closest('.tr-item,.tr-preview-panel')),'tr-button tr-primary');return b;}
function render(){const previousScroll=body.scrollTop;body.replaceChildren();update();const p=kind==='title'?unlockTitles():state();title.textContent={accessory:'Kitsune Accessories',title:'Titles',scroll:'Scrolls',shape:'Constellation Shapes',portal:'Collectible Portals',frame:'Profile Frames',banner:'Profile Banners'}[kind];
if(kind==='accessory'){body.append(node('p','tr-note','Equip one accessory per slot. Change owned accessories freely.'));const controls=node('div','tr-filters');for(const [v,label] of [['all','All'],['owned','Owned'],['shop','Available']]){const b=btn(label,()=>{filter=v;render();});b.setAttribute('aria-pressed',String(filter===v));controls.append(b);}body.append(controls);for(const [id,name,cost,slot] of ACCESSORIES.filter(x=>filter==='all'||(filter==='owned')===!!p.owned['accessory:'+x[0]])){const owned=!!p.owned['accessory:'+id],equipped=p.equipped[slot]===id;body.append(row(name,slot+(equipped?' · Equipped':owned?' · Owned':''),accessoryPreview(id,slot),owned?btn(equipped?'Remove':'Equip',()=>result(equip(slot,equipped?'':id),'Appearance updated.')):buy(kind,id,name,cost)));}}
else if(kind==='title'){const profile=read('standoutLegacyProfileV1',{})||{};body.append(node('p','tr-note','Your name. Your legacy.'),add(node('div','tr-title-display'),node('span','tr-kicker','CURRENT TITLE'),node('strong','',profile.title||'The Explorer')));const controls=node('div','tr-filters');for(const [v,label] of [['all','All'],['owned','Owned'],['shop','Locked']]){const b=btn(label,()=>{filter=v;render();});b.setAttribute('aria-pressed',String(filter===v));controls.append(b);}body.append(controls);for(const [id,name,desc,rule] of TITLES.filter(x=>filter==='all'||(filter==='owned')===!!p.owned['title:'+x[0]])){const owned=!!p.owned['title:'+id];body.append(row(name,desc,'♛',owned?btn(profile?.title===name?'Equipped':'Equip',()=>{try{localStorage.setItem('standoutLegacyProfileV1',JSON.stringify({...profile,title:name}));result('','Title equipped.');}catch{result('Could not save profile.');}}):typeof rule==='number'?buy(kind,id,name,rule):node('span','tr-locked','Locked')));}}
else if(['portal','frame','banner'].includes(kind)){
 const items=kind==='portal'?PORTALS:kind==='frame'?FRAMES:BANNERS,current=equippedCosmetic(kind);if(!items.some(x=>x[0]===selected))selected=current||items[0][0];
 const [id,name,cost,desc]=items.find(x=>x[0]===selected),owned=!!p.owned[kind+':'+id],active=current===id;
 function visual(id,cls){if(kind==='banner')return bannerArt(id,cls);if(kind==='portal')return portalArt(id,cls);return cosmeticArt(id,cls);}
 const preview=node('div','tr-preview-panel');const stage=add(node('div','tr-cosmetic-preview'),visual(id,'tr-preview-art'));stage.id='tr-cosmetic-preview';stage.dataset.kind=kind;stage.dataset.design=id;
 if(kind==='frame'){const portrait=node('span','tr-avatar-sample','✦');stage.prepend(portrait);}
 if(kind==='portal'){const refreshFox=()=>{stage.querySelector('.tr-preview-fox')?.remove();const fox=portalFoxPreview();if(fox)stage.append(fox);};refreshFox();const replay=btn('Replay',()=>{const a=stage.querySelector('.tr-preview-art');a.replaceWith(visual(id,'tr-preview-art'));refreshFox();},'tr-button tr-replay');stage.append(replay);}
 const action=owned?btn(active?'Unequip':'Equip',()=>result(equipCosmetic(kind,active?'':id),'Appearance updated.'),'tr-button tr-primary'):cost?buy(kind,id,name,cost):node('span','tr-locked','Lore exclusive');
 const meta=add(node('div','tr-preview-meta'),add(node('div','tr-info'),node('strong','',name),node('small','',desc+(active?' · Equipped':owned?' · Owned':''))),action);preview.append(stage,meta);body.append(preview);
 const controls=node('div','tr-filters');for(const [v,label] of [['all','All'],['owned','Owned'],['shop','Available']]){const b=btn(label,()=>{filter=v;render();},'tr-button');b.setAttribute('aria-pressed',String(filter===v));controls.append(b);}body.append(controls);
 const grid=node('div','tr-gallery'+(kind==='banner'?' tr-banner-gallery':''));for(const [itemId,label,price] of items){const has=!!p.owned[kind+':'+itemId];if(filter==='owned'&&!has||filter==='shop'&&has)continue;const b=btn('',()=>{selected=itemId;render();body.scrollTop=0;},'tr-gallery-card');b.setAttribute('aria-pressed',String(selected===itemId));b.append(add(node('span','tr-gallery-art'),visual(itemId,'tr-thumb')),node('strong','',label),node('small','',current===itemId?'Equipped':has?'Owned':price?`${price} IP`:'Lore reward'));grid.append(b);}body.append(grid);if(!grid.childElementCount)body.append(node('p','tr-note','No items in this view.'));
 }
else if(kind==='scroll'){body.append(node('p','tr-note','Volume I · The First Light'),node('p','tr-note',`${LORE.filter(x=>p.owned['scroll:'+x[0]]).length} / ${LORE.length} fragments collected`));for(const [id,name,cost,group,quote,source,url,reflection] of LORE){const owned=!!p.owned['scroll:'+id];const bonus=id==='lore-04'?' · Includes portal':id==='lore-08'?' · Includes frame':'';body.append(row(name,group+bonus+(owned?' · Owned':''),'▤',owned?btn(unrolled===id?'Roll up':'Read',()=>{unrolled=unrolled===id?'':id;render();document.getElementById('tr-scroll-'+id)?.scrollIntoView({block:'nearest'});}):buy(kind,id,name,cost)));if(owned&&unrolled===id){const scroll=add(node('div','tr-scroll tr-lore'),node('span','tr-kicker','STANDOUT LORE / '+group.toUpperCase()),node('h3','',name),node('p','tr-lesson',quote),node('div','tr-source',source),node('div','tr-reflection',reflection));scroll.id='tr-scroll-'+id;body.append(scroll);}}}

else{const current=currentShape(),owned=new Set(ownedShapes());if(!Object.hasOwn(SHAPES,selected))selected=current;body.append(node('p','tr-note',`${owned.size} / ${Object.keys(SHAPES).length} owned · Buy once, equip anytime.`));const preview=add(node('div','tr-shape-preview'),art(selected),node('strong','',SHAPES[selected][0]),node('small','', 'Preview · 1,000 stars'));body.append(preview);const active=selected===current,has=owned.has(selected);const change=btn(active?'Equipped':has?'Equip · Free':`Buy & equip · ${SHAPE_PRICE} IP`,()=>{const id=selected;if(owned.has(id))result(changeShape(id),'Constellation equipped.');else confirmBuy(SHAPES[id][0],SHAPE_PRICE,()=>changeShape(id),preview);},'tr-button tr-primary tr-wide');change.disabled=active;body.append(change);const controls=node('div','tr-filters');for(const [v,label] of [['all','All'],['owned','Owned'],['shop','Available']]){const b=btn(label,()=>{filter=v;render();});b.setAttribute('aria-pressed',String(filter===v));controls.append(b);}body.append(controls);const grid=node('div','tr-shapes');for(const [id,[name]] of Object.entries(SHAPES)){const has=owned.has(id);if(filter==='owned'&&!has||filter==='shop'&&has)continue;const b=btn('',()=>{selected=id;confirming='';render();body.scrollTop=0;},'tr-shape');b.append(node('span','',name),node('small','',id===current?'Equipped':has?'Owned':'50 IP'));b.style.display='grid';b.style.gap='3px';b.setAttribute('aria-pressed',String(id===selected));if(id===current)b.dataset.current='true';grid.append(b);}body.append(grid);if(!grid.childElementCount)body.append(node('p','tr-note','No shapes in this view.'));}body.scrollTop=previousScroll;}
render();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});dialog.addEventListener('close',()=>{dialog.remove();live=null;if(back?.isConnected)back.focus({preventScroll:true});});dialog.showModal();}
function init(){css();const header=document.querySelector('#marketplace-cards .cards-tabs');if(header&&!document.getElementById('tr-scroll-entry')){const entry=btn('✧ Lore Scrolls',()=>openTreasures('scroll'),'tr-button tr-market');entry.id='tr-scroll-entry';header.after(entry);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
