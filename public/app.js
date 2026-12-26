import { FIGURES, picture, portrait } from './moves.js';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const view = $('#view');
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TYPES = { weight: 'Weight and reps', reps: 'Bodyweight reps', time: 'Timed hold', easy: 'Recovery (just tick it off)' };
const LEVELS = { advanced: 'Advanced', beginner: 'Beginner' };
const PHASES = [[7, 'Baseline', 'Learn the movements, choose the right variations and find comfortable starting reps.'], [14, 'Consistency', 'Add reps where form stays strong. Keep 2–3 good reps in reserve.'], [21, 'More stimulus', 'Add reps, or one set on selected exercises. Try a 3-second lowering phase.'], [28, 'More difficulty', 'Use harder bodyweight variations, a fuller comfortable range and controlled pauses.'], [35, 'Strength push', 'Work closer to fatigue on safe exercises, without forcing poor reps.'], [40, 'Finish strong', 'Keep your technique and compare with day one. Do not max out every day.']];
const CHECKIN = { weight: 'Body weight (lb)', waist: 'Waist (in)', hips: 'Hips (in)', pushups: 'Max quality push-ups', squats: 'Goblet squat reps', plank: 'Plank (seconds)' };
const BODY = ['weight', 'waist', 'hips'];
const dayNo = () => S.start ? Math.round((Date.parse(today()) - Date.parse(S.start)) / 86400000) + 1 : 0;
const goalText = (e, l = e) => `${l.sets} × ${l.target}${e.type === 'time' ? ' sec' : ''}`;
const easySecs = (t) => { const m = /(\d+)[^a-z]*(sec|min)/.exec(t); return m ? m[1] * (m[2] === 'min' ? 60 : 1) : 0; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const nice = (d) => new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const setText = (s) => s.type === 'easy' ? 'Done' : s.type === 'weight' ? `${s.weight} lb × ${s.amount}` : s.type === 'time' ? clock(s.amount) : `${s.amount} reps`;
const ICON = {
  today: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', records: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 13v4M8 20h8M10 17h4"/>',
  history: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', plan: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
  settings: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
};
const icon = (k) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const trained = (p, d) => p.history.some((h) => h.date === d);
// Monday to Sunday around today, dipping toward the current day.
function weekStrip(p) {
  const t = Date.parse(today()), i = (new Date(t).getUTCDay() + 6) % 7;
  return `<ol class="week">${DAYS.map((n, j) => { const d = iso(t + (j - i) * 86400000), ok = trained(p, d); return `<li class="off${Math.min(Math.abs(j - i), 3)} ${ok ? 'did' : ''}" ${j === i ? 'aria-current="date"' : ''}><span>${n.slice(0, 3)}</span><b>${+d.slice(8)}</b>${ok ? '<i class="sr">trained</i>' : ''}</li>`; }).join('')}</ol>`;
}
function dots(p) {
  const n = dayNo(), hit = Array.from({ length: 40 }, (_, i) => trained(p, iso(Date.parse(S.start) + i * 86400000)));
  return `<div class="card"><div class="row"><b>${esc(p.name)}</b><span class="mute">${hit.filter(Boolean).length} of 40 days</span></div><div class="dots" aria-hidden="true">${hit.map((h, i) => `<i class="${h ? 'on' : i + 1 === n ? 'now' : ''}"></i>`).join('')}</div></div>`;
}
const pickFigure = (now) => `<fieldset class="pick"><legend>Show exercises as a</legend>${Object.entries(FIGURES).map(([k, n]) => `<label><input type="radio" name="figure" value="${k}" required ${k === now ? 'checked' : ''}>${portrait(k)}${n}</label>`).join('')}</fieldset>`;
let S, tab = 'today', draftPlan;
const me = () => S.people.find((p) => p.id === S.me);

let toastId;
function toast(m) { $('#toast').textContent = m; clearTimeout(toastId); toastId = setTimeout(() => ($('#toast').textContent = ''), 5000); }
async function api(path, data) {
  const r = await fetch('/api/' + path, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {});
  const v = await r.json();
  if (!r.ok) { if (r.status === 401 && S) { S = null; showLogin(); } throw new Error(v.error); }
  return v;
}
// Turns a failed save into a message; the workout stays on the phone.
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e instanceof TypeError ? 'No connection. Nothing was lost; try again.' : e.message); } };
async function load() { S = await api('state?today=' + today()); render(); }

// The unfinished workout is kept on this phone, per person, so a reload loses nothing.
const dkey = () => 'workout-' + S.me;
const getW = () => JSON.parse(localStorage.getItem(dkey()) || 'null');
const putW = (w) => w ? localStorage.setItem(dkey(), JSON.stringify(w)) : localStorage.removeItem(dkey());

/* Timer: runs off the clock, so it stays right if the phone sleeps. */
let T, audio;
function beep() {
  navigator.vibrate?.([200, 100, 200]);
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.5);
}
function startTimer(label, secs, done) {
  if (!secs) return;
  audio ??= new AudioContext(); audio.resume();
  clearInterval(T?.id);
  T = { end: Date.now() + secs * 1000, done, id: setInterval(tick, 250) };
  $('#tlabel').textContent = label; $('#timer').hidden = false; tick();
}
function stopTimer() { clearInterval(T?.id); T = null; $('#timer').hidden = true; }
function tick() {
  const left = Math.ceil((T.end - Date.now()) / 1000);
  $('#tleft').textContent = clock(Math.max(left, 0));
  if (left <= 0) { const { done } = T; stopTimer(); beep(); done?.(); }
}
$('#tadd').onclick = () => { T.end += 15000; tick(); };
$('#tstop').onclick = stopTimer;

async function showLogin() {
  $('#nav').hidden = true; stopTimer(); document.body.className = 'welcome';
  const { users } = await api('status');
  const form = (signup) => {
    view.innerHTML = `<h1>Workout<br><b>Duel</b></h1><p>${signup ? (users ? 'Join with the invite code your partner sees in Settings.' : 'Create the first account. You will get an invite code for your partner.') : 'Log in to see today’s workout.'}</p>
    <form class="card"><label>Name<input name="name" autocomplete="username" required maxlength="30"></label>
    <label>Password<input name="password" type="password" minlength="8" required autocomplete="${signup ? 'new-password' : 'current-password'}"></label>
    ${signup ? pickFigure() + `<label>${users ? 'Invite code' : 'Setup code (only if your server has one)'}<input name="invite" autocomplete="off" ${users ? 'required' : ''}></label>` : ''}
    <button class="go wide">${signup ? 'Create account' : 'Log in'}</button></form>
    ${users === 1 || (users === 0 && !signup) ? `<button id="flip" class="wide">${signup ? 'I already have an account' : 'Join with an invite code'}</button>` : ''}`;
    $('form').onsubmit = guard(async (e) => { e.preventDefault(); await api(signup ? 'signup' : 'login', Object.fromEntries(new FormData(e.target))); tab = 'today'; await load(); });
    if ($('#flip')) $('#flip').onclick = () => form(!signup);
  };
  form(users === 0);
}

function render() {
  document.body.className = '';
  $('#nav').hidden = false;
  $('#nav').innerHTML = [['today', 'Today'], ['records', 'Records'], ['history', 'History'], ['plan', 'Plan'], ['settings', 'Settings']]
    .map(([k, n]) => `<button data-tab="${k}" aria-label="${n}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}${k === tab ? `<span>${n}</span>` : ''}</button>`).join('');
  document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = guard(async () => { tab = b.dataset.tab; draftPlan = null; scrollTo(0, 0); await load(); })));
  ({ today: showToday, records: showRecords, history: showHistory, plan: showPlan, settings: showSettings })[tab]();
}

