import { shouldApplyMissionFailurePenalty } from "./progression.js";
import { getTodayKey as dayKey, enforceDailyReset } from "../data/daily-cycle.js";

/**
 * Mission scheduling feature.
 *
 * Owns recurring occurrence rollover, deadline warnings, overdue penalties,
 * and recurring deadline movement. Existing saved mission HTML/data attributes
 * remain the persistence format for backward compatibility.
 */

// Recurrence and the reward counter share the same India Standard Time day.
function getRepeatKey(date = new Date(), repeat = "daily") {
    const key = dayKey(new Date(date));
    if (repeat === "daily" || repeat === "weekdays") return key;
    if (repeat === "monthly") return key.slice(0, 7);
    if (repeat === "weekly") {
        const d = new Date(`${key}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - d.getUTCDay());
        return d.toISOString().slice(0, 10);
    }
    return "once";
}

// Selected weekdays use IST calendar days (0=Sunday). Streak state is
// stored alongside the mission, so normal HTML backup/restore preserves it.
const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function selectedWeekdays(value) {
    return [...new Set(String(value || "").split(",").filter(x => /^[0-6]$/.test(x)).map(Number))].sort((a,b) => a-b);
}
function moveDay(key, amount) {
    const date = new Date(`${key}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0,10);
}
export function weekdayOf(key) { return new Date(`${key}T00:00:00Z`).getUTCDay(); }
export function nextSelectedDay(key, days, direction = 1) {
    if (!days.length) return key;
    for (let i=0;i<7;i++) {
        const candidate = moveDay(key, i*direction);
        if (days.includes(weekdayOf(candidate))) return candidate;
    }
    return key;
}
function previousOccurrence(li, key) {
    const repeat = li.dataset.repeat;
    if (repeat === "monthly") {
        const d = new Date(`${key}-01T00:00:00Z`);
        d.setUTCMonth(d.getUTCMonth()-1);
        return d.toISOString().slice(0,7);
    }
    if (repeat === "weekly") return moveDay(key,-7);
    if (repeat === "weekdays") return nextSelectedDay(moveDay(key,-1),selectedWeekdays(li.dataset.repeatDays),-1);
    return moveDay(key,-1);
}
export function missionAvailable(li, now = new Date()) {
    const repeat = li.dataset.repeat || "none";
    // An explicitly reset overdue occurrence waits until its new scheduled period.
    if (repeat !== "none" && li.dataset.repeatWaitUntil &&
        getRepeatKey(now, repeat) < li.dataset.repeatWaitUntil) return false;
    if (repeat !== "weekdays") return true;
    const today = dayKey(now);
    return selectedWeekdays(li.dataset.repeatDays).includes(weekdayOf(today)) && li.dataset.repeatKey === today;
}
export function resetMissionStreak(li) {
    if (li.dataset.streakEnabled !== "true") return false;
    const changed = li.dataset.streakCount !== "0" || !!li.dataset.streakLast;
    li.dataset.streakCount = "0";
    delete li.dataset.streakLast;
    renderMissionRecurrence(li);
    return changed;
}
function reconcileStreak(li) {
    if (li.dataset.streakEnabled !== "true" || !li.dataset.streakLast) return false;
    const key = li.dataset.repeatKey;
    if (!key || li.dataset.repeat === "none") return resetMissionStreak(li);
    if (li.dataset.streakLast !== key && li.dataset.streakLast !== previousOccurrence(li,key)) return resetMissionStreak(li);
    return false;
}
export function awardMissionStreak(li) {
    if (li.dataset.streakEnabled !== "true" || li.dataset.repeat === "none") return;
    const key = li.dataset.repeatKey;
    if (!key || li.dataset.streakLast === key) return;
    reconcileStreak(li);
    li.dataset.streakCount = String(Math.max(0, Number(li.dataset.streakCount)||0)+1);
    li.dataset.streakLast = key;
    renderMissionRecurrence(li);
}
export function renderMissionRecurrence(li, now = new Date()) {
    const row = li.querySelector(".deadline-row");
    if (!row) return;
    const repeat = li.dataset.repeat || "none";
    const days = selectedWeekdays(li.dataset.repeatDays);
    const label = repeat === "weekdays" ? [1,2,3,4,5,6,0].filter(d=>days.includes(d)).map(d=>weekdayNames[d]).join(" · ") : ({daily:"Daily",weekly:"Weekly",monthly:"Monthly"})[repeat];
    let badge = row.querySelector(".repeat-badge");
    if (label) {
        if (!badge) { badge = document.createElement("span"); badge.className = "repeat-badge"; row.insertBefore(badge,row.querySelector(".overdueMark") || row.firstChild); }
        const text = `↻ ${label}`;
        if (badge.textContent !== text) badge.textContent = text;
    } else badge?.remove();
    let streak = row.querySelector(".so-mission-streak");
    if (repeat !== "none" && li.dataset.streakEnabled === "true") {
        if (!streak) { streak = document.createElement("span"); streak.className = "so-mission-streak"; row.insertBefore(streak,row.querySelector(".overdueMark") || row.firstChild); }
        const count = String(Math.max(0, Number(li.dataset.streakCount)||0));
        if (streak.textContent !== count) streak.textContent = count;
        streak.title = `${count} consecutive scheduled completions`;
        streak.setAttribute("aria-label", `Streak ${count}`);
    } else streak?.remove();
    const available = missionAvailable(li,now);
    li.classList.toggle("so-mission-waiting", !available);
    const btn = row.querySelector(".complete-btn");
    if (btn) {
        btn.disabled = !available || li.dataset.completed === "true";
        if (!available) btn.title = `Next scheduled day: ${li.dataset.repeatKey || ""}`;
        else if (btn.title.startsWith("Next scheduled day:")) btn.removeAttribute("title");
    }
    const focusButton = row.querySelector(".so-focus-mission-btn");
    if (focusButton) {
        focusButton.disabled = !available || li.dataset.completed === "true";
        focusButton.title = !available ? "Not scheduled today" : "Start focus";
    }
    // Show the next occurrence for undated selected-day missions without adding a row.
    const display = row.querySelector(".deadlineDisplay");
    if (display && !li.dataset.deadline) {
        const text = repeat === "weekdays" && !available && li.dataset.repeatKey ? new Date(`${li.dataset.repeatKey}T12:00:00Z`).toLocaleDateString([], {day:"numeric",month:"short",timeZone:"Asia/Kolkata"}) : "";
        if (display.textContent !== text) display.textContent = text;
    }
}
export function configureMissionRecurrence(li, repeat, days, enabled, anchor = new Date()) {
    const oldRepeat = li.dataset.repeat || "none";
    const oldDays = selectedWeekdays(li.dataset.repeatDays).join(",");
    const newDays = repeat === "weekdays" ? days.join(",") : "";
    const changed = oldRepeat !== repeat || oldDays !== newDays;
    const wasEnabled = li.dataset.streakEnabled === "true";
    li.dataset.repeat = repeat;
    delete li.dataset.repeatWaitUntil;
    if (newDays) li.dataset.repeatDays = newDays; else delete li.dataset.repeatDays;
    if (enabled && repeat !== "none") {
        li.dataset.streakEnabled = "true";
        if (!wasEnabled || changed) resetMissionStreak(li);
    } else {
        delete li.dataset.streakEnabled; delete li.dataset.streakCount; delete li.dataset.streakLast;
    }
    let key = getRepeatKey(anchor,repeat);
    if (repeat === "weekdays") key = nextSelectedDay(key,days);
    // Preserve existing completion and deadline flags when the occurrence is unchanged.
    if (li.dataset.repeatKey !== key && repeat === "weekdays" && key > dayKey(new Date())) {
        resetRecurringMission(li,key);
    } else li.dataset.repeatKey = key;
    renderMissionRecurrence(li);
}
// CSS-generated flame outline survives sanitized saved markup. No badge background.
function installStreakStyles() {
    if (document.getElementById("so-mission-streak-style")) return;
    const style = document.createElement("style");
    style.id = "so-mission-streak-style";
    style.textContent = `
    #mission-list .so-mission-streak{display:inline-flex;align-items:center;gap:3px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:var(--premium-accent,var(--so-button,var(--so-text,#60a5fa)));font-size:11px;font-weight:700;line-height:1.25;white-space:nowrap;font-variant-numeric:tabular-nums;order:1}
    #mission-list .so-mission-streak::before,#modal-content .so-streak-flame::before{content:"";display:inline-block;width:15px;height:15px;flex:none;background:var(--premium-accent,var(--so-button,var(--so-text,#60a5fa)));-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 2c.5 4-2.5 6-3 9-1-1-1.5-2.5-1.5-4C4.8 10.5 4 13 4 16a8 8 0 0 0 16 0c0-5-3.5-9-8-14Z M12 13c-1 2-3 3.2-3 5a3 3 0 0 0 6 0c0-2-1.6-3.5-3-5Z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 2c.5 4-2.5 6-3 9-1-1-1.5-2.5-1.5-4C4.8 10.5 4 13 4 16a8 8 0 0 0 16 0c0-5-3.5-9-8-14Z M12 13c-1 2-3 3.2-3 5a3 3 0 0 0 6 0c0-2-1.6-3.5-3-5Z'/%3E%3C/svg%3E") center/contain no-repeat}
    #mission-list li[data-repeat="weekdays"] .repeat-badge{white-space:normal;line-height:1.3}
    #modal-content:has(.so-weekdays){max-height:calc(100dvh - 24px);overflow-y:auto;box-sizing:border-box}
    #modal-content .so-streak-toggle .toggle input{width:0;height:0;margin:0;padding:0}
    #mission-list .so-mission-waiting :is(.complete-btn,.so-focus-mission-btn){opacity:.3!important;cursor:default}
    .so-focus-btn:disabled{opacity:.35;cursor:default}
    #modal-content .so-weekdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:4px 0 8px}
    #modal-content .so-weekdays[hidden],#modal-content .so-streak-toggle[hidden]{display:none!important}
    #modal-content .so-weekday{min-width:0;width:auto;min-height:32px;height:auto;margin:0;padding:5px 0;border-radius:6px;font:inherit;font-size:11px;box-shadow:none;transform:none;background:transparent;color:inherit;border:1px solid color-mix(in srgb,currentColor 20%,transparent)}
    #modal-content .so-weekday[aria-pressed=true]{background:var(--premium-accent,var(--accent-color,#a99be5));color:#111;border-color:transparent;font-weight:700}
    #modal-content .so-streak-toggle{display:flex;align-items:center;gap:8px;margin:5px 0 12px;font-size:13px}
    #modal-content .so-streak-toggle .toggle{flex:none;margin:0;padding:0;width:46px;height:24px}
    #modal-content .so-streak-toggle .toggle input:checked+.slider{background:var(--premium-accent,var(--accent-color,#a99be5));box-shadow:none}
    #modal-content .so-streak-flame{display:inline-flex;align-items:center;gap:5px;color:inherit}
    `;
    document.head.append(style);
}
installStreakStyles();

let missionsLoaded = false;
function refreshRecurringMissions(now = Date.now()) {
    missionsLoaded = true;
    return checkMissedDeadlines(now);
}

function resetRecurringMission(li, currentKey) {
    if (!li) return;

    const repeat = li.dataset.repeat || "none";

    // Start a new occurrence and clear the previous occurrence state.
    li.dataset.repeatKey = currentKey;
    li.dataset.completed = "false";
    li.classList.remove("completed", "remove");

    delete li.dataset.deducted;
    delete li.dataset.penaltySuppressed;
    delete li.dataset.overdueNotified;
    delete li.dataset.warned;
    delete li.dataset.hardcorePunished;

    const completeBtn = li.querySelector(".complete-btn");
    if (completeBtn) {
        completeBtn.disabled = false;
        completeBtn.style.opacity = "";
    }

    const overdueMark = li.querySelector(".overdueMark");
    if (overdueMark) overdueMark.textContent = "";

    if (repeat !== "none") {
        shiftRecurringDeadline(li, repeat, currentKey);
    }
}

// Dismiss an overdue recurring occurrence without treating it as completed.
export function resetOverdueMission(li, now = Date.now()) {
    const repeat = li?.dataset.repeat || "none";
    const deadlineTime = li?.dataset.deadline ? new Date(li.dataset.deadline).getTime() : NaN;
    if (!li || repeat === "none" || li.dataset.completed === "true" ||
        !Number.isFinite(deadlineTime) || deadlineTime > now) return false;
    // Retain the existing one-time overdue handling; do not award or deduct again.
    processMissionDeadline(li, now, { silent: true });
    const actual = getRepeatKey(new Date(now), repeat);
    const due = getRepeatKey(new Date(deadlineTime), repeat);
    const key = actual > due ? actual : due;
    let next;
    if (repeat === "weekly") next = moveDay(key, 7);
    else if (repeat === "monthly") {
        const d = new Date(key + "-01T00:00:00Z");
        d.setUTCMonth(d.getUTCMonth() + 1);
        next = d.toISOString().slice(0, 7);
    } else if (repeat === "weekdays") {
        next = nextSelectedDay(moveDay(key, 1), selectedWeekdays(li.dataset.repeatDays));
    } else next = moveDay(key, 1);
    resetRecurringMission(li, next);
    li.dataset.repeatWaitUntil = next;
    renderMissionRecurrence(li, new Date(now));
    window.saveData?.();
    window.updateMissionProgressCounters?.();
    return true;
}

function shiftRecurringDeadline(li, repeat, currentKey = getRepeatKey(new Date(), repeat)) {
    if (!li?.dataset.deadline || repeat === "none") return;
    const nextDeadline = new Date(li.dataset.deadline);
    if (Number.isNaN(nextDeadline.getTime())) return;

    const deadlineKey = getRepeatKey(nextDeadline, repeat);
    // Keep a deadline already in the current or a future occurrence.
    if (deadlineKey >= currentKey) return;

    if (repeat === "daily" || repeat === "weekly" || repeat === "weekdays") {
        const days = (Date.parse(`${currentKey}T00:00:00Z`) -
            Date.parse(`${deadlineKey}T00:00:00Z`)) / 86400000;
        nextDeadline.setDate(nextDeadline.getDate() + days);
    } else if (repeat === "monthly") {
        const [year, month] = currentKey.split("-").map(Number);
        const [oldYear, oldMonth] = deadlineKey.split("-").map(Number);
        const months = (year - oldYear) * 12 + month - oldMonth;
        const originalDay = nextDeadline.getDate();
        nextDeadline.setDate(1);
        nextDeadline.setMonth(nextDeadline.getMonth() + months);
        const lastDay = new Date(nextDeadline.getFullYear(), nextDeadline.getMonth() + 1, 0).getDate();
        nextDeadline.setDate(Math.min(originalDay, lastDay));
    } else return;

    const year = nextDeadline.getFullYear();
    const month = String(nextDeadline.getMonth() + 1).padStart(2, "0");
    const day = String(nextDeadline.getDate()).padStart(2, "0");
    const hours = String(nextDeadline.getHours()).padStart(2, "0");
    const minutes = String(nextDeadline.getMinutes()).padStart(2, "0");
    const newDeadline = `${year}-${month}-${day}T${hours}:${minutes}`;

    li.dataset.deadline = newDeadline;

    const deadlineDisplay = li.querySelector(".deadlineDisplay");
    if (deadlineDisplay) {
        deadlineDisplay.textContent =
            nextDeadline.toLocaleDateString([], {
                day: "numeric",
                month: "short"
            }) + ", " + nextDeadline.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });
    }
}

