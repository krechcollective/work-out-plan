import { LAPS, PACES, RESTS, openStore } from './store.js';
import { circuit, paceAt } from './logic.js';
import { FIGURES, findMove, picture, portrait, pose } from './moves.js';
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
function dots() {
  const n = dayNo(), hit = Array.from({ length: 40 }, (_, i) => trained(S, iso(Date.parse(S.start) + i * 86400000)));
  return `<div class="card"><div class="row"><b>Days trained</b><span class="mute">${hit.filter(Boolean).length} of 40</span></div><div class="dots" aria-hidden="true">${hit.map((h, i) => `<i class="${h ? 'on' : i + 1 === n ? 'now' : ''}"></i>`).join('')}</div></div>`;
}
const pickFigure = (now) => `<fieldset class="pick"><legend>Show exercises as a</legend>${Object.entries(FIGURES).map(([k, n]) => `<label><input type="radio" name="figure" value="${k}" required ${k === now ? 'checked' : ''}>${portrait(k)}${n}</label>`).join('')}</fieldset>`;
let S, tab = 'today', draftPlan;
const store = openStore(localStorage);

let toastId;
function toast(m) { $('#toast').textContent = m; clearTimeout(toastId); toastId = setTimeout(() => ($('#toast').textContent = ''), 5000); }
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };
function load() { S = store.state(today()); if (S) render(); else showWelcome(); }

// The unfinished workout, so closing the app loses nothing.
const DRAFT = 'workout-tracker-draft';
const getW = () => JSON.parse(localStorage.getItem(DRAFT) || 'null');
const putW = (w) => w ? localStorage.setItem(DRAFT, JSON.stringify(w)) : localStorage.removeItem(DRAFT);

/* Timer: runs off the clock, so it stays right if the phone sleeps. */
let T, audio, awake;
function beep(hz = 880, secs = 0.5, buzz = [200, 100, 200]) {
  navigator.vibrate?.(buzz);
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = hz; g.gain.value = 0.2; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + secs);
}
const wakeAudio = () => { audio ??= new AudioContext(); audio.resume(); };
// Keeps the screen on while a timer or the player is running.
function stayAwake() {
  if (awake) return;
  navigator.wakeLock?.request('screen').then((l) => { if (T || P) { awake = l; l.onrelease = () => { if (awake === l) awake = null; }; } else l.release(); }, () => {});
}
function letSleep() { if (!T && !P) { awake?.release(); awake = null; } }
function stopTimer() { clearInterval(T?.id); T = null; $('#timer').hidden = true; letSleep(); }
function startTimer(label, secs, done) {
  if (!secs) return stopTimer();
  let end = Date.now() + secs * 1000;
  $('#tlabel').textContent = label;
  $('#tadd').onclick = () => { end += 15000; tick(); };
  const tick = () => {
    const left = Math.ceil((end - Date.now()) / 1000);
    $('#tleft').textContent = clock(Math.max(left, 0));
    if (left <= 0) { stopTimer(); beep(); done?.(); }
  };
  wakeAudio(); clearInterval(T?.id);
  T = { id: setInterval(tick, 250) };
  $('#timer').hidden = false; stayAwake(); tick();
}
$('#tstop').onclick = stopTimer;

/* The full-screen player: one set of each exercise, then round again. */
const PI = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M18 6l-9 6 9 6zM6 6v12"/>', skip: '<path d="M6 6l9 6-9 6zM18 6v12"/>',
  pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5l11 7-11 7z"/>',
};
const pbtn = (id, k, label) => `<button id="${id}" class="round" aria-label="${label}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PI[k]}</svg></button>`;
const unitOf = (e) => (e.type === 'time' ? 'sec' : 'reps');
const goalOf = (e, s) => +s.amount || s.goal || parseInt(e.target, 10) || 1;
// What to count for a set: reps at the chosen pace, or one long hold. Null means there is nothing to count.
function workPlan(e, s) {
  const sides = /each side/i.test(e.target) || /side plank/i.test(e.name) ? 2 : 1, reps = { sides, secs: S.settings.pace };
  if (e.type === 'time') return { hold: true, reps: 1, secs: goalOf(e, s), sides };
  if (e.type !== 'easy') return { ...reps, reps: goalOf(e, s) };
  const secs = easySecs(e.target), n = parseInt(e.target, 10);
  return secs ? { hold: true, reps: 1, secs, sides } : n > 0 ? { ...reps, reps: n } : null;
}
function setLine(e, s) {
  if (e.type === 'easy') return e.target;
  return `${goalOf(e, s)} ${unitOf(e)}${workPlan(e, s).sides === 2 ? ' each side' : ''}${e.type === 'weight' ? `, ${+s.weight || 0} lb` : ''}`;
}
let P;
const setAt = (n) => { const { i, j } = P.order[n], e = P.w.exercises[i]; return { i, j, e, s: e.log[j] }; };
const passed = () => (P.paused || Date.now()) - P.t0;

