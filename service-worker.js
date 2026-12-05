const CACHE_NAME = "standout-v2.8.3-beta";

// Resolve app assets against the service worker's registration scope. This
// supports both a domain-root deployment and a project subfolder deployment.
const APP_SCOPE_URL = self.registration.scope;
const APP_SCOPE_PATH = new URL(APP_SCOPE_URL).pathname;
const resolveAppURL = path => new URL(path.replace(/^\/+/, ""), APP_SCOPE_URL).href;
const resolveAppPath = pathname => pathname.startsWith(APP_SCOPE_PATH)
  ? "/" + pathname.slice(APP_SCOPE_PATH.length)
  : pathname;

const FONT_AWESOME_CACHE =
  "standout-fontawesome-v2";

const BACKGROUND_CACHE =
  "standout-background-v3";

const WELCOME_CACHE =
  "standout-welcome-v1";


const WELCOME_ASSETS = [
  "/welcome.mp4"
];


const FONT_AWESOME_FILES = [
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/webfonts/fa-solid-900.woff2",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/webfonts/fa-regular-400.woff2",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/webfonts/fa-brands-400.woff2"
];


const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/documentation.html",
  "/standout-guide.html",
  "/drop-info.html",

  // CSS
  "/CSS/index-embedded.css",
  "/CSS/legacy-profile.css",
  "/CSS/personalization.css",
  "/CSS/adaptive-overrides.css",
  "/CSS/notifications.css",
  "/CSS/premium-ui.css",
  "/CSS/documentation-embedded.css",
  "/CSS/standout-guide-embedded.css",
  "/CSS/base.css",
  "/CSS/buttons.css",
  "/CSS/components.css",
  "/CSS/features.css",
  "/CSS/effects.css",
  "/CSS/timer.css",
  "/CSS/focus.css",
  "/CSS/account.css",
  "/CSS/badges.css",
  "/CSS/momentum.css",
  "/CSS/monthly-report.css",
  "/CSS/welcome.css",
  "/CSS/daily-challenge.css",
  "/CSS/season.css",
  "/CSS/mastery.css",
  "/CSS/drop-info.css",

  // JS
  "/JS/features/cards/catalogue-data.js",
  "/JS/app-part1.js",
  "/JS/app-part2.js",
  "/JS/app-part3.js",
  "/JS/features/background/background.js",
  "/JS/features/badges/badges.js",
  "/JS/features/achievements/achievements.js",
  "/JS/features/cards/catalogue.js",
  "/JS/features/cards/custom-cards.js",
  "/JS/features/cards/marketplace.js",
  "/JS/features/momentum/momentum.js",
  "/JS/features/momentum/normalization.js",
  "/JS/features/sound/sound.js",
  "/JS/features/welcome-intro.js",
  "/JS/features/monthly-drop.js",
  "/JS/features/daily-challenge/daily-challenge.js",
  "/JS/season.js",
  "/JS/features/monthly-resolution/monthly-resolution.js",
  "/JS/features/season/season-core.js",
  "/JS/features/season/season-state.js",
  "/JS/features/season/season-progression.js",
  "/JS/features/season/season-ui.js",
  "/JS/features/mastery/mastery.js",
  "/JS/drop-info.js",

  // Modular foundation and extracted features
  "/JS/core/service-worker-registration.js",
  "/JS/core/event-delegation.js",
  "/JS/core/bootstrap.js",
  "/JS/core/storage.js",
  "/JS/core/events.js",
  "/JS/core/dom.js",
  "/JS/features/missions/history.js",
  "/JS/features/legacy/model.js",
  "/JS/features/legacy/ui.js",
  "/JS/features/personalization/model.js",
  "/JS/features/personalization/theme.js",
  "/JS/features/personalization/trophy.js",
  "/JS/features/missions/completion.js",
  "/JS/features/missions/progression.js",
  "/JS/features/missions/scheduler.js",
  "/JS/features/goals/goals.js",
  "/JS/features/countdowns/countdowns.js",
  "/JS/features/skills.js",
  "/JS/features/app-shell.js",
  "/JS/features/startup.js",
  "/JS/features/legacy-compatibility.js",
  "/JS/features/app-part3-compatibility.js",
  "/JS/features/navigation.js",
  "/JS/features/timer.js",
  "/JS/features/focus/model.js",
  "/JS/features/focus/ui.js",
  "/JS/features/modals.js",
  "/JS/features/music.js",
  "/JS/features/monthly-report.js",
  "/JS/features/cheats.js",
  "/JS/features/data/persistence.js",
  "/JS/features/data/reset.js",
  "/JS/features/data/reset-ui.js",
  "/JS/features/data/daily-cycle.js",
  "/JS/features/data/backup.js",
  "/JS/features/data/restore.js",
  "/JS/features/economy/points.js",
  "/JS/features/missions/management.js",
  "/JS/features/notifications/notifications.js",
  "/JS/features/notifications/center-model.js",

  "/icon.jpeg"
];


