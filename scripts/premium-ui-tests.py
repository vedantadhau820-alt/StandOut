from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
css='\n'.join((root/l['href']).read_text() for l in soup.select('link[rel=stylesheet][href^="CSS/"]'))
long='A long mission or skill name that must wrap cleanly on smaller screens'
fixtures=f'''<section id="missions" class="active"><ul id="mission-list"><li data-hardcore="true" data-completed="false"><span class="mission-text">{long}</span><div class="deadline-row"><button class="so-focus-mission-btn">▶</button><span class="deadlineDisplay">7 Dec 2026, 10:00 PM</span><span class="repeat-badge">↻ Daily</span><span class="overdueMark"><span class="overdue-badge">Overdue</span></span><button class="complete-btn">✔</button></div></li></ul></section><section id="skillset" class="active"><div id="skill-list"><div class="skill show"><strong>{long}</strong><span class="skill-level">Level 10</span><div class="progress"><div class="progress-bar" style="width:60%"></div></div><small>XP: <span class="xp-count">60</span></small><button class="remove-btn">Remove</button></div></div></section><section id="goals" class="active"><div id="goal-list"><div class="goal show"><div class="goal-header"><span class="goal-title">{long}</span><span class="goal-priority High">High</span></div><div class="goal-meta"><span class="goal-deadline">7 Dec 2026</span></div><div class="goal-status-row"><span class="goal-timer">2d 3h 2m</span></div><div class="goal-actions"><button class="goal-achieve-btn">Achieve</button><span class="goal-locked">Locked</span><button class="goal-remove-btn">Remove</button></div></div></div></section><section id="time" class="active">{soup.select_one('#seasonCard')}<div id="countdown-list"><div class="goal show"><strong>{long}</strong><div class="timer-row"><div class="timer-bar-container"><div class="timer-bar" style="width:60%"></div></div><div class="timer-text">18d 06h 42m 05s</div></div><button class="remove-btn2">Remove</button></div></div></section>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page()
 page.set_content('<html><head><style>'+css+'</style></head><body>'+fixtures+'</body></html>')
 page.evaluate('''()=>{const cards=[...document.querySelectorAll('#seasonCard .season-reward')];cards.forEach((c,i)=>{let unlocked=i<2;c.classList.toggle('locked',!unlocked);c.classList.toggle('unlocked',unlocked);c.querySelector('button').style.display=unlocked?'':'none';c.querySelector('.season-reward-lock').style.display=unlocked?'none':'';});}''')
 for width,height in [(320,544),(390,844),(480,800),(768,700),(1280,800)]:
  page.set_viewport_size({'width':width,'height':height})
  for sel in ['#mission-list li','#skill-list .skill','#goal-list .goal','#countdown-list .goal','#seasonCard','#seasonCard .season-rewards']:
   assert page.locator(sel).evaluate('n=>n.scrollWidth<=n.clientWidth+1'),(sel,width)
  assert page.locator('#seasonCard .season-reward').count()==4
  rewards=page.locator('#seasonCard .season-rewards')
  summary=page.locator('#seasonCard summary')
  assert not rewards.evaluate('n=>n.open')
  assert page.locator('#seasonCard .season-claimable-label').is_visible()
  assert page.locator('#seasonCard').bounding_box()['height']<=230
  summary.click()
  assert rewards.evaluate('n=>n.open')
  assert page.locator('#seasonCard .season-claim-btn').first.is_visible()
  assert page.locator('#seasonCard .season-reward').last.locator('.season-reward-lock').is_visible()
  assert page.locator('#seasonCard').bounding_box()['height']<=415
  summary.click()
  assert not rewards.evaluate('n=>n.open')
  print(f'PASS {width}x{height}: long titles, mission controls, skill XP, goal actions, countdown and compact expandable rewards')
 page.evaluate('''()=>{const r=document.documentElement;r.dataset.soTheme='custom';r.style.setProperty('--so-panel','#18382b');r.style.setProperty('--so-bg','#0a1b12');r.style.setProperty('--so-button','#a2efba');r.style.setProperty('--so-text','#f3fff7');}''')
 page.wait_for_timeout(350)
 assert page.locator('#skill-list .skill').evaluate('n=>getComputedStyle(n).backgroundColor')=='rgb(24, 56, 43)'
 assert page.locator('#seasonCard .season-progress-fill').evaluate('n=>getComputedStyle(n).backgroundColor')=='rgb(162, 239, 186)'
 print('PASS adaptive palette on skill and season components')
 b.close()
