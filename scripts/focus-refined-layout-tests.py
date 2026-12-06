from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
# Actual HTML fragments and styles, no networking or unrelated startup.
html=''.join(str(soup.select_one(sel)) for sel in ['.top-navbar','.bottom-nav','#timerScreen','#timerSettingModal','#focusMiniTimer','#soFocusSummary','#mastery-modal','#mastery-limit-modal'] if soup.select_one(sel))
html+='<section id="missions" class="active"><ul id="mission-list"><li data-mission-id="m" data-repeat-key="2026-12-04" data-completed="false"><span class="mission-text">Practice Python</span><div class="deadline-row"><button class="complete-btn">✔</button></div></li></ul></section><section id="skillset"><div id="mastery-list"></div></section>'+str(soup.select_one('#time'))
css='\n'.join((root/l['href']).read_text() for l in soup.select('link[rel=stylesheet][href^="CSS/"]'))
def module(path):
 s=(root/path).read_text();s=re.sub(r'^import .*?;\s*$', '',s,flags=re.M);s=re.sub(r'\bexport\s+(?=(?:const|function)\b)','',s);return s
model=module('JS/features/focus/model.js'); exports='FOCUS_KEY,LINKS_KEY,PLAN_KEY,MODES,ROADMAPS,readFocus,readLinks,readPlans,writeJSON,makeSession,elapsed,pause,resume,finish,tick,stats,duration,dayKey,countdownKey'
pre='''const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}});if(!crypto.randomUUID)crypto.randomUUID=()=>String(Math.random());window.customAlert=msg=>console.log(msg);window.pushNotification=(...a)=>{window.notice=a;};window.showSmartNotification=()=>{};window.goalsData=[];window.countdowns=[];window.missionHistory={};window.showPage=id=>document.querySelectorAll('section').forEach(s=>s.classList.toggle('active',s.id===id));'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page(viewport={'width':390,'height':844}); errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.set_content('<!doctype html><html><head><style>'+css+'</style></head><body>'+html+'</body></html>');page.add_script_tag(content=pre)
 page.add_script_tag(content='window.FModel=(()=>{'+model+';return {'+exports+'};})();')
 page.add_script_tag(content='(()=>{const {'+exports+'}=window.FModel;'+module('JS/features/timer.js')+';window.FTimer=timer;timer.initialize();})();')
 page.add_script_tag(content='(()=>{'+module('JS/features/mastery/mastery.js')+';window.StandOutCore={mastery};mastery.initialize();})();')
 page.add_script_tag(content='(()=>{const {'+exports+'}=window.FModel;const timer=window.FTimer;'+module('JS/features/focus/ui.js')+';init();})();')
 page.evaluate('document.querySelector(".so-focus-mission-btn").click()');assert page.locator('#timerSettingModal').evaluate('(n)=>n.classList.contains("active")')
 page.evaluate('window.FTimer.closeTimerSettingModal()');assert page.locator('#timerScreen').is_hidden() and page.locator('#focusMiniTimer').is_hidden() and page.locator('.top-navbar').is_visible();page.evaluate('document.querySelector(".so-focus-mission-btn").click()');assert page.locator('#timerScreen').is_visible();
 page.evaluate('document.getElementById("setM").value=0;document.getElementById("setS").value=5;window.FTimer.applyTimerSettings()');page.wait_for_timeout(1300);page.evaluate('window.FTimer.togglePause()');assert page.evaluate('JSON.parse(localStorage.getItem("standout_focus_v1")).active.status')=='paused'
 page.evaluate('window.FTimer.closeFullscreen()');assert page.locator('#focusMiniTimer').is_visible();page.evaluate('window.FTimer.openFullscreen();window.FTimer.togglePause()');page.wait_for_function('JSON.parse(localStorage.getItem("standout_focus_v1")).history.length===1',timeout=9000)
 assert page.evaluate('JSON.parse(localStorage.getItem("standout_focus_v1")).history[0].durationMs')==5000
 assert page.locator('#soFocusSummary').evaluate('(n)=>n.open');page.evaluate('document.getElementById("soFocusSummary").close();window.FTimer.closeFullscreen();window.showPage("skillset");window.createMastery("Python","",["Syntax","Practice"])');assert page.locator('.mastery-expand-content').first.is_hidden();page.locator('.mastery-expand-btn').first.click();assert page.locator('.mastery-expand-content').first.is_visible();page.locator('.so-focus-milestone select').first.select_option('m');assert page.locator('.mastery-expand-content').first.is_visible();page.evaluate('window.StandOutCore.mastery.render()');assert page.locator('.mastery-expand-content').first.is_visible();page.locator('.mastery-expand-btn').first.click();assert page.locator('.mastery-expand-content').first.is_hidden();page.evaluate('window.StandOutCore.mastery.render()');assert page.locator('.mastery-expand-content').first.is_hidden();assert page.evaluate('Object.keys(JSON.parse(localStorage.getItem("standout_focus_links_v1"))).length')==1
 page.evaluate('const m=window.getAllMasteries()[0];for(const s of m.milestones)window.completeMasteryMilestone(m.id,s.id);window.createMastery("Second","",["One"]);window.createMastery("Third","",["One"])');assert page.locator('.so-focus-portfolio').count()==1 and page.evaluate('window.getAllMasteries().length')==3
 page.evaluate('window.showPage("time");window.StandOutFocus.renderTime()');assert '5s' in page.locator('#soTimeIntelligence').inner_text();assert page.locator('#time').evaluate('n=>{const ids=Array.from(n.children).map(x=>x.id);return ids.indexOf("seasonCard")<ids.indexOf("countdown-list")&&ids.indexOf("countdown-list")<ids.indexOf("soTimeIntelligence")}')
 for w,h in [(320,544),(390,600),(390,844),(768,700),(844,390),(1280,800)]:
  page.set_viewport_size({'width':w,'height':h});page.locator('#soTimeIntelligence').scroll_into_view_if_needed();assert page.locator('#soTimeIntelligence').evaluate('n=>n.scrollWidth<=n.clientWidth+1'),(w,h,'time overflow')
  assert page.locator('.so-focus-tabs button').count()==3
  page.locator('.so-focus-tabs button').nth(1).click();assert 'Today’s timeline' in page.locator('#soTimeIntelligence').inner_text()
  page.locator('.so-focus-tabs button').nth(2).click();assert 'Countdown preparation' in page.locator('#soTimeIntelligence').inner_text()
  page.locator('.so-focus-tabs button').first.click()
  page.evaluate('window.FTimer.openFullscreen()');assert page.locator('#timerScreen').is_visible()
  bounds=page.evaluate('''()=>{let a=document.querySelector('.so-focus-heading').getBoundingClientRect(),b=document.querySelector('#flipTimer').getBoundingClientRect(),c=document.querySelector('.so-focus-timer-actions').getBoundingClientRect();return {a:a.bottom,b:b.top,b2:b.bottom,c:c.top,left:b.left,right:b.right}}''');assert bounds['a']<=bounds['b'] and bounds['b2']<=bounds['c'] and bounds['left']>=0 and bounds['right']<=w,(w,h,bounds)
  page.evaluate('window.FTimer.openSettings()');assert page.locator('#timerSettingModal').evaluate('n=>n.classList.contains("active")');assert page.locator('#focusDurationFields').evaluate('n=>n.scrollWidth<=n.clientWidth+1')
  page.evaluate('window.FTimer.closeTimerSettingModal();window.FTimer.closeFullscreen()')
  print(f'PASS layout {w}x{h}: Season > Countdowns > Time Intelligence, tabs, timer geometry and duration controls')
 assert not errs,errs
 print('PASS actual HTML/CSS/JS component: mission timer, pause/resume, minimize, session save and summary, mastery linking and portfolio, time analytics; no uncaught JS errors.')
 b.close()
