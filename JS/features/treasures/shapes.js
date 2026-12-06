import {state,save,transact} from './model.js';
// Original simplified line-art silhouettes, each normalized to a 340 × 245 coordinate system.
export const SHAPES={
shield:['Captain America’s Shield',['M170 23 A100 100 0 1 1 169.9 23','M170 47 A76 76 0 1 1 169.9 47','M170 73 A50 50 0 1 1 169.9 73','M170 81 L184 108 215 113 193 135 198 166 170 151 142 166 147 135 125 113 156 108 Z']],
godzilla:['Godzilla',['M35 207 L85 183 103 148 118 155 110 115 137 135 140 92 162 113 173 68 187 90 202 48 236 42 267 56 264 75 238 78 257 92 228 105 218 131 265 146 248 159 213 151 202 190 229 217 192 217 173 190 155 219 112 219 142 185 124 177 88 208 Z','M213 62 L227 59','M232 81 L250 79']],
bat:['Batman Symbol',['M25 78 Q80 56 120 95 L137 74 145 38 170 65 195 38 203 74 220 95 Q260 56 315 78 Q268 99 275 151 Q230 121 215 186 Q185 154 170 217 Q155 154 125 186 Q110 121 65 151 Q72 99 25 78 Z']],
iron:['Iron Man Helmet',['M105 35 L235 35 268 79 260 162 218 215 122 215 80 162 72 79 Z','M100 55 L112 111 99 130 127 192 213 192 241 130 228 111 240 55','M110 110 L153 117 147 130 110 122 Z M187 117 L230 110 230 122 193 130 Z','M145 167 H195']],
kong:['King Kong',['M55 218 Q30 175 64 130 L105 115 Q85 78 118 52 Q130 18 170 20 Q210 18 222 52 Q255 78 235 115 L276 130 Q310 175 285 218 Z','M113 89 Q135 63 170 85 Q205 63 227 89 L214 135 Q170 157 126 135 Z','M132 105 L151 106 M189 106 L208 105 M145 132 H195']],
dragon:['Dragon',['M31 185 Q73 204 105 160 L70 55 129 90 152 35 171 115 Q208 90 225 57 L262 48 290 66 270 88 300 109 252 120 224 159 Q245 207 302 191 Q253 234 206 206 L173 175 135 204 Z','M108 158 Q165 135 171 115 M225 78 L242 71']],
trishul:['Trishul',['M170 222 V24 L154 56 M170 24 L186 56','M170 137 Q87 137 87 43 L69 74 M87 43 L105 74','M170 137 Q253 137 253 43 L235 74 M253 43 L271 74','M148 152 H192 M153 168 H187']],
chakra:['Sudarshan Chakra',['M170 20 A102 102 0 1 1 169.9 20','M170 43 A79 79 0 1 1 169.9 43','M170 92 A30 30 0 1 1 169.9 92',...Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `M${170+30*Math.cos(a)} ${122+30*Math.sin(a)} L${170+102*Math.cos(a+.18)} ${122+102*Math.sin(a+.18)}`;})]],
phoenix:['Phoenix',['M170 216 Q135 175 155 136 Q76 168 25 42 Q86 91 143 101 Q97 66 97 23 Q145 68 170 83 Q195 68 243 23 Q243 66 197 101 Q254 91 315 42 Q264 168 185 136 Q205 175 170 216 Z','M155 136 L170 112 185 136']],
kitsune:['Kitsune',['M74 130 L55 23 132 82 205 82 281 23 263 130 290 154 244 172 170 213 96 172 50 154 Z','M85 43 L100 107 124 86 M255 43 L240 107 216 86','M108 130 Q130 114 149 135 M191 135 Q210 114 232 130','M151 158 L189 158 170 176 Z']],
saturn:['Saturn',['M170 49 A73 73 0 1 1 169.9 49','M25 175 C0 135 280 23 315 79 C345 130 61 227 25 175 Z']],
dna:['DNA',['M95 18 C290 70 50 165 245 225 M245 18 C50 70 290 165 95 225','M121 38 H219 M144 64 H196 M144 178 H196 M121 204 H219 M130 100 H210 M130 145 H210']],
atom:['Atom',['M170 17 A50 105 0 1 1 169.9 17','M170 17 A50 105 0 1 1 169.9 17'].map((p,i)=>i?p.replace(/.*/, 'M79 70 C160 -20 315 180 261 174 C180 264 25 64 79 70 Z'):p).concat(['M261 70 C180 -20 25 180 79 174 C160 264 315 64 261 70 Z','M170 107 A15 15 0 1 1 169.9 107'])],
blackhole:['Black Hole',['M170 42 A80 80 0 1 1 169.9 42','M170 62 A60 60 0 1 1 169.9 62','M170 84 A38 38 0 1 1 169.9 84','M20 150 Q150 20 320 94 Q185 225 20 150 Z']],
film:['Film Reel',['M170 22 A100 100 0 1 1 169.9 22','M170 108 A14 14 0 1 1 169.9 108',...Array.from({length:5},(_,i)=>{const a=i*Math.PI*2/5,x=170+57*Math.cos(a),y=122+57*Math.sin(a);return `M${x} ${y-20} A20 20 0 1 1 ${x-.01} ${y-20}`;})]],
camera:['Camera',['M42 72 H115 L130 42 H210 L225 72 H298 V205 H42 Z','M170 92 A46 46 0 1 1 169.9 92','M170 108 A30 30 0 1 1 169.9 108','M252 88 H278 V105 H252 Z']],
hourglass:['Hourglass',['M90 25 H250 M90 220 H250 M105 25 Q105 80 170 122 Q235 164 235 220 M235 25 Q235 80 170 122 Q105 164 105 220','M121 65 H219 M121 204 L170 157 219 204 Z']],
infinity:['Infinity',['M170 122 C110 20 32 65 44 122 C55 205 116 206 170 122 C225 39 285 39 296 122 C308 205 230 224 170 122 Z']],
crown:['Crown',['M55 80 L108 121 130 48 170 107 210 48 232 121 285 80 258 191 82 191 Z','M85 207 H255']],
lotus:['Lotus',['M170 211 Q35 195 29 100 Q95 108 170 211 Q85 127 88 48 Q148 72 170 211 Q135 93 170 22 Q205 93 170 211 Q192 72 252 48 Q255 127 170 211 Q245 108 311 100 Q305 195 170 211 Z']],
butterfly:['Butterfly',['M170 104 Q88 -2 35 45 Q15 100 104 133 Q10 157 61 209 Q114 230 170 151 Q226 230 279 209 Q330 157 236 133 Q325 100 305 45 Q252 -2 170 104 Z','M170 85 V194 M170 85 Q151 49 135 45 M170 85 Q189 49 205 45']],
mountain:['Mountain',['M18 210 L108 75 144 126 204 25 322 210 Z','M75 124 L108 75 144 126 M165 91 L204 25 240 91 220 77 204 97 187 77 Z']],
tree:['Tree of Life',['M170 225 V70 M170 160 Q98 128 68 88 M170 140 Q242 105 272 73 M170 100 L122 55 M170 100 L218 55','M170 24 C75 -5 15 95 62 144 Q82 193 170 173 Q258 193 278 144 C325 95 265 -5 170 24 Z','M170 195 L125 225 M170 195 L215 225']],
moon:['Crescent Moon',['M219 24 A100 100 0 1 0 219 220 A105 105 0 0 1 219 24 Z','M251 66 L260 87 283 89 266 104 271 127 251 115 231 127 236 104 219 89 242 87 Z']]
};
const ids=Object.keys(SHAPES);let fallback='';
export function currentShape(){const p=state();if(Object.hasOwn(SHAPES,p.shape))return p.shape;fallback ||= ids[Math.floor(Math.random()*ids.length)];p.shape=fallback;try{save(p);}catch{}return fallback;}
export function changeShape(id){if(!Object.hasOwn(SHAPES,id))return 'Unknown constellation.';const current=currentShape();if(id===current)return 'Already selected.';return transact(50,p=>{p.shape=id;p.shapeChanges.push({id,date:new Date().toISOString()});return true;});}
// Establish the outline first, then fill the chosen silhouette. The
// placement is deterministic and independent of the total number of stars.
const OUTLINE_COUNT=240, SCALE=3;
const cache=new Map(), ns='http://www.w3.org/2000/svg';
let maskContext;
function context(){
 if(!maskContext){maskContext=document.createElement('canvas').getContext('2d');maskContext.lineCap='round';maskContext.lineJoin='round';}
 return maskContext;
}
const fill=(d,rule='nonzero')=>({path:new Path2D(d),rule});
const stroke=(d,width)=>({path:new Path2D(d),width});
// Open line-art designs are filled as narrow bands, not as arbitrary
// closed polygons. Apertures, the black-hole core and the crescent gap
// remain empty. Internal detail paths still receive outline stars.
function interior(id){
 const d=SHAPES[id][1];
 switch(id){
 case 'trishul':return d.map(p=>stroke(p,12));
 case 'dna':return d.map((p,i)=>stroke(p,i===0?14:7));
 case 'atom':return [...d.slice(0,3).map(p=>stroke(p,12)),fill(d[3])];
 case 'chakra':return [fill(d[0]+' '+d[1],'evenodd'),fill(d[2]),...d.slice(3).map(p=>stroke(p,8))];
 case 'film':return [fill(d.join(' '),'evenodd')];
 case 'blackhole':return [fill(d[0]+' '+d[2],'evenodd'),fill(d[3], 'nonzero')].map(x=>({...x,exclude:new Path2D(d[2])}));
 case 'saturn':return [fill(d[0]),fill(d[1])];
 case 'moon':return [fill(d[0]),fill(d[1])];
 case 'hourglass':return [fill('M105 25 Q105 80 170 122 Q235 164 235 220 H105 Q105 164 170 122 Q235 80 235 25 Z'),stroke(d[0],9)];
 case 'tree':return [fill(d[1]),stroke(d[0],14),stroke(d[2],10)];
 case 'crown':return [fill(d[0]),stroke(d[1],9)];
 case 'butterfly':return [fill(d[0]),stroke(d[1],6)];
 default:return [fill(d[0])];
 }
}
function contains(g,x,y){
 const ctx=context();
 return g.mask.some(m=>{
   if(m.exclude&&ctx.isPointInPath(m.exclude,x,y))return false;
   if(m.width){ctx.lineWidth=m.width;return ctx.isPointInStroke(m.path,x,y);}
   return ctx.isPointInPath(m.path,x,y,m.rule);
 });
}
function geometry(id){
 if(!Object.hasOwn(SHAPES,id))id=currentShape();
 if(cache.has(id))return cache.get(id);
 const paths=SHAPES[id][1].map(d=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);return {p,len:p.getTotalLength()};}).filter(x=>x.len>0);
 const total=paths.reduce((s,p)=>s+p.len,0),g={paths,total,mask:interior(id),slots:[],filled:[],cursor:0};cache.set(id,g);return g;
}
export function shapeLength(id=currentShape()){return geometry(id).total*SCALE;}
function world(x,y){return {x:(x-170)*SCALE,y:(y-122)*SCALE};}
function outline(g,i){
 let q=((i*.618033988749895+.13)%1)*g.total;
 for(const {p,len} of g.paths){if(q<=len){const pt=p.getPointAtLength(q);return world(pt.x,pt.y);}q-=len;}
 const last=g.paths.at(-1),pt=last.p.getPointAtLength(last.len);return world(pt.x,pt.y);
}
function halton(n,base){let f=1,r=0;while(n>0){f/=base;r+=f*(n%base);n=Math.floor(n/base);}return r;}
export function shapePosition(i,id=currentShape()){
 const g=geometry(id);i=Math.max(0,Math.floor(Number(i))||0);if(!Number.isFinite(i))i=0;
 if(i<OUTLINE_COUNT){return g.slots[i] ||= outline(g,i);}
 const target=i-OUTLINE_COUNT;
 // Cache a single accepted sequence so even out-of-order requests get the
 // same result. Existing stars do not move when new ones are recorded.
 while(g.filled.length<=target){
   const n=++g.cursor,x=340*halton(n,2),y=245*halton(n,3);
   if(contains(g,x,y))g.filled.push(world(x,y));
 }
 return g.filled[target];
}
