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
    if (repeat === "daily") return key;
    if (repeat === "monthly") return key.slice(0, 7);
    if (repeat === "weekly") {
        const d = new Date(`${key}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - d.getUTCDay());
        return d.toISOString().slice(0, 10);
    }
    return "once";
}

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

function shiftRecurringDeadline(li, repeat, currentKey = getRepeatKey(new Date(), repeat)) {
    if (!li?.dataset.deadline || repeat === "none") return;
    const nextDeadline = new Date(li.dataset.deadline);
    if (Number.isNaN(nextDeadline.getTime())) return;

    const deadlineKey = getRepeatKey(nextDeadline, repeat);
    // Keep a deadline already in the current or a future occurrence.
    if (deadlineKey >= currentKey) return;

    if (repeat === "daily" || repeat === "weekly") {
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
        const currentKey = getRepeatKey(new Date(now), repeat);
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