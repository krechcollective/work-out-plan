import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import plan from '../plan.js';
import { openStore } from '../store.js';
import { findMove, picture } from '../moves.js';
import { weekly, pickDay, records, checkPlan, paceAt, circuit } from '../logic.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }; };
const started = (box = memory()) => { const s = openStore(box); s.begin({ figure: 'woman', level: 'beginner' }); return s; };
const squat = (id, date, weight, dayId = 'tue') => ({ id, dayId, name: 'Lower', date, minutes: 30, sets: [{ exercise: 'Goblet squats', type: 'weight', weight, amount: 10 }] });

test('streaks ignore an unfinished current week and break on a miss', () => {
  const d = ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16', '2026-12-22'];
  assert.deepEqual(weekly(d, '2026-12-26', 2), { thisWeek: 1, streak: 2 });
  assert.equal(weekly(d.slice(0, 2), '2026-12-26', 2).streak, 0);
});
test('workout picking', () => {
  const p = { days: [{ id: 'a' }, { id: 'b' }] }, r = { mode: 'rotation' };
  assert.equal(pickDay(p, r, undefined, '2026-12-26'), 'a');
  assert.equal(pickDay(p, r, 'a', '2026-12-26'), 'b');
  assert.equal(pickDay(p, r, 'b', '2026-12-26'), 'a');
  const w = { mode: 'weekday', week: ['b', null, null, null, null, null, null] };
  assert.equal(pickDay(p, w, 'a', '2026-12-21'), 'b');
  assert.equal(pickDay(p, w, 'a', '2026-12-22'), null);
});
test('improvement is measured from the best set of the first session', () => {
  const s = (session_id, weight) => ({ session_id, weight, amount: 1, type: 'weight', exercise: 'Squat', date: '' });
  assert.equal(records([s(1, 80), s(1, 100), s(2, 110)])['weight:squat'].gain, 10);
});
test('the shipped plan is valid and every exercise has a picture', () => {
  assert.equal(checkPlan(plan), null);
  assert.equal(plan.days.length, 7);
  for (const d of plan.days) for (const e of d.exercises) for (const who of ['woman', 'man']) {
    assert.ok(findMove(e.name), e.name);
    assert.doesNotMatch(picture(e.name, who), /NaN|undefined/, e.name);
  }
});
test('a pressed kettlebell is drawn above the hand', () => {
  for (const f of findMove('Single-arm KB floor press').frames) assert.equal(f.kb[2], 1);
});
test('plan validation', () => assert.match(checkPlan({ name: 'x', days: [{ id: 'a', name: 'A', exercises: [] }] }), /needs 1/));

test('workouts survive reopening, never double up, and set records', () => {
  const box = memory();
  assert.equal(openStore(box).state('2026-12-22'), null);
  const s = started(box);
  s.saveSettings({ ...s.state('2026-12-15').settings, mode: 'weekday' });
  s.addSession(squat('one', '2026-12-15', 30));
  s.addSession(squat('two', '2026-12-22', 33));
  s.addSession(squat('two', '2026-12-22', 33));
  const st = openStore(box).state('2026-12-22');
  assert.equal(st.total, 2);
  assert.equal(st.today, 'tue');
  assert.equal(st.doneToday, true);
  assert.deepEqual(st.history.map((h) => h.prs), [['Goblet squats'], []]);
  assert.equal(st.records['weight:goblet squats'].gain, 10);
  s.removeSession('two');
  assert.equal(s.state('2026-12-22').total, 1);
  assert.throws(() => s.addSession({ ...squat('x', '2026-12-22', 30), sets: [] }), /at least one set/);
});
test('starting again does not wipe saved workouts', () => {
  const s = started();
  s.addSession(squat('one', '2026-12-15', 30));
  s.begin({ figure: 'man', level: 'advanced' });
  assert.equal(s.state('2026-12-15').total, 1);
});
test('a backup restores exactly, and a bad file changes nothing', () => {
  const s = started();
  s.addSession(squat('one', '2026-12-15', 30));
  s.saveCheckin({ date: '2026-12-15', pushups: 12 });
  s.saveStart('2026-12-14');
  const file = s.backup(), other = openStore(memory());
  other.restore(file);
  assert.equal(other.backup(), file);
  for (const bad of ['nope', '{}', 'null', file.replace('"goal": 5', '"goal": 50'), file.replace('"id": "one"', '"id": "<b>"')]) assert.throws(() => other.restore(bad), Error);
  assert.equal(other.backup(), file);
});
test('removing a workout from the plan clears it from the week', () => {
  const s = started();
  s.saveSettings({ ...s.state('2026-12-21').settings, mode: 'weekday' });
  s.savePlan({ ...plan, days: plan.days.filter((d) => d.id !== 'mon') });
  assert.equal(s.state('2026-12-21').today, null);
});
test('a full phone reports the failure', () => {
  const box = memory(), s = started(box);
  box.setItem = () => { throw new Error('quota'); };
  assert.throws(() => s.addSession(squat('one', '2026-12-15', 30)), /would not save/);
});
test('every offline file exists', () => {
  const list = /FILES = \[(.*?)\]/.exec(readFileSync(new URL('../sw.js', import.meta.url)))[1].match(/'([^']+)'/g).map((x) => x.slice(1, -1));
  for (const f of list) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
});