const BACKGROUND_ASSETS = [

  // Images
  "/Images/s1.jpg",
  "/Images/s2.jpg",

  "/Images/a1.jpg",
  "/Images/a2.jpg",
  "/Images/a3.jpg",

  "/Images/b1.jpg",
  "/Images/b2.jpg",
  "/Images/b3.jpg",
  "/Images/b4.jpg",
  "/Images/b5.jpg",

  "/Images/c1.jpg",
  "/Images/c2.jpg",
  "/Images/c3.jpg",
  "/Images/c4.jpg",
  "/Images/c5.jpg",

  "/Images/d1.jpg",
  "/Images/d2.jpg",
  "/Images/d3.jpg",
  "/Images/d4.jpg",
  "/Images/d5.jpg",
  "/Images/d6.jpg",
  "/Images/d7.jpg",

  "/Images/e1.jpg",
  "/Images/e2.jpg",
  "/Images/e3.jpg",
  "/Images/e4.jpg",
  "/Images/e5.jpg",
  "/Images/e6.jpg",
  "/Images/e7.jpg",
  "/Images/e8.jpg",

  "/Images/w4.jpg",
  "/Images/Endgame_Cap.gif",
  "/Images/Endgame_Thor.gif",

  // Sounds
  "/Music/Complete.mp3",
  "/Music/Achievements.mp3",
  "/Music/m1.mp3",
  "/Music/m2.mp3",
  "/Music/m3.mp3",
  "/Music/m4.mp3",
  "/Music/m5.mp3",
  "/Music/m6.mp3",
  "/Music/CardMint.mp3",
  "/Music/DailyChallenge.mp3",

  // Video
  "/AchievedGoal.mp4",

  // Badges
  "/badges/aug-2026.png",
  "/badges/sep-2026.png",
  "/badges/oct-2026.png",
  "/badges/nov-2026.png"
];


/* ===========================
   INSTALL → CACHE APP SHELL
=========================== */

self.addEventListener("install", event => {
  console.log("🟡 SW installing…");

  event.waitUntil((async () => {
    const appCache = await caches.open(CACHE_NAME);
    const fontAwesomeCache = await caches.open(FONT_AWESOME_CACHE);
    const welcomeCache = await caches.open(WELCOME_CACHE);
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const total = APP_SHELL.length + FONT_AWESOME_FILES.length + WELCOME_ASSETS.length;
    let completed = 0;

    const broadcast = message => {
      for (const client of clients) client.postMessage(message);
    };
    const reportProgress = () => {
      completed += 1;
      broadcast({
        type: "STANDOUT_UPDATE_PROGRESS",
        completed,
        total,
        percent: Math.round((completed / total) * 100)
      });
    };

    broadcast({ type: "STANDOUT_UPDATE_START", total });

    // Do not activate an incomplete application shell.
    const results = await Promise.allSettled(APP_SHELL.map(async path => {
      try {
        const assetURL = resolveAppURL(path);
        const response = await fetch(assetURL, { cache: "no-cache" });
        if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
        const contentType = response.headers.get("content-type") || "";
        if (/\.(js|css|json)$/.test(path) && contentType.includes("text/html")) {
          throw new Error(`${path}: unexpected HTML response`);
        }
        await appCache.put(assetURL, response);
      } finally {
        reportProgress();
      }
    }));
    const failures = results.filter(result => result.status === "rejected");
    if (failures.length) {
      const message = failures.map(result => String(result.reason)).join("; ");
      await caches.delete(CACHE_NAME);
      broadcast({ type: "STANDOUT_UPDATE_FAILED", message });
      throw new Error(message);
    }

    // Third-party fonts are part of the same visible download progress.
    for (const url of FONT_AWESOME_FILES) {
      try {
        const response = await fetch(url, { mode: "cors", cache: "no-cache" });
        if (response.ok) await fontAwesomeCache.put(url, response.clone());
        else console.warn("⚠️ Font Awesome file unavailable:", url, response.status);
      } catch (error) {
        console.warn("⚠️ Could not cache Font Awesome:", url, error);
      } finally {
        reportProgress();
      }
    }

    // Cache welcome assets individually to keep progress measurable.
    for (const path of WELCOME_ASSETS) {
      try {
        const assetURL = resolveAppURL(path);
        const response = await fetch(assetURL, { cache: "no-cache" });
        if (response.ok) await welcomeCache.put(assetURL, response.clone());
        else console.warn("⚠️ Welcome asset unavailable:", path, response.status);
      } catch (error) {
        console.warn("⚠️ Welcome asset cache failed:", path, error);
      } finally {
        reportProgress();
      }
    }

    broadcast({ type: "STANDOUT_UPDATE_READY", percent: 100, cacheName: CACHE_NAME });
    console.log("✅ StandOut update assets processed; waiting for the user to reload.");

    // Keep the current app running until the in-app update prompt is accepted.
    // The page sends SKIP_WAITING when the user selects "Reload now".
  })());
});

