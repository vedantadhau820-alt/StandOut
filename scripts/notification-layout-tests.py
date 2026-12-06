from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
header=re.search(r'<nav class="top-navbar">.*?</nav>',html,re.S).group()
bottom=re.search(r'<nav class="bottom-nav">.*?</nav>',html,re.S).group()
inbox=html[html.index('    <div id="smartNotify"'):html.index('    <!-- ===============================',html.index('    <div id="notificationDrawer"'))]
css='\n'.join((root/p).read_text() for p in re.findall(r'<link rel="stylesheet" href="(CSS/[^\"]+)"',html))
module=(root/'JS/features/notifications/center-model.js').read_text().replace('export ','')+'\n'+re.sub(r'^import .*?;\n','',(root/'JS/features/notifications/notifications.js').read_text(),count=1).replace('export function','function')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height in [(320,544),(390,600),(390,844),(768,700),(1280,800)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        page.set_content('<html><head><style>'+css+'.top-nav-action-icon{display:inline-block;width:19px;height:19px;}</style></head><body>'+header+bottom+inbox+'</body></html>')
        page.evaluate('''() => { window.store=new Map(); window.clock=new Date(2026,11,5,2); }''')
        page.add_script_tag(content=module+'''\nwindow.inbox=initializeNotifications({storage:{local:{get:k=>store.get(k),getJSON:(k,d)=>store.has(k)?JSON.parse(store.get(k)):d,set:(k,v)=>store.set(k,String(v)),setJSON:(k,v)=>store.set(k,JSON.stringify(v))}},dom:{byId:id=>document.getElementById(id)},now:()=>clock,enableCenter:false});for(let i=0;i<12;i++)pushNotification('Mission Deadline','Your scheduled mission is due within 2 hours.');''')
        geometry = '''() => [...document.querySelectorAll('.top-navbar, .nav-left, .nav-right, .top-nav-action, .top-nav-action-icon, .nav-img, .bottom-nav, .bottom-nav button')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,getComputedStyle(e).fontSize]})'''
        before=page.evaluate(geometry)
        page.locator('#notifyBell').click()
        page.wait_for_timeout(210)
        assert page.evaluate(geometry)==before, (width,height,"navbar geometry changed")
        m=page.evaluate('''() => {const d=document.querySelector('#notificationDrawer'),l=document.querySelector('#notificationList'),nav=document.querySelector('.nav-left'),actions=document.querySelector('.nav-right'),r=e=>e.getBoundingClientRect();return {drawer:r(d).height,list:r(l).height,scroll:l.scrollHeight>l.clientHeight,scrollbar:getComputedStyle(l).scrollbarWidth,horizontal:l.scrollWidth>l.clientWidth,overlap:r(nav).right>r(actions).left+1}}''')
        assert m['list']/m['drawer']>=.60, m
        assert m['scroll'] and m['scrollbar']=='none' and not m['horizontal'],m
        assert not m['overlap'],m
        row=page.locator('#notificationList article').first
        assert row.locator('.notification-icon-tile').count()==1
        assert row.locator('.notification-unread-dot').get_attribute('aria-label')=='Unread'
        assert row.evaluate('e=>getComputedStyle(e).borderRadius')=='0px'
        assert row.locator('.notification-time').inner_text()==page.evaluate('clock.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})')
        page.evaluate('''() => {const root=document.documentElement;root.dataset.soTheme='custom';root.style.setProperty('--so-bg','#11251b');root.style.setProperty('--so-text','#f3fff7');root.style.setProperty('--so-button','#a2efba');}''')
        assert page.locator('#notificationDrawer').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(17, 37, 27)'
        assert row.locator('.notification-type-icon').evaluate('e=>getComputedStyle(e).color')=='rgb(162, 239, 186)'
        page.locator('#notificationList').hover();page.mouse.wheel(0,350);page.wait_for_timeout(250)
        assert page.locator('#notificationList').evaluate('e=>e.scrollTop')>0
        page.get_by_role('button',name='Preferences',exact=True).click()
        assert page.locator('#notificationPreferences').evaluate('e=>getComputedStyle(e).scrollbarWidth')=='none'
        page.get_by_role('button',name='Daily Brief',exact=True).click()
        assert page.locator('#notificationBriefing').evaluate('e=>getComputedStyle(e).scrollbarWidth')=='none'
        print(f'PASS {width}x{height}: list {m["list"]:.0f}/{m["drawer"]:.0f}px ({m["list"]/m["drawer"]:.0%}); wheel scroll, hidden scrollbars, no header overlap')
        page.close()
    browser.close()