test('rotation moves on when a workout is finished or skipped, and wraps', () => {
  const s = started(), day = '2026-12-26';
  assert.equal(s.state(day).today, 'mon');
  s.skip('mon');
  assert.equal(s.state(day).today, 'tue');
  assert.equal(s.state(day).total, 0);
  s.addSession(squat('one', day, 30, 'tue'));
  assert.equal(s.state(day).today, 'wed');
  s.skip('sun');
  assert.equal(s.state(day).today, 'mon');
});
test('older saves switch to rotation once, keeping workouts and later choices', () => {
  const box = memory(), s = started(box);
  s.addSession(squat('one', '2026-12-26', 30, 'tue'));
  const old = JSON.parse(s.backup());
  delete old.rotated; delete old.skip; delete old.settings.pace; old.settings.mode = 'weekday';
  box.setItem('workout-tracker', JSON.stringify(old));
  const st = openStore(box).state('2026-12-26');
  assert.deepEqual([st.settings.mode, st.settings.pace, st.total, st.today], ['rotation', 4, 1, 'wed']);
  openStore(box).saveSettings({ ...st.settings, mode: 'weekday' });
  assert.equal(openStore(box).state('2026-12-26').settings.mode, 'weekday');
});
test('the pacer counts reps, switches sides and finishes', () => {
  const p = { reps: 2, sides: 2, secs: 4 }, at = (s) => { const x = paceAt(s * 1000, p); return [x.phase, x.side, x.rep]; };
  assert.deepEqual([0, 5, 7, 9, 13, 18, 25.9, 26].map(at), [['ready', 1, 0], ['go', 1, 1], ['back', 1, 1], ['go', 1, 2], ['switch', 1, 2], ['go', 2, 1], ['back', 2, 2], ['done', 2, 2]]);
  assert.equal(paceAt(13000, { ...p, sides: 1 }).phase, 'done');
});

test('a circuit does one set of each exercise before going round again', () => {
  const ex = (n) => ({ log: Array(n).fill({}) });
  assert.deepEqual(circuit([ex(3), ex(1), ex(2)]).map(({ i, j }) => `${i}${j}`), ['00', '10', '20', '01', '21', '02']);
  assert.deepEqual(circuit([]), []);
});
test('saves from before circuits get standard rests', () => {
  const box = memory(); started(box);
  const old = JSON.parse(box.getItem('workout-tracker'));
  delete old.settings.rest; delete old.settings.lap;
  box.setItem('workout-tracker', JSON.stringify(old));
  const { rest, lap } = openStore(box).state('2026-12-27').settings;
  assert.deepEqual([rest, lap], [15, 45]);
});