function openPlayer() {
  const w = getW(), order = circuit(w.exercises);
  let at = w.now ? Math.max(0, order.findIndex((o) => o.i === w.now.i && o.j === w.now.j)) : 0;
  while (at < order.length && w.exercises[order[at].i].log[order[at].j].done) at++;
  stopTimer(); wakeAudio(); stayAwake();
  P = { w, order, at };
  $('#player').hidden = false; view.inert = $('#nav').inert = true;
  setPhase(at < order.length ? 'ready' : 'end');
  P.id = setInterval(playTick, 100);
}
function closePlayer() {
  clearInterval(P?.id); P = null;
  $('#player').hidden = true; view.inert = $('#nav').inert = false;
  letSleep();
}
function setPhase(phase) {
  Object.assign(P, { phase, t0: Date.now(), paused: 0, mark: '' });
  if (P.at < P.order.length) P.w.now = P.order[P.at];
  putW(P.w); drawPlayer();
}
function toStep(n) {
  P.lap = n > 0 && n < P.order.length && P.order[n].j !== P.order[n - 1].j;
  P.secs = P.lap ? S.settings.lap : S.settings.rest;
  P.at = n;
  setPhase(n < P.order.length ? 'rest' : 'end');
}
function logSet(amount) {
  const { e, s, i, j } = setAt(P.at);
  if (e.type !== 'easy') s.amount = amount;
  if (e.type === 'weight') s.weight = Math.max(0, +s.weight || 0);
  s.done = true; P.did = { i, j }; beep();
  toStep(P.at + 1);
}
function pausePlayer(on) {
  if (!P || !['rest', 'work'].includes(P.phase) || !!P.paused === on) return;
  if (on) P.paused = Date.now(); else { P.t0 += Date.now() - P.paused; P.paused = 0; }
  drawPlayer();
}
// A walk keeps counting with the phone locked. Anything shorter waits for you.
const longHold = () => P.phase === 'work' && workPlan(setAt(P.at).e, setAt(P.at).s)?.secs >= 300;

