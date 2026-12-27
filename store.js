// Everything the app remembers, kept in this browser only.
import defaultPlan from './plan.js';
import { LEVELS, checkPlan, checkSets, validDate, records, newRecords, weekly, pickDay } from './logic.js';

const KEY = 'workout-tracker';
export const CHECKIN_KEYS = ['weight', 'waist', 'hips', 'pushups', 'squats', 'plank'];
const FIGURES = ['woman', 'man'];
export const PACES = [2, 3, 4, 5, 6];
export const RESTS = [5, 10, 15, 20, 30, 45];
export const LAPS = [15, 30, 45, 60, 90, 120];
const fail = (m) => { throw new Error(m); };

function checkSettings(s, plan) {
  if (!s || !['rotation', 'weekday'].includes(s.mode) || !LEVELS.includes(s.level) || !FIGURES.includes(s.figure) || !Number.isInteger(s.goal) || s.goal < 1 || s.goal > 7 ||
    !Array.isArray(s.week) || s.week.length !== 7 || !s.week.every((d) => d === null || plan.days.some((x) => x.id === d))) fail('Check your settings.');
  return { mode: s.mode, level: s.level, figure: s.figure, goal: s.goal, pace: PACES.includes(s.pace) ? s.pace : 4, rest: RESTS.includes(s.rest) ? s.rest : 15, lap: LAPS.includes(s.lap) ? s.lap : 45, week: [...s.week] };
}
function checkCheckin(c) {
  if (!validDate(c?.date)) fail('Pick a valid date.');
  const out = { date: c.date };
  for (const k of CHECKIN_KEYS) {
    if (c[k] === undefined) continue;
    if (typeof c[k] !== 'number' || !(c[k] > 0) || c[k] > 5000) fail('Check-in numbers must be above zero.');
    out[k] = c[k];
  }
  if (Object.keys(out).length < 2) fail('Fill in at least one number.');
  return out;
}
function checkSession(s) {
  const bad = checkSets(s?.sets);
  if (bad) fail(bad);
  if (!validDate(s.date) || typeof s.id !== 'string' || !/^[\w-]{1,60}$/.test(s.id) || typeof s.dayId !== 'string' || typeof s.name !== 'string' || s.name.length > 60) fail('That workout is not valid.');
  return { id: s.id, dayId: s.dayId, name: s.name, date: s.date, minutes: Number.isInteger(s.minutes) ? Math.min(Math.max(s.minutes, 0), 600) : 0,
    sets: s.sets.map(({ exercise, type, weight, amount }) => ({ exercise, type, weight, amount })) };
}
// Checks a whole save, including one restored from a file, before it replaces anything.
function checkAll(d) {
  if (d?.version !== 1 || !Array.isArray(d.sessions) || !Array.isArray(d.checkins)) fail('That is not a workout backup file.');
  if (d.plan) { const bad = checkPlan(d.plan); if (bad) fail(bad); }
  if (d.start !== null && !validDate(d.start)) fail('That is not a workout backup file.');
  // Saves from before rotation became the standard switch to it once; after that the choice is kept.
  const settings = checkSettings(d.settings, d.plan ?? defaultPlan);
  if (d.rotated !== true) settings.mode = 'rotation';
  return { version: 1, rotated: true, skip: typeof d.skip === 'string' && d.skip.length <= 40 ? d.skip : null, settings, start: d.start, plan: d.plan ?? null, sessions: d.sessions.map(checkSession), checkins: d.checkins.map(checkCheckin) };
}

export function openStore(storage) {
  const read = () => JSON.parse(storage.getItem(KEY) || 'null');
  const write = (d) => { try { storage.setItem(KEY, JSON.stringify(d)); } catch { fail('This phone would not save it. Free up some space, or leave private browsing.'); } };
  const change = (fn) => { const d = read(); fn(d); write(d); };
  const planOf = (d) => d.plan ?? defaultPlan;
  // Oldest first. Same-day workouts keep the order they were saved in.
  const ordered = (d) => d.sessions.map((s, i) => [s, i]).sort((a, b) => a[0].date.localeCompare(b[0].date) || a[1] - b[1]).map(([s]) => s);
  const rows = (list) => list.flatMap((s) => s.sets.map((x) => ({ ...x, date: s.date, session_id: s.id })));

  const saved = read();
  if (saved && !saved.rotated) try { write(checkAll(saved)); } catch { /* still readable as it is */ }

  return {
    begin({ figure, level }) {
      if (read()) return;
      const ids = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
      write(checkAll({ version: 1, rotated: true, settings: { mode: 'rotation', goal: 5, level, figure, week: ids }, start: null, plan: null, sessions: [], checkins: [] }));
    },
    state(today) {
      const d = read();
      if (!d) return null;
      const list = ordered(d), plan = planOf(d), done = [];
      const history = list.map((s) => { const prs = newRecords(records(rows(done)), s.sets); done.push(s); return { ...s, prs }; }).reverse();
      const dates = list.map((s) => s.date);
      return { plan, start: d.start, settings: checkSettings(d.settings, plan), total: list.length, ...weekly(dates, today, d.settings.goal), today: pickDay(plan, d.settings, d.skip ?? list.at(-1)?.dayId, today),
        doneToday: dates.includes(today), records: records(rows(list)), history, checkins: [...d.checkins].sort((a, b) => a.date.localeCompare(b.date)) };
    },
    addSession(s) { const ok = checkSession(s); change((d) => { if (!d.sessions.some((x) => x.id === ok.id)) { d.sessions.push(ok); d.skip = null; } }); },
    // Moves the rotation on without logging anything.
    skip(dayId) { change((d) => { d.skip = dayId; }); },
    removeSession(id) { change((d) => { d.sessions = d.sessions.filter((s) => s.id !== id); }); },
    saveSettings(s) { change((d) => { d.settings = checkSettings(s, planOf(d)); }); },
    saveStart(start) { if (!validDate(start)) fail('Pick a start date.'); change((d) => { d.start = start; }); },
    saveCheckin(c) { const ok = checkCheckin(c); change((d) => { d.checkins = [...d.checkins.filter((x) => x.date !== ok.date), ok]; }); },
    savePlan(p) {
      const bad = checkPlan(p);
      if (bad) fail(bad);
      change((d) => { d.plan = p; d.settings.week = d.settings.week.map((id) => (p.days.some((x) => x.id === id) ? id : null)); });
    },
    backup: () => JSON.stringify(read(), null, 1),
    restore(text) { let d; try { d = JSON.parse(text); } catch { fail('That is not a workout backup file.'); } write(checkAll(d)); },
  };
}
