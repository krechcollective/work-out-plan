# 40-Day Workout

A workout tracker for a 40-day home plan: it picks the day's workout, times rests and holds, shows how to do each exercise, and keeps your records. It is a static web app with no accounts and no server. It works offline once opened.

## Where the data lives

Everything is saved in the browser on that phone and is never uploaded. Each person uses their own phone. Clearing browser data or removing the app deletes it, so use **Settings > Save a backup** now and then. On an iPhone, add it to the home screen before setting it up: the installed app has its own storage, separate from Safari's.

## Publish it with GitHub Pages

Settings > Pages > Deploy from a branch, then choose the branch and the `/ (root)` folder. The site is public to anyone with the address, but contains only the app and the plan. Private repositories need a paid GitHub plan for Pages.

## Work on it

    npm start    # http://localhost:3000
    npm test     # needs Node 22

- `plan.js` is the plan. Once someone edits the plan in the app, their phone uses the edited copy.
- `moves.js` draws the exercise pictures, matched on the exercise name.
- `store.js` saves and checks data; `logic.js` holds the scoring rules.
- `sw.js` lists the files kept for offline use. Add new files there and raise the version in `CACHE`.
- Workouts rotate in plan order: the next one follows the last finished or skipped. Settings can switch to fixed weekdays.
- A workout is a circuit: one set of each exercise, then round again. The full-screen player shows the exercise, counts it and shows what is next.
- Improvement is your best against the best from your first session. Weighted lifts use an estimated one-rep max. A streak counts Monday-to-Sunday weeks that hit your goal.