const lastSets = (ex) => { for (const h of me().history) { const s = h.sets.filter((x) => x.exercise.toLowerCase() === ex.name.toLowerCase() && (x.type === ex.type || (ex.type === 'weight' && x.type === 'reps'))); if (s.length) return s; } return []; };

function begin(id) {
  const day = S.plan.days.find((d) => d.id === id);
  putW({ clientId: `${Date.now()}-${Math.random().toString(36).slice(2)}`, dayId: id, name: day.name, date: today(), started: Date.now(),
    tip: day[me().settings.level], exercises: day.exercises.map((e) => { const last = lastSets(e), l = e[me().settings.level]; return { name: e.name, type: e.type, rest: e.rest, ...l, last: last.map(setText).join(', '), log: Array.from({ length: l.sets }, (_, i) => ({ weight: (last[i] ?? last.at(-1))?.weight ?? 30, amount: e.type === 'easy' ? 1 : '', done: false })) }; }) });
  scrollTo(0, 0); render();
}

function showToday() {
  if (getW()) return showWorkout();
  const m = me(), n = dayNo(), phase = PHASES.find(([end]) => n <= end), day = S.plan.days.find((d) => d.id === m.today);
  view.innerHTML = `${weekStrip(m)}
  ${n > 0 && phase ? `<div class="hero"><strong>${n}</strong><span>Day of 40</span></div>` : ''}
  <div class="tiles"><div class="card"><small class="mute">This week</small><b>${m.thisWeek} of ${m.settings.goal}</b></div><div class="card"><small class="mute">Streak</small><b>${m.streak} ${m.streak === 1 ? 'week' : 'weeks'}</b></div></div>
  <div class="card clay">${n > 0 && phase ? `<h3>${phase[1]}</h3><p>${phase[2]}</p>${n === 1 || n === 40 ? '<p>Check-in day: record your numbers in Records.</p>' : ''}` : n > 40 ? '<h3>40 days complete</h3><p>Compare your check-ins in Records. Set a new start date in Settings to go again.</p>' : S.start ? `<h3>The challenge starts ${nice(S.start)}</h3>` : '<h3>Your 40-day challenge</h3><p>This sets day 1 for both of you.</p><button class="wide go" id="day1">Make today day 1</button>'}</div>
  <h1>${m.doneToday ? 'Done for today' : day ? esc(day.name) : 'Rest day'}</h1>
  ${day ? `<div class="card">${m.doneToday ? `<p>${m.settings.mode === 'weekday' ? 'On today’s schedule' : 'Up next'}: <b>${esc(day.name)}</b></p>` : ''}${day.exercises.map((e) => `<details class="ex"><summary><span>${esc(e.name)}</span><span class="mute">${esc(goalText(e, e[m.settings.level]))}</span></summary>${picture(e.name, me().settings.figure)}</details>`).join('')}
  <p></p><button class="wide ${m.doneToday ? '' : 'go'}" id="start">${m.doneToday ? 'Do it anyway' : 'Start workout'}</button></div>` : ''}
  <h2>Pick a different workout</h2><div class="row"><select id="swap" aria-label="Workout">${S.plan.days.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}</select><button id="go">Start</button></div>
  <h2>This week</h2><div class="card">${S.people.map((p) => `<div class="row"><b>${esc(p.name)}</b><span>${p.thisWeek} of ${p.settings.goal}${p.doneToday ? ' · trained today' : ''}</span></div>`).join('')}
  ${S.invite ? `<p class="mute">Your partner can join with code <b>${S.invite}</b>.</p>` : ''}</div>`;
  if ($('#day1')) $('#day1').onclick = guard(async () => { await api('challenge', { start: today() }); await load(); });
  if (day) $('#start').onclick = () => begin(day.id);
  $('#go').onclick = () => begin($('#swap').value);
}

