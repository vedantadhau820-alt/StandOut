/* =========================================================
   2. ACHIEVEMENTS SYSTEM
========================================================= */

import { getMissionMilestone, getMissionMilestoneCount, getMissionCatalogueSize } from "../missions/progression.js";

// The agreed 100 achievement families, in mission order.
const familyNames = Object.freeze([
    "Beginner", "First Steps", "Uncharted", "Rising Star", "Trailblazer",
    "Beyond Ordinary", "Pathfinder", "Inner Spark", "Momentum", "Awakening",
    "Warrior's Spirit", "Iron Will", "Vanguard", "Knightfall", "Unbroken",
    "Fearless", "Against All Odds", "Limit Breaker", "Relentless", "The Conqueror",
    "Veteran", "Crown of Victory", "Mastermind", "Extraordinary", "Architect of Destiny",
    "Magnum Opus", "Unrivalled", "Kingmaker", "Paragon", "Glory Incarnate",
    "Living Legend", "Sovereign", "Crownless King", "Mythborn", "Immortal",
    "Unshakable", "Golden Era", "Apex", "Legacy Forged", "Rise of a Titan",
    "Inferno", "Stormbringer", "Thunderborn", "Frostbound", "Maelstrom",
    "Obsidian Heart", "Phoenix Rising", "Leviathan", "Eye of the Storm", "Elemental Ascension",
    "Oracle", "Enigma", "Philosopher's Stone", "Arcane Order", "Phantom",
    "Dreamwalker", "Forgotten Prophecy", "Keeper of Time", "Threads of Fate", "Transcendence",
    "Celestia", "Eternal Eclipse", "Nebula", "Supernova", "Starforged",
    "Cosmic Symphony", "Children of Stardust", "Astral Odyssey", "Singularity", "Event Horizon",
    "Voidwalker", "Fourth Dimension", "Shattered Reality", "Chronos", "Paradox",
    "Anomaly Zero", "Continuum", "Nexus Prime", "Multiverse Incarnate", "Omniverse",
    "Timeless", "Everlasting", "Origin", "Genesis", "Absolute Zero",
    "Unbound", "Limitless", "Eternal Flame", "Primordial One", "Infinity Incarnate",
    "Echoes of Glory", "Last of Legends", "Deus Ex Machina", "First Light", "Omega Protocol",
    "Unwritten Destiny", "End of Time", "Beyond Eternity", "Impossible Infinity", "STANDOUT",
]);
const romanLevels = ["I", "II", "III", "IV", "V"];

// Explicitly preserve the first two generated titles from the agreed plan.
const firstGenerated = ["Dawn of Eternity", "Starweaver"];
// Distinct naming patterns. Each pair is selected by mixed-radix arithmetic;
// no randomness, network requests or per-device naming state is involved.
const patterns = [
    { left: ["Aether", "Astral", "Lunar", "Solar", "Velvet", "Silent", "Ancient", "Silver", "Forgotten", "Celestial"], right: ["Monarch", "Voyager", "Warden", "Pilgrim", "Cartographer", "Emissary", "Muse", "Nomad", "Herald", "Keeper"], join: (a,b) => `${a} ${b}` },
    { left: ["Ashes", "Echoes", "Dawn", "Wings", "Shadows", "Dreams", "Fragments", "Whispers", "Embers", "Visions"], right: ["Creation", "Tomorrow", "the Unknown", "the Cosmos", "the Horizon", "Silence", "the Stars", "the Abyss", "Aether", "Oblivion"], join: (a,b) => `${a} of ${b}` },
    { left: ["Moon", "Sun", "Dusk", "Nova", "Sky", "Light", "Fate", "Cloud", "Rune", "Dawn"], right: ["weaver", "binder", "forger", "waker", "rider", "singer", "shaper", "seeker", "smith", "ward"], join: (a,b) => `${a}${b}` },
    { left: ["Protocol", "Project", "Archive", "Signal", "Directive", "Sequence", "Operation", "Vector", "Matrix", "Codex"], right: ["Aurora", "Omega", "Zenith", "Axiom", "Orion", "Aeon", "Helix", "Solstice", "Equinox", "Meridian"], join: (a,b) => `${a} ${b}` },
    { left: ["Beyond", "Across", "Through", "Above", "Beneath", "Within", "After", "Before", "Between", "Outside"], right: ["Existence", "the Veil", "the Glass", "the Dream", "the Twilight", "the Threshold", "the Dawn", "the Night", "the Silence", "the Labyrinth"], join: (a,b) => `${a} ${b}` },
    { left: ["Lux", "Astra", "Vita", "Vox", "Nox", "Lumen", "Ignis", "Umbra", "Veritas", "Aurum"], right: ["Aeterna", "Nova", "Arcana", "Caelum", "Prima", "Ultima", "Solara", "Ventura", "Aurora", "Stella"], join: (a,b) => `${a} ${b}` },
    { left: ["Aure", "Cael", "Aeth", "Sol", "Lun", "Vesper", "Nex", "Astr", "Ely", "Vire"], right: ["ion", "ara", "ium", "eon", "aris", "oria", "ith", "eron", "elia", "yn"], join: (a,b) => `${a}${b}` },
    { left: ["Silent", "Gentle", "Golden", "Infinite", "Frozen", "Radiant", "Hidden", "Velvet", "Quiet", "Hollow"], right: ["Thunder", "Silence", "Reverie", "Miracle", "Compass", "Tide", "Horizon", "Lantern", "Crown", "Harmony"], join: (a,b) => `${a} ${b}` },
    { left: ["When", "Where", "Until", "While", "As"], right: ["Stars Align", "Time Sleeps", "Dreams Awaken", "Horizons Meet", "Light Returns", "Worlds Collide", "Silence Speaks", "Daybreak Comes", "Winds Change", "Hope Blooms"], join: (a,b) => `${a} ${b}` },
    { left: ["Atlas", "Aether", "Nyx", "Eos", "Helios", "Selene", "Gaia", "Hyperion", "Iris", "Aion"], right: ["Ascendant", "Reborn", "Unveiled", "Awakened", "Ascends", "Unbound", "Eternal", "Reimagined", "Illuminated", "Remembered"], join: (a,b) => `${a} ${b}` }
];

