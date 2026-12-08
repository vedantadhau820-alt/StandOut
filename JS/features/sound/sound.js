/* =========================================================
   SOUND & TONES
   Stand Out
========================================================= */

const SOUND_SETTINGS_KEY = "standout_sound_settings";

const DEFAULT_SOUND_SETTINGS = {
    achievement: "default",
    mission: "default",
    mint: "default",
    dailyChallenge: "default",
    musicCard: "default",
    notification: "default",
    kitsune: "default",
    exhibition: "default",
    mjolnir: "default"
};


/* =========================================================
   DEFAULT SOUND FILES
========================================================= */

const SOUND_FILES = {
    achievement: "Music/Achievements.mp3",
    mission: "Music/Complete.mp3",
    mint: "Music/CardMint.mp3",
    dailyChallenge: "Music/DailyChallenge.mp3",
    musicCard: "Music/MusicCard.mp3",
    exhibition: "Music/victiory.mp3",
    mjolnir: "Music/worthy.mp3"
};


/* =========================================================
   INDEXEDDB
   Custom tones are stored here.
========================================================= */

const SOUND_DB_NAME = "standout-sounds";
const SOUND_DB_VERSION = 1;
const SOUND_STORE = "custom-tones";

let soundDB = null;


/* =========================================================
   OPEN SOUND DATABASE
========================================================= */

function openSoundDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(
            SOUND_DB_NAME,
            SOUND_DB_VERSION
        );

        request.onupgradeneeded = event => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(SOUND_STORE)) {
                db.createObjectStore(SOUND_STORE);
            }
        };

        request.onsuccess = event => {
            soundDB = event.target.result;
            resolve(soundDB);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}


/* =========================================================
   SAVE CUSTOM TONE
========================================================= */

function saveCustomTone(type, file) {
    return new Promise(async (resolve, reject) => {
        try {
            const db = soundDB || await openSoundDB();

            const transaction = db.transaction(
                SOUND_STORE,
                "readwrite"
            );

            const store = transaction.objectStore(SOUND_STORE);

            store.put({
                blob: file,
                name: file.name,
                type: file.type
            }, type);

            transaction.oncomplete = () => {
                resolve();
            };

            transaction.onerror = () => {
                reject(transaction.error);
            };
        } catch (error) {
            reject(error);
        }
    });
}


/* =========================================================
   GET CUSTOM TONE
========================================================= */

