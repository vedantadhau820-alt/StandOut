# StandOut — Monthly Drop Release Guide

Use this checklist every month to publish a new Monthly Drop, Limited Edition cards, Season cards, monthly badge, welcome intro and Achieved Goal video.

The examples below use **January 2027 / Season 05**, following December 2026 / Season 04 in the original project. Replace the example event names, quotes, filenames, dates, prices and badge requirements with your actual release details. Do not replace your current application files with older versions.

## 1. Prepare the release

- [ ] Export a backup of StandOut data through the app.
- [ ] Confirm the new event name, month, season number and start/end dates.
- [ ] Prepare two Limited Edition cards, two Season cards, one monthly badge, one welcome video, one Achieved Goal video and one Drop banner.
- [ ] Use artwork, audio and videos you have permission to distribute.
- [ ] Review `git status` and preserve any local customizations.

## 2. Upload the new assets

| Asset | File or folder | Action |
| --- | --- | --- |
| Welcome intro | `welcome.mp4` | Replace existing video |
| Limited Edition card 1 | `Images/Jan_Limited_01.gif` | Add new file |
| Limited Edition card 2 | `Images/Jan_Limited_02.gif` | Add new file |
| Season Level 15 card | `assets/cards/season-05-card.jpeg` | Add new file |
| Season Level 20 card | `assets/cards/season-05-exclusive.jpeg` | Add new file |
| Monthly badge | `badges/jan-2027.png` | Add new file |
| Achieved Goal video | `AchievedGoal.mp4` | Replace existing video |
| Monthly Drop banner | `assets/drop-banner.jpeg` | Replace existing artwork |

- [ ] Upload all eight assets.
- [ ] Verify exact capitalization and extensions. Deployment paths are case-sensitive.
- [ ] Keep older card and badge artwork: users may already own those collectibles.

The welcome and goal videos and Drop banner use fixed filenames. No code changes are needed merely to replace those three files. The banner is referenced by `CSS/drop-info.css`.

## 3. Add Limited Edition cards

Open `JS/features/cards/catalogue-data.js`.

Find the `w GRADE - LIMITED EDITIONS` section of `builtInCardCatalog`. Append the following records inside the array, before the Season Cards section:

```js
{
    id: "jan_2027_limited_01",
    title: "New Limited Card 1",
    grade: "w",
    quote: "Your original card quote.",
    cost: 200,
    image: "Images/Jan_Limited_01.gif",
    limited: true,
    expiresAt: "2027-01-31T23:59:59+05:30"
},
{
    id: "jan_2027_limited_02",
    title: "New Limited Card 2",
    grade: "w",
    quote: "Your original card quote.",
    cost: 210,
    image: "Images/Jan_Limited_02.gif",
    limited: true,
    expiresAt: "2027-01-31T23:59:59+05:30"
},
```

- [ ] Set unique IDs, titles, quotes, prices and correct image paths.
- [ ] Keep lowercase `w` for W-grade cards.
- [ ] Set the actual expiry in IST (`+05:30`). A timestamp ending in `Z` represents UTC, not IST.
- [ ] Keep previously released records and IDs unchanged, even after expiry.

**Important:** The existing catalogue has expiry dates but no separate release-date field. New unexpired cards may become available as soon as the update is deployed. Publish at the intended release time.

## 4. Add Season reward cards

In the same `JS/features/cards/catalogue-data.js`, append these records to the Season Cards section:

```js
{
    id: "season_05_card",
    title: "Level 15 Card Name",
    quote: "Your original quote.",
    grade: "S",
    cost: 0,
    image: "assets/cards/season-05-card.jpeg",
    limited: true,
    expiresAt: "2027-01-31T23:59:59+05:30",
    season: "season-05",
    seasonReward: true
},
{
    id: "season_05_exclusive_card",
    title: "Level 20 Card Name",
    quote: "Your original quote.",
    grade: "S",
    cost: 0,
    image: "assets/cards/season-05-exclusive.jpeg",
    limited: true,
    expiresAt: "2027-01-31T23:59:59+05:30",
    season: "season-05",
    seasonReward: true
},
```

- [ ] Confirm both IDs are unique and match the season configuration in Step 6.
- [ ] Keep `cost: 0` and `seasonReward: true` for claimable Season rewards.
- [ ] Verify the artwork paths actually exist.

**Existing issue to check:** In the original ZIP, `season_04_card` points to `assets/cards/season-03-dhurandhar.jpeg`, but the supplied file is `assets/cards/season-04-dhurandar.jpeg`. `season_04_exclusive_card` points to `assets/cards/season-03-2026.jpeg`, but the supplied file is `assets/cards/season-04-2026.jpeg`. Correct these image paths if your current project still contains the mismatch; keep the card IDs unchanged.