function stepper(key, value, unit, name) {
  return `<div class="step"><button data-by="-1" data-k="${key}" aria-label="Less, ${esc(name)}">−</button><span><b>${value}</b> ${unit}</span><button data-by="1" data-k="${key}" aria-label="More, ${esc(name)}">+</button></div>`;
}
function didLine() {
  const e = P.did && P.w.exercises[P.did.i];
  if (!e || e.type === 'easy') return '';
  return `<div class="did"><span>${esc(e.name)} logged. Change it?</span>${stepper('did', e.log[P.did.j].amount, unitOf(e), `${e.name} logged`)}</div>`;
}
function drawPlayer() {
  const { w, order, at, phase } = P, box = $('#player'), who = S.settings.figure;
  box.className = phase === 'work' ? 'play' : '';
  if (phase === 'end') {
    const n = w.exercises.flatMap((e) => e.log).filter((s) => s.done).length;
    box.innerHTML = `<header>${pbtn('pclose', 'close', 'Close full screen')}</header><div class="pend"><strong>${n}</strong><span>${n === 1 ? 'set' : 'sets'} logged</span><h1 tabindex="-1">${esc(w.name)}</h1></div>${didLine()}<button class="go wide" id="pfin">Finish workout</button><button class="wide" id="plist">See all sets</button>`;
    $('#plist').onclick = $('#pclose').onclick; $('#pfin').onclick = finish;
  } else {
    const { j, e, s } = setAt(at), round = order.filter((o) => o.j === j), rounds = order.at(-1).j + 1, next = order[at + 1] && setAt(at + 1), plan = workPlan(e, s);
    const tag = phase === 'ready' ? (at ? 'Pick up where you left off' : 'First up') : P.lap ? `Round ${j} done. Next up` : 'Next up';
    box.innerHTML = `<header>${pbtn('pclose', 'close', 'Close full screen')}<div><b>Round ${j + 1} of ${rounds}</b><small>Exercise ${round.indexOf(order[at]) + 1} of ${round.length}</small></div></header>
    <div class="segs" aria-hidden="true">${order.map((o, n) => `<i class="${n < at ? 'on' : n === at ? 'now' : ''}"></i>`).join('')}</div>
    <p class="tag" id="pcap">${P.paused ? 'Paused' : phase === 'work' ? (plan?.hold ? 'Hold' : 'Go') : tag}</p>
    <div class="stage">${pose(e.name, who, 0)}${pose(e.name, who, 1)}</div>
    <h1 tabindex="-1">${esc(e.name)}</h1>
    ${phase === 'ready' ? `<p class="lead">${at || e.type === 'easy' ? esc(setLine(e, s)) : 'Warm up for 4–5 minutes, then tap Start.'}</p>` : `<div class="count"><strong id="pnum"></strong><span id="pof"></span></div>`}
    ${phase === 'work'
    ? `<div class="next">${next ? `${pose(next.e.name, who, 1)}<div><small>${next.j !== j ? `Next, round ${next.j + 1}` : 'Next'}</small><b>${esc(next.e.name)}</b><small>${esc(setLine(next.e, next.s))}</small></div>` : '<div><small>Next</small><b>Nothing, this is the last one</b></div>'}</div>`
    : `${e.note ? `<p class="lead">${esc(e.note)}</p>` : ''}${e.type === 'easy' ? '' : `<div class="steps">${stepper('amount', goalOf(e, s), unitOf(e) + (plan.sides === 2 ? ' a side' : ''), e.name)}${e.type === 'weight' ? stepper('weight', +s.weight || 0, 'lb', `${e.name} weight`) : ''}</div>`}${phase === 'rest' ? didLine() : ''}`}
    <button class="go wide" id="pmain">${phase === 'work' ? 'Done' : phase === 'rest' ? 'Start now' : 'Start'}</button>
    <footer>${pbtn('pback', 'back', 'Previous exercise')}${phase === 'ready' ? '' : pbtn('ppause', P.paused ? 'play' : 'pause', P.paused ? 'Resume' : 'Pause')}${pbtn('pskip', 'skip', 'Skip this exercise')}</footer>`;
    showPose(phase === 'work' && plan?.hold ? 1 : phase === 'work' ? 0 : 1);
    $('#pback').disabled = !at;
    $('#pback').onclick = () => { P.did = null; toStep(P.at - 1); };
    $('#pskip').onclick = () => { P.did = null; toStep(P.at + 1); };
    if ($('#ppause')) $('#ppause').onclick = () => { wakeAudio(); pausePlayer(!P.paused); };
    $('#pmain').onclick = () => {
      wakeAudio();
      if (P.phase !== 'work') { beep(880, 0.3); return setPhase('work'); }
      // A hold stopped early logs the seconds held. Reps log as planned and can be changed on the next screen.
      const p = plan?.hold && paceAt(passed() + 5000, plan), held = p && p.left && p.phase !== 'switch' ? plan.secs - p.left : plan?.secs;
      logSet(plan?.hold ? Math.max(1, held) : goalOf(e, s));
    };
  }
  $('#pclose').onclick = () => { closePlayer(); render(); };
  if (phase === 'end') $('#plist').onclick = $('#pclose').onclick;
  box.querySelectorAll('[data-by]').forEach((b) => (b.onclick = () => {
    const { k, by } = b.dataset, at2 = k === 'did' ? P.did : order[at], e = w.exercises[at2.i], s = e.log[at2.j];
    if (k === 'weight') s.weight = Math.max(0, (+s.weight || 0) + by * 5);
    else s.amount = Math.max(1, goalOf(e, s) + by * (e.type === 'time' ? 5 : 1));
    putW(w); drawPlayer(); $(`#player [data-k=${k}][data-by="${by}"]`).focus();
  }));
  playTick(true);
}
function showPose(n) { const all = document.querySelectorAll('#player .stage svg'); all.forEach((x, k) => x.classList.toggle('off', all.length > 1 && k !== n)); }
function playTick(force) {
  if (!P || (P.paused && force !== true) || !['rest', 'work'].includes(P.phase)) return;
  const num = $('#pnum'), of = $('#pof');
  if (P.phase === 'rest') {
    const left = Math.ceil(P.secs - passed() / 1000);
    if (left <= 0) { beep(880, 0.3); return setPhase('work'); }
    num.textContent = left; of.textContent = 'seconds rest';
    if (left <= 3 && P.mark !== left && !P.paused) beep(520, 0.12, 30);
    P.mark = left;
    return;
  }
  const { e, s } = setAt(P.at), plan = workPlan(e, s);
  if (!plan) { num.textContent = ''; of.textContent = e.target; return; }
  const p = paceAt(passed() + 5000, plan), side = plan.sides === 2 ? `, side ${p.side} of 2` : '';
  if (p.phase === 'done') return logSet(plan.hold ? plan.secs : plan.reps);
  const turn = p.phase === 'switch', caps = findMove(e.name)?.frames;
  num.textContent = plan.hold && !turn ? (p.left > 99 ? clock(p.left) : p.left) : turn ? p.left : p.rep;
  of.textContent = turn ? 'seconds' : plan.hold ? `seconds left${side}` : `of ${plan.reps} reps${side}`;
  if (P.paused) return;
  // Timed moves such as mountain climbers swap pictures each second; still holds do not.
  const moving = plan.hold && caps?.length > 1;
  if (moving && !turn) showPose(p.left % 2);
  const mark = turn ? 'switch' : plan.hold ? `hold${p.side}` : `${p.phase}${p.rep}${p.side}`;
  if (mark === P.mark) return;
  P.mark = mark;
  $('#pcap').textContent = turn ? 'Switch sides' : moving ? 'Keep moving' : plan.hold ? caps?.[0]?.cap ?? 'Hold' : p.phase === 'go' ? caps?.[1]?.cap ?? 'Go' : 'Return';
  if (turn) return beep();
  if (!plan.hold) showPose(p.phase === 'go' ? 1 : 0);
  beep(p.phase === 'back' ? 520 : 880, 0.12, p.phase === 'back' ? 30 : 60);
}