function showWorkout() {
  const w = getW();
  view.innerHTML = `<h1>${esc(w.name)}</h1>${w.tip ? `<p>${esc(w.tip)}</p>` : ''}<p class="mute">Tap Log after each set to save it and start your rest.</p>
  ${w.exercises.some((e) => e.type !== 'easy') ? '<details class="card"><summary><b>Warm-up, 4–5 minutes</b></summary><p>March in place, arm circles, hip hinges, easy bodyweight squats and gentle reverse lunges.</p></details>' : ''}
  ${w.exercises.map((e, i) => `<section class="card"><h3>${esc(e.name)}</h3><small class="mute">${esc(goalText(e))}${e.last && e.type !== 'easy' ? ` · Last time ${esc(e.last)}` : ''}</small>${e.note ? `<p>${esc(e.note)}</p>` : ''}${picture(e.name, me().settings.figure)}
  ${e.log.map((s, j) => `<div class="set ${e.type === 'weight' ? '' : 'two'} ${s.done ? 'done' : ''}" data-i="${i}" data-j="${j}"><span>${j + 1}</span>
    ${e.type === 'weight' ? `<input data-f="weight" type="number" inputmode="decimal" min="0" step="any" placeholder="lb" aria-label="${esc(e.name)} set ${j + 1} weight in pounds" value="${s.weight}">` : ''}
    ${e.type === 'easy' ? '<span></span>' : `<input data-f="amount" type="number" inputmode="numeric" min="1" step="1" placeholder="${e.type === 'time' ? 'sec' : 'reps'}" aria-label="${esc(e.name)} set ${j + 1} ${e.type === 'time' ? 'seconds' : 'reps'}" value="${s.amount}">`}
    ${e.type === 'time' || (e.type === 'easy' && easySecs(e.target)) ? '<button data-act="time">Time</button>' : e.type !== 'weight' ? '<span></span>' : ''}
    <button data-act="done" class="${s.done ? 'go' : ''}" aria-pressed="${s.done}">${s.done ? 'Done' : 'Log'}</button></div>`).join('')}
  <p></p><button data-add="${i}">Add a set</button></section>`).join('')}
  <button class="go wide" id="finish">Finish workout</button><p></p><button class="wide bad" id="quit">Discard workout</button>`;
  view.querySelectorAll('.set').forEach((row) => {
    const { i, j } = row.dataset, e = w.exercises[i], s = e.log[j];
    row.querySelectorAll('input').forEach((inp) => (inp.oninput = () => { s[inp.dataset.f] = inp.value; putW(w); }));
    const complete = () => {
      if (!(Number.isInteger(+s.amount) && +s.amount > 0) || (e.type === 'weight' && !(+s.weight >= 0))) return toast(e.type === 'weight' ? 'Enter reps first. Use 0 lb for bodyweight.' : `Enter ${e.type === 'time' ? 'seconds' : 'reps'} first.`);
      s.done = true; putW(w); showWorkout(); startTimer(`Rest after ${e.name}`, e.rest);
    };
    $('[data-act=done]', row).onclick = () => { if (s.done) { s.done = false; putW(w); showWorkout(); } else complete(); };
    if ($('[data-act=time]', row)) $('[data-act=time]', row).onclick = () => {
      const secs = e.type === 'easy' ? easySecs(e.target) : parseInt(s.amount || e.target, 10);
      if (!(secs > 0)) return toast('Enter seconds first.');
      startTimer(e.name, secs, () => { if (e.type === 'time') s.amount = secs; if (tab === 'today' && getW()?.clientId === w.clientId) complete(); });
    };
  });
  view.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => { const l = w.exercises[b.dataset.add].log; l.push({ weight: l.at(-1)?.weight ?? 30, amount: w.exercises[b.dataset.add].type === 'easy' ? 1 : '', done: false }); putW(w); showWorkout(); }));
  $('#quit').onclick = () => { if (confirm('Discard this workout?')) { putW(null); stopTimer(); render(); } };
  $('#finish').onclick = guard(async () => {
    const sets = w.exercises.flatMap((e) => e.log.filter((s) => s.done).map((s) => ({ exercise: e.name, type: e.type === 'weight' && !+s.weight ? 'reps' : e.type, weight: e.type === 'weight' ? +s.weight : 0, amount: +s.amount })));
    if (!sets.length) return toast('Log at least one set first.');
    const left = w.exercises.reduce((n, e) => n + e.log.filter((s) => !s.done).length, 0);
    if (left && !confirm(`${left} sets are not logged. Finish anyway?`)) return;
    $('#finish').disabled = true;
    try {
      const r = await api('sessions', { clientId: w.clientId, dayId: w.dayId, date: w.date, minutes: Math.round((Date.now() - w.started) / 60000), sets });
      putW(null); stopTimer(); await load(); scrollTo(0, 0);
      toast(r.prs.length ? `New record: ${r.prs.join(', ')}` : 'Workout saved.');
    } finally { if ($('#finish')) $('#finish').disabled = false; }
  });
}

