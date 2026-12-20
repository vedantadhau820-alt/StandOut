# StandOut — Monthly Drop

Use this when Drop Studio is unavailable (latest Season Customization and Rewards Hotfix installed).

**Example: January 2027 · Season 01 · New Horizons** — change the names, dates, IDs and rewards for your release.

## 1. Backup

Export app data, back up the project, claim outgoing rewards, and release the new season only at turnover.

## 2. Add assets

| Asset | File path |
|---|---|
| Welcome video | `welcome.mp4` |
| Goal achievement video | `AchievedGoal.mp4` |
| Drop banner | `assets/drop-banner.jpeg` |
| Limited card | `Images/2027_01_limited_01.png` |
| Season card | `assets/cards/season-2027-01-01-reward-12.png` |
| Reward music | `Music/season_2027_01_01_music_8.mp3` |
| Monthly badge | `badges/2027-01.png` |

Use your own/authorized files, match capitalization, and keep all old collectible assets.

## 3. Add cards

**File:** `JS/features/cards/catalogue-data.js` — append inside `builtInCardCatalog`; keep the existing cards.

```js
{ id: "2027_01_limited_01", title: "New Dawn", quote: "Keep moving forward.", grade: "w", cost: 200, image: "Images/2027_01_limited_01.png", limited: true, expiresAt: "2027-01-31T23:59:59+05:30" },
{ id: "season_2027_01_01_reward_12", title: "The Voyager", quote: "Every step matters.", grade: "S", cost: 0, image: "assets/cards/season-2027-01-01-reward-12.png", limited: true, expiresAt: "2027-01-31T23:59:59+05:30", season: "season-2027-01-01", seasonReward: true },
```

Optional power (installed runtime only): add `specialCard: true, specialPower: "improvement"`; other supported IDs: `discount`, `shield`, `spirit-blessing`, `celestial-favor`, `royal-privilege`, `eternal-companion`.

## 4. Add music (optional)

**File:** `JS/features/music-disc/season-songs.js` — append inside `SEASON_SONGS`.

```js
{ id: "season_2027_01_01_music_8", title: "New Horizons Theme", file: "Music/season_2027_01_01_music_8.mp3" },
```

If skipping music, remove its reward entry and omit the MP3 cache path.

## 5. Configure season

**File:** `JS/features/season/season-core.js` — replace only the `SEASON` object.

```js
export const SEASON = {
    id: "season-2027-01-01",
    number: 1,
    name: "New Horizons",
    start: "2027-01-01T00:00:00+05:30",
    end: "2027-01-31T23:59:59+05:30",
    maxLevel: 20,
    xpPerLevel: 100,
    rewards: {
        3: { type: "improvement-points", amount: 100, title: "100 IP" },
        8: { type: "music", id: "season_2027_01_01_music_8", title: "New Horizons Theme" },
        12: { type: "card", id: "season_2027_01_01_reward_12", title: "The Voyager" },
        21: { type: "improvement-points", amount: 500, title: "500 IP" }
    }
};
```

- **New season:** always use a new ID; use the correct month-end date in IST.
- **XP:** change `xpPerLevel`; keep 20 levels (level 20 = 19 × XP; completion = 20 × XP).
- **Rewards:** change the level key, add/remove entries, and match registered card/song IDs; one reward per level.
- **Completion:** key `21` is optional; delete it if unwanted, and omit legacy completion music for the new ID.
- **Live season:** do not change its ID, XP or reward keys after release.

## 6. Monthly badge

**File:** `JS/features/badges/badges.js` — append a month inside `MONTHLY_BADGES`.

```js
"2027-01": { id: "2027-01", title: "New Beginning", artwork: "badges/2027-01.png", requirements: { missions: 40, goals: 2, activeDays: 15 } },
```

Choose exactly 3 distinct positive-integer requirements; if the dynamic badge runtime is installed, extra keys include `focusMinutes`, `focusSessions`, `longestFocusMinutes`, `focusDays`, `dailyChallenges`, `hardcoreMissions`, `recurringMissions`, `masteries`, `masteryMilestones`, `cards`, `achievements`, `treasures`.

## 7. Drop name and heading

**File:** `JS/drop-info.js` — replace only:

```js
const DROP_DATA = { name: "New Horizons", description: "A fresh season with new rewards." };
```

**File:** `index.html` — change the text in `.season-eyebrow` to `SEASON 01` and `[data-season-name]` to `New Horizons`; keep attributes and reward-track markup.

## 8. Cache

**File:** `service-worker.js` — append only missing paths for files that exist; don't delete previous paths.

| Array | Paths |
|---|---|
| `BACKGROUND_ASSETS` | `/Images/2027_01_limited_01.png`, `/assets/cards/season-2027-01-01-reward-12.png`, `/badges/2027-01.png`, `/assets/drop-banner.jpeg`, `/AchievedGoal.mp4` |
| `WELCOME_ASSETS` | `/welcome.mp4` |
| `APP_SHELL` | `/Music/season_2027_01_01_music_8.mp3` and any missing installed runtime paths |

Change all three existing cache names (do not duplicate declarations):

```js
const CACHE_NAME = "standout-drop-2027-01-r1";
const BACKGROUND_CACHE = "standout-background-drop-2027-01-r1";
const WELCOME_CACHE = "standout-welcome-drop-2027-01-r1";
```

## 9. Test & publish

- [ ] Check files exist, IDs match, commas are valid, dates and rewards are correct.
- [ ] Test on a separate profile: reward claims, badge, music, old collections, reload and offline.
- [ ] Review changes and deploy together using your usual hosting workflow; never publish private backups or secrets.
- [ ] Open the app online and reload after the service worker updates.

**Keep existing runtimes and previous assets. Do not replace the entire catalogue, badge registry, or service worker.**
