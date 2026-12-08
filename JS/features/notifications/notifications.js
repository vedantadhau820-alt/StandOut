import {featureSoundMode, playFeatureTone, stopFeatureTone} from "../sound/sound.js";
import {PREFS_KEY, SEEN_KEY, BACKUP_KEY, OPTIONS, preferences, preferenceGroup, briefing, initialSnapshot, candidates, dayKey} from "./center-model.js";
/** Local notification inbox. Existing globals and backup keys remain compatible. */
export function notificationCategory(title = '') {
    const text = String(title).toLowerCase();
    const group=preferenceGroup(title);
    if (['briefing','challenge','resolution','summary'].includes(group)) return 'daily';
    if (['reports','seasons','cards','rewards','anniversary','backup'].includes(group)) return group;
    if (/mission|hardcore/.test(text)) return 'missions';
    if (/goal/.test(text)) return 'goals';
    if (/achievement|badge|reward|unlocked/.test(text)) return 'rewards';
    if (/countdown|timer/.test(text)) return 'reminders';
    return 'updates';
}

const labels = { missions: 'Mission', goals: 'Goal', rewards: 'Reward', reminders: 'Reminder', updates: 'Update', daily:'Daily', seasons:'Season', cards:'Marketplace', reports:'Report', anniversary:'Milestone', backup:'Backup' };
const icons = { missions: 'fa-list-check', goals: 'fa-bullseye', rewards: 'fa-trophy', reminders: 'fa-clock', updates: 'fa-bell', daily:'fa-sun', seasons:'fa-star', cards:'fa-layer-group', reports:'fa-chart-line', anniversary:'fa-calendar', backup:'fa-download' };

// Older versions stored a read boundary, not per-item flags. The newest entries
// are at the beginning; migrate without discarding the existing inbox.
export function normalizeNotifications(value, lastCount = 0) {
    if (!Array.isArray(value)) return [];
    const readBoundary = Math.max(0, Math.min(value.length, Number.parseInt(lastCount, 10) || 0));
    const unreadCount = value.length - readBoundary;
    return value.flatMap((item, i) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
        return [{ ...item, title: String(item.title ?? ''), msg: String(item.msg ?? ''), time: String(item.time ?? ''),
            read: typeof item.read === 'boolean' ? item.read : i >= unreadCount,
            category: notificationCategory(item.title) }];
    });
}

// Time-of-day greetings are transient, independent of the mission inbox.
const GREETING_KEY = 'standoutSmartGreetingDays';
export function greetingForTime(now) {
    const hour = now.getHours();
    if (hour >= 5 && hour < 12) return { period: 'morning', title: 'Good Morning!', message: 'Hey, Ready To Conquer The Day?' };
    if (hour >= 12 && hour < 17) return { period: 'afternoon', title: 'Good Afternoon!', message: 'Are You Winning?' };
    if (hour >= 17 && hour < 22) return { period: 'evening', title: 'Good Evening!', message: 'You Can Still Do It?' };
    return null;
}

export function createDailyGreetingChecker({ local, show, canShow = () => true, now = () => new Date() }) {
    return function check() {
        if (!canShow()) return false;
        const date = now();
        const greeting = greetingForTime(date);
        if (!greeting) return false;
        // Use local calendar dates, not UTC, so midnight follows the device.
        const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        try {
            const saved = local.getJSON(GREETING_KEY, {});
            const seen = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
            if (seen[greeting.period] === day) return false;
            local.setJSON(GREETING_KEY, { ...seen, [greeting.period]: day });
        } catch (error) {
            // A storage failure must not interrupt the app or create a toast loop.
            return false;
        }
        show(greeting.title, greeting.message);
        return true;
    };
}