const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
async function restore(file) { if (file) { store.restore(await file.text()); tab = 'today'; load(); toast('Backup restored.'); } }

function showWelcome() {
  $('#nav').hidden = true; stopTimer(); document.body.className = 'welcome';
  view.innerHTML = `<h1>40-Day<br><b>Workout</b></h1><p>Your plan, timers and records, saved on this phone.</p>
    ${installed() ? '' : '<div class="card"><b>Add it to your home screen first</b><p>iPhone: in Safari, tap Share, then Add to Home Screen. Android: in Chrome, open the menu, then Add to Home screen. Then open it from the new icon and set up there.</p></div>'}
    <form class="card">${pickFigure()}<label>My level<select name="level">${Object.entries(LEVELS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
    <button class="go wide">Get started</button></form>
    <label class="file">Restore a backup<input type="file" id="restore" accept=".json,application/json"></label>`;
  $('form').onsubmit = guard((e) => { e.preventDefault(); store.begin(Object.fromEntries(new FormData(e.target))); navigator.storage?.persist?.(); tab = 'today'; scrollTo(0, 0); load(); });
  $('#restore').onchange = guard((e) => restore(e.target.files[0]));
}

function render() {
  document.body.className = '';
  $('#nav').hidden = false;
  $('#nav').innerHTML = [['today', 'Today'], ['records', 'Records'], ['history', 'History'], ['plan', 'Plan'], ['settings', 'Settings']]
    .map(([k, n]) => `<button data-tab="${k}" aria-label="${n}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}${k === tab ? `<span>${n}</span>` : ''}</button>`).join('');
  document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = guard(() => { tab = b.dataset.tab; draftPlan = null; scrollTo(0, 0); load(); })));
  ({ today: showToday, records: showRecords, history: showHistory, plan: showPlan, settings: showSettings })[tab]();
}

const lastSets = (ex) => { for (const h of S.history) { const s = h.sets.filter((x) => x.exercise.toLowerCase() === ex.name.toLowerCase() && (x.type === ex.type || (ex.type === 'weight' && x.type === 'reps'))); if (s.length) return s; } return []; };

function begin(id) {
  const day = S.plan.days.find((d) => d.id === id);
  putW({ clientId: `${Date.now()}-${Math.random().toString(36).slice(2)}`, dayId: id, name: day.name, date: today(), started: Date.now(),
    tip: day[S.settings.level], exercises: day.exercises.map((e) => { const last = lastSets(e), l = e[S.settings.level]; return { name: e.name, type: e.type, rest: e.rest, ...l, last: last.map(setText).join(', '), log: Array.from({ length: l.sets }, (_, i) => ({ weight: (last[i] ?? last.at(-1))?.weight ?? 30, amount: e.type === 'easy' ? 1 : '', goal: last[i]?.amount, done: false })) }; }) });
  scrollTo(0, 0); render(); openPlayer();
}

