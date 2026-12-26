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

Back up the database file: it holds every account and workout.

## How it decides things

- **Today's workout:** the next in rotation after your last finished one, or a fixed weekday map (Settings).
- **Improvement:** your best against the best from your first session of that exercise. Weighted lifts use estimated one-rep max.
- **Streak:** Monday-to-Sunday weeks in a row that hit your weekly goal.
- **Plan:** `plan.json` only seeds a new database. After that, edit it in the Plan tab.