export function initializeNotifications({ storage, dom, now = () => new Date(), season = null, announcements = [], enableCenter = true }) {
    const local = storage.local;
    let notificationsState = normalizeNotifications(local.getJSON('appNotifications', []), local.get('lastNotifCount'));
    let filter = 'all';
    let view = 'inbox';
    const read = (key, fallback) => { try { return local.getJSON(key, fallback); } catch { return fallback; } };
    const prefs = () => preferences(read(PREFS_KEY, {}));
    const enabled = title => prefs()[preferenceGroup(title)] !== false;
    const snapshotKey = 'standoutNotificationSnapshotV2';
    const installKey = 'standoutNotificationInstalledAt';
    const installedAt = local.get(installKey) || now().toISOString();
    if (!local.get(installKey)) { try { local.set(installKey, installedAt); } catch {} }
    function claim(key) {
        if (!key) return true;
        const saved = read(SEEN_KEY, {});
        const seen = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
        if (Object.hasOwn(seen, key)) return false;
        try { local.setJSON(SEEN_KEY, { ...seen, [key]: now().toISOString() }); return true; } catch { return false; }
    }
    const tabs = () => Array.from(drawer?.querySelectorAll('[data-notification-view]') || []);
    const briefPanel = dom.byId('notificationBriefing');
    const settingsPanel = dom.byId('notificationPreferences');
    let audioContext;
    function unlockAudio() {
        if (!prefs().sounds) return;
        try { const Audio = window.AudioContext || window.webkitAudioContext; if(Audio){audioContext ||= new Audio(); audioContext.resume().catch(()=>{});} } catch {}
    }
    function chime() {
        if (!prefs().sounds) return;
        const mode = featureSoundMode('notification');
        if (mode === 'none') return;
        if (mode === 'custom') { void playFeatureTone('notification', {volume:.65}); return; }
        if (audioContext?.state !== 'running') return;
        try { const t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type='sine';osc.frequency.value=660;gain.gain.setValueAtTime(0.04,t);gain.gain.exponentialRampToValueAtTime(.001,t+.16);osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.18); } catch {}
    }

    let confirmClear = false;
    const bell = dom.byId('notifyBell');
    const drawer = dom.byId('notificationDrawer');
    const list = dom.byId('notificationList');
    const count = dom.byId('notificationUnreadCount');
    const markAll = dom.byId('notificationMarkAll');
    const clear = dom.byId('notificationClear');
    const close = dom.byId('notificationClose');
    const filterSelect = dom.byId('notificationFilter');
    const popup = dom.byId('smartNotify');
    let toastTimer;
    const toastQueue = [];
    let toastActive = false;

    Object.defineProperty(window, 'appNotifications', {
        configurable: false, enumerable: true,
        get: () => notificationsState,
        set(value) {
            notificationsState = normalizeNotifications(value, local.get('lastNotifCount'));
            saveNotifications();
            updateNotificationBadge();
            if (isOpen()&&view==='inbox') renderNotifications();
        }
    });

    function getNotifications() { return notificationsState; }
    function isOpen() { return !!drawer?.classList.contains('notification-open'); }
    function unreadCount() { return notificationsState.filter(n => !n.read).length; }
    function saveNotifications() {
        local.setJSON('appNotifications', notificationsState);
        local.set('lastNotifCount', String(notificationsState.length - unreadCount()));
    }
    function updateNotificationBadge() {
        const badge = dom.byId('notifyBadge');
        const unread = unreadCount();
        if (badge) {
            badge.style.display = unread ? 'inline-block' : 'none';
            badge.textContent = unread > 99 ? '99+' : unread ? String(unread) : '';
        }
        if (count) count.textContent = unread ? `${unread} unread` : 'All caught up';
        if (bell) bell.setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
        if (markAll) markAll.disabled = unread === 0;
        if (clear) clear.disabled = notificationsState.length === 0;
    }
    function changed() {
        saveNotifications();
        updateNotificationBadge();
        if (isOpen()&&view==='inbox') renderNotifications();
    }
    function pushNotification(title, msg, eventKey) {
        if (!claim(eventKey)) return false;
        if (!enabled(title)) return false;
        const date = now();
        notificationsState = normalizeNotifications(read('appNotifications',notificationsState),local.get('lastNotifCount'));
        notificationsState.unshift({ title: String(title ?? ''), msg: String(msg ?? ''), time: date.toLocaleString(),
            createdAt: date.toISOString(), category: notificationCategory(title), read: false, ...(eventKey ? {eventKey} : {}) });
        changed();
        chime();
        return true;
    }
    function element(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }
    function action(label, className, handler) {
        const button = element('button', className, label);
        button.type = 'button';
        button.addEventListener('click', handler);
        return button;
    }
    function renderNotifications() {
        if (!list) return;
        const previousScroll = list.scrollTop;
        list.replaceChildren();
        if (filterSelect) filterSelect.value = filter;
        const visible = notificationsState.filter(n => filter === 'all' || (filter === 'unread' ? !n.read : n.category === filter));
        if (!visible.length) {
            const empty = element('p', 'notification-empty', filter === 'all' ? 'No notifications yet.' : filter === 'unread' ? 'You’re all caught up.' : 'No notifications in this category.');
            const emptyState = element('div', 'notification-empty-state');
            const emptyIcon = element('i', 'fas fa-bell-slash');
            emptyIcon.setAttribute('aria-hidden', 'true');
            emptyState.append(emptyIcon, empty);
            list.replaceChildren(emptyState);
            return;
        }
        visible.forEach(notification => {
            const card = element('article', `notification-card${notification.read ? '' : ' notification-unread'}`);
            const head = element('div', 'notification-card-heading');
            const icon = element('i', `fas ${icons[notification.category]} notification-type-icon`);
            icon.setAttribute('aria-hidden', 'true');
            const title = element('strong');
            title.textContent = notification.title;
            const iconTile = element('div', 'notification-icon-tile');
            iconTile.append(icon);
            head.append(title);
            if (!notification.read) {
                const dot = element('span', 'notification-unread-dot');
                dot.setAttribute('aria-label', 'Unread');
                dot.title = 'Unread';
                head.append(dot);
            }
            const message = element('span', 'notification-message');
            message.textContent = notification.msg;
            const meta = element('div', 'notification-card-meta');
            const time = element('span', 'notification-time');
            const timestamp = notification.createdAt ? new Date(notification.createdAt) : null;
            time.textContent = notification.time;
            if (timestamp && Number.isFinite(timestamp.getTime())) {
                const today = now();
                const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
                const clock = timestamp.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
                time.textContent = timestamp.toDateString() === today.toDateString() ? clock :
                    timestamp.toDateString() === yesterday.toDateString() ? 'Yesterday · ' + clock :
                    timestamp.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(timestamp.getFullYear() === today.getFullYear() ? {} : {year:'numeric'}) }) + ' · ' + clock;
                time.title = notification.time || timestamp.toLocaleString();
            }
            meta.append(element('span', 'notification-category', labels[notification.category]), time);
            const controls = element('div', 'notification-card-actions');
            if (!notification.read) controls.append(action('Mark read', 'notification-item-action', () => { notification.read = true; changed(); }));
            const remove = action('Delete', 'notification-item-action notification-item-delete', () => {
                notificationsState = notificationsState.filter(item => item !== notification);
                changed();
            });
            remove.setAttribute('aria-label', `Delete notification: ${notification.title}`);
            controls.append(remove);
            const body = element('div', 'notification-item-body');
            const footer = element('div', 'notification-item-footer');
            footer.append(meta, controls);
            body.append(head, message, footer);
            card.append(iconTile, body);
            list.appendChild(card);
        });
        list.scrollTop = previousScroll || 0;
    }
    function resetClear() {
        confirmClear = false;
        if (clear) clear.textContent = 'Clear all';
    }
    function clearAllNotifications() {
        notificationsState = [];
        filter = 'all';
        resetClear();
        toastQueue.length = 0;
        clearTimeout(toastTimer);
        toastActive = false;
        if (popup) popup.style.display = 'none';
        saveNotifications();
        updateNotificationBadge();
        renderNotifications();
    }
    function setOpen(open, restoreFocus = false) {
        if (!drawer || !bell) return;
        drawer.classList.toggle('notification-open', open);
        drawer.setAttribute('aria-hidden', String(!open));
        drawer.inert = !open;
        bell.setAttribute('aria-expanded', String(open));
        resetClear();
        if (open) { selectView('inbox'); updateNotificationBadge(); renderNotifications(); }
        else if (restoreFocus) bell.focus();
    }
    function nextToast() {
        if (!popup || toastActive || !toastQueue.length) return;
        const { title, message } = toastQueue.shift();
        const titleEl = dom.byId('notifyTitle');
        const messageEl = dom.byId('notifyMsg');
        if (!titleEl || !messageEl) return;
        toastActive = true;
        titleEl.textContent = title;
        messageEl.textContent = message;
        popup.style.display = 'block';
        toastTimer = setTimeout(() => {
            popup.style.display = 'none';
            toastActive = false;
            nextToast();
        }, 3500);
    }
    function showSmartNotification(title, message, { inbox = false } = {}) {
        // Legacy toast-only events also get a durable inbox entry; paired goal
        // notifications and transient greetings do not create another entry.
        if (inbox || /season reward unlocked|reward claimed|hardcore failed|update ready/i.test(title)) {
            const persistentKey=/season reward unlocked|reward claimed/i.test(title)?`season-toast:${season?.id||'current'}:${title}:${message}`:undefined;
            if (!pushNotification(title, message,persistentKey)) return;
        }
        if (!popup || !enabled(title) || !prefs().popups) return;
        toastQueue.push({ title: String(title ?? ''), message: String(message ?? '') });
        nextToast();
    }
    function data() {
        return {
            history: window.missionHistory ?? read('missionHistory',{}),
            goals: window.goalsData ?? read('goalsData',[]),
            missions: Array.from(document.querySelectorAll('#mission-list li')).map(li=>({completed:li.dataset.completed==='true',deadline:li.dataset.deadline})),
            challenge: read('standout_daily_challenge',{}), resolutions: read('monthlyResolutionData',{}),
            season, seasonState: read('standoutSeasonState',{}),
            badges: read('earnedBadges',[]), masteries:read('standout_masteries',[]),
            catalogue: window.StandOutCore?.cardCatalogue?.getMarketplaceCards?.() ?? window.cardCatalog ?? [],
            owned: window.ownedCards ?? read('ownedCards',{}), balance:window.completedMissions ?? local.get('completedMissions'),
            installedAt, backupAt: local.get(BACKUP_KEY), dropSeen:local.get('standOutMonthlyDropSeen'), announcements
        };
    }
    function renderBriefing() {
        if(!briefPanel) return;
        const b=briefing(data(),now());
        const intro=element('div','notification-brief-intro');
        intro.append(element('span','notification-eyebrow',b.day+' · IST'),element('h4','','Your day, at a glance'),element('p','','A quick look at your plans and recorded activity.'));
        const stats=element('div','notification-brief-grid');
        for(const [label,value] of [['Pending missions today',b.pending],['Goals due within 7 days',b.upcoming],['Daily challenge',b.challenge],['Unclaimed season rewards',b.rewards],['Season days remaining',b.seasonDays??'No active season'],['Improvement Points',b.balance],['Recorded completions today',b.completed],['Recorded misses today',b.missed]]){
            const tile=element('div','notification-stat');tile.append(element('span','',label),element('strong','',String(value)));stats.append(tile);
        }
        briefPanel.replaceChildren(intro,stats);
        if(b.challengeText){const tile=element('div','notification-stat notification-challenge-detail');tile.append(element('span','','Today’s challenge'),element('strong','',b.challengeText));briefPanel.append(tile);}
        briefPanel.append(element('p','notification-footnote','Activity dates follow the existing StandOut IST calendar. Undated incomplete missions count as pending.'));
    }
    function renderPreferences() {
        if(!settingsPanel) return;
        const p=prefs(), form=element('div','notification-settings-form');
        const note=element('p','notification-footnote','Choose which new notifications you receive. Existing messages remain in your inbox. These settings apply to in-app alerts only.');
        form.append(note);
        function update(key,value){ const next={...prefs(),[key]:value};local.setJSON(PREFS_KEY,preferences(next));if(key==='sounds'){if(value)unlockAudio();else stopFeatureTone('notification');}if(key==='popups'&&!value){toastQueue.length=0;clearTimeout(toastTimer);toastActive=false;if(popup)popup.style.display='none';} }
        for(const [key,label,description] of OPTIONS){
            const row=element('label','notification-setting-row'),copy=element('span','notification-setting-copy');
            copy.append(element('strong','',label),element('small','',description));
            const input=element('input','notification-switch');input.type='checkbox';input.checked=p[key];input.id='notification-pref-'+key;input.setAttribute('aria-label',label);input.addEventListener('change',()=>update(key,input.checked));row.append(copy,input);form.append(row);
            if(key==='summary'){const timing=element('label','notification-setting-row notification-subsetting','Summary time (device time)');const time=element('input');time.type='time';time.value=p.summaryTime;time.setAttribute('aria-label','Summary time');time.addEventListener('change',()=>update('summaryTime',time.value));timing.append(time);form.append(timing);}
            if(key==='backup'){const timing=element('label','notification-setting-row notification-subsetting','Remind after');const select=element('select');for(const days of [7,14,30]){const opt=element('option','',days+' days');opt.value=days;select.append(opt);}select.value=p.backupDays;select.setAttribute('aria-label','Backup interval');select.addEventListener('change',()=>update('backupDays',Number(select.value)));timing.append(select);form.append(timing);}
        }
        form.append(action('Reset notification preferences','notification-reset',()=>{local.setJSON(PREFS_KEY,preferences());stopFeatureTone('notification');renderPreferences();}));settingsPanel.replaceChildren(form);
    }
    function selectView(next){
        view=next;
        tabs().forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.notificationView===next)));
        const isInbox=next==='inbox';
        if(list)list.hidden=!isInbox;
        for(const node of drawer?.querySelectorAll('.notification-toolbar,.notification-filters')||[])node.hidden=!isInbox;
        if(briefPanel)briefPanel.hidden=next!=='briefing';
        if(settingsPanel)settingsPanel.hidden=next!=='preferences';
        if(isInbox)renderNotifications();else if(next==='briefing')renderBriefing();else renderPreferences();
    }
    function scan(){
        if(!enableCenter||document.hidden||dom.byId('welcomeIntro')||!window.StandOutCore?.ready)return;
        try{
            const date=now();
            if(read('standout_daily_challenge',{})?.date!==dayKey(date))window.refreshDailyChallenge?.();
            const d=data(), prior=read(snapshotKey,null);
            for(const event of candidates(d,date,prior,prefs())){
                if(pushNotification(event.title,event.msg,event.key)&&event.toast)showSmartNotification(event.title,event.msg);
            }
            const next=initialSnapshot(d);
            if(JSON.stringify(next)!==JSON.stringify(prior))local.setJSON(snapshotKey,next);
            if(isOpen()&&view==='briefing')renderBriefing();
        }catch(error){console.warn('[StandOut notifications] Could not refresh center',error);}
    }
    function bindDrawer() {
        if (!drawer || !bell) return;
        setOpen(false);
        bell.addEventListener("click", () => setOpen(!isOpen()));
        // The original bell is a div, so give it keyboard support too.
        bell.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(!isOpen()); }
        });
        close?.addEventListener('click', () => setOpen(false, true));
        tabs().forEach(button=>button.addEventListener('click',()=>selectView(button.dataset.notificationView)));
        document.addEventListener('pointerdown',unlockAudio);
        window.addEventListener('popstate',()=>{if(isOpen())setOpen(false);});
        markAll?.addEventListener('click', () => { notificationsState.forEach(n => { n.read = true; }); changed(); });
        clear?.addEventListener('click', () => {
            if (confirmClear) clearAllNotifications();
            else { confirmClear = true; clear.textContent = 'Confirm clear'; }
        });
        filterSelect?.addEventListener('change', () => {
            filter = filterSelect.value;
            resetClear();
            if (list) list.scrollTop = 0;
            renderNotifications();
        });
        // Capture outside clicks before any navigation handler. Never cancel or
        // stop propagation: the clicked button must still perform its own action.
        document.addEventListener('click', event => {
            if (isOpen() && !drawer.contains(event.target) && !bell.contains(event.target)) setOpen(false);
        }, true);
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && isOpen()) setOpen(false, true);
        });
    }
    Object.assign(window, { saveNotifications, pushNotification, clearAllNotifications, updateNotificationBadge, renderNotifications, showSmartNotification });
    bindDrawer();
    updateNotificationBadge();
    window.addEventListener('load', updateNotificationBadge);
    const checkGreeting = createDailyGreetingChecker({ local, now, show: showSmartNotification,
        canShow: () => !!popup && prefs().greetings && prefs().popups && !document.hidden && !dom.byId('welcomeIntro') });
    // Do not consume a greeting while the welcome video covers the application.
    const intro = dom.byId('welcomeIntro');
    if (intro?.parentNode && typeof MutationObserver !== 'undefined') {
        const observer = new MutationObserver(() => {
            if (!dom.byId('welcomeIntro')) { observer.disconnect(); checkGreeting(); scan(); }
        });
        observer.observe(intro.parentNode, { childList: true });
    }
    if (document.readyState === 'complete') checkGreeting();
    else window.addEventListener('load', checkGreeting, { once: true });
    document.addEventListener('visibilitychange', checkGreeting);
    window.addEventListener('focus', checkGreeting);
    setInterval(checkGreeting, 60000);
    if(enableCenter){
        // Startup coordinator restores saved missions before the delayed first scan.
        const onReady=()=>setTimeout(scan,100);
        if(document.readyState==='complete')onReady();else window.addEventListener('load',onReady,{once:true});
        document.addEventListener('visibilitychange',scan);window.addEventListener('focus',scan);
        setInterval(scan,15000);
    }
    // Synchronize another open tab without rewriting its data.
    window.addEventListener('storage', event => {
        if (event.key === PREFS_KEY && isOpen() && view==='preferences') renderPreferences();
        if (event.key === 'appNotifications' || event.key === null) {
            notificationsState = normalizeNotifications(local.getJSON('appNotifications', []), local.get('lastNotifCount'));
            updateNotificationBadge();
            if (isOpen()) renderNotifications();
        }
    });
    return Object.freeze({ save: saveNotifications, push: pushNotification, clear: clearAllNotifications,
        updateBadge: updateNotificationBadge, render: renderNotifications, show: showSmartNotification, getAll: getNotifications, scan, getPreferences:prefs });
}