function showToday() {
  if (getW()) return showWorkout();
  const m = S, n = dayNo(), phase = PHASES.find(([end]) => n <= end), at = S.plan.days.findIndex((d) => d.id === m.today), day = S.plan.days[at];
  const turns = m.settings.mode === 'rotation', count = S.plan.days.length, then = S.plan.days[(at + 1) % count];
  view.innerHTML = `${weekStrip(m)}
  ${n > 0 && phase ? `<div class="hero"><strong>${n}</strong><span>Day of 40</span></div>` : ''}
  <div class="tiles"><div class="card"><small class="mute">This week</small><b>${m.thisWeek} of ${m.settings.goal}</b></div><div class="card"><small class="mute">Streak</small><b>${m.streak} ${m.streak === 1 ? 'week' : 'weeks'}</b></div></div>
  <div class="card clay">${n > 0 && phase ? `<h3>${phase[1]}</h3><p>${phase[2]}</p>${n === 1 || n === 40 ? '<p>Check-in day: record your numbers in Records.</p>' : ''}` : n > 40 ? '<h3>40 days complete</h3><p>Compare your check-ins in Records. Set a new start date in Settings to go again.</p>' : S.start ? `<h3>The challenge starts ${nice(S.start)}</h3>` : '<h3>Your 40-day challenge</h3><p>This starts your day counter.</p><button class="wide go" id="day1">Make today day 1</button>'}</div>
  <h1>${m.doneToday ? 'Done for today' : day ? esc(day.name) : 'Rest day'}</h1>
  ${day ? `<div class="card">${m.doneToday ? `<p>${m.settings.mode === 'weekday' ? 'On today’s schedule' : 'Up next'}: <b>${esc(day.name)}</b></p>` : ''}${day.exercises.map((e) => `<details class="ex"><summary><span>${esc(e.name)}</span><span class="mute">${esc(goalText(e, e[m.settings.level]))}</span></summary>${picture(e.name, S.settings.figure)}</details>`).join('')}
  <p></p><button class="wide ${m.doneToday ? '' : 'go'}" id="start">${m.doneToday ? 'Do it anyway' : 'Start workout'}</button>
  ${day.exercises.some((e) => e.type !== 'easy') ? `<p class="mute turn">${Math.max(...day.exercises.map((e) => e[m.settings.level].sets))} rounds: one set of each, then go again.</p>` : ''}${turns && count > 1 ? `<p></p><button class="wide" id="skip">Skip this one</button><p class="mute turn">Workout ${at + 1} of ${count} in your rotation. Then: ${esc(then.name)}</p>` : ''}</div>` : ''}
  <h2>Pick a different workout</h2><div class="row"><select id="swap" aria-label="Workout">${S.plan.days.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}</select><button id="go">Start</button></div>`;
  if ($('#day1')) $('#day1').onclick = guard(async () => { store.saveStart(today()); load(); });
  if (day) $('#start').onclick = () => begin(day.id);
  if ($('#skip')) $('#skip').onclick = guard(() => { store.skip(day.id); load(); toast(`Skipped. Next: ${S.plan.days.find((d) => d.id === S.today).name}`); });
  $('#go').onclick = () => begin($('#swap').value);
}