// Round-robin patterns for variety, reserving every handcrafted name.
const reservedNames = new Set([...familyNames, ...firstGenerated].map(s => s.toLowerCase()));
const generatedPool = [];
for (let i = 0; i < Math.max(...patterns.map(p => p.left.length * p.right.length)); i++) {
    for (const p of patterns) {
        if (i >= p.left.length * p.right.length) continue;
        const name = p.join(p.left[i % p.left.length], p.right[Math.floor(i / p.left.length)]);
        const key = name.toLowerCase();
        if (!reservedNames.has(key)) {
            reservedNames.add(key);
            generatedPool.push(name);
        }
    }
}

function getFamilyName(familyIndex) {
    if (familyIndex < familyNames.length) return familyNames[familyIndex];
    const generatedIndex = familyIndex - familyNames.length;
    if (generatedIndex < firstGenerated.length) return firstGenerated[generatedIndex];
    const offset = generatedIndex - firstGenerated.length;
    const cycle = Math.floor(offset / generatedPool.length);
    const base = generatedPool[offset % generatedPool.length];
    return cycle === 0 ? base : `${base} [Era ${cycle + 1}]`;
}

function makeAchievement(index) {
    const threshold = getMissionMilestone(index);
    const title = `${getFamilyName(Math.floor(index / 5))} - ${romanLevels[index % 5]}`;
    return { id: `mission${threshold}`, title, desc: threshold === 1 ? "Complete your very first mission" : `Complete ${threshold} missions`, unlocked: false };
}

function validMissionThreshold(id) {
    if (typeof id !== "string" || !/^mission[1-9]\d*$/.test(id)) return 0;
    const n = Number(id.slice(7));
    return getMissionMilestone(getMissionMilestoneCount(n) - 1) === n ? n : 0;
}
function readAchievements(key = "achievements") {
    try {
        const stored = JSON.parse(localStorage.getItem(key));
        return Array.isArray(stored) ? stored.filter(a => a && typeof a === "object" && !Array.isArray(a)) : [];
    } catch (error) {
        console.warn("Failed to load saved achievements:", error);
        return [];
    }
}

const achievements = [];
let achievementsData = [];

function ensureDefinitions(completed) {
    const size = getMissionCatalogueSize(completed);
    while (achievements.length < size) achievements.push(makeAchievement(achievements.length));
}

// Old IDs remain identical. Only labels change. Recovered historical unlocks
// have unknown dates unless an exact saved unlock record exists.
function reconcileAchievements(saved, completed) {
    const previous = new Map();
    let highestSaved = 0;
    for (const entry of Array.isArray(saved) ? saved : []) {
        const threshold = validMissionThreshold(entry?.id);
        if (!threshold) continue;
        const old = previous.get(entry.id);
        if (!old || (entry.unlocked === true && (!old.unlocked || (!old.unlockedAt && entry.unlockedAt)))) previous.set(entry.id, entry);
        if (entry.unlocked === true) highestSaved = Math.max(highestSaved, threshold);
    }
    ensureDefinitions(Math.max(completed, highestSaved));
    return achievements.map(current => {
        const old = previous.get(current.id);
        const unlocked = old?.unlocked === true || validMissionThreshold(current.id) <= completed;
        return { ...current, unlocked, unlockedAt: old?.unlocked === true ? (old.unlockedAt || null) : null };
    });
}

