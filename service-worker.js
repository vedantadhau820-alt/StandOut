/* STANDOUT SUPER POWERS */
const CACHE_NAME = "Standout-v3.0-season-cosmetics-r4";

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
  "standout-background-v7";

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
  "/JS/features/music-disc/season-songs.js",
  "/JS/features/music-disc/audio-priority.js",
  "/JS/features/season/season-music-reward.js",
  "/CSS/season-music.css",
  "/Music/welcome-theme.mp3",
  "/JS/features/welcome-music.js",
  "/CSS/welcome-music.css",
  "/JS/features/cards/super-powers.js",
  "/JS/features/niyati/model.js",
  "/JS/features/niyati/ui.js",
  "/JS/features/niyati/niyati.css",
  "/JS/features/time-capsule/model.js",
  "/JS/features/time-capsule/ui.js",
  "/JS/features/time-capsule/time-capsule.css",
  "/JS/features/first-journey.js",
  "/",
  "/index.html",
  "/manifest.json",
  "/documentation.html",
  "/standout-guide.html",
  "/JS/standout-guide.js",
  "/CSS/attention.css",
  "/JS/features/attention.js",
  "/JS/features/account-level/index.js",
  "/JS/features/account-level/model.js",
  "/JS/features/account-level/config.js",
  "/JS/features/account-level/rewards.js",
  "/JS/features/account-level/style.css",
  "/drop-info.html",

  // well-known
  "/.well-known/assetlinks.json",
  "/JS/features/mjolnir/scene-3d.js",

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
  "/CSS/skill-tree.css",
  "/CSS/kitsune.css",
  "/CSS/worlds.css",
  "/CSS/sleep-timer.css",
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
  "/JS/features/skill-tree.js",
  "/JS/features/kitsune.js",
  "/JS/features/worlds/model.js",
  "/JS/features/worlds/sleep.js",
  "/JS/features/worlds/ui.js",
  "/JS/features/treasures/model.js",
  "/JS/features/treasures/shapes.js",
  "/JS/features/treasures/ui.js",
  "/JS/features/treasures/accessories.js",
  "/CSS/treasures.css",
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
  "/JS/features/data/backup-audio.js",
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
  "/Music/victiory.mp3",
  "/Music/worthy.mp3",
  "/Music/welcome-theme.mp3",

  // Video
  "/AchievedGoal.mp4",

  // Badges
  "/badges/aug-2026.png",
  "/badges/sep-2026.png",
  "/badges/oct-2026.png",
  "/badges/nov-2026.png",

  // Assets
  "/assets/cards/season-01-ascension",
  "/assets/cards/season-01-beyond-limits"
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

    // Cache each shell asset independently so one optional/missing asset does
    // not prevent the rest of the application from being updated.
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const assetURL = resolveAppURL(path);
        const response = await fetch(assetURL, { cache: "no-cache" });
        if (response.ok) await appCache.put(assetURL, response.clone());
        else console.warn("⚠️ Shell file unavailable:", path, response.status);
      } catch (error) {
        console.warn("⚠️ Shell cache failed:", path, error);
      } finally {
        reportProgress();
      }
    }));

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
  if (event.data === "SKIP_WAITING") self.skipWaiting();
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
      return caches.delete(key);
    }));

    cacheBackgroundAssets().catch(error => {
      console.warn("Background asset caching failed:", error);
    });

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

self.addEventListener(
  "fetch",
  event => {

    const url =
      event.request.url;

    const pathname =
      resolveAppPath(new URL(url).pathname);


    /* =====================================================
       FONT AWESOME
       BACKGROUND
       WELCOME VIDEO
    ===================================================== */

    if (
      FONT_AWESOME_FILES.includes(url) ||
      BACKGROUND_ASSETS.includes(pathname) ||
      WELCOME_ASSETS.includes(pathname)
    ) {

      event.respondWith(

        (async () => {

          const cached =
            await caches.match(
              event.request
            );


          if (cached) {

            return cached;

          }


          try {

            const response =
              await fetch(
                event.request
              );


            return response;

          } catch (error) {

            console.warn(
              "Offline asset unavailable:",
              event.request.url
            );

            throw error;

          }

        })()

      );


      return;

    }


    /* =====================================================
       APP REQUESTS

       1. Use cached version first.
       2. If not cached, try network.
       3. Cache successful same-origin GET requests.
       4. If offline navigation fails, return index.html.
    ===================================================== */

    event.respondWith(

      (async () => {

        const cached =
          await caches.match(
            event.request
          );


        if (cached) {

          return cached;

        }


        try {

          const response =
            await fetch(
              event.request
            );


          /*
           * Runtime-cache successful
           * same-origin GET requests.
           */

          if (
            event.request.method === "GET" &&
            new URL(
              event.request.url
            ).origin === self.location.origin &&
            response.ok
          ) {

            const runtimeCache =
              await caches.open(
                CACHE_NAME
              );


            await runtimeCache.put(
              event.request,
              response.clone()
            );

          }


          return response;

        } catch (error) {

          /*
           * Only navigation requests should
           * fall back to index.html.
           */

          if (
            event.request.mode === "navigate"
          ) {

            const offlinePage =
              await caches.match(
                resolveAppURL("/index.html")
              );


            if (offlinePage) {

              return offlinePage;

            }

          }


          throw error;

        }

      })()

    );

  }
);


/* =========================================================
   CACHE BACKGROUND ASSETS
========================================================= */

async function cacheBackgroundAssets() {

  const cache =
    await caches.open(
      BACKGROUND_CACHE
    );


  for (
    const url of BACKGROUND_ASSETS
  ) {

    try {

      const assetURL = resolveAppURL(url);
      const existing =
        await cache.match(
          assetURL
        );


      if (existing) {

        console.log(
          "Already cached:",
          url
        );

        continue;

      }


      const response =
        await fetch(
          assetURL
        );


      if (
        response.ok
      ) {

        await cache.put(
          assetURL,
          response.clone()
        );


        console.log(
          "✅ Background cached:",
          url
        );

      }

    } catch (error) {

      console.warn(
        "⚠️ Background cache failed:",
        url,
        error
      );

    }

  }

        }