function processMissionDeadline(li, now = Date.now(), { silent = false } = {}) {
    if (!li) return false;
    const deadline = li.dataset.deadline;
    if (!deadline || li.dataset.completed === "true") return false;

    const deadlineTime = new Date(deadline).getTime();
    if (Number.isNaN(deadlineTime)) return false;

    const timeLeft = deadlineTime - now;
    const overdueSpan = li.querySelector(".overdueMark");
    const missionName = li.querySelector(".mission-text")?.textContent?.trim() || "Mission";

    if (!silent && timeLeft > 0 && timeLeft <= 2 * 60 * 60 * 1000 && !li.dataset.warned) {
        li.dataset.warned = "true";
        window.pushNotification?.(
            "Mission Deadline",
            `"${missionName}" is due soon (within 2 hours!)`,
            `mission:warning:${li.dataset.missionId || missionName}:${deadline}`
        );
    }

    if (timeLeft > 0) return false;

    if (resetMissionStreak(li)) window.saveData?.();

    if (overdueSpan && !silent) {
        const overdueBadge = document.createElement("span");
        overdueBadge.className = "overdue-badge";
        overdueBadge.textContent = "Overdue";
        overdueSpan.replaceChildren(overdueBadge);
    }

    if (!silent && !li.dataset.overdueNotified) {
        li.dataset.overdueNotified = "true";
        window.pushNotification?.("⚠ Mission Overdue", `"${missionName}" is overdue!`, `mission:overdue:${li.dataset.missionId || missionName}:${deadline}`);
    }

    if (li.dataset.hardcore === "true") {
        if (li.dataset.hardcorePunished === "true" || li.dataset.deducted === "true") return true;

        li.dataset.hardcorePunished = "true";
        li.dataset.deducted = "true";

        const pointsBefore = Number(window.completedMissions) || 0;
        const hardcorePenalty = 5;
        window.completedMissions = Math.max(0, pointsBefore - hardcorePenalty);
        const pointsLost = pointsBefore - window.completedMissions;

        window.localStorage.setItem("completedMissions", window.completedMissions);
        const counter = document.getElementById("missionCounter");
        if (counter) counter.textContent = window.completedMissions;

        window.recordMissionPerformance?.(li, "missed", -pointsLost, performanceKey(li, deadlineTime));
        window.saveData?.();
        window.renderMarketplace?.(window.currentMarketplaceFilter);
        window.renderMyCards?.();
        if (!silent) window.showSmartNotification?.("🔥 Hardcore Failed", `-${pointsLost} Improvement Points`);
        return true;
    }

    if (li.dataset.deducted !== "true") {
        const deadlineDay = dayKey(new Date(deadlineTime));
        // Never use today's earning allowance for a missed earlier day.
        const normalDailyCount = deadlineDay === window.lastImprovementDate
            ? Math.max(0, Number(window.dailyImprovementCount) || 0)
            : 0;

        // Normal missions stop affecting IP after the shared daily reward cap
        // has been reached. Mark the occurrence handled so it cannot be
        // penalized later after midnight or after a reload.
        if (!shouldApplyMissionFailurePenalty({
            isHardcore: false,
            dailyCount: normalDailyCount
        })) {
            li.dataset.deducted = "true";
            li.dataset.penaltySuppressed = "daily-limit";
            window.recordMissionPerformance?.(li, "missed", 0, performanceKey(li, deadlineTime));
            window.saveData?.();
            window.updateMissionProgressCounters?.();
            return true;
        }

        const pointsBefore = Number(window.completedMissions) || 0;
        window.completedMissions = Math.max(0, pointsBefore - 1);
        li.dataset.deducted = "true";

        const pointsDelta = window.completedMissions - pointsBefore;
        window.recordMissionPerformance?.(li, "missed", pointsDelta, performanceKey(li, deadlineTime));

        const counter = document.getElementById("missionCounter");
        if (counter) counter.textContent = window.completedMissions;
        window.localStorage.setItem("completedMissions", window.completedMissions);
        window.saveData?.();
    }

    return true;
}