function showRecords() {
  const P = S.people, keys = [...new Set(P.flatMap((p) => Object.keys(p.records)))].sort();
  const line = (label, f, show = f) => { const v = P.map(f), top = Math.max(...v); return `<tr><th scope="row">${label}</th>${P.map((p, i) => `<td class="${v[i] === top && v.some((x) => x !== top) ? 'win' : ''}">${show(p)}</td>`).join('')}</tr>`; };
  const avg = (p) => { const g = Object.values(p.records).map((r) => r.gain); return g.length ? Math.round(g.reduce((a, b) => a + b, 0) / g.length * 10) / 10 : 0; };
  const head = `<tr><th></th>${P.map((p) => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr>`;
  view.innerHTML = `<h1>Records</h1><p class="mute">Improvement compares each of you with your own first session, so it is a fair race.</p>
  <div class="card"><table>${head}${line('Average improvement', avg, (p) => avg(p) + '%')}${line('Week streak', (p) => p.streak)}${line('Total workouts', (p) => p.total)}</table></div>
  ${S.start ? `<h2>Days trained</h2>${P.map(dots).join('')}` : ''}<h2>Best by exercise</h2>${keys.length ? `<div class="card"><table>${head}${keys.map((k) => {
    const r = P.map((p) => p.records[k]), top = Math.max(...r.map((x) => x?.best ?? 0));
    return `<tr><th scope="row">${esc(r.find(Boolean).exercise)}</th>${r.map((x) => `<td>${x ? `<span class="${x.best === top && r.some((y) => y?.best !== top) ? 'win' : ''}">${setText(x)}</span><br><small class="mute">${x.type === 'weight' ? `Est. max ${Math.round(x.best)} lb, ` : ''}+${x.gain}%</small>` : '–'}</td>`).join('')}</tr>`;
  }).join('')}</table></div>` : '<p>Finish a workout to set your first records.</p>'}
  <h2>Day 1 and day 40 check-in</h2><p class="mute">Your partner sees the three fitness tests. Body measurements are visible only to you.</p>
  ${P.filter((p) => p.checkins.length).map((p) => { const a = p.checkins[0], b = p.checkins.at(-1), ks = Object.keys(CHECKIN).filter((k) => a[k] || b[k]); return `<div class="card"><b>${esc(p.name)}</b><table><tr><th></th><th>${nice(a.date)}</th>${a !== b ? `<th>${nice(b.date)}</th>` : ''}</tr>${ks.map((k) => `<tr><th scope="row">${CHECKIN[k]}</th><td>${a[k] ?? '–'}</td>${a !== b ? `<td>${b[k] ?? '–'}</td>` : ''}</tr>`).join('')}</table></div>`; }).join('')}
  <form class="card"><div class="grid">${Object.entries(CHECKIN).map(([k, n]) => `<label>${n}<input name="${k}" type="number" min="0" step="any" inputmode="decimal" value="${me().checkins.find((c) => c.date === today())?.[k] ?? ''}"></label>`).join('')}</div><button class="go wide">Save today’s check-in</button></form>`;
  $('form').onsubmit = guard(async (e) => { e.preventDefault(); const d = { date: today() }; for (const k of Object.keys(CHECKIN)) if (e.target[k].value) d[k] = +e.target[k].value; await api('checkins', d); await load(); toast('Check-in saved.'); });
}