function showWorkout() {
  const w = getW();
  view.innerHTML = `<h1>${esc(w.name)}</h1>${w.tip ? `<p>${esc(w.tip)}</p>` : ''}<button class="go wide" id="full">${w.now ? 'Continue' : 'Start'} full screen</button><p class="mute lead">Or log sets yourself below, in any order.</p>
  ${w.exercises.some((e) => e.type !== 'easy') ? '<details class="card"><summary><b>Warm-up, 4–5 minutes</b></summary><p>March in place, arm circles, hip hinges, easy bodyweight squats and gentle reverse lunges.</p></details>' : ''}
  ${w.exercises.map((e, i) => `<section class="card"><h3>${esc(e.name)}</h3><small class="mute">${esc(goalText(e))}${e.last && e.type !== 'easy' ? ` · Last time ${esc(e.last)}` : ''}</small>${e.note ? `<p>${esc(e.note)}</p>` : ''}${picture(e.name, S.settings.figure)}
  ${e.log.map((s, j) => `<div class="set ${e.type === 'weight' ? '' : 'two'} ${s.done ? 'done' : ''}" data-i="${i}" data-j="${j}"><span>${j + 1}</span>
    ${e.type === 'weight' ? `<input data-f="weight" type="number" inputmode="decimal" min="0" step="any" placeholder="lb" aria-label="${esc(e.name)} set ${j + 1} weight in pounds" value="${s.weight}">` : ''}
    ${e.type === 'easy' ? '<span></span>' : `<input data-f="amount" type="number" inputmode="numeric" min="1" step="1" placeholder="${e.type === 'time' ? 'sec' : 'reps'}" aria-label="${esc(e.name)} set ${j + 1} ${e.type === 'time' ? 'seconds' : 'reps'}" value="${s.amount}">`}
    ${e.type === 'time' || (e.type === 'easy' && easySecs(e.target)) ? '<button data-act="time">Time</button>' : e.type !== 'weight' ? '<span></span>' : ''}
    <button data-act="done" class="${s.done ? 'go' : ''}" aria-pressed="${s.done}">${s.done ? 'Done' : 'Log'}</button></div>`).join('')}
  <p></p><button data-add="${i}">Add a set</button></section>`).join('')}
  <button class="go wide" id="finish">Finish workout</button><p></p><button class="wide bad" id="quit">Discard workout</button>`;
  view.querySelectorAll('.set').forEach((row) => {
    const { i, j } = row.dataset, e = w.exercises[i], s = e.log[j], here = () => tab === 'today' && getW()?.clientId === w.clientId;
    row.querySelectorAll('input').forEach((inp) => (inp.oninput = () => { s[inp.dataset.f] = inp.value; putW(w); }));
    const complete = () => {
      if (!(Number.isInteger(+s.amount) && +s.amount > 0) || (e.type === 'weight' && !(+s.weight >= 0))) return toast(e.type === 'weight' ? 'Enter reps first. Use 0 lb for bodyweight.' : `Enter ${e.type === 'time' ? 'seconds' : 'reps'} first.`);
      s.done = true; putW(w); showWorkout(); startTimer(`Rest after ${e.name}`, e.rest);
    };
    $('[data-act=done]', row).onclick = () => { if (s.done) { s.done = false; putW(w); showWorkout(); } else complete(); };
    if ($('[data-act=time]', row)) $('[data-act=time]', row).onclick = () => {
      const secs = e.type === 'easy' ? easySecs(e.target) : parseInt(s.amount || e.target, 10);
      if (!(secs > 0)) return toast('Enter seconds first.');
      startTimer(e.name, secs, () => { if (e.type === 'time') s.amount = secs; if (here()) complete(); });
    };
  });
  view.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => { const l = w.exercises[b.dataset.add].log; l.push({ weight: l.at(-1)?.weight ?? 30, amount: w.exercises[b.dataset.add].type === 'easy' ? 1 : '', done: false }); putW(w); showWorkout(); }));
  $('#quit').onclick = () => { if (confirm('Discard this workout?')) { putW(null); stopTimer(); render(); } };
  $('#finish').onclick = finish;
  $('#full').onclick = openPlayer;
}
const finish = guard(async () => {
  const w = getW();
  if (!w) return;
  const sets = w.exercises.flatMap((e) => e.log.filter((s) => s.done).map((s) => ({ exercise: e.name, type: e.type === 'weight' && !+s.weight ? 'reps' : e.type, weight: e.type === 'weight' ? +s.weight : 0, amount: +s.amount })));
  if (!sets.length) return toast('Log at least one set first.');
  const left = w.exercises.reduce((n, e) => n + e.log.filter((s) => !s.done).length, 0);
  if (left && !confirm(`${left} ${left === 1 ? 'set is' : 'sets are'} not logged. Finish anyway?`)) return;
  store.addSession({ id: w.clientId, dayId: w.dayId, name: w.name, date: w.date, minutes: Math.round((Date.now() - w.started) / 60000), sets });
  putW(null); stopTimer(); closePlayer(); load(); scrollTo(0, 0);
  const { prs } = S.history.find((h) => h.id === w.clientId);
  toast(prs.length ? `New record: ${prs.join(', ')}` : 'Workout saved.');
});