## 5. Update the Monthly Badge quest

Open `JS/features/badges/badges.js`. Add the new month inside `const MONTHLY_BADGES = { ... }`:

```js
"2027-01": {
    id: "jan-2027",
    title: "Your New Event Name",
    artwork: "badges/jan-2027.png",
    requirements: {
        missions: 60,
        goals: 3,
        activeDays: 20
    }
},
```

- [ ] Update the month key (`YYYY-MM`), badge ID, title, artwork and quest requirements.
- [ ] Keep previous months' badge definitions.

The monthly badge is selected according to the current calendar month in the app. Use reasonable, achievable quest requirements; the numbers above are examples.

## 6. Update the Season configuration

Open `JS/features/season/season-core.js` (not the older `JS/season.js` entry point).

Replace only the `SEASON` configuration object. Keep the functions and other exports underneath it.

```js
export const SEASON = {
    id: "season-05",
    number: 5,
    name: "Your New Season Name",
    start: "2027-01-01T00:00:00+05:30",
    end: "2027-01-31T23:59:59+05:30",
    maxLevel: 20,
    xpPerLevel: 150,
    rewards: {
        5: {
            type: "improvement-points",
            amount: 150,
            title: "150 Improvement Points"
        },
        10: {
            type: "improvement-points",
            amount: 250,
            title: "250 Improvement Points"
        },
        15: {
            type: "card",
            id: "season_05_card",
            title: "Level 15 Card Name"
        },
        20: {
            type: "exclusive-card",
            id: "season_05_exclusive_card",
            title: "Level 20 Card Name"
        }
    }
};
```

- [ ] Verify the season ID matches both new reward cards.
- [ ] Verify season dates, number, reward titles, reward IDs and XP values.
- [ ] Publish the configuration at the intended season boundary.

**Warning:** Changing `SEASON.id` initializes a new season progression state. Do not change it when merely fixing an existing season. Remind users to claim eligible rewards before the old season ends.

## 7. Update the Season display in HTML

Open `index.html`. Find the existing `season-eyebrow` and `data-season-name` elements. Update their fallback text:

```html
<span class="season-eyebrow">
    SEASON 05
</span>
<h3 data-season-name>
    Your New Season Name
</h3>
```

The season name is also rendered by JavaScript. The original HTML season number is hardcoded, so ensure it matches the new configuration.

- [ ] Verify the Season heading and number in the actual UI.

## 8. Update the Monthly Drop page

Open `JS/drop-info.js`. Replace the `DROP_DATA` object:

```js
const DROP_DATA = {
    name: "Your New Event Name",
    description: "A new year. A new chapter. A new beginning."
};
```

- [ ] Confirm the Drop name and description.
- [ ] Confirm `assets/drop-banner.jpeg` is the new banner.

The month and last-day labels are generated from the device's calendar. The original `JS/features/monthly-drop.js` automatically offers the Drop on the first day of the month if that month's Drop has not been seen.

## 9. Optional event-specific collectibles and theme updates

The newer Treasures and Kitsune features do not need to change every month. If the event includes new portals, accessories, banners, frames, titles, lore or constellation designs, update their existing catalogue/configuration in your current project and test the new ownership and equipment flows.

- [ ] Preserve collectible IDs, existing ownership, equipped items and historical stars.
- [ ] Check any new seasonal costume or theme against the active app theme.
- [ ] Add any new files to the service worker as appropriate.

## 10. Update the service worker LAST

Open the current `service-worker.js`. Do not replace it with an old service worker, since that may remove dependencies for the Skill Tree, Kitsune, Treasures, Sleep Timer and other updates.

Add the new monthly asset paths to `BACKGROUND_ASSETS` if not already present:

```js
// January 2027 — Monthly Drop
"/Images/Jan_Limited_01.gif",
"/Images/Jan_Limited_02.gif",
"/assets/cards/season-05-card.jpeg",
"/assets/cards/season-05-exclusive.jpeg",
"/badges/jan-2027.png",
"/assets/drop-banner.jpeg",
```

Keep the existing valid asset paths. Verify `/AchievedGoal.mp4` is in `BACKGROUND_ASSETS` and `/welcome.mp4` is in `WELCOME_ASSETS`. Remove or correct stale cache-list paths only after confirming they are invalid and not needed by existing collectibles.

Update the three existing cache version declarations (do not add duplicate declarations):

```js
const CACHE_NAME = "standout-2027.01";
const BACKGROUND_CACHE = "standout-background-2027.01";
const WELCOME_CACHE = "standout-welcome-2027.01";
```

