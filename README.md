# Workout Duel

A two-person workout tracker: separate logins, a shared plan, an automatic daily workout, rest and hold timers, and head-to-head records.

## Run it

Needs Node 22.13 or newer. There is nothing to install.

    npm start        # http://localhost:3000
    npm test

The first person creates an account and gets an invite code (Today or Settings) for the second. Sign-up closes after two accounts.

## Put it online

Use any host that runs Node and keeps a disk between deploys, served over HTTPS.

| Variable | Purpose |
| --- | --- |
| `DB_PATH` | Database file. Point it at the persistent disk, or data is lost on redeploy. |
| `SETUP_CODE` | Required to create the first account. Set it on any public address. |
| `PORT` | Port to listen on (default 3000). |

`render.yaml` sets all of this up on Render: choose New > Blueprint, pick this repository and branch, and enter a setup code of your own.

Back up the database file: it holds every account and workout.

## How it decides things

- **Today's workout:** the plan's Monday-to-Sunday schedule, or the next in rotation (Settings).
- **Improvement:** your best against the best from your first session of that exercise. Weighted lifts use estimated one-rep max.
- **Streak:** Monday-to-Sunday weeks in a row that hit your weekly goal.
- **Levels:** the first account starts as advanced and the second as beginner. Each can change it in Settings.
- **Check-ins:** fitness tests are shared; body measurements are only sent to their owner.
- **Pictures:** drawn by `public/moves.js`, matched on the exercise name. Each person chooses a woman or a man at sign-up or in Settings.
- **Plan:** `plan.json` only seeds a new database. After that, edit it in the Plan tab.