let who;
function showHistory() {
  const p = S.people.find((x) => x.id === who) ?? me();
  view.innerHTML = `<h1>History</h1>${S.people.length > 1 ? `<div class="row">${S.people.map((x) => `<button class="wide ${x.id === p.id ? 'go' : ''}" data-who="${x.id}" aria-pressed="${x.id === p.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}
  ${p.history.map((h) => `<details class="card"><summary><b>${esc(h.name)}</b> <span class="mute">${nice(h.date)}, ${h.minutes} min</span></summary>
    ${h.prs.length ? `<p class="win">New record: ${esc(h.prs.join(', '))}</p>` : ''}
    ${[...new Set(h.sets.map((s) => s.exercise))].map((n) => `<p><b>${esc(n)}</b><br>${h.sets.filter((s) => s.exercise === n).map(setText).join(', ')}</p>`).join('')}
    ${p.id === S.me ? `<button class="bad" data-del="${h.id}">Delete workout</button>` : ''}</details>`).join('') || '<p>No workouts logged yet.</p>'}`;
  view.querySelectorAll('[data-who]').forEach((b) => (b.onclick = () => { who = +b.dataset.who; showHistory(); }));
  view.querySelectorAll('[data-del]').forEach((b) => (b.onclick = guard(async () => { if (confirm('Delete this workout? Your records will be recalculated.')) { await api('sessions/delete', { id: +b.dataset.del }); await load(); } })));
}

function showPlan() {
  const p = (draftPlan ??= structuredClone(S.plan));
  view.innerHTML = `<h1>Plan</h1><p class="mute">You both share this plan. Changes apply to your next workouts.</p><label>Plan name<input data-p="name" value="${esc(p.name)}"></label>
  ${p.days.map((d, i) => `<details class="card" data-d="${i}"><summary><b>${esc(d.name)}</b> <span class="mute">${d.exercises.length} exercises</span></summary>
    <label>Workout name<input data-dn value="${esc(d.name)}"></label>
    ${d.exercises.map((e, j) => `<fieldset class="card" data-e="${j}"><label>Exercise<input data-k="name" value="${esc(e.name)}"></label>
      <div class="grid"><label>Type<select data-k="type">${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Rest seconds<input data-k="rest" type="number" min="0" value="${e.rest}"></label>
      ${Object.entries(LEVELS).map(([l, n]) => `<label>${n} sets<input data-l="${l}" data-k="sets" type="number" min="1" value="${e[l].sets}"></label><label>${n} reps or seconds<input data-l="${l}" data-k="target" value="${esc(e[l].target)}"></label>`).join('')}</div><button class="bad" data-rm="${j}">Remove exercise</button></fieldset>`).join('')}
    <div class="row"><button data-ae>Add exercise</button><button class="bad" data-rd>Remove workout</button></div></details>`).join('')}
  <button class="wide" id="ad">Add workout</button><p></p><button class="go wide" id="save">Save plan</button>`;
  const redraw = (i) => { showPlan(); const d = $(`[data-d="${i}"]`); if (d) d.open = true; };
  $('[data-p]').oninput = (e) => (p.name = e.target.value);
  view.querySelectorAll('[data-d]').forEach((el) => {
    const i = +el.dataset.d, d = p.days[i];
    $('[data-dn]', el).oninput = (e) => (d.name = e.target.value);
    el.querySelectorAll('[data-e]').forEach((f) => f.querySelectorAll('[data-k]').forEach((inp) => (inp.oninput = () => { const k = inp.dataset.k, ex = d.exercises[f.dataset.e]; (inp.dataset.l ? ex[inp.dataset.l] : ex)[k] = k === 'sets' || k === 'rest' ? +inp.value : inp.value; })));
    el.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { d.exercises.splice(b.dataset.rm, 1); redraw(i); }));
    $('[data-ae]', el).onclick = () => { d.exercises.push({ name: '', type: 'weight', rest: 75, advanced: { sets: 3, target: '10-12' }, beginner: { sets: 2, target: '8-10' } }); redraw(i); };
    $('[data-rd]', el).onclick = () => { p.days.splice(i, 1); redraw(-1); };
  });
  $('#ad').onclick = () => { p.days.push({ id: Date.now().toString(36), name: 'New workout', exercises: [] }); redraw(p.days.length - 1); };
  $('#save').onclick = guard(async () => { await api('plan', p); draftPlan = null; await load(); toast('Plan saved.'); });
}

