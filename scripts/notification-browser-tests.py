from playwright.sync_api import sync_playwright
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text(); header=re.search(r'<nav class="top-navbar">.*?</nav>',html,re.S).group(); bottom=re.search(r'<nav class="bottom-nav">.*?</nav>',html,re.S).group(); inbox=html[html.index('    <div id="smartNotify"'):html.index('    <!-- ===============================',html.index('    <div id="notificationDrawer"'))]; css='\n'.join((root/p).read_text() for p in re.findall(r'<link rel="stylesheet" href="(CSS/[^\"]+)"',html)); module=(root/'JS/features/notifications/center-model.js').read_text().replace('export ','')+'\n'+re.sub(r'^import .*?;\n','',(root/'JS/features/notifications/notifications.js').read_text(),count=1).replace('export function','function');
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']); page=b.new_page(viewport={'width':390,'height':844}); page.set_default_timeout(2500); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<html><head><style>'+css+'.top-nav-action-icon{display:inline-block;width:22px;height:22px;}</style></head><body>'+header+bottom+'<button id="other" style="position:fixed;bottom:105px;left:20px;z-index:5">Other action</button>'+inbox+'</body></html>')
 page.evaluate('''() => {window.greetingClock=new Date(2026,11,5,2);window.store=new Map([['appNotifications',JSON.stringify([{title:'Mission Deadline',msg:'Old task',time:'yesterday'},{title:'Goal Reminder',msg:'Old goal',time:'yesterday'}])],['lastNotifCount','1']]);window.calls={}; for(const id of ['nav-missions','monthlyBadgeNavBt','other','timerIcon']) document.getElementById(id).addEventListener('click',()=>calls[id]=(calls[id]||0)+1); }''')
 page.add_script_tag(content=module+"\nwindow.inbox=initializeNotifications({storage:{local:{get:k=>store.get(k),getJSON:(k,d)=>store.has(k)?JSON.parse(store.get(k)):d,set:(k,v)=>store.set(k,String(v)),setJSON:(k,v)=>store.set(k,JSON.stringify(v))}},dom:{byId:id=>document.getElementById(id)},now:()=>window.greetingClock,enableCenter:false});")
 page.locator('#notifyBell').click(); assert page.locator('#notificationUnreadCount').inner_text()=='1 unread'
 page.evaluate('pushNotification("Goal Deadline", "<img src=x onerror=alert(1)> ")'); assert page.locator('#notificationUnreadCount').inner_text()=='2 unread'; assert page.locator('#notificationList img').count()==0
 page.locator('#notificationFilter').select_option('unread'); assert page.locator('#notificationList article').count()==2
 page.get_by_role('button',name='Mark read',exact=True).first.click(); assert page.locator('#notificationList article').count()==1; assert page.locator('#notifyBadge').inner_text()=='1'
 for id in ['nav-missions','monthlyBadgeNavBt','timerIcon']:
  page.locator('#'+id).click(timeout=3000); assert page.locator('#notifyBell').get_attribute('aria-expanded')=='false'; assert page.evaluate(f'calls["{id}"]')==1; page.locator('#notifyBell').click()
 assert page.locator('#notificationDrawer').bounding_box()['height']>=700
 page.get_by_role('button',name='Preferences',exact=True).click(); assert page.locator('#notification-pref-missions').is_checked(); page.locator('#notification-pref-missions').uncheck(); page.evaluate('pushNotification("Mission Deadline","Suppressed","test:disabled")'); assert page.evaluate('inbox.getAll().length')==3
 page.locator('#notification-pref-missions').check(); page.evaluate('pushNotification("Mission Deadline","Suppressed","test:disabled")'); assert page.evaluate('inbox.getAll().length')==3
 page.get_by_role('button',name='Daily Brief',exact=True).click(); assert page.locator('#notificationBriefing').inner_text().find('Pending missions today')>=0
 page.get_by_role('button',name='Inbox',exact=True).click();
 page.locator('#notificationFilter').select_option('all'); assert page.locator('#notificationList article').count()==3
 page.get_by_role('button',name='Mark all read').click(); assert page.locator('#notificationUnreadCount').inner_text()=='All caught up'
 page.get_by_role('button',name='Delete notification: Goal Deadline').click(); assert page.locator('#notificationList article').count()==2
 page.locator('#notificationClear').click(); assert page.locator('#notificationList article').count()==2
 page.locator('#notificationClear').click(); assert page.locator('#notificationList article').count()==0
 page.keyboard.press('Escape'); assert page.locator('#notifyBell').get_attribute('aria-expanded')=='false'
 page.evaluate('showSmartNotification("First","A");showSmartNotification("Second","B")'); assert page.locator('#notifyTitle').inner_text()=='First'; page.wait_for_function('document.getElementById("notifyTitle").textContent==="Second"',timeout=5000); assert page.locator('#smartNotify').evaluate('e=>getComputedStyle(e).pointerEvents')=='none'
 page.wait_for_function('document.getElementById("smartNotify").style.display==="none"',timeout=5000)
 page.evaluate('window.greetingClock=new Date(2026,11,5,8);window.dispatchEvent(new Event("focus"))'); assert page.locator('#notifyTitle').inner_text()=='Good Morning!'; assert page.locator('#notifyMsg').inner_text()=='Hey, Ready To Conquer The Day?'
 page.evaluate('window.dispatchEvent(new Event("focus"))'); page.wait_for_function('document.getElementById("smartNotify").style.display==="none"',timeout=5000)
 page.evaluate('window.greetingClock=new Date(2026,11,5,13);window.dispatchEvent(new Event("focus"))'); assert page.locator('#notifyMsg').inner_text()=='Are You Winning?'
 page.wait_for_function('document.getElementById("smartNotify").style.display==="none"',timeout=5000)
 page.evaluate('window.greetingClock=new Date(2026,11,5,18);window.dispatchEvent(new Event("focus"))'); assert page.locator('#notifyMsg').inner_text()=='You Can Still Do It?'; assert page.locator('#notificationList article').count()==0; assert not errors
 page.evaluate('window.StandOutCore={ready:true};window.missionHistory={};window.goalsData=[];window.completedMissions=42;window.store.set("standout_daily_challenge",JSON.stringify({date:dayKey(window.greetingClock),challenge:"Read a book",completed:false}));');
 # Instantiate on a fresh page (window.appNotifications is deliberately non-configurable).
 page2=b.new_page(viewport={'width':390,'height':844}); page2.set_default_timeout(2500); page2.on('pageerror',lambda e:errors.append(str(e)))
 page2.set_content('<html><head><style>'+css+'</style></head><body>'+header+bottom+inbox+'</body></html>')
 page2.evaluate('''() => {window.greetingClock=new Date(2026,11,5,2);window.store=new Map();window.StandOutCore={ready:true};window.completedMissions=42;window.missionHistory={};window.goalsData=[]; }''')
 page2.add_script_tag(content=module+"\nwindow.store.set('standout_daily_challenge',JSON.stringify({date:dayKey(greetingClock),challenge:'Read a book',completed:false}));window.inbox=initializeNotifications({storage:{local:{get:k=>store.get(k),getJSON:(k,d)=>store.has(k)?JSON.parse(store.get(k)):d,set:(k,v)=>store.set(k,String(v)),setJSON:(k,v)=>store.set(k,JSON.stringify(v))}},dom:{byId:id=>document.getElementById(id)},now:()=>window.greetingClock});")
 page2.evaluate('inbox.scan()'); assert page2.evaluate('inbox.getAll().filter(n=>n.title==="Daily Briefing").length')==1; assert page2.evaluate('inbox.getAll().some(n=>n.title==="Daily Challenge Available")')
 page2.evaluate('inbox.scan();clearAllNotifications();inbox.scan()'); assert page2.evaluate('inbox.getAll().length')==0
 page2.evaluate('store.set("earnedBadges",JSON.stringify([{id:"newBadge",title:"New Badge",earnedAt:greetingClock.toISOString()}]));inbox.scan();inbox.scan()'); assert page2.evaluate('inbox.getAll().filter(n=>n.title==="Badge Unlocked").length')==1
 assert not errors
 print('PASS: actual center scheduler integration, first daily briefing, challenge, clear/reload-resistant event keys and newly earned badge.')
 print('PASS: actual greeting popups, no duplicates on repeated focus, all three time windows, no inbox clutter.')
 print('PASS: Chromium isolated inbox using actual HTML, CSS, JS; mobile click-through, filters, live refresh, XSS text, read/delete, clear confirmation, Escape, toast queue; errors:',errors)
 b.close()
