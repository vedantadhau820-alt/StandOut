import { missionAvailable, awardMissionStreak, resetOverdueMission } from "./scheduler.js";
/**
 * Mission completion and reward orchestration.
 * Runtime state and legacy services are accessed through explicit window bridges.
 */
/* NIYATI INTEGRATION */
import { DAILY_IMPROVEMENT_LIMIT } from "./progression.js";
import { missionReward } from "../niyati/model.js";
import { getTodayKey } from "../data/daily-cycle.js";
import { increaseSkillXP } from "../skills.js";

const COMPLETED_MISSION_COUNT_KEY = "completedMissionCount";
let completedMissionCountState = 0;

try {
    const storedCount = Number.parseInt(localStorage.getItem(COMPLETED_MISSION_COUNT_KEY), 10);
    if (Number.isFinite(storedCount)) completedMissionCountState = storedCount;
} catch (error) {
    console.warn("[Mission Completion] Could not load completed mission count:", error);
}

// Keep the legacy global interface while the Mission Completion feature owns state.
Object.defineProperty(window, "completedMissionCount", {
    configurable: true,
    enumerable: false,
    get: () => completedMissionCountState,
    set: value => { completedMissionCountState = Number(value) || 0; }
});

// One-time, conservative migration of the old IP-based counter. Only repair
// today's count if complete history evidence agrees with the stored value.
// Never change the IP balance or historical achievement totals.
const TASK_CAP_MIGRATION_KEY = "standout_mission_task_cap_v2";
function repairLegacyTaskCounter() {
    try {
        if (localStorage.getItem(TASK_CAP_MIGRATION_KEY) === "1") return;
        const today = getTodayKey();
        const stored = Number(localStorage.getItem("dailyImprovementCount")) || 0;
        if (localStorage.getItem("lastImprovementDate") === today && stored > 0) {
            const history = JSON.parse(localStorage.getItem("missionHistory") || "{}");
            const rewards = [];
            const seen = new Set();
            for (const [bucket, day] of Object.entries(history || {})) {
                if (!Array.isArray(day?.events)) continue;
                for (const event of day.events) {
                    if (event?.status !== "completed" || event.type === "daily-challenge" || event.missionId === "daily-challenge") continue;
                    const stamp = event.timestamp ? new Date(event.timestamp) : null;
                    const date = stamp && Number.isFinite(stamp.getTime()) ? getTodayKey(stamp) : bucket;
                    if (date !== today) continue;
                    const delta = Number(event.pointsDelta);
                    if (delta !== 1 && delta !== 2) continue;
                    if (event.key && seen.has(event.key)) continue;
                    if (event.key) seen.add(event.key);
                    rewards.push(delta);
                }
            }
            if (rewards.includes(2) && rewards.reduce((sum, n) => sum + n, 0) === stored) {
                localStorage.setItem("dailyImprovementCount", String(rewards.length));
                window.dailyImprovementCount = rewards.length;
            }
        }
        localStorage.setItem(TASK_CAP_MIGRATION_KEY, "1");
    } catch (error) {
        console.warn("[StandOut] Could not reconcile old daily task counter:", error);
    }
}
repairLegacyTaskCounter();

