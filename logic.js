// Pure rules: validation, records, streaks, and picking the day's workout.
export const TYPES = ['weight', 'reps', 'time', 'easy'];
export const LEVELS = ['advanced', 'beginner'];
export const key = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ');
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const text = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const DAY = 86400000;
const note = (v) => v === undefined || (typeof v === 'string' && v.length <= 200);

export function validDate(d) {
  if (!/^\d{4}-\d\d-\d\d$/.test(d ?? '')) return false;
  const t = Date.parse(d + 'T00:00:00Z');
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d;
}

export function checkPlan(p) {
  if (!text(p?.name, 80) || !Array.isArray(p.days) || !int(p.days.length, 1, 14)) return 'A plan needs a name and 1 to 14 workouts.';
  if (new Set(p.days.map((d) => d?.id)).size !== p.days.length) return 'Workout ids must be unique.';
  for (const d of p.days) {
    if (!text(d?.id, 40) || !text(d.name, 60)) return 'Every workout needs a name.';
    if (!LEVELS.every((l) => note(d[l]))) return `The notes for ${d.name} are too long.`;
    if (!Array.isArray(d.exercises) || !int(d.exercises.length, 1, 30)) return `${d.name} needs 1 to 30 exercises.`;
    if (new Set(d.exercises.map((e) => key(String(e?.name)))).size !== d.exercises.length) return `${d.name} lists an exercise twice.`;
    for (const e of d.exercises) {
      if (!text(e.name, 60) || !TYPES.includes(e.type) || !int(e.rest, 0, 900) ||
        !LEVELS.every((l) => int(e[l]?.sets, 1, 20) && text(e[l].target, 40) && note(e[l].note)))
        return `Check the settings for ${e.name || 'the unnamed exercise'} in ${d.name}.`;
    }
  }
  return null;
}

export function checkSets(sets) {
  if (!Array.isArray(sets) || !int(sets.length, 1, 300)) return 'Log at least one set first.';
  for (const s of sets) {
    if (!text(s?.exercise, 60) || !TYPES.includes(s.type) || !int(s.amount, 1, 36000)) return 'Every set needs reps or seconds.';
    if (typeof s.weight !== 'number' || !Number.isFinite(s.weight) || s.weight < 0 || s.weight > 2000) return 'Weight must be between 0 and 2000.';
    if (s.type === 'weight' && s.weight === 0) return `Enter a weight for ${s.exercise}.`;
  }
  return null;
}

// Epley estimated one-rep max; reps and seconds score as themselves.
export const score = (s) =>
  s.type === 'weight' ? (s.amount === 1 ? s.weight : s.weight * (1 + s.amount / 30)) : s.amount;

// rows: chronological. Improvement compares the best with the first session's best.
export function records(rows) {
  const out = {};
  for (const r of rows) {
    if (r.type === 'easy') continue; // recovery work is not a contest
    const k = r.type + ':' + key(r.exercise), v = score(r);
    const e = (out[k] ??= { exercise: r.exercise, type: r.type, first: v, firstSession: r.session_id, best: v, weight: r.weight, amount: r.amount, date: r.date });
    if (r.session_id === e.firstSession) e.first = Math.max(e.first, v);
    if (v > e.best) Object.assign(e, { best: v, weight: r.weight, amount: r.amount, date: r.date });
  }
  for (const e of Object.values(out)) {
    e.gain = Math.round((e.best / e.first - 1) * 1000) / 10;
    delete e.firstSession;
  }
  return out;
}

export function newRecords(before, sets) {
  const now = records(sets.map((s) => ({ ...s, session_id: 0, date: '' })));
  return Object.entries(now).filter(([k, e]) => before[k] && e.best > before[k].best).map(([, e]) => e.exercise);
}

export function weekStart(date) {
  const t = Date.parse(date + 'T00:00:00Z');
  return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

// Weeks in a row (Mon-Sun) that hit the goal. The current week never breaks a streak.
export function weekly(dates, today, goal) {
  const counts = {};
  for (const d of new Set(dates)) counts[weekStart(d)] = (counts[weekStart(d)] ?? 0) + 1;
  let w = weekStart(today);
  const thisWeek = counts[w] ?? 0;
  let streak = thisWeek >= goal ? 1 : 0;
  for (;;) {
    w = new Date(Date.parse(w + 'T00:00:00Z') - 7 * DAY).toISOString().slice(0, 10);
    if ((counts[w] ?? 0) < goal) break;
    streak++;
  }
  return { thisWeek, streak };
}

// Circuit order: set 1 of every exercise, then set 2 of every exercise that has one, and so on.
export function circuit(exercises) {
  const rounds = Math.max(0, ...exercises.map((e) => e.log.length));
  return Array.from({ length: rounds }, (_, j) => exercises.flatMap((e, i) => (j < e.log.length ? [{ i, j }] : []))).flat();
}

// Where a paced set is, `ms` after it started. Half of each rep goes to the position, half back.
// `each side` sets run twice, with a pause to switch.
export function paceAt(ms, { reps, sides, secs }, lead = 5000) {
  const set = reps * secs * 1000;
  let t = ms - lead;
  if (t < 0) return { phase: 'ready', side: 1, rep: 0, left: Math.ceil(-t / 1000) };
  let side = 1;
  if (t >= set && sides === 2) {
    t -= set + lead;
    if (t < 0) return { phase: 'switch', side: 1, rep: reps, left: Math.ceil(-t / 1000) };
    side = 2;
  }
  if (t >= set) return { phase: 'done', side, rep: reps };
  const n = Math.floor(t / (secs * 1000));
  return { phase: t - n * secs * 1000 < secs * 500 ? 'go' : 'back', side, rep: n + 1, left: Math.ceil((set - t) / 1000) };
}

// rotation: the workout after the last one finished. weekday: a fixed Mon-Sun map; null is rest.
export function pickDay(plan, settings, lastDayId, today) {
  if (settings.mode === 'weekday') {
    const id = settings.week[(new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7];
    return plan.days.find((d) => d.id === id)?.id ?? null;
  }
  return plan.days[(plan.days.findIndex((d) => d.id === lastDayId) + 1) % plan.days.length].id;
}
