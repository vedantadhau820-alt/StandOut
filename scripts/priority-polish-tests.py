from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
css='\n'.join((root/l['href']).read_text() for l in soup.select('link[rel=stylesheet][href^="CSS/"]'))
html='<section id="goals" class="active"><div id="goal-list"></div></section><section id="time" class="active">'+str(soup.select_one('#seasonCard'))+'<div id="countdown-list"></div></section>'
def module(path):
 s=(root/path).read_text();s=re.sub(r'^import .*?;\s*$', '',s,flags=re.M);return re.sub(r'\bexport\s+(?=(?:const|function)\b)','',s)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<!doctype html><html><head><style>'+css+'</style></head><body>'+html+'</body></html>')
 page.add_script_tag(content='''const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}});window.pushNotification=()=>{};window.showSmartNotification=()=>{};''')
 page.add_script_tag(content='(()=>{'+module('JS/features/goals/goals.js')+';})();')
 page.evaluate('renderGoals()');assert page.locator('.achieved-goals-toggle').is_visible();page.locator('.achieved-goals-toggle').click();assert page.locator('.achieved-goals-empty').is_visible();page.evaluate('renderGoals()');assert page.locator('.achieved-goals-empty').is_visible()
 page.evaluate('''()=>{window.goalsData=[{id:'g',title:'Complete a major project with a very long title',priority:'High',deadline:new Date(Date.now()+5*86400000).toISOString(),eligibleAt:Date.now()+3600000},{id:'a',title:'Finish first project',priority:'Low',achieved:true,deadline:new Date(Date.now()-86400000).toISOString()}];renderGoals()}''')
 assert page.locator('.achieved-goals-count').inner_text()=='1';assert page.locator('.goal-achieved').is_visible();page.locator('.achieved-goals-toggle').click();assert page.locator('.goal-achieved').is_hidden();page.evaluate('renderGoals()');assert page.locator('.goal-achieved').is_hidden()
 page.add_script_tag(content='(()=>{const storage={local:{getJSON:()=>[],setJSON:()=>{}}};'+module('JS/features/countdowns/countdowns.js')+';})();')
 page.evaluate('''()=>{window.countdowns=[{title:'Semester Examination',date:new Date(Date.now()+18*86400000+3600000).toISOString(),startTime:new Date(Date.now()-86400000).toISOString()}];renderCountdowns()}''');page.wait_for_timeout(1150);assert '18d' in page.locator('.timer-text').inner_text();assert page.locator('.countdown-target-date').is_visible()
 page.add_script_tag(content='(()=>{'+module('JS/features/season/season-ui.js')+';window.testSeason=renderSeasonUI;})();')
 page.evaluate('''()=>window.testSeason({state:{xp:1735,rewards:{5:{unlocked:true,claimed:true},10:{unlocked:true,claimed:false}}},progress:{level:12,currentXP:85,requiredXP:150,percentage:56.67},season:{name:'The Cursed Era',maxLevel:20,start:new Date(Date.now()-86400000).toISOString(),end:new Date(Date.now()+15*86400000).toISOString()},started:true})''')
 assert page.locator('.season-milestone .fa-check').count()==1;assert page.locator('.season-milestone .fa-gift').count()==1;assert page.locator('.season-milestone .fa-lock').count()==2
 for w,h in [(320,544),(390,844),(480,800),(768,700),(1280,800)]:
  page.set_viewport_size({'width':w,'height':h});
  for sel in ['#seasonCard','#seasonCard summary','#countdown-list .goal','#goal-list .goal','#goal-list .achieved-goals-toggle']:
   assert page.locator(sel).evaluate_all('ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)'),(sel,w)
  assert page.locator('#seasonCard .season-milestone').first.is_visible();assert not page.locator('#seasonCard details').evaluate('n=>n.open');page.locator('#seasonCard summary').click();assert page.locator('#seasonCard [data-season-claim="10"]').is_visible();page.locator('#seasonCard summary').click();print('PASS',w,h,'reward track, goal dropdown, countdown and goal layouts')
 assert not errors,errors
 b.close()