function performanceKey(li, deadlineTime) {
    const repeat = li.dataset.repeat || "none";
    return repeat === "none" ? dayKey(new Date(deadlineTime))
        : getRepeatKey(new Date(deadlineTime), repeat);
}

function checkMissedDeadlines(now = Date.now()) {
    const missions = [...document.querySelectorAll("#mission-list li")];
    const today = dayKey(new Date(now));
    let changed = false;

    // Settle the saved expired occurrence before clearing any penalty flags
    // or yesterday's daily earning count. Never manufacture missed tasks for
    // intervening days when the app was closed.
    for (const li of missions) {
        const repeat = li.dataset.repeat || "none";
        const deadlineTime = li.dataset.deadline ? new Date(li.dataset.deadline).getTime() : NaN;
        const deadlineDate = Number.isFinite(deadlineTime) ? new Date(deadlineTime) : null;
        const currentKey = repeat === "weekdays"
            ? nextSelectedDay(today,selectedWeekdays(li.dataset.repeatDays))
            : getRepeatKey(new Date(now), repeat);
        // A dated recurrence belongs to the period of its actual deadline,
        // not the period in which it was created or last edited. In particular,
        // midnight must not reopen a completed task due later that morning.
        const occurrenceKey = deadlineDate
            ? getRepeatKey(deadlineDate, repeat)
            : (li.dataset.repeatKey || currentKey);
        const staleOccurrence = repeat !== "none" && occurrenceKey < currentKey;

        if (deadlineDate && deadlineTime <= now && dayKey(deadlineDate) < today) {
            processMissionDeadline(li, now, { silent: !!staleOccurrence });
        }

        if (staleOccurrence) {
            resetRecurringMission(li, currentKey);
            changed = true;
        } else if (repeat !== "none" && li.dataset.repeatKey !== occurrenceKey) {
            // Repair older saved creation-based keys without clearing state.
            li.dataset.repeatKey = occurrenceKey;
            changed = true;
        }
        if (li.dataset.repeatWaitUntil &&
            (repeat === "none" || getRepeatKey(new Date(now), repeat) >= li.dataset.repeatWaitUntil)) {
            delete li.dataset.repeatWaitUntil;
            changed = true;
        }
        if (reconcileStreak(li)) changed = true;
        renderMissionRecurrence(li,new Date(now));
    }
    if (changed) window.saveData?.();

    // Reset today's allowance only once prior occurrences are settled.
    enforceDailyReset(new Date(now));

    // Check only the refreshed/current occurrence. A newly due task can still
    // fail today, but yesterday's deadline and flags cannot carry over.
    for (const li of missions) processMissionDeadline(li, now);
}

// Run on resume as well as the existing 30-second polling cadence. Startup
// performs the first check after loading persisted missions.
function pollWhenLoaded() {
    if (missionsLoaded && document.readyState === "complete") checkMissedDeadlines();
}
const deadlineCheckInterval = window.setInterval(pollWhenLoaded, 30 * 1000);
window.addEventListener("focus", pollWhenLoaded);
window.addEventListener("pageshow", pollWhenLoaded);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) pollWhenLoaded();
});

export const missionScheduler = Object.freeze({
    getRepeatKey,
    refreshRecurringMissions,
    resetRecurringMission,
    shiftRecurringDeadline,
    checkMissedDeadlines,
    processMissionDeadline,
    deadlineCheckInterval
});