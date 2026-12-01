/* =========================================================
   DAILY CHALLENGE
   Stand Out
========================================================= */

export const dailyChallenge = (() => {

    "use strict";


    /* =====================================================
       CONFIG
    ===================================================== */

    const STORAGE_KEY =
        "standout_daily_challenge";


    const REWARD =
        3;


    /* =====================================================
       CHALLENGE POOL
    ===================================================== */

    const CHALLENGES = [

    "Pick a random interesting topic and learn about it.",

    "Write down 5 things you're grateful for.",

    "Read 3 pages of a book.",

    "Learn about a historical event you knew nothing about.",

    "Take 5 interesting photographs.",

    "Choose a belief you have and explore an argument against it.",

    "Spend 15 minutes learning a new skill.",

    "Design a movie poster for a movie that doesn't exist.",

    "Explain a complicated concept using only simple words.",

    "Imagine your life in 2050 and describe it.",

    "Sketch anything you like for 10 minutes.",

    "Solve a logic puzzle without searching for the answer.",

    "Call or message someone you care about.",

    "Find an interesting question online and try answering it before reading other answers.",

    "Meditate for 10 minutes.",

    "Discover a country you know little about and explore its culture.",

    "Clean your room for 15 minutes.",

    "Draw something from memory and compare it with the real object.",

    "Spend 30 minutes on a hobby.",

    "Learn the science behind something you use every day.",

    "Make a 30-second cinematic video using your phone.",

    "Ask someone about the most valuable lesson they have learned in life.",

    "Take a relaxing walk.",

    "Learn about a philosopher and examine one of their ideas.",

    "Learn one useful shortcut or feature in an app you regularly use.",

    "Write down 3 things that made you happy today.",

    "Listen to a genre of music you've never explored before.",

    "Listen to a song and imagine a movie scene that would perfectly fit it.",

    "Create a simple game with your own rules.",

    "Learn 5 interesting new words.",

    "Imagine an alternate version of a famous historical event.",

    "Make something creative without using the internet for inspiration.",

    "Compliment someone sincerely.",

    "Learn how a technology you frequently use actually works.",

    "Take an ordinary object and photograph it from three creative angles.",

    "Write down your top 3 priorities for today.",

    "Choose a movie scene and analyze why it works so well.",

    "Spend 30 minutes without using any screens.",

    "Learn to introduce yourself in a new language.",

    "Create an advertisement for an ordinary household object.",

    "Solve a riddle or brain teaser you've never attempted before.",

    "Give a three-minute speech on a random topic without preparation.",

    "Find a mathematical concept and discover its real-world applications.",

    "Pick a random word and speak about it for two minutes without preparation.",

    "Write a short story with an unexpected ending in just 100 words.",

    "Learn an interesting psychological concept and find a real-life example of it.",

    "Research an invention and imagine how the world would look without it.",

    "Create something inspired by a random word.",

    "Find something you disagree with in an article and explain why.",

    "Watch a short educational video and explain what you learned from memory.",

    "Imagine an alternative ending to a movie, book, or series you've experienced.",

    "Learn one interesting fact about space, science, or nature.",

    "Explore a subject completely unrelated to your usual interests.",

    "Invent a new festival and imagine how people would celebrate it.",

    "Create a visual mind map connecting five unrelated subjects.",

    "Pick an unfinished personal project and make one meaningful improvement.",

    "Find a common myth or misconception and investigate whether it is true.",

    "Teach someone one thing you learned recently.",

    "Identify something that wastes your time and design a better system for it.",

    "Think of three original questions that could start an interesting conversation.",

    "Work for 25 minutes without checking your phone.",

    "Spend 10 minutes doing some gentle stretching.",

    "Spend 15 minutes organizing your workspace.",

    "Plan tomorrow before going to sleep.",

    "Go outside and spend 20 minutes in fresh air.",

    "Read one complete chapter of a book.",

    "Keep your phone away for one hour.",

    "Summarize something you learned today in your own words.",

    "Spend 15 minutes sitting quietly without your phone.",

    "Complete one important task before opening social media.",

    "Spend 20 minutes learning something new.",

    "Take 10 slow, deep breaths.",

    "Write down 3 interesting things you learned today.",

    "Spend 20 minutes outside without using your phone.",

    "Spend 15 minutes doing a physical activity you enjoy.",

    "Spend 20 minutes reading instead of scrolling.",

    "Organize one drawer, shelf, or cupboard.",

    "Think of 3 things you want to experience in your lifetime.",

    "Turn off unnecessary notifications for the day.",

    "Write down one thing you learned from a recent mistake.",

    "Spend 10 minutes focusing on your breathing.",

    "Read for 10 minutes before going to sleep.",

    "Spend 10 minutes organizing your digital files.",

    "Go one hour without social media.",

    "Do something kind for someone today.",

    "Eat one meal without using your phone.",

    "Record a two-minute video explaining something you are passionate about.",

    "Turn a boring everyday incident into an interesting story.",

    "Combine two unrelated ideas to create something unique.",

    "Invent a fictional character with a unique personality.",

    "Create a comic strip using only four panels.",

    "Invent a fictional civilization with its own traditions and culture.",

    "Write a mystery story using only 10 sentences.",

    "Write a conversation between your present self and your future self.",

    "Spend 15 minutes expressing your thoughts in a journal."

];


    /* =====================================================
       ELEMENTS
    ===================================================== */

    const card =
        document.getElementById(
            "dailyChallenge"
        );

    const text =
        document.getElementById(
            "dailyChallengeText"
        );

    const button =
        document.getElementById(
            "dailyChallengeComplete"
        );


    if (
        !card ||
        !text ||
        !button
    ) {

        console.warn(
            "Daily Challenge: UI elements missing."
        );

        return;

    }


    /* =====================================================
       DATE
       Uses your existing IST date helper when available.
    ===================================================== */

    function getToday() {

        if (
            typeof getTodayKey ===
            "function"
        ) {

            const todayKey = getTodayKey();

            // The legacy bridge can run before the modular bootstrap is ready.
            // Accept only a valid date key; otherwise use the same IST fallback.
            if (
                typeof todayKey === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(todayKey)
            ) {
                return todayKey;
            }

        }


        return new Intl.DateTimeFormat(
            "en-CA",
            {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }
        ).format(new Date());

    }


    /* =====================================================
       CREATE DETERMINISTIC CHALLENGE
    ===================================================== */

    function getChallengeIndex(dateString) {

        let hash = 0;


        for (
            let i = 0;
            i < dateString.length;
            i++
        ) {

            hash =
                (
                    (
                        hash << 5
                    ) -
                    hash
                ) +
                dateString.charCodeAt(i);

            hash |= 0;

        }


        return Math.abs(hash)
            % CHALLENGES.length;

    }


    /* =====================================================
       LOAD STATE
    ===================================================== */

    function loadState() {

        const today =
            getToday();


        let state = null;


        try {

            state =
                JSON.parse(
                    localStorage.getItem(
                        STORAGE_KEY
                    )
                );

        } catch {

            state = null;

        }


        /*
         * New day.
         */

        if (
            !state ||
            state.date !== today
        ) {

            state = {

                date:
                    today,

                challenge:
                    CHALLENGES[
                    getChallengeIndex(
                        today
                    )
                    ],

                completed:
                    false

            };


            saveState(
                state
            );

        }


        return state;

    }


    /* =====================================================
       SAVE STATE
    ===================================================== */

    function saveState(state) {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(state)
        );

    }


    /* =====================================================
       RENDER
    ===================================================== */

    function render() {

        const state =
            loadState();


        text.textContent =
            state.challenge;


        if (
            state.completed
        ) {

            card.classList.add(
                "completed"
            );


            button.textContent =
                "✓ Completed";


            button.disabled =
                true;


        } else {

            card.classList.remove(
                "completed"
            );


            button.textContent =
                "Complete";


            button.disabled =
                false;

        }

    }

    /* =========================================================
   RECORD DAILY CHALLENGE ACTIVITY
========================================================= */

    function recordDailyChallenge() {

        const today = getToday();

        /*
         * Load existing mission history.
         */
        let history = {};

        try {

            history = JSON.parse(
                localStorage.getItem("missionHistory") || "{}"
            );

        } catch {

            history = {};

        }


        /*
         * Create today's history bucket
         * if it doesn't exist.
         */
        if (!history[today]) {

            history[today] = {
                completed: 0,
                missed: 0,
                pointsDelta: 0,
                events: []
            };

        }


        /*
         * Unique Daily Challenge event.
         *
         * Prevents duplicate entries if
         * something accidentally calls this twice.
         */
        const eventKey =
            `daily-challenge|${today}`;


        const alreadyRecorded =
            history[today].events.some(
                event =>
                    event.key === eventKey
            );


        if (alreadyRecorded) {
            return;
        }


        /*
         * Record the activity.
         */
        history[today].events.push({

            key:
                eventKey,

            missionId:
                "daily-challenge",

            mission:
                "Daily Challenge",

            type:
                "daily-challenge",

            status:
                "completed",

            pointsDelta:
                1,

            timestamp:
                new Date().toISOString()

        });


        /*
         * Count it as a completed activity.
         */
        history[today].completed++;


        /*
         * Add the Daily Challenge
         * reward to the day's history.
         */
        history[today].pointsDelta +=
            1;


        /*
         * Save.
         */
        localStorage.setItem(
            "missionHistory",
            JSON.stringify(history)
        );


        /*
         * Keep the app's in-memory
         * history synchronized too.
         */
        // Keep the Mission History feature's runtime state synchronized.
        window.missionHistory = history;

    }

    /* =====================================================
       REWARD
    ===================================================== */

    function awardReward() {

        /*
         * Improvement Points
         */
        window.completedMissions++;
        checkMissionAchievements();

        window.completedMissions =
            Math.max(
                0,
                Number(window.completedMissions) || 0
            );



        /*
         * Save IP
         */
        localStorage.setItem(
            "completedMissions",
            window.completedMissions
        );


        /*
         * Update visible IP counter
         */
        const counter =
            document.getElementById(
                "missionCounter"
            );

        if (counter) {

            counter.textContent =
                window.completedMissions;

        }


        /*
         * Record in mission history.
         */
        recordDailyChallenge();

        /* =====================================================
   ACHIEVEMENTS
===================================================== */

        if (
            typeof checkMissionAchievements ===
            "function"
        ) {

            checkMissionAchievements();

        }


        /*
         * Refresh marketplace.
         */
        if (
            typeof renderMarketplace ===
            "function"
        ) {

            renderMarketplace(
                window.currentMarketplaceFilter ||
                "ALL"
            );

        }


        /*
         * Refresh Momentum.
         */
        if (
            window.Momentum &&
            typeof window.Momentum.registerProof === "function"
        ) {
            window.Momentum.registerProof();
        }

        /* =====================================================
   SEASON XP
===================================================== */

        if (
            window.StandOutSeason &&
            typeof window.StandOutSeason.addXP === "function"
        ) {

            window.StandOutSeason.addXP(
                25,
                "Daily Challenge"
            );

        }


        /*
         * Save application state.
         */
        if (
            typeof saveData ===
            "function"
        ) {

            saveData();

        }

    }

    /* =====================================================
       COMPLETE
    ===================================================== */

    /* =========================================================
   MINECRAFT-STYLE XP ORB COLLECTION
========================================================= */

    

function spawnDailyChallengeXP() {
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // Remove any previous animation.
    document.querySelector(".rise-above-overlay")?.remove();

    document.body.classList.add("rise-above-active");

    const overlay = document.createElement("div");
    overlay.className = "rise-above-overlay";
    overlay.setAttribute("aria-hidden", "true");

    const glow = document.createElement("div");
    glow.className = "rise-above-glow";

    const burst = document.createElement("div");
    burst.className = "rise-above-burst";

    const trails = document.createElement("div");
    trails.className = "rise-above-trails";

    const title = document.createElement("div");
    title.className = "rise-above-title";
    title.textContent = "CHALLENGE COMPLETE";

    const subtitle = document.createElement("div");
subtitle.className = "rise-above-subtitle";
subtitle.textContent = "RISE ABOVE";


const reward = document.createElement("div");
reward.className = "rise-above-reward";

const rewardIcon = document.createElement("span");
rewardIcon.className = "rise-above-reward-icon";
rewardIcon.textContent = "✧";
rewardIcon.setAttribute("aria-hidden", "true");

const rewardAmount = document.createElement("span");
rewardAmount.className = "rise-above-reward-amount";
rewardAmount.textContent = "+1";

const rewardLabel = document.createElement("span");
rewardLabel.className = "rise-above-reward-label";
rewardLabel.textContent = "IMPROVEMENT POINT";

reward.append(rewardIcon, rewardAmount, rewardLabel);


overlay.append(
    glow,
    burst,
    trails,
    title,
    subtitle,
    reward
);

    // Create rising blue-and-white particles.
    if (!reducedMotion) {
        for (let i = 0; i < 26; i++) {
            const particle = document.createElement("span");
            particle.className = "rise-above-particle";

            particle.style.setProperty(
                "--particle-x",
                `${Math.random() * 100}%`
            );

            particle.style.setProperty(
                "--particle-delay",
                `${Math.random() * 420}ms`
            );

            particle.style.setProperty(
                "--particle-duration",
                `${850 + Math.random() * 650}ms`
            );

            particle.style.setProperty(
                "--particle-size",
                `${2 + Math.random() * 4}px`
            );

            particle.style.setProperty(
                "--particle-drift",
                `${Math.random() * 100 - 50}px`
            );

            overlay.appendChild(particle);
        }
    }

    document.body.appendChild(overlay);

    const cleanupDelay = reducedMotion ? 900 : 2400;

window.setTimeout(() => {
    overlay.classList.add("is-fading");

    window.setTimeout(() => {
        overlay.remove();
        document.body.classList.remove("rise-above-active");
    }, 450);
}, cleanupDelay);

}


    function completeChallenge() {

        const state = loadState();

        /*
         * Prevent double reward.
         */
        if (state.completed) {
            return;
        }

        customConfirm(
            "Did you honestly complete today's challenge? No cheating. This is your word.",
            () => {

                awardReward();

                // Play the dedicated Daily Challenge sound.
                if (typeof window.playAppTone === "function") {
                    window.playAppTone("dailyChallenge");
                }

                spawnDailyChallengeXP();

                state.completed = true;

                saveState(state);

                render();

                // if (typeof customAlert === "function") {
                //     customAlert(
                //         "Challenge conquered. +1 Improvement Points."
                //     );
                // }

            }
        );
    }

    /* =====================================================
       EVENT
    ===================================================== */

    button.addEventListener(
        "click",
        completeChallenge
    );


    /* =====================================================
   INITIALIZE
===================================================== */

    /*
     * Expose Daily Challenge refresh to the main app.
     * This allows the challenge to be initialized whenever
     * the application itself initializes.
     */
    window.refreshDailyChallenge = render;


    /*
     * Initial render.
     *
     * If this script loads after the DOM is ready,
     * render immediately. Otherwise wait for DOMContentLoaded.
     */
    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            render,
            { once: true }
        );

    } else {

        render();

    }


    // Public module API for future feature modules. Existing UI/global hooks
    // remain available through the compatibility bridge below.
    return Object.freeze({
        getToday,
        loadState,
        saveState,
        render,
        recordDailyChallenge,
        awardReward,
        completeChallenge,
        spawnDailyChallengeXP
    });

})();

// Keep the legacy refresh hook used by existing application code.
Object.defineProperty(window, "DailyChallenge", {
    configurable: false,
    enumerable: true,
    writable: false,
    value: dailyChallenge
});