function syncAchievements() {
    // A previous experimental achievement patch archived original mission IDs.
    // Include those records if present; ignore its non-mission achievements.
    const saved = [...readAchievements("standoutLegacyAchievementsV1"), ...readAchievements()];
    const completed = Math.max(0, Number(localStorage.getItem("completedMissionCount")) || 0);
    achievementsData = reconcileAchievements(saved, completed);
    localStorage.setItem("achievements", JSON.stringify(achievementsData));
    return achievementsData;
}

function extendAchievements(completed) {
    ensureDefinitions(completed);
    if (achievementsData.length >= achievements.length) return false;
    for (let i = achievementsData.length; i < achievements.length; i++) {
        achievementsData.push({ ...achievements[i], unlockedAt: null });
    }
    localStorage.setItem("achievements", JSON.stringify(achievementsData));
    return true;
}

// Initial migration is deliberately silent: no popups, new rewards or dates.
syncAchievements();

export const quotes = [
    "Discipline is the bridge between goals and achievement.",
    "Consistency creates progress, progress creates success.",
    "Small steps every day lead to big results.",
    "Effort today becomes strength tomorrow.",
    "Stay focused, stay strong, keep moving forward.",
    "Success is the sum of small efforts repeated daily.",
    "Your only limit is your mind.",
    "Great things never come from comfort zones.",
    "Dream it. Believe it. Achieve it.",
    "Push yourself, because no one else is going to do it for you.",
    "The harder you work for something, the greater you’ll feel when you achieve it.",
    "Don’t stop when you’re tired. Stop when you’re done.",
    "Focus on progress, not perfection.",
    "Your future is created by what you do today, not tomorrow.",
    "Small progress is still progress.",
    "Motivation gets you started, habit keeps you going.",
    "Do something today that your future self will thank you for.",
    "Success doesn’t come from what you do occasionally, it comes from what you do consistently.",
    "Believe in yourself and all that you are.",
    "Take the risk or lose the chance."
];

/* Render achievements in account page */
let achievementsExpanded = false;

function renderAchievements() {
    const container = document.getElementById("achievementsViewer");

    if (!container) return;

    container.replaceChildren();

    let displayList;

    /*
     * ============================
     * EXPANDED VIEW
     * ============================
     */
    if (achievementsExpanded) {

        displayList = achievementsData;

    }

    /*
     * ============================
     * COLLAPSED VIEW
     * ============================
     *
     * Show:
     * - 5 previous achievements
     * - 5 upcoming achievements
     *
     * The first locked achievement is
     * considered the next achievement.
     */
    else {

        const nextIndex = achievementsData.findIndex(
            achievement => !achievement.unlocked
        );

        /*
         * If all achievements are unlocked,
         * show the final 5.
         */
        if (nextIndex === -1) {

            displayList = achievementsData.slice(-5);

        }

        /*
         * Otherwise show:
         *
         * [previous 5] [next 5]
         */
        else {

            const previousStart =
                Math.max(0, nextIndex - 5);

            const previousAchievements =
                achievementsData.slice(
                    previousStart,
                    nextIndex
                );

            const upcomingAchievements =
                achievementsData.slice(
                    nextIndex,
                    nextIndex + 5
                );

            displayList = [
                ...previousAchievements,
                ...upcomingAchievements
            ];
        }
    }

    /*
     * ============================
     * RENDER ACHIEVEMENTS
     * ============================
     */

    displayList.forEach(achievement => {

        const tile = document.createElement("div");

        tile.className =
            "achievement-tile" +
            (achievement.unlocked ? "" : " locked");

        const iconContainer = document.createElement("div");
        iconContainer.className = "achievement-icon";

        const icon = document.createElement("i");
        icon.className = achievement.unlocked
            ? "fas fa-trophy"
            : "fas fa-lock";
        iconContainer.appendChild(icon);

        const title = document.createElement("div");
        title.className = "achievement-title";
        title.textContent = String(achievement.title ?? "");

        const description = document.createElement("div");
        description.className = "achievement-desc";
        description.textContent = String(achievement.desc ?? "");

        tile.append(iconContainer, title, description);

        if (achievement.unlocked && achievement.unlockedAt) {
            const date = document.createElement("div");
            date.className = "achievement-date";
            date.textContent = `Achieved on: ${String(achievement.unlockedAt)}`;
            tile.appendChild(date);
        }

        container.appendChild(tile);
    });

    /*
     * ============================
     * EXPAND / COLLAPSE BUTTON
     * ============================
     */

    if (achievementsData.length > 10) {

        const toggle =
            document.createElement("button");

        toggle.type = "button";

        toggle.className =
            "achievements-toggle";

        const toggleLabel = document.createElement("span");
        toggleLabel.textContent = achievementsExpanded ? "Show Recent" : "View All";

        const toggleIcon = document.createElement("i");
        toggleIcon.className = achievementsExpanded
            ? "fas fa-chevron-up"
            : "fas fa-chevron-down";
        toggleIcon.setAttribute("aria-hidden", "true");

        toggle.append(toggleLabel, document.createTextNode(" "), toggleIcon);

        toggle.addEventListener("click", () => {

            achievementsExpanded =
                !achievementsExpanded;

            renderAchievements();
        });

        container.appendChild(toggle);
    }
}