function showRecords() {
  const all = Object.values(S.records).sort((a, b) => a.exercise.localeCompare(b.exercise));
  const avg = all.length ? Math.round(all.reduce((n, r) => n + r.gain, 0) / all.length * 10) / 10 : 0;
  const a = S.checkins[0], b = S.checkins.at(-1), two = a !== b;
  view.innerHTML = `<h1>Records</h1><p class="mute">Improvement compares your best with your first session of each exercise.</p>
  <div class="hero"><strong>${Math.round(avg)}%</strong><span>Average improvement</span></div>
  <div class="tiles"><div class="card"><small class="mute">Workouts</small><b>${S.total}</b></div><div class="card"><small class="mute">Streak</small><b>${S.streak} ${S.streak === 1 ? 'week' : 'weeks'}</b></div></div>
  ${S.start ? dots() : ''}<h2>Best by exercise</h2>${all.length ? `<div class="card"><table>${all.map((r) => `<tr><th scope="row">${esc(r.exercise)}</th><td>${setText(r)}${r.type === 'weight' ? `<br><small class="mute">Est. max ${Math.round(r.best)} lb</small>` : ''}</td><td class="gain ${r.gain ? 'win' : 'mute'}">+${r.gain}%</td></tr>`).join('')}</table></div>` : '<p>Finish a workout to set your first records.</p>'}
  <h2>Day 1 and day 40 check-in</h2>${a ? `<div class="card"><table><tr><th></th><th scope="col">${nice(a.date)}</th>${two ? `<th scope="col">${nice(b.date)}</th>` : ''}</tr>${Object.keys(CHECKIN).filter((k) => a[k] || b[k]).map((k) => `<tr><th scope="row">${CHECKIN[k]}</th><td>${a[k] ?? '–'}</td>${two ? `<td>${b[k] ?? '–'}</td>` : ''}</tr>`).join('')}</table></div>` : ''}
  <form class="card"><div class="grid">${Object.entries(CHECKIN).map(([k, n]) => `<label>${n}<input name="${k}" type="number" min="0" step="any" inputmode="decimal" value="${S.checkins.find((c) => c.date === today())?.[k] ?? ''}"></label>`).join('')}</div><button class="go wide">Save today’s check-in</button></form>`;
  $('form').onsubmit = guard((e) => { e.preventDefault(); const d = { date: today() }; for (const k of Object.keys(CHECKIN)) if (e.target[k].value) d[k] = +e.target[k].value; store.saveCheckin(d); load(); toast('Check-in saved.'); });
}

function showHistory() {
  view.innerHTML = `<h1>History</h1>
  ${S.history.slice(0, 100).map((h) => `<details class="card"><summary><b>${esc(h.name)}</b> <span class="mute">${nice(h.date)}, ${h.minutes} min</span></summary>
    ${h.prs.length ? `<p class="win">New record: ${esc(h.prs.join(', '))}</p>` : ''}
    ${[...new Set(h.sets.map((s) => s.exercise))].map((n) => `<p><b>${esc(n)}</b><br>${h.sets.filter((s) => s.exercise === n).map(setText).join(', ')}</p>`).join('')}
    <button class="bad" data-del="${esc(h.id)}">Delete workout</button></details>`).join('') || '<p>No workouts logged yet.</p>'}`;
  view.querySelectorAll('[data-del]').forEach((b) => (b.onclick = guard(() => { if (confirm('Delete this workout? Your records will be recalculated.')) { store.removeSession(b.dataset.del); load(); } })));
}

