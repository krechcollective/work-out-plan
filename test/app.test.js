import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { readFileSync } from 'node:fs';
import { findMove, picture } from '../public/moves.js';
import { weekly, pickDay, records, checkPlan } from '../logic.js';

test('streaks ignore an unfinished current week and break on a miss', () => {
  const d = ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16', '2026-12-22'];
  assert.deepEqual(weekly(d, '2026-12-26', 2), { thisWeek: 1, streak: 2 });
  assert.equal(weekly(d.slice(0, 2), '2026-12-26', 2).streak, 0);
});
test('workout picking', () => {
  const plan = { days: [{ id: 'a' }, { id: 'b' }] }, r = { mode: 'rotation' };
  assert.equal(pickDay(plan, r, undefined, '2026-12-26'), 'a');
  assert.equal(pickDay(plan, r, 'a', '2026-12-26'), 'b');
  assert.equal(pickDay(plan, r, 'b', '2026-12-26'), 'a');
  const w = { mode: 'weekday', week: ['b', null, null, null, null, null, null] };
  assert.equal(pickDay(plan, w, 'a', '2026-12-21'), 'b');
  assert.equal(pickDay(plan, w, 'a', '2026-12-22'), null);
});
test('improvement is measured from the best set of the first session', () => {
  const s = (session_id, weight) => ({ session_id, weight, amount: 1, type: 'weight', exercise: 'Squat', date: '' });
  assert.equal(records([s(1, 80), s(1, 100), s(2, 110)])['weight:squat'].gain, 10);
});
test('the shipped plan is valid and every exercise has a picture', () => {
  const p = JSON.parse(readFileSync(new URL('../plan.json', import.meta.url)));
  assert.equal(checkPlan(p), null);
  assert.equal(p.days.length, 7);
  for (const d of p.days) for (const e of d.exercises) for (const who of ['woman', 'man']) {
    assert.ok(findMove(e.name), e.name);
    assert.doesNotMatch(picture(e.name, who), /NaN|undefined/, e.name);
  }
});
test('a kettlebell pressed overhead is drawn above the hand', () => {
  for (const f of findMove('Single-arm KB floor press').frames) assert.equal(f.kb[2], 1);
});
test('plan validation', () => assert.match(checkPlan({ name: 'x', days: [{ id: 'a', name: 'A', exercises: [] }] }), /needs 1/));

test('accounts, logging, records and privacy over HTTP', async (t) => {
  const srv = createApp(':memory:').listen(0);
  t.after(() => srv.close());
  const base = `http://localhost:${srv.address().port}/api/`;
  const call = async (path, data, cookie = '') => {
    const r = await fetch(base + path, { headers: { cookie, 'Content-Type': 'application/json' }, ...(data && { method: 'POST', body: JSON.stringify(data) }) });
    return { status: r.status, body: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] };
  };
  const date = new Date().toISOString().slice(0, 10), state = 'state?today=' + date;
  assert.equal((await call(state)).status, 401);
  const a = await call('signup', { name: 'One', password: 'password1', figure: 'woman' });
  assert.equal((await call('signup', { name: 'Two', password: 'password2', invite: 'WRONG', figure: 'woman' })).status, 403);
  const { invite } = (await call(state, null, a.cookie)).body;
  const b = await call('signup', { name: 'Two', password: 'password2', invite, figure: 'woman' });
  assert.equal(b.status, 200);
  assert.equal((await call('signup', { name: 'Three', password: 'password3', invite, figure: 'woman' })).status, 403);
  assert.equal((await call('login', { name: 'one', password: 'nope' })).status, 401);
  assert.equal((await call('login', { name: 'one', password: 'password1', figure: 'woman' })).status, 200);

  const w = (clientId, weight) => ({ clientId, dayId: 'mon', date, minutes: 30, sets: [{ exercise: 'Goblet Squat', type: 'weight', weight, amount: 10 }] });
  assert.deepEqual((await call('sessions', w('1', 50), a.cookie)).body.prs, []);
  assert.deepEqual((await call('sessions', w('2', 55), a.cookie)).body.prs, ['Goblet Squat']);
  await call('sessions', w('2', 55), a.cookie);
  const seen = (await call(state, null, b.cookie)).body.people[0];
  assert.equal(seen.total, 2);
  assert.equal(seen.today, ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(date).getUTCDay()]);
  assert.equal(seen.settings.level, 'advanced');
  assert.equal((await call('settings', { ...seen.settings, figure: 'man' }, a.cookie)).status, 200);
  assert.equal((await call('settings', { ...seen.settings, figure: 'x' }, a.cookie)).status, 400);
  assert.equal((await call(state, null, b.cookie)).body.people[0].settings.figure, 'man');
  await call('checkins', { date, weight: 180, pushups: 30 }, a.cookie);
  assert.deepEqual((await call(state, null, b.cookie)).body.people[0].checkins, [{ date, pushups: 30 }]);
  assert.equal((await call(state, null, a.cookie)).body.people[0].checkins[0].weight, 180);
  assert.equal((await call('challenge', { start: date }, b.cookie)).status, 200);
  assert.equal(seen.records['weight:goblet squat'].gain, 10);
  assert.equal(seen.pass, undefined);
  assert.equal((await call('sessions/delete', { id: seen.history[0].id }, b.cookie)).status, 404);
  assert.equal((await call('sessions', { ...w('3', 0) }, a.cookie)).status, 400);
});
