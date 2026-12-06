/** Lightweight DOM interaction harness; does not claim browser rendering coverage. */
import assert from 'node:assert/strict';
class Element {
 constructor(tag){this.tagName=tag;this.childNodes=[];this.attributes={};this.handlers={};this.style={};this.className='';this.value='';this.textContent='';this.open=false;}
 append(...nodes){nodes.forEach(n=>{n.parent=this;this.childNodes.push(n);});}
 replaceChildren(...nodes){this.childNodes=[];this.append(...nodes);}
 after(n){const i=this.parent.childNodes.indexOf(this);n.parent=this.parent;this.parent.childNodes.splice(i+1,0,n);}
 remove(){if(this.parent)this.parent.childNodes=this.parent.childNodes.filter(n=>n!==this);}
 setAttribute(k,v){this.attributes[k]=String(v);}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 emit(k,extra={}){for(const fn of this.handlers[k]||[])fn({preventDefault(){},...extra});}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit('close');}
 focus(){document.activeElement=this;}
}
const body=new Element('body'),logo=new Element('img'),counters=new Element('div'),missions=new Element('div');logo.id='monthlyBadgeNavBt';counters.id='missionProgressCounters';body.append(logo,missions);missions.append(counters);
const flatten=n=>[n,...n.childNodes.flatMap(flatten)];
const get=predicate=>flatten(body).find(predicate);
const byId=id=>get(n=>n.id===id);
const byText=(text,tag)=>get(n=>n.textContent===text&&(!tag||n.tagName===tag));
const byClass=c=>get(n=>n.className.split(' ').includes(c));
const storage=new Map([['missionHistory',JSON.stringify({'2026-01-03':{completed:3,pointsDelta:3},'2025-01-03':{completed:1,pointsDelta:1}})],['ownedCards',JSON.stringify({a:{mintedAt:'2026-01-01'},b:{},c:{},d:{}})],['pinnedCards',JSON.stringify(['a'])]]);
globalThis.HTMLElement=Element;globalThis.document={readyState:'complete',body,baseURI:'https://example.com/',activeElement:logo,createElement:t=>new Element(t),getElementById:byId};globalThis.location={origin:'https://example.com'};globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};globalThis.window={cardCatalog:['a','b','c','d'].map(id=>({id,title:id,image:`Images/${id}.jpg`,grade:'A'}))};
const before=new Map(storage);await import('../JS/features/legacy/ui.js');const dialog=byId('soLegacyDialog'),shortcut=byId('soWrappedShortcut');assert.equal(missions.childNodes[1],shortcut);assert.equal(logo.attributes['aria-label'],'Open Legacy Profile');logo.emit('click');assert.equal(dialog.open,true);assert.ok(byText('StandOut Player','h2'));assert.equal(byClass('so-profile-cards').childNodes.length,1);byText('Edit profile','button').emit('click');const name=get(n=>n.tagName==='input'&&n.maxLength===36);name.value='Test Player';const banner=get(n=>n.attributes['aria-label']==='Banner theme');banner.value='emerald';banner.emit('change');const checks=flatten(body).filter(n=>n.type==='checkbox');checks[1].checked=true;checks[1].emit('change');checks[2].checked=true;checks[2].emit('change');checks[3].checked=true;checks[3].emit('change');assert.equal(checks[3].checked,false,'fourth featured card must be refused');byClass('so-legacy-editor').emit('submit');assert.equal(JSON.parse(storage.get('standoutLegacyProfileV1')).name,'Test Player');assert.equal(JSON.parse(storage.get('standoutLegacyProfileV1')).banner,'emerald');assert.ok(byText('Test Player','h2'));assert.equal(byClass('so-profile-cards').childNodes.length,3);dialog.close();shortcut.emit('click');assert.ok(byText('StandOut Wrapped','h2'));const year=get(n=>n.attributes['aria-label']==='Recap year');year.value='2026';year.emit('change');byText('Next ›','button').emit('click');assert.equal(byClass('so-wrap-number').textContent,'3');const year2=get(n=>n.attributes['aria-label']==='Recap year');year2.value='2025';year2.emit('change');byText('Next ›','button').emit('click');assert.equal(byClass('so-wrap-number').textContent,'1');dialog.close();logo.emit('keydown',{key:'Enter'});assert.ok(byText('Test Player','h2'));for(const [k,v] of before)assert.equal(storage.get(k),v,'must preserve existing '+k);console.log('PASS: DOM harness — exact shortcut placement, profile opens from logo, edit/save/reopen, owned card selection limit, Wrapped navigation and year filtering, old storage preserved.');