function showPlan() {
  const p = (draftPlan ??= structuredClone(S.plan));
  view.innerHTML = `<h1>Plan</h1><p class="mute">The rotation runs from top to bottom, then starts again. Changes apply to your next workouts on this phone.</p><label>Plan name<input data-p="name" value="${esc(p.name)}"></label>
  ${p.days.map((d, i) => `<details class="card" data-d="${i}"><summary><b>${i + 1}. ${esc(d.name)}</b> <span class="mute">${d.exercises.length} exercises</span></summary>
    <div class="row"><button class="wide" data-mv="-1" ${i ? '' : 'disabled'}>Move earlier</button><button class="wide" data-mv="1" ${i < p.days.length - 1 ? '' : 'disabled'}>Move later</button></div>
    <label>Workout name<input data-dn value="${esc(d.name)}"></label>
    ${d.exercises.map((e, j) => `<fieldset class="card" data-e="${j}"><label>Exercise<input data-k="name" value="${esc(e.name)}"></label>
      <div class="grid"><label>Type<select data-k="type">${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Rest seconds (own order)<input data-k="rest" type="number" min="0" value="${e.rest}"></label>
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
    el.querySelectorAll('[data-mv]').forEach((b) => (b.onclick = () => { const to = i + +b.dataset.mv; p.days.splice(to, 0, p.days.splice(i, 1)[0]); redraw(to); }));
    $('[data-rd]', el).onclick = () => { p.days.splice(i, 1); redraw(-1); };
  });
  $('#ad').onclick = () => { p.days.push({ id: Date.now().toString(36), name: 'New workout', exercises: [] }); redraw(p.days.length - 1); };
  $('#save').onclick = guard(async () => { store.savePlan(p); draftPlan = null; load(); toast('Plan saved.'); });
}

function showSettings() {
  const s = S.settings;
  view.innerHTML = `<h1>Settings</h1><p class="mute">Saved on this phone only.</p>
  <form class="card">${pickFigure(s.figure)}<label>My level<select name="level">${Object.entries(LEVELS).map(([k, n]) => `<option value="${k}" ${k === s.level ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Choose my workout by<select name="mode"><option value="rotation">Next in rotation</option><option value="weekday" ${s.mode === 'weekday' ? 'selected' : ''}>Day of the week</option></select></label>
  <div id="week">${DAYS.map((d, i) => `<label>${d}<select name="d${i}"><option value="">Rest</option>${S.plan.days.map((x) => `<option value="${esc(x.id)}" ${s.week[i] === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`).join('')}</div>
  <label>Rep pace<select name="pace">${PACES.map((n) => `<option value="${n}" ${n === s.pace ? 'selected' : ''}>${n} seconds a rep${n === 6 ? ' (slow)' : n === 2 ? ' (fast)' : ''}</option>`).join('')}</select></label>
  <div class="grid"><label>Rest between exercises<select name="rest">${RESTS.map((n) => `<option value="${n}" ${n === s.rest ? 'selected' : ''}>${n} seconds</option>`).join('')}</select></label><label>Rest between rounds<select name="lap">${LAPS.map((n) => `<option value="${n}" ${n === s.lap ? 'selected' : ''}>${n} seconds</option>`).join('')}</select></label></div>
  <label>Workouts per week goal<input name="goal" type="number" min="1" max="7" required value="${s.goal}"></label><button class="go wide">Save settings</button></form>
  <div class="card"><label>Challenge day 1<input id="start" type="date" value="${S.start ?? ''}"></label><button id="setstart" class="wide">Save start date</button></div>
  <details class="card"><summary><b>Effort, food and safety</b></summary><p><b>Effort:</b> advanced, finish most sets with 1–2 good reps left. Beginner, keep 2–3 left. Rest longer whenever you need to.</p><p><b>Food:</b> about 1.6–2.2 g of protein per kg of body weight a day unless a clinician has advised otherwise, eating around maintenance or slightly above, with 7–9 hours of sleep.</p><p><b>Safety:</b> stop or change an exercise that causes joint pain, dizziness or unusual symptoms. Skip kettlebell presses and curls you cannot control. If you are pregnant, recently postpartum, injured or managing a condition, get individual guidance first.</p></details><div class="card"><b>Backup</b><p class="mute">Your workouts live only on this phone. Clearing browser data or removing the app deletes them, so save a copy now and then.</p><button id="backup" class="wide">Save a backup</button><label class="file">Restore a backup<input type="file" id="restore" accept=".json,application/json"></label></div>`;
  const f = $('form'), sync = () => ($('#week').hidden = f.mode.value !== 'weekday');
  f.mode.onchange = sync; sync();
  f.onsubmit = guard(async (e) => { e.preventDefault(); store.saveSettings({ mode: f.mode.value, level: f.level.value, figure: f.figure.value, goal: +f.goal.value, pace: +f.pace.value, rest: +f.rest.value, lap: +f.lap.value, week: DAYS.map((_, i) => f['d' + i].value || null) }); load(); toast('Settings saved.'); });
  $('#setstart').onclick = guard(async () => { store.saveStart($('#start').value); load(); toast('Start date saved.'); });
  $('#backup').onclick = guard(async () => {
    const file = new File([store.backup()], `workout-backup-${today()}.json`, { type: 'application/json' });
    // Phones offer the share sheet (Files, email); elsewhere it downloads.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  });
  $('#restore').onchange = guard(async (e) => { if (e.target.files[0] && confirm('Replace everything on this phone with the backup?')) await restore(e.target.files[0]); e.target.value = ''; });
}

navigator.serviceWorker?.register('sw.js').catch(() => {});
// Coming back the next morning shows the new day.
let shown = today();
document.addEventListener('visibilitychange', () => {
  if (P) { if (!document.hidden) stayAwake(); else if (!longHold()) pausePlayer(true); } else if (T && !document.hidden) stayAwake();
  if (!document.hidden && shown !== today()) { shown = today(); if (S && tab === 'today' && !getW()) load(); } });
load();
