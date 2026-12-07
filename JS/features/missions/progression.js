/**
 * Shared mission progression rules.
 * Keeps the daily earning cap and achievement thresholds in one place.
 */
export const DAILY_IMPROVEMENT_LIMIT = 10;

// Zero-based ordinal: 1, 5, 10 ... 250, 260 ... 500, 520 ... indefinitely.
export function getMissionMilestone(index) {
    if (!Number.isSafeInteger(index) || index < 0) return undefined;
    if (index === 0) return 1;
    if (index <= 50) return index * 5;
    if (index <= 75) return 250 + (index - 50) * 10;
    return 500 + (index - 75) * 20;
}

export function getMissionMilestoneCount(completed) {
    const count = Math.max(0, Math.floor(Number(completed) || 0));
    if (!Number.isSafeInteger(count) || count === 0) return 0;
    if (count <= 250) return 1 + Math.floor(count / 5);
    if (count <= 500) return 51 + Math.floor((count - 250) / 10);
    return 76 + Math.floor((count - 500) / 20);
}

// Keep at least the initial 100 five-level families and a complete upcoming
// family. Extend by whole families as needed rather than a fixed mission cap.
export function getMissionCatalogueSize(completed) {
    return Math.max(500, Math.ceil((getMissionMilestoneCount(completed) + 5) / 5) * 5);
}

export const missionMilestones = Object.freeze(
    Array.from({ length: 500 }, (_, index) => getMissionMilestone(index))
);

/**
 * Every successfully completed task (normal or Hardcore) shares the same
 * daily Improvement Point allowance. Hardcore changes task risk, not the cap.
 */
export function canEarnMissionImprovementPoint({ dailyCount = 0 } = {}) {
    return Math.max(0, Number(dailyCount) || 0) < DAILY_IMPROVEMENT_LIMIT;
}

export function shouldApplyMissionFailurePenalty({ isHardcore = false, dailyCount = 0 } = {}) {
    if (isHardcore) return true;
    return Math.max(0, Number(dailyCount) || 0) < DAILY_IMPROVEMENT_LIMIT;
}


export const missionProgression = Object.freeze({
    DAILY_IMPROVEMENT_LIMIT,
    get missionMilestones() {
        const size = getMissionCatalogueSize(globalThis.window?.completedMissionCount);
        return size === missionMilestones.length ? missionMilestones :
            Object.freeze(Array.from({ length: size }, (_, index) => getMissionMilestone(index)));
    },
    canEarnMissionImprovementPoint,
    shouldApplyMissionFailurePenalty
});