/* ===========================
   MESSAGE
=========================== */
self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});


/* ===========================
   ACTIVATE → CLEAN OLD CACHES
=========================== */

self.addEventListener("activate", event => {
  console.log("🟢 SW activating");

  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(key => {
      if (
        key === CACHE_NAME ||
        key === FONT_AWESOME_CACHE ||
        key === BACKGROUND_CACHE ||
        key === WELCOME_CACHE
      ) return Promise.resolve();
      return key.startsWith("standout-") ? caches.delete(key) : Promise.resolve();
    }));



    // Claim first so the new worker controls existing StandOut tabs.
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

    for (const client of windows) {
      if (!client.url || !client.url.startsWith(APP_SCOPE_URL)) continue;
      client.postMessage({ type: "SW_UPDATED", cacheName: CACHE_NAME });

      // Updated app shells reload from their controllerchange handler after
      // the user accepts the in-app "Reload now" prompt. Do not navigate here:
      // that would bypass the prompt and reload before it can be seen.
    }
  })());
});


/* =========================================================
   FETCH → CACHE STRATEGY
========================================================= */

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || request.headers.has("range")) return;
  const inScope = url.origin === self.location.origin &&
    url.pathname.startsWith(APP_SCOPE_PATH);
  const pathname = resolveAppPath(url.pathname);
  const isFont = FONT_AWESOME_FILES.includes(url.href);
  if (!inScope && !isFont) return;
  // Never cache API responses or authenticated data as static assets.
  if (inScope && (pathname === "/api" || pathname.startsWith("/api/"))) return;
  const isBackground = inScope && BACKGROUND_ASSETS.includes(pathname);
  const isWelcome = inScope && WELCOME_ASSETS.includes(pathname);
  const isShell = inScope && APP_SHELL.includes(pathname);
  const isStatic = inScope && /\.(?:png|jpe?g|webp|gif|svg|ico|mp3|mp4|webm|woff2?)$/i.test(pathname);
  if (!isFont && !isBackground && !isWelcome && !isShell && !isStatic && request.mode !== "navigate") return;
  const cacheName = isFont ? FONT_AWESOME_CACHE : isWelcome ? WELCOME_CACHE :
    (isBackground || (isStatic && !isShell)) ? BACKGROUND_CACHE : CACHE_NAME;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.status !== 206 && !response.redirected &&
          (isFont || isBackground || isWelcome || isShell || isStatic) &&
          !/no-store|private/i.test(response.headers.get("cache-control") || "") &&
          !(request.mode !== "navigate" && (response.headers.get("content-type") || "").includes("text/html"))) {
        try { await cache.put(request, response.clone()); }
        catch (error) { console.warn("Runtime cache write failed:", error); }
      }
      return response;
    } catch (error) {
      if (request.mode === "navigate") {
        const appCache = await caches.open(CACHE_NAME);
        const offlinePage = await appCache.match(resolveAppURL("/index.html"));
        if (offlinePage) return offlinePage;
      }
      throw error;
    }
  })());
});