function completeMission(btn) {
    const clickedMission = btn?.closest("li");
    const clickedDeadline = clickedMission?.dataset.deadline;
    const clickedOverdue = clickedMission?.dataset.completed !== "true" &&
        !!clickedDeadline && new Date(clickedDeadline).getTime() <= Date.now();
    // Mission completion must not depend on unrelated dashboard rendering.
    // Keep daily reset best-effort so a reset/UI error cannot block completion.
    try {
        window.checkMissedDeadlines?.();
    } catch (error) {
        console.warn("[StandOut] Daily reset check failed during mission completion:", error);
    }

    const li = clickedMission;
    if (!li) return;
    // A rollover may have refreshed this card during the deadline check.
    // The click belonged to the expired occurrence, not the fresh one.
    if (clickedOverdue && (li.dataset.repeat || "none") !== "none" &&
        li.dataset.deadline !== clickedDeadline) {
        window.showPopup?.("Overdue mission reset to its next occurrence.");
        return;
    }
    if (!missionAvailable(li)) return;
    if (resetOverdueMission(li)) {
        window.showPopup?.("Overdue mission reset to its next occurrence.");
        return;
    }

    const linkedSkill =
        li.dataset.skill;

    const deadline =
        li.dataset.deadline;

    const repeat =
        li.dataset.repeat || "none";


    /* =====================================================
       PREVENT DOUBLE COMPLETION
    ===================================================== */

    if (
        li.dataset.completed === "true"
    ) {
        return;
    }


    /* =====================================================
       MARK COMPLETED
    ===================================================== */

    li.dataset.completed = "true";


    /* =====================================================
       OVERDUE → NO REWARD
    ===================================================== */

    if (
        deadline &&
        new Date(deadline).getTime() <= Date.now()
    ) {

        /*
         * Mission is already overdue.
         * It gets NO Improvement Point.
         */

        const completeBtn =
            li.querySelector(".complete-btn");

        /*
         * Disable the button immediately.
         * This occurrence is finished.
         */

        if (completeBtn) {

            completeBtn.disabled = true;

            completeBtn.style.opacity = "0.45";

        }


        /*
         * Mark the occurrence visually.
         */

        li.classList.add("completed");


        /*
         * One-time missions disappear.
         */

        if (repeat === "none") {

            li.classList.add("remove");

            setTimeout(() => {

                li.remove();

                window.saveData?.();

            }, 400);

        }


        /*
         * Recurring missions stay visible.
         * The recurrence engine will reset them
         * when the next occurrence begins.
         */

        else {

            window.showPopup?.(
                "Mission was overdue. No improvement points gained."
            );

            window.saveData?.();

        }

        return;
    }


    /* =====================================================
       DAILY LIMIT
    ===================================================== */

    // if (
    //     dailyImprovementCount >=
    //     DAILY_IMPROVEMENT_LIMIT
    // ) {

    //     li.dataset.completed = "false";

    //     window.showPopup(
    //         "You're too tired today. No improvement points gained."
    //     );

    //     window.saveData();

    //     return;
    // }


    /* =====================================================
       SUCCESSFUL COMPLETION
    ===================================================== */

    awardMissionStreak(li);

    const isHardcore = li.dataset.hardcore === "true";

    // The cap counts eligible mission completions, not the IP awarded.
    // Niyati changes reward size without changing the number of task slots.
    const earnedIP = missionReward(window.dailyImprovementCount, DAILY_IMPROVEMENT_LIMIT);
    const canEarnImprovementPoint = earnedIP > 0;

    if (canEarnImprovementPoint) {
        window.completedMissionCount++;
        window.completedMissions += earnedIP;
        window.dailyImprovementCount++;
    }


// Audio and history are supporting effects; they must not prevent the
// mission state/reward transition if either integration is unavailable.
try {
    window.playAppTone?.("mission");
} catch (error) {
    console.warn("[StandOut] Mission sound could not play:", error);
}

try {
    window.recordMissionPerformance?.(li, "completed", earnedIP);
} catch (error) {
    console.warn("[StandOut] Mission history could not be recorded:", error);
}

    // Each successful linked occurrence earns exactly one XP, even after the IP cap.
    // Award before unrelated season/UI effects and never depend on an old global bridge.
    if (linkedSkill) {
        try {
            increaseSkillXP(linkedSkill, 1);
        } catch (error) {
            console.warn("[StandOut] Linked skill XP could not be saved:", error);
        }
    }

    /* =====================================================
   SEASON XP
===================================================== */

    try { window.StandOutSeason?.addXP?.(10, "Mission"); }
    catch (error) { console.warn("[StandOut] Season XP update failed:", error); }
    try { window.Momentum?.reload?.(); }
    catch (error) { console.warn("[StandOut] Momentum refresh failed:", error); }

    localStorage.setItem(
        "dailyImprovementCount",
        window.dailyImprovementCount
    );

    localStorage.setItem(
        "completedMissions",
        window.completedMissions
    );


    const missionCounter = document.getElementById("missionCounter");
    if (missionCounter) {
        missionCounter.textContent = window.completedMissions;
    }


    /* =====================================================
       ACHIEVEMENTS
    ===================================================== */

    try {
        window.checkMissionAchievements?.();
    } catch (error) {
        console.warn("[StandOut] Mission achievements could not be checked:", error);
    }


    /* =====================================================
       RECURRING vs ONE-TIME
    ===================================================== */

    if (repeat === "none") {

        /*
           Normal mission:
           remove it permanently.
        */

        li.classList.add(
            "remove"
        );

        setTimeout(() => {

            li.remove();

            window.saveData?.();

        }, 400);


    } else {

        /*
           Recurring mission:
           KEEP the mission.

           It becomes completed for
           the current occurrence.

           Tomorrow/week/month it will
           be reset by the recurrence engine.
        */

        li.classList.add(
            "completed"
        );


        const completeBtn =
            li.querySelector(
                ".complete-btn"
            );

        if (completeBtn) {

            completeBtn.disabled =
                true;

            completeBtn.style.opacity =
                "0.45";

        }


        /*
           Remove deadline warning
           because today's occurrence
           has already been completed.
        */

        const overdueMark =
            li.querySelector(
                ".overdueMark"
            );

        if (overdueMark) {
            overdueMark.replaceChildren();
        }

    }


    // A successful mission is Momentum proof regardless of whether it is
    // normal or Hardcore, including completions after the daily reward cap.
    // registerProof is idempotent per IST day; the legacy click detector can
    // safely remain as a compatibility fallback for other completion paths.
    try {
        window.Momentum?.registerProof?.("mission");
    } catch (error) {
        console.warn("[StandOut] Momentum proof could not be registered:", error);
    }

    const recurrenceMessage = repeat === "none" ? "" : " It will return for the next occurrence.";
    window.showPopup?.(
        canEarnImprovementPoint
            ? `${isHardcore ? "🔥 Hardcore mission" : "Mission"} completed! +${earnedIP} Improvement Point${earnedIP === 1 ? "" : "s"}.${recurrenceMessage}`
            : `Mission completed! No Improvement Point gained. Daily 10-task limit reached.${recurrenceMessage}`
    );


    window.saveData?.();

    if (typeof window.updateMissionProgressCounters === "function") {
        window.updateMissionProgressCounters();
    }
}



export const missionCompletion = Object.freeze({
    completeMission,
    getCompletedMissionCount: () => completedMissionCountState,
    setCompletedMissionCount: value => {
        window.completedMissionCount = value;
        return completedMissionCountState;
    }
});
