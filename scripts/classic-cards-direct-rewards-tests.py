from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
css='\n'.join((root/l['href']).read_text() for l in soup.select('link[rel=stylesheet][href^="CSS/"]'))
def module(path):
 s=(root/path).read_text();s=re.sub(r'^import .*?;\s*$', '',s,flags=re.M);return re.sub(r'\bexport\s+(?=(?:const|function|let|class)\b)','',s)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<!doctype html><html><head><style>'+css+'</style></head><body><section id="time" class="active">'+str(soup.select_one('#seasonCard'))+'<div id="countdown-list"></div></section><section id="goals" class="active"><div id="goal-list"></div></section><section id="missions" class="active"><ul id="mission-list"><li><span class="mission-text">Semester Exam Prep</span><div class="deadline-row"><span class="deadlineDisplay">Dec 5, 11:59 PM</span><span class="repeat-badge">↻ Daily</span><button class="complete-btn">✔</button><button class="so-focus-mission-btn">▶</button></div></li></ul></section></body></html>')
 page.add_script_tag(content='''const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});window.pushNotification=()=>{};window.showSmartNotification=()=>{};window.testIP=0;window.addImprovementPoints=n=>window.testIP+=n;function initializeMonthlyResolution(){}''')
 page.add_script_tag(content='''localStorage.setItem('standoutSeasonState',JSON.stringify({seasonId:'season-03',xp:600,level:5,rewards:{5:{unlocked:true,claimed:false}}}))''')
 page.add_script_tag(content='\n'.join(module(x) for x in ['JS/features/season/season-core.js','JS/features/season/season-state.js','JS/features/season/season-progression.js','JS/features/season/season-ui.js','JS/season.js']))
 reward=page.locator('[data-season-claim="5"]');locked=page.locator('[data-season-claim="10"]')
 assert reward.is_enabled() and locked.is_disabled();assert reward.locator('.fa-gift').count()==1;assert page.locator('#seasonCard details').count()==0
 reward.click();assert page.evaluate('window.testIP')==180;assert reward.is_disabled();assert reward.locator('.fa-check').count()==1;assert reward.inner_text()=='Lv. 5'
 assert page.evaluate('JSON.parse(localStorage.getItem("standoutSeasonState")).rewards[5].claimed')
 page.evaluate('StandOutSeason.renderSeason()');assert reward.is_disabled();assert reward.locator('.fa-check').count()==1
 assert page.evaluate('StandOutSeason.claimReward(5)') is False;assert page.evaluate('window.testIP')==180
 assert page.evaluate('StandOutSeason.claimReward(10)') is False
 page.evaluate('document.documentElement.style.setProperty("--so-button", "#22c55e")');assert page.locator('.season-eyebrow').evaluate('n=>getComputedStyle(n).color')=='rgb(34, 197, 94)'
 page.add_script_tag(content='(()=>{'+module('JS/features/goals/goals.js')+';})();')
 page.evaluate('''()=>{window.goalsData=[{id:'g',title:'The Job',priority:'High',deadline:new Date(Date.now()+5*86400000).toISOString()},{id:'a',title:'Finish first project',priority:'Low',achieved:true,deadline:new Date(Date.now()-86400000).toISOString()}];renderGoals()}''')
 assert page.locator('#goal-list > :first-child').evaluate('n=>n.classList.contains("achieved-goals-section")');assert page.locator('.goal-achieve-btn').is_visible();assert page.locator('.goal-locked').inner_text()=='🔒 Locked';assert page.locator('#goal-list .goal.show').first.evaluate('n=>getComputedStyle(n).display')=='block'
 page.locator('.achieved-goals-toggle').click();assert page.locator('.goal-achieved').is_visible()
 page.add_script_tag(content='(()=>{const storage={local:{getJSON:()=>[],setJSON:()=>{}}};'+module('JS/features/countdowns/countdowns.js')+';})();')
 page.evaluate('''()=>{window.countdowns=[{title:'Year End',date:new Date(Date.now()+18*86400000).toISOString(),startTime:new Date(Date.now()-86400000).toISOString()}];renderCountdowns()}''');page.wait_for_timeout(1100);assert page.locator('.timer-text').is_visible();assert page.locator('.countdown-target-date').count()==0
 for w,h in [(320,544),(390,844),(480,800),(768,700),(1280,800)]:
  page.set_viewport_size({'width':w,'height':h});
  for sel in ['#seasonCard','#seasonCard .season-reward-track','#countdown-list .goal','#goal-list .goal','#mission-list li']:
   assert page.locator(sel).evaluate_all('ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)'),(sel,w)
  print('PASS',w,h,'direct rewards, classic cards, responsive layout')
 assert not errors,errors
 b.close()