Use unique versions for each subsequent release or hotfix. The Font Awesome cache version can remain unchanged unless those resources change.

- [ ] Main app cache updated.
- [ ] Background/media cache updated.
- [ ] Welcome video cache updated.
- [ ] All new assets and previously added feature dependencies remain listed.
- [ ] Check every changed asset path for spelling and capitalization.

## 11. Test the Drop locally

Launch the app from a local HTTP server (not `file://`). Use your actual local server port. For example:

```text
http://127.0.0.1:3000/drop-info.html
```

Opening `drop-info.html` directly lets you preview the page outside the first-day trigger. Use a separate test browser profile and test data when checking future dates, rewards and season rollover. Do not clear production user data to force the Drop to appear.

### Monthly release checks

- [ ] New welcome intro plays and can be skipped.
- [ ] Both new Limited Edition cards display correct artwork, prices and expiry dates.
- [ ] Old owned Limited Edition cards remain visible in My Cards and full-size preview.
- [ ] Season name, number and countdown are correct.
- [ ] Level 5 and 10 IP rewards work without duplicate claims.
- [ ] Level 15 and 20 cards match the new Season rewards.
- [ ] Monthly badge and quest requirements are correct.
- [ ] Achieved Goal video plays correctly.
- [ ] Monthly Drop banner, description and Continue button work.
- [ ] First-day Drop trigger and seen-state work as intended.

### Existing feature regression checks

- [ ] Missions, goals, recurring missions, deadline handling and existing IP balances remain intact.
- [ ] Daily Challenge, Skills, Masteries and achievement progression still work.
- [ ] Kitsune stays hidden during the intro and enters smoothly through the equipped portal afterward.
- [ ] Kitsune dialogue, comeback celebration, mission/goal reminders and interactions work.
- [ ] Owned accessories, portals, titles, frames, banners and lore scrolls remain owned and equipped.
- [ ] Constellation shape, filled stars, colours and past accomplishment details remain intact.
- [ ] Focus Mode and Sleep Timer work without overlapping audio.
- [ ] Legacy Profile, Trophy Room, Wrapped, reports and User Guide open correctly.
- [ ] No missing assets or unexpected console errors.
- [ ] Service worker update works from the previous app version.
- [ ] Offline app launch works after required assets are cached.

### Automated checks (if present in your current project)

Run from the project root:

```bash
node scripts/monthly-drop-tests.mjs
node scripts/season-progression-tests.mjs
node scripts/season-ui-tests.mjs
node scripts/welcome-intro-tests.mjs
node scripts/release-audit.mjs
```

Investigate failures. Older tests may assert specific season values, catalogue counts or cache names; update only assertions that intentionally changed, not tests that reveal real bugs.

## 12. Push the Monthly Drop

Review your changes in the terminal:

```bash
git status
git diff --stat
git diff
```

Confirm you are on the intended deployment branch. Stage only the intended release files (or use `git add .` after confirming all changes belong to this release):

```bash
git add .
git commit -m "Monthly Drop January 2027 - Season 05"
git push origin main
```

Replace `main` if your actual deployment branch differs. If Vercel is connected to that branch, the push should trigger a deployment.

- [ ] Review staged changes and commit.
- [ ] Push to the intended branch.
- [ ] Check the deployment status in Vercel.
- [ ] Open the deployed app and verify the new Drop.
- [ ] Test both an existing installed PWA and a fresh browser session.
- [ ] Confirm cached old videos/artwork update and previous ownership remains available.

## Quick checklist for next month

- [ ] 1. Back up data and prepare the release.
- [ ] 2. Upload welcome video, two Limited cards, two Season cards, badge, goal video and banner.
- [ ] 3. Add Limited Edition card records.
- [ ] 4. Add Season card records.
- [ ] 5. Add monthly badge quest.
- [ ] 6. Update season-core configuration.
- [ ] 7. Update HTML Season heading.
- [ ] 8. Update Drop name and description.
- [ ] 9. Add optional event collectibles or theme changes.
- [ ] 10. Update service worker asset lists and all three cache versions.
- [ ] 11. Test locally, including existing features and previous user data.
- [ ] 12. Commit, push and verify the deployed update.

---

**Reference and scope:** Updated from the original `UploadDrop.md` inside `StandOut-main(1).zip`, with file paths and configuration examples checked against that archive's catalogue, badge, season, Drop and service-worker source files. Regression checks for newer features reflect the subsequent StandOut patches discussed during development. The final locally merged project and live deployment have not been verified. The example January release values are placeholders, not finalized event details.
