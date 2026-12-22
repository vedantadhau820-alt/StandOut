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

    "Find out what happened on today's date in history.",

    "Pick two random objects and invent something by combining them.",

    "Discover a country you have never heard of and learn about its culture.",

    "Ask someone what they wanted to become when they were a child.",

    "Find out the meaning and origin of a randomly chosen word.",

    "Discover an animal that survives in extreme environments.",

    "Listen to a song in a language you don't understand and guess its meaning.",

    "Find out how an everyday object was invented.",

    "Imagine how today's biggest news would be reported 100 years from now.",

    "Solve a riddle you have never attempted before.",

    "Discover a famous personality who was born on today's date.",

    "Choose an ordinary object and find five alternative uses for it.",

    "Explore a randomly selected city using an online map.",

    "Find out the science behind a natural phenomenon.",

    "Learn how to say something funny in another language.",

    "Discover an invention that was created by accident.",

    "Pick a historical battle and discover why one side won.",

    "Photograph the same object from three completely different perspectives.",

    "Find out how people performed an everyday activity 500 years ago.",

    "Discover a planet or moon and explore what makes it different from Earth.",

    "Ask someone about the most adventurous thing they have ever done.",

    "Find out the story behind a famous monument.",

    "Choose a random object and imagine a world where it never existed.",

    "Discover a traditional festival celebrated in another country.",

    "Learn a simple magic trick or optical illusion.",

    "Find out how a famous company got its name.",

    "Choose a historical figure and imagine asking them three questions.",

    "Discover a real place that inspired a fictional location.",

    "Find out how one of your senses works.",

    "Choose a random year and discover the biggest events of that year.",

    "Learn a traditional game played in another part of the world.",

    "Find out the origin of a popular saying or proverb.",

    "Discover a species that became extinct and find out why.",

    "Pick a random song and imagine a movie scene that would fit it.",

    "Find out how an everyday food reaches your plate.",

    "Discover a mystery from ancient history that remains unsolved.",

    "Try to recreate a familiar object using only things around you.",

    "Find out how a technology you used today actually works.",

    "Discover a record held by someone from your country.",

    "Choose a famous historical event and imagine its opposite outcome.",

    "Learn how to recognize a constellation in the night sky.",

    "Discover a psychological illusion and experience it yourself.",

    "Find out the history behind a place near your hometown.",

    "Choose a random letter and name ten countries, cities or animals starting with it.",

    "Discover how an ancient civilization solved an everyday problem.",

    "Find out what was happening in the world exactly 100 years ago today.",

    "Learn a simple mathematical trick and try it with different numbers.",

    "Discover a building that seems impossible to construct and learn how it was built.",

    "Ask someone about an invention they wish existed.",

    "Find out the real story behind a popular myth or legend.",

    "Discover a profession you never knew existed.",

    "Choose something you can see and trace its journey back to its raw materials.",

    "Find out how an animal communicates with others of its species.",

    "Discover a scientific discovery that changed the course of history.",

    "Pick a random destination and plan an imaginary one-day adventure there.",

    "Learn the meaning behind a country's flag.",

    "Discover a piece of ancient technology that was ahead of its time.",

    "Choose a famous painting and discover the story behind it.",

    "Find out what people in another country typically eat for breakfast.",

    "Discover something that was invented in the year you were born."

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