/* Unlock an achievement */
function unlockAchievement(id) {
    const ach = achievementsData.find(a => a.id === id);

    if (ach && !ach.unlocked) {
        ach.unlocked = true;

        /* =====================================================
   SEASON XP
===================================================== */

        if (
            window.StandOutSeason &&
            typeof window.StandOutSeason.addXP === "function"
        ) {

            window.StandOutSeason.addXP(
                25,
                "Achievement"
            );

        }
        ach.unlockedAt = new Date().toDateString(); // 🔥 ADD THIS

        localStorage.setItem("achievements", JSON.stringify(achievementsData));

        pushNotification("🏆 New Achievement", `You unlocked: "${ach.title}"`);
        showAchievementPopup(ach.title, ach.desc);
        renderAchievements();

        if (typeof window.updateMissionProgressCounters === "function") {
            window.updateMissionProgressCounters();
        }
    }
}

function showAchievementPopup(title, desc) {
    window.isAchievementPlaying = true;

    const popup = document.createElement("div");
    popup.className = "achievement-popup";

    const heading = document.createElement("h3");
    heading.textContent = String(title ?? "");
    const description = document.createElement("p");
    description.textContent = String(desc ?? "");
    popup.append(heading, description);
    document.body.appendChild(popup);

    // const audio = new Audio("Music/Achievements.mp3");
    // audio.volume = 0.5;
    // audio.play().catch(() => { });

    // audio.onended = () => { window.isAchievementPlaying = false; };
    const audio = playAppTone("achievement");

    if (audio) {
        window.isAchievementPlaying = true;

        audio.onended = () => {
            window.isAchievementPlaying = false;
        };
    } else {
        window.isAchievementPlaying = false;
    }

    popup.style.opacity = 0;
    popup.style.transform = "translateY(-50px)";
    setTimeout(() => {
        popup.style.transition = "all 0.5s ease";
        popup.style.opacity = 1;
        popup.style.transform = "translateY(0)";
    }, 10);

    setTimeout(() => {
        popup.style.opacity = 0;
        popup.style.transform = "translateY(-50px)";
        setTimeout(() => popup.remove(), 500);
    }, 1500);
}

/* =========================================================
   MISSION MILESTONES AND PROGRESS INDICATORS
========================================================= */

function checkMissionAchievements(milestones = [], completedCount = 0) {
    const completed = Math.max(0, Number(completedCount) || 0);
    const extended = extendAchievements(completed);
    const index = getMissionMilestoneCount(completed) - 1;
    if (getMissionMilestone(index) === completed) unlockAchievement(`mission${completed}`);
    if (extended) renderAchievements();
}