function getCustomTone(type) {
    return new Promise(async (resolve, reject) => {
        try {
            const db = soundDB || await openSoundDB();

            const transaction = db.transaction(
                SOUND_STORE,
                "readonly"
            );

            const store = transaction.objectStore(SOUND_STORE);
            const request = store.get(type);

            request.onsuccess = () => {
                resolve(request.result || null);
            };

            request.onerror = () => {
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
}


/* =========================================================
   LOAD SOUND SETTINGS
========================================================= */

function loadSoundSettings() {
    try {
        const saved = localStorage.getItem(SOUND_SETTINGS_KEY);

        if (!saved) {
            return { ...DEFAULT_SOUND_SETTINGS };
        }

        return {
            ...DEFAULT_SOUND_SETTINGS,
            ...JSON.parse(saved)
        };
    } catch (error) {
        console.error("Failed to load sound settings:", error);
        return { ...DEFAULT_SOUND_SETTINGS };
    }
}


/* =========================================================
   CURRENT SOUND SETTINGS
========================================================= */

let soundSettings = loadSoundSettings();


/* =========================================================
   SAVE SOUND SETTINGS
========================================================= */

function saveSoundSettings() {
    try {
        localStorage.setItem(
            SOUND_SETTINGS_KEY,
            JSON.stringify(soundSettings)
        );
    } catch (error) {
        console.error("Failed to save sound settings:", error);
    }
}


// Extra feature channels preserve existing notification and Kitsune master switches.
const featureSoundTypes = new Set(["notification", "kitsune", "exhibition", "mjolnir"]);
const featurePlayers = new Map();
export function featureSoundMode(type) {
    const value = soundSettings[type];
    return ["default", "custom", "none"].includes(value) ? value : "default";
}
function disposeAudio(audio) {
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    try { audio.pause(); audio.removeAttribute("src"); audio.load(); } catch {}
    if (audio._objectUrl) {
        URL.revokeObjectURL(audio._objectUrl);
        audio._objectUrl = null;
    }
}
export function stopFeatureTone(type) {
    const player = featurePlayers.get(type);
    if (!player) return;
    featurePlayers.delete(type);
    clearTimeout(player.timer);
    disposeAudio(player.audio);
}
// Custom sounds and Exhibition music use an independent cancellable channel.
// Built-in notification/Kitsune synthesis remains in their original modules.
export async function playFeatureTone(type, options = {}) {
    if (!featureSoundTypes.has(type)) return null;
    stopFeatureTone(type);
    const mode = featureSoundMode(type);
    if (mode === "none" || (mode === "default" && !SOUND_FILES[type])) return null;
    const player = { audio: null, timer: null };
    featurePlayers.set(type, player);
    const valid = () => featurePlayers.get(type) === player;
    const fail = (error) => {
        if (!valid()) return;
        stopFeatureTone(type);
        options.onError?.(error);
    };
    try {
        if (mode === "custom") {
            const custom = await getCustomTone(type);
            if (!valid()) return null;
            if (!custom?.blob) { fail(); return null; }
            const url = URL.createObjectURL(custom.blob);
            try { player.audio = new Audio(url); player.audio._objectUrl = url; }
            catch (error) { URL.revokeObjectURL(url); throw error; }
        } else {
            player.audio = new Audio(SOUND_FILES[type]);
        }
        const a = player.audio;
        a.volume = Math.max(0, Math.min(1, Number(options.volume ?? .7) || 0));
        a.loop = type === "exhibition" && options.loop === true;
        a.preload = "auto";
        a.onerror = fail;
        a.onended = () => { if (valid()) stopFeatureTone(type); };
        // Bound short effects, including pending playback, but never truncate looping music.
        if (!a.loop && type !== "mjolnir") player.timer = setTimeout(() => { if (valid()) stopFeatureTone(type); }, type === "notification" ? 3000 : 5000);
        await a.play();
        return valid() ? a : null;
    } catch (error) {
        if (valid()) { console.warn("Feature sound unavailable:", type, error); fail(error); }
        return null;
    }
}
window.addEventListener("pagehide", () => {
    for (const type of featureSoundTypes) stopFeatureTone(type);
    stopPreview();
});

// The two default chimes are synthesized by the existing feature modules.
// Create equivalent small WAV previews locally, without a new asset or library.
function defaultChimePreview(type) {
    const rate = 22050, notes = type === "notification" ? [660] : [523, 784];
    const n = Math.ceil(rate * (.20 + .09 * (notes.length - 1)));
    const buffer = new ArrayBuffer(44 + n * 2), view = new DataView(buffer);
    const str = (offset, text) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
    str(0, "RIFF"); view.setUint32(4, 36 + n * 2, true); str(8, "WAVE");
    str(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); str(36, "data"); view.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
        let sample = 0;
        notes.forEach((f, j) => {
            const t = i / rate - j * .09;
            if (t >= 0 && t < .20) sample += .07 * Math.min(1, t / .012) * Math.exp(-t * 23) * Math.sin(2 * Math.PI * f * t);
        });
        view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }
    const url = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
    const a = new Audio(url); a._objectUrl = url; return a;
}

/* =========================================================
   ACTIVE EVENT SOUND
========================================================= */

let activeTone = null;
let toneTimeout = null;
let toneRequestId = 0;


/* =========================================================
   GLOBAL AUDIO CONTROLLER
   Only one application audio source may play at a time.
========================================================= */

function stopAllAppAudio() {
    // Stop event tone
    if (typeof stopActiveTone === "function") {
        stopActiveTone();
    }

    // Stop Account preview
    if (typeof stopPreview === "function") {
        stopPreview();
    }

    // Stop timer music
    if (typeof stopAllMusic === "function") {
        stopAllMusic();
    }

    // Stop achievement / goal videos
    document
        .querySelectorAll(
            ".goal-achievement-video video, #mintReveal video"
        )
        .forEach(video => {
            try {
                video.pause();
                video.currentTime = 0;
            } catch (error) {
                console.warn(
                    "Could not stop application video:",
                    error
                );
            }
        });
}


/* =========================================================
   STOP ACTIVE TONE
========================================================= */

function stopActiveTone() {
    if (toneTimeout) {
        clearTimeout(toneTimeout);
        toneTimeout = null;
    }

    if (!activeTone) {
        return;
    }

    activeTone.pause();
    activeTone.currentTime = 0;

    if (activeTone._objectUrl) {
        URL.revokeObjectURL(activeTone._objectUrl);
    }

    activeTone = null;
}

/* =========================================================
   PLAY APP TONE
   Used by actual app events.
========================================================= */

async function playAppTone(type) {
    const setting = soundSettings[type];

    // No valid setting
    if (!setting) {
        return null;
    }

    // Sound disabled
    if (setting === "none") {
        return null;
    }

    // Invalidate older requests that are still loading
    const requestId = ++toneRequestId;

    // Stop everything currently playing
    stopAllAppAudio();

    let audio = null;

    /* =====================================================
       CUSTOM TONE
    ===================================================== */

    if (setting === "custom") {
        try {
            const custom = await getCustomTone(type);

            if (requestId !== toneRequestId) {
                return null;
            }

            if (!custom || !custom.blob) {
                console.warn("Custom tone not found:", type);
                return null;
            }

            const url = URL.createObjectURL(custom.blob);
            audio = new Audio(url);
            audio._objectUrl = url;
        } catch (error) {
            console.error("Failed to load custom tone:", error);
            return null;
        }
    }

    /* =====================================================
       DEFAULT TONE
    ===================================================== */

    else {
        const src = SOUND_FILES[type];

        if (!src) {
            return null;
        }

        audio = new Audio(src);
    }

    // Check whether another tone was requested while loading
    if (requestId !== toneRequestId) {
        if (audio?._objectUrl) {
            URL.revokeObjectURL(audio._objectUrl);
        }

        return null;
    }

    audio.volume = 0.7;
    activeTone = audio;

    audio.onended = () => {
        if (activeTone === audio) {
            if (audio._objectUrl) {
                URL.revokeObjectURL(audio._objectUrl);
            }

            activeTone = null;
        }
    };

    try {
        await audio.play();

        if (requestId !== toneRequestId) {
            if (activeTone === audio) {
                stopActiveTone();
            }

            return null;
        }

        // Maximum tone duration: 5 seconds
        toneTimeout = setTimeout(() => {
            if (activeTone === audio) {
                stopActiveTone();
            }
        }, 15000);

        return audio;
    } catch (error) {
        console.warn("Unable to play tone:", error);

        if (activeTone === audio) {
            activeTone = null;
        }

        if (audio._objectUrl) {
            URL.revokeObjectURL(audio._objectUrl);
        }

        return null;
    }
}


/* =========================================================
   UPDATE SOUND SETTING
========================================================= */

function updateSoundSetting(type, value) {
    if (
        !Object.prototype.hasOwnProperty.call(
            DEFAULT_SOUND_SETTINGS,
            type
        )
    ) {
        return;
    }

    if (!["default", "none", "custom"].includes(value)) return;
    if (featureSoundTypes.has(type)) stopFeatureTone(type);
    soundSettings[type] = value;

    saveSoundSettings();
    updateToneControls(type);
}


/* =========================================================
   PREVIEW SYSTEM
   Account page only.
========================================================= */

let previewAudio = null;
let previewType = null;
let previewRequestId = 0;
let previewPendingType = null;


/* =========================================================
   STOP PREVIEW
========================================================= */

function stopPreview() {
    previewRequestId++;
    previewPendingType = null;
    if (!previewAudio) {
        return;
    }

    disposeAudio(previewAudio);

    if (previewType) {
        const prefix = {
            achievement: "achievement",
            mission: "mission",
            mint: "mint",
            dailyChallenge: "dailyChallenge",
            musicCard: "musicCard"
        }[previewType] || previewType;

        const button = document.getElementById(
            `${prefix}PreviewBtn`
        );

        if (button) {
            button.textContent = "▶";
        }
    }

    previewAudio = null;
    previewType = null;
}


/* =========================================================
   PREVIEW TONE
   Play / Stop toggle.
========================================================= */

async function previewTone(type) {
    // Click the same button while playing to stop
    if ((previewAudio && previewType === type) || previewPendingType === type) {
        stopPreview();
        return;
    }

    // Stop all other application audio
    stopAllAppAudio();
    stopPreview();

    const setting = soundSettings[type];

    if (!setting || setting === "none") {
        return;
    }

    const requestId = ++previewRequestId;
    previewPendingType = type;
    let audio = null;

    if (setting === "custom") {
        try {
            const custom = await getCustomTone(type);

            if (requestId !== previewRequestId) return;
            if (!custom || !custom.blob) {
                previewPendingType = null;
                console.warn("Custom tone not found:", type);
                return;
            }

            const url = URL.createObjectURL(custom.blob);
            audio = new Audio(url);
            audio._objectUrl = url;
        } catch (error) {
            if (requestId === previewRequestId) previewPendingType = null;
            console.error("Failed to load preview:", error);
            return;
        }
    } else if (type === "notification" || type === "kitsune") {
        audio = defaultChimePreview(type);
    } else {
        const src = SOUND_FILES[type];

        if (!src) {
            previewPendingType = null;
            return;
        }

        audio = new Audio(src);
    }

    if (requestId !== previewRequestId) { disposeAudio(audio); return; }
    previewPendingType = null;
    previewAudio = audio;
    previewType = type;
    audio.volume = 0.7;

    const prefix = {
        achievement: "achievement",
        mission: "mission",
        mint: "mint",
        dailyChallenge: "dailyChallenge",
        musicCard: "musicCard"
    }[type] || type;

    const button = document.getElementById(
        `${prefix}PreviewBtn`
    );

    if (button) {
        button.textContent = "■";
    }

    audio.onerror = () => {
        if (previewAudio === audio) {
            stopPreview();
            if (featureSoundTypes.has(type)) {
                const status = document.getElementById(`${type}ToneName`);
                if (status) status.textContent = "Audio unavailable";
            }
        }
    };
    audio.onended = () => {
        if (previewAudio === audio) {
            stopPreview();
        }
    };

    try {
        await audio.play();
    } catch (error) {
        console.warn("Unable to preview tone:", error);

        if (previewAudio === audio) {
            stopPreview();
            if (featureSoundTypes.has(type)) {
                const status = document.getElementById(`${type}ToneName`);
                if (status) status.textContent = "Preview unavailable";
            }
        }
    }
}

/* =========================================================
   UPDATE ACCOUNT UI
========================================================= */

async function updateToneControls(type) {
    const prefix = {
        achievement: "achievement",
        mission: "mission",
        mint: "mint",
        dailyChallenge: "dailyChallenge",
        musicCard: "musicCard"
    }[type] || type;

    const select = document.getElementById(`${prefix}Tone`);
    const choose = document.getElementById(`${prefix}ChooseBtn`);
    const preview = document.getElementById(`${prefix}PreviewBtn`);
    const fileName = document.getElementById(`${prefix}ToneName`);

    if (!select) {
        return;
    }

    select.value = soundSettings[type];

    /* CUSTOM */

    if (soundSettings[type] === "custom") {
        let custom = null;

        try {
            custom = await getCustomTone(type);
        } catch (error) {
            console.error("Failed to read custom tone:", error);
        }

        if (soundSettings[type] !== "custom") return;
        if (choose) {
            choose.textContent = custom?.name ? "Change" : "Choose";
            choose.title = custom?.name || "";
        }

        if (preview) {
            preview.disabled = !custom;
        }

        if (fileName) {
            fileName.textContent = custom?.name
                ? custom.name
                : "No custom tone selected";
        }

        return;
    }

    /* DEFAULT */

    if (soundSettings[type] === "default") {
        if (choose) {
            choose.textContent = "Choose";
            choose.title = "";
        }

        if (preview) {
            preview.disabled = false;
        }

        if (fileName) {
            fileName.textContent = "Using default tone";
        }

        return;
    }

    /* NONE */

    if (soundSettings[type] === "none") {
        if (choose) {
            choose.textContent = "Choose";
            choose.title = "";
        }

        if (preview) {
            preview.disabled = featureSoundTypes.has(type);
        }

        if (fileName) {
            fileName.textContent = "Sound disabled";
        }
    }
}

/* =========================================================
   INITIALIZE ACCOUNT SOUND SETTINGS
========================================================= */

const extraToneRows = [
    ["notification", "Notifications", "In-app alerts · enable in notification preferences"],
    ["kitsune", "Kitsune", "Reactions · enable sound in Spirit settings"],
    ["exhibition", "Exhibition Mode", "Looping Trophy Room music"],
    ["mjolnir", "Mjolnir", "Music on a successful lift"]
];
function addFeatureSoundRows() {
    const host = document.getElementById("achievementTone")?.closest(".sound-settings") || document.querySelector(".sound-settings");
    if (!host) return;
    for (const [type, label, description] of extraToneRows) {
        if (document.getElementById(`${type}Tone`)) continue;
        const row = document.createElement("div");
        row.className = "sound-setting-row";
        // Match the original rows; these names are constants, never user input.
        row.innerHTML = `<div class="sound-setting-info"><strong>${label}</strong><span>${description}</span><span id="${type}ToneName" aria-live="polite" style="overflow-wrap:anywhere"></span></div><div class="sound-setting-control"><select id="${type}Tone" aria-label="${label} sound"><option value="default">Default</option><option value="none">None</option><option value="custom">Custom</option></select><input type="file" id="${type}ToneFile" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus,.webm" hidden><button type="button" class="tone-upload-btn" id="${type}ChooseBtn" aria-label="Choose ${label} audio">Choose</button><button type="button" class="tone-preview-btn" id="${type}PreviewBtn" aria-label="Preview ${label} sound" disabled>▶</button></div>`;
        host.append(row);
    }
}

async function initializeSoundSettings() {
    addFeatureSoundRows();
    // Open database
    try {
        await openSoundDB();
    } catch (error) {
        console.error("Sound database failed:", error);
    }

    const configs = [
        {
            type: "achievement",
            select: "achievementTone",
            file: "achievementToneFile",
            choose: "achievementChooseBtn",
            preview: "achievementPreviewBtn"
        },
        {
            type: "mission",
            select: "missionTone",
            file: "missionToneFile",
            choose: "missionChooseBtn",
            preview: "missionPreviewBtn"
        },
        {
            type: "mint",
            select: "mintTone",
            file: "mintToneFile",
            choose: "mintChooseBtn",
            preview: "mintPreviewBtn"
        },
        {
            type: "dailyChallenge",
            select: "dailyChallengeTone",
            file: "dailyChallengeToneFile",
            choose: "dailyChallengeChooseBtn",
            preview: "dailyChallengePreviewBtn"
        },
        {
            type: "musicCard",
            select: "musicCardTone",
            file: "musicCardToneFile",
            choose: "musicCardChooseBtn",
            preview: "musicCardPreviewBtn"
        },
        ...extraToneRows.map(([type]) => ({type, select: `${type}Tone`, file: `${type}ToneFile`, choose: `${type}ChooseBtn`, preview: `${type}PreviewBtn`}))
    ];

    configs.forEach(config => {
        const select = document.getElementById(config.select);
        const fileInput = document.getElementById(config.file);
        const choose = document.getElementById(config.choose);
        const preview = document.getElementById(config.preview);

        // Skip sound types that don't have Account UI controls
        if (!select) {
            return;
        }

        // Restore saved setting
        select.value = soundSettings[config.type];
        if (select.dataset.toneBound === "true") return;
        select.dataset.toneBound = "true";

        // Handle setting changes
        select.addEventListener("change", () => {
            stopPreview();

            updateSoundSetting(
                config.type,
                select.value
            );
        });

        // Open custom audio file picker
        if (choose && fileInput) {
            choose.addEventListener("click", () => {
                fileInput.click();
            });
        }

        // Handle selected custom audio
        if (fileInput) {
            fileInput.addEventListener("change", async () => {
                const file = fileInput.files?.[0];

                if (!file) {
                    return;
                }

                // Validate audio file
                if (!file.type.startsWith("audio/") && !(featureSoundTypes.has(config.type) && /\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(file.name) && (!file.type || file.type === "application/octet-stream" || file.type === "video/webm"))) {
                    alert("Please choose an audio file.");
                    fileInput.value = "";
                    return;
                }

                if (featureSoundTypes.has(config.type) && file.size > 50 * 1024 * 1024) {
                    alert("Choose an audio file smaller than 50 MB.");
                    fileInput.value = "";
                    return;
                }
                try {
                    stopPreview();
                    if (featureSoundTypes.has(config.type)) stopFeatureTone(config.type);

                    // Save custom sound in IndexedDB
                    await saveCustomTone(
                        config.type,
                        file
                    );

                    // Automatically activate custom sound
                    soundSettings[config.type] = "custom";

                    saveSoundSettings();

                    select.value = "custom";

                    await updateToneControls(config.type);

                    console.log(
                        `Custom ${config.type} tone saved:`,
                        file.name
                    );
                } catch (error) {
                    console.error(
                        "Failed to save custom tone:",
                        error
                    );

                    alert("Could not save this audio file.");
                }

                // Allow selecting the same file again
                fileInput.value = "";
            });
        }

        // Preview button
        if (preview) {
            preview.addEventListener("click", async () => {
                await previewTone(config.type);
            });
        }
    });

    // Restore all available Account controls
    await Promise.all(
        configs.map(config =>
            updateToneControls(config.type)
        )
    );
}


/* =========================================================
   INITIALIZE
========================================================= */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeSoundSettings, {once:true});
} else {
    initializeSoundSettings();
}


/* =========================================================
   LEGACY COMPATIBILITY BRIDGE
   Keep the public names used by existing classic scripts.
========================================================= */

export const sound = Object.freeze({
    get settings() {
        return soundSettings;
    },
    get defaults() {
        return DEFAULT_SOUND_SETTINGS;
    },
    loadSoundSettings,
    saveSoundSettings,
    openSoundDB,
    saveCustomTone,
    getCustomTone,
    featureSoundMode,
    playFeatureTone,
    stopFeatureTone,
    stopAllAppAudio,
    stopActiveTone,
    playAppTone,
    updateSoundSetting,
    stopPreview,
    previewTone,
    updateToneControls,
    initializeSoundSettings
});

const soundPublicApi = {
    loadSoundSettings,
    saveSoundSettings,
    openSoundDB,
    saveCustomTone,
    getCustomTone,
    stopAllAppAudio,
    stopActiveTone,
    playAppTone,
    updateSoundSetting,
    stopPreview,
    previewTone,
    updateToneControls,
    initializeSoundSettings
};

for (const [name, value] of Object.entries(soundPublicApi)) {
    Object.defineProperty(window, name, {
        configurable: true,
        enumerable: true,
        writable: true,
        value
    });
}

// Classic scripts still read and assign these names. Accessors keep their
// values synchronized with this ES module's private lexical state.
Object.defineProperty(window, "soundSettings", {
    configurable: true,
    enumerable: true,
    get: () => soundSettings,
    set: (value) => {
        if (value && typeof value === "object" && !Array.isArray(value)) {
            soundSettings = { ...DEFAULT_SOUND_SETTINGS, ...value };
        }
    }
});

Object.defineProperty(window, "DEFAULT_SOUND_SETTINGS", {
    configurable: true,
    enumerable: true,
    get: () => DEFAULT_SOUND_SETTINGS
});