function showSettings() {
  const s = me().settings;
  view.innerHTML = `<h1>Settings</h1><p class="mute">Logged in as ${esc(me().name)}. These settings are yours alone.</p>
  <form class="card">${pickFigure(s.figure)}<label>My level<select name="level">${Object.entries(LEVELS).map(([k, n]) => `<option value="${k}" ${k === s.level ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Choose my workout by<select name="mode"><option value="rotation">Next in rotation</option><option value="weekday" ${s.mode === 'weekday' ? 'selected' : ''}>Day of the week</option></select></label>
  <div id="week">${DAYS.map((d, i) => `<label>${d}<select name="d${i}"><option value="">Rest</option>${S.plan.days.map((x) => `<option value="${esc(x.id)}" ${s.week[i] === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`).join('')}</div>
  <label>Workouts per week goal<input name="goal" type="number" min="1" max="7" required value="${s.goal}"></label><button class="go wide">Save settings</button></form>
  ${S.invite ? `<div class="card"><b>Invite your partner</b><p>They open this same address and enter code <b>${S.invite}</b>.</p></div>` : ''}<div class="card"><label>Challenge day 1 (shared by you both)<input id="start" type="date" value="${S.start ?? ''}"></label><button id="setstart" class="wide">Save start date</button></div>
  <details class="card"><summary><b>Effort, food and safety</b></summary><p><b>Effort:</b> advanced, finish most sets with 1–2 good reps left. Beginner, keep 2–3 left. Rest longer whenever you need to.</p><p><b>Food:</b> about 1.6–2.2 g of protein per kg of body weight a day unless a clinician has advised otherwise, eating around maintenance or slightly above, with 7–9 hours of sleep.</p><p><b>Safety:</b> stop or change an exercise that causes joint pain, dizziness or unusual symptoms. Skip kettlebell presses and curls you cannot control. If you are pregnant, recently postpartum, injured or managing a condition, get individual guidance first.</p></details><button class="wide" id="out">Log out</button>`;
  const f = $('form'), sync = () => ($('#week').hidden = f.mode.value !== 'weekday');
  f.mode.onchange = sync; sync();
  f.onsubmit = guard(async (e) => { e.preventDefault(); await api('settings', { mode: f.mode.value, level: f.level.value, figure: f.figure.value, goal: +f.goal.value, week: DAYS.map((_, i) => f['d' + i].value || null) }); await load(); toast('Settings saved.'); });
  $('#setstart').onclick = guard(async () => { await api('challenge', { start: $('#start').value }); await load(); toast('Start date saved.'); });
  $('#out').onclick = guard(async () => { await api('logout', {}); S = null; await showLogin(); });
}

load().catch(() => showLogin()).catch(() => { view.innerHTML = '<h1>Can’t reach the app</h1><p>Check your connection and reload.</p>'; });