function updateMissionProgressCounters({
    dailyCap = 10,
    dailyCount = window.dailyImprovementCount,
    completedCount = window.completedMissionCount,
    milestones = []
} = {}) {
    const cap = Number(dailyCap) || 11;
    const currentDailyCount = Math.min(cap, Math.max(
        0,
        Number(localStorage.getItem("dailyImprovementCount")) || Number(dailyCount) || 0
    ));
    const remaining = Math.max(0, cap - currentDailyCount);

    const capCount = document.getElementById("dailyCapCount");
    const capRemaining = document.getElementById("dailyCapRemaining");
    const capBar = document.getElementById("dailyCapBar");
    const capTrack = capBar?.parentElement;

    if (capCount) capCount.textContent = `${currentDailyCount} / ${cap}`;
    if (capRemaining) {
        capRemaining.textContent = remaining === 0
            ? "Normal-task IP cap reached — Hardcore rewards remain unlimited"
            : `${remaining} normal task${remaining === 1 ? "" : "s"} left to earn IP`;
    }
    if (capBar) capBar.style.width = `${Math.min(100, (currentDailyCount / cap) * 100)}%`;
    if (capTrack) {
        capTrack.setAttribute("aria-valuemax", String(cap));
        capTrack.setAttribute("aria-valuenow", String(currentDailyCount));
    }

    const completed = Math.max(0, Number(completedCount) || 0);
    extendAchievements(completed);
    const nextIndex = getMissionMilestoneCount(completed);
    const nextThreshold = getMissionMilestone(nextIndex);
    const nextCount = document.getElementById("nextAchievementRemaining");
    const nextDetail = document.getElementById("nextAchievementDetail");
    const nextBar = document.getElementById("nextAchievementBar");
    const nextTrack = nextBar?.parentElement;

    if (nextThreshold === undefined) {
        if (nextCount) nextCount.textContent = "Complete";
        if (nextDetail) nextDetail.textContent = "All mission milestones have been reached.";
        if (nextBar) nextBar.style.width = "100%";
        if (nextTrack) {
            nextTrack.setAttribute("aria-valuemax", "1");
            nextTrack.setAttribute("aria-valuenow", "1");
        }
        return;
    }

    const previousThreshold = nextIndex > 0 ? getMissionMilestone(nextIndex - 1) : 0;
    const needed = nextThreshold - completed;
    const progress = nextThreshold > previousThreshold
        ? Math.max(0, Math.min(100,
            ((completed - previousThreshold) / (nextThreshold - previousThreshold)) * 100))
        : 0;

    const matchingAchievement = Array.isArray(achievementsData)
        ? achievementsData.find(achievement => achievement.id === `mission${nextThreshold}`)
        : null;
    const achievementTitle = matchingAchievement?.title || `Mission ${nextThreshold}`;

    if (nextCount) nextCount.textContent = `${needed} task${needed === 1 ? "" : "s"}`;
    if (nextDetail) nextDetail.textContent = `${achievementTitle} · ${completed} / ${nextThreshold} missions`;
    if (nextBar) nextBar.style.width = `${progress}%`;
    if (nextTrack) {
        nextTrack.setAttribute("aria-valuemax", String(nextThreshold));
        nextTrack.setAttribute("aria-valuenow", String(completed));
    }
}

/* =========================================================
   MOTIVATION POPUP
========================================================= */



function showMotivationPopup(achievementText) {
    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
    document.getElementById("motivationQuote").innerText = randomQuote;
    document.getElementById("achievement").innerText = achievementText;

    const popup = document.getElementById("motivationPopup");
    popup.style.display = "flex";

    if (!window.isAchievementPlaying) {
        const sound = document.getElementById("popupSound");
        sound.currentTime = 0;
        sound.volume = 1.0;
        sound.play().catch(() => {});
    }
}

function closeMotivationPopup() {
    const popup = document.getElementById("motivationPopup");
    if (!popup) return;
    const content = popup.querySelector(".popup-content");
    if (!content) {
        popup.style.display = "none";
        return;
    }
    content.style.animation = "fadeOut 0.3s ease forwards";
    setTimeout(() => {
        popup.style.display = "none";
        content.style.animation = "popIn 0.4s ease forwards";
    }, 300);
}

/* =========================================================
   MODULE API AND LEGACY COMPATIBILITY
========================================================= */

export const achievementsFeature = Object.freeze({
    get definitions() { return achievements; },
    get data() { return achievementsData; },
    set data(value) { achievementsData = reconcileAchievements(value, Math.max(0, Number(window.completedMissionCount) || 0)); },
    sync: syncAchievements,
    render: renderAchievements,
    unlock: unlockAchievement,
    showPopup: showAchievementPopup,
    checkMissionAchievements,
    updateMissionProgressCounters,
    showMotivationPopup,
    closeMotivationPopup
});

// Existing classic scripts and inline handlers still resolve these names.
Object.defineProperties(window, {
    achievements: {
        configurable: true,
        enumerable: true,
        get: () => achievements
    },
    achievementsData: {
        configurable: true,
        enumerable: true,
        get: () => achievementsData,
        set: value => { achievementsData = reconcileAchievements(value, Math.max(0, Number(window.completedMissionCount) || 0)); }
    }
});

window.syncAchievements = syncAchievements;
window.renderAchievements = renderAchievements;
window.unlockAchievement = unlockAchievement;
window.showAchievementPopup = showAchievementPopup;