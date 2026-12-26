import http from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { LEVELS, checkPlan, checkSets, validDate, records, newRecords, weekly, pickDay } from './logic.js';

const root = dirname(fileURLToPath(import.meta.url));
const FILES = { '/': 'index.html', '/app.js': 'app.js', '/moves.js': 'moves.js', '/style.css': 'style.css', '/manifest.json': 'manifest.json', '/icon.svg': 'icon.svg', '/geist.woff2': 'geist.woff2' };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const BODY = ['weight', 'waist', 'hips'], TESTS = ['pushups', 'squats', 'plank'];
const MONTH = 30 * 86400000;
const hash = (t) => createHash('sha256').update(t).digest('hex');
const FIGURES = ['woman', 'man'];
const levels = (o, fn) => Object.fromEntries(LEVELS.map((l) => [l, fn(o[l])]));
class Bad extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export function createApp(dbPath) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE NOT NULL, salt TEXT NOT NULL, pass TEXT NOT NULL, settings TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS logins(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), day_id TEXT NOT NULL, day_name TEXT NOT NULL, date TEXT NOT NULL, minutes INTEGER NOT NULL, prs TEXT NOT NULL, UNIQUE(user_id, client_id));
    CREATE TABLE IF NOT EXISTS sets(id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, exercise TEXT NOT NULL, type TEXT NOT NULL, weight REAL NOT NULL, amount INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS checkins(user_id INTEGER NOT NULL REFERENCES users(id), date TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(user_id, date));
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
  const q = (sql) => db.prepare(sql);
  const meta = (k) => q('SELECT v FROM meta WHERE k=?').get(k)?.v;
  const setMeta = (k, v) => q('INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, v);
  if (!meta('plan')) setMeta('plan', readFileSync(join(root, 'plan.json'), 'utf8'));
  if (!meta('invite')) setMeta('invite', randomBytes(5).toString('hex').toUpperCase());
  const plan = () => JSON.parse(meta('plan'));
  const fails = new Map();

  const setRows = (uid) => q('SELECT s.*, x.date FROM sets s JOIN sessions x ON x.id=s.session_id WHERE x.user_id=? ORDER BY x.date, x.id, s.id').all(uid);

  function login(res, uid, secure) {
    const token = randomBytes(32).toString('hex');
    q('DELETE FROM logins WHERE expires<?').run(Date.now());
    q('INSERT INTO logins VALUES(?,?,?)').run(hash(token), uid, Date.now() + MONTH);
    res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${MONTH / 1000}${secure ? '; Secure' : ''}`);
    return { ok: true };
  }

  function person(u, today, mine) {
    const settings = { figure: 'woman', ...JSON.parse(u.settings) }; // accounts made before figures existed
    const sessions = q('SELECT * FROM sessions WHERE user_id=? ORDER BY date DESC, id DESC').all(u.id);
    const rows = setRows(u.id);
    const bySession = {};
    for (const r of rows) (bySession[r.session_id] ??= []).push({ exercise: r.exercise, type: r.type, weight: r.weight, amount: r.amount });
    return {
      id: u.id, name: u.name, settings, total: sessions.length,
      ...weekly(sessions.map((s) => s.date), today, settings.goal),
      today: pickDay(plan(), settings, sessions[0]?.day_id, today),
      doneToday: sessions.some((s) => s.date === today),
      records: records(rows),
      // Body measurements stay private to their owner; the fitness tests are shared.
      checkins: q('SELECT date, data FROM checkins WHERE user_id=? ORDER BY date').all(u.id).map((c) => {
        const d = JSON.parse(c.data);
        if (!mine) for (const k of BODY) delete d[k];
        return { ...d, date: c.date };
      }).filter((c) => Object.keys(c).length > 1),
      history: sessions.slice(0, 60).map((s) => ({ id: s.id, name: s.day_name, date: s.date, minutes: s.minutes, prs: JSON.parse(s.prs), sets: bySession[s.id] ?? [] })),
    };
  }

  const open = {
    'GET /api/status': () => ({ users: q('SELECT count(*) n FROM users').get().n }),
    'POST /api/signup': (b, { res, secure }) => {
      const n = q('SELECT count(*) n FROM users').get().n;
      if (n >= 2) throw new Bad(403, 'Both accounts are already set up.');
      // SETUP_CODE stops a stranger claiming the first account on a public address.
      const code = n === 0 ? process.env.SETUP_CODE : meta('invite');
      if (code && String(b.invite ?? '').trim().toUpperCase() !== code.toUpperCase()) throw new Bad(403, n === 0 ? 'Enter the setup code from your server settings.' : 'That invite code is not right.');
      const name = String(b.name ?? '').trim(), pass = String(b.password ?? '');
      if (!name || name.length > 30) throw new Bad(400, 'Enter a name of up to 30 characters.');
      if (pass.length < 8 || pass.length > 200) throw new Bad(400, 'Use a password of at least 8 characters.');
      if (!FIGURES.includes(b.figure)) throw new Bad(400, 'Choose a woman or a man for the exercise pictures.');
      if (q('SELECT 1 FROM users WHERE name=?').get(name)) throw new Bad(409, 'That name is taken.');
      const salt = randomBytes(16).toString('hex');
      const r = q('INSERT INTO users(name,salt,pass,settings) VALUES(?,?,?,?)').run(name, salt, scryptSync(pass, salt, 64).toString('hex'),
        JSON.stringify({ mode: 'weekday', goal: 5, figure: b.figure, level: n === 0 ? 'advanced' : 'beginner', week: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => (plan().days.some((x) => x.id === d) ? d : null)) }));
      return login(res, Number(r.lastInsertRowid), secure);
    },
    'POST /api/login': (b, { res, secure }) => {
      const name = String(b.name ?? '').trim().toLowerCase();
      const u = q('SELECT * FROM users WHERE name=?').get(name);
      const f = fails.get(name);
      if (f && f.n >= 8 && Date.now() - f.at < 300000) throw new Bad(429, 'Too many tries. Wait five minutes.');
      const given = scryptSync(String(b.password ?? '').slice(0, 200), u?.salt ?? 'none', 64);
      if (!u || !timingSafeEqual(given, Buffer.from(u.pass, 'hex'))) {
        if (u) fails.set(name, { n: (f && Date.now() - f.at < 300000 ? f.n : 0) + 1, at: Date.now() });
        throw new Bad(401, 'Name or password is not right.');
      }
      fails.delete(name);
      return login(res, u.id, secure);
    },
  };

  const authed = {
    'POST /api/logout': (b, { res, token }) => {
      q('DELETE FROM logins WHERE token=?').run(hash(token));
      res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
      return { ok: true };
    },
    'GET /api/state': (b, { user, url }) => {
      const today = url.searchParams.get('today');
      if (!validDate(today)) throw new Bad(400, 'Bad date.');
      const users = q('SELECT * FROM users ORDER BY id').all();
      return { me: user.id, plan: plan(), people: users.map((u) => person(u, today, u.id === user.id)), start: meta('start') ?? null, invite: users.length < 2 ? meta('invite') : null };
    },
    'POST /api/sessions': (b, { user }) => {
      const err = checkSets(b.sets);
      if (err) throw new Bad(400, err);
      if (!validDate(b.date) || Date.parse(b.date) > Date.now() + 86400000) throw new Bad(400, 'Bad date.');
      if (typeof b.clientId !== 'string' || !b.clientId || b.clientId.length > 60) throw new Bad(400, 'Missing workout id.');
      const day = plan().days.find((d) => d.id === b.dayId);
      if (!day) throw new Bad(400, 'That workout is no longer in the plan.');
      // A retried save after a dropped connection must not count twice.
      const dup = q('SELECT prs FROM sessions WHERE user_id=? AND client_id=?').get(user.id, b.clientId);
      if (dup) return { prs: JSON.parse(dup.prs) };
      const prs = newRecords(records(setRows(user.id)), b.sets);
      const minutes = Number.isInteger(b.minutes) ? Math.min(Math.max(b.minutes, 0), 600) : 0;
      db.exec('BEGIN');
      try {
        const r = q('INSERT INTO sessions(client_id,user_id,day_id,day_name,date,minutes,prs) VALUES(?,?,?,?,?,?,?)').run(b.clientId, user.id, day.id, day.name, b.date, minutes, JSON.stringify(prs));
        const ins = q('INSERT INTO sets(session_id,exercise,type,weight,amount) VALUES(?,?,?,?,?)');
        for (const s of b.sets) ins.run(r.lastInsertRowid, s.exercise.trim(), s.type, s.weight, s.amount);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return { prs };
    },
    'POST /api/sessions/delete': (b, { user }) => {
      if (!q('DELETE FROM sessions WHERE id=? AND user_id=?').run(Number(b.id) || 0, user.id).changes) throw new Bad(404, 'Workout not found.');
      return { ok: true };
    },
    'POST /api/settings': (b, { user }) => {
      const ids = plan().days.map((d) => d.id);
      if (!['rotation', 'weekday'].includes(b.mode) || !LEVELS.includes(b.level) || !FIGURES.includes(b.figure) || !Number.isInteger(b.goal) || b.goal < 1 || b.goal > 7 ||
        !Array.isArray(b.week) || b.week.length !== 7 || !b.week.every((d) => d === null || ids.includes(d))) throw new Bad(400, 'Check your schedule settings.');
      q('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify({ mode: b.mode, level: b.level, figure: b.figure, goal: b.goal, week: b.week }), user.id);
      return { ok: true };
    },
    'POST /api/challenge': (b) => {
      if (!validDate(b.start)) throw new Bad(400, 'Pick a start date.');
      setMeta('start', b.start);
      return { ok: true };
    },
    'POST /api/checkins': (b, { user }) => {
      if (!validDate(b.date)) throw new Bad(400, 'Bad date.');
      const data = {};
      for (const k of [...BODY, ...TESTS]) {
        if (b[k] === undefined || b[k] === null) continue;
        if (typeof b[k] !== 'number' || !(b[k] > 0) || b[k] > 5000) throw new Bad(400, 'Check-in numbers must be above zero.');
        data[k] = b[k];
      }
      if (!Object.keys(data).length) throw new Bad(400, 'Fill in at least one number.');
      q('INSERT INTO checkins VALUES(?,?,?) ON CONFLICT(user_id,date) DO UPDATE SET data=excluded.data').run(user.id, b.date, JSON.stringify(data));
      return { ok: true };
    },
    'POST /api/plan': (b) => {
      const err = checkPlan(b);
      if (err) throw new Bad(400, err);
      setMeta('plan', JSON.stringify({ name: b.name, days: b.days.map((d) => ({ id: d.id, name: d.name.trim(), ...levels(d, (v) => v ?? ''),
        exercises: d.exercises.map((e) => ({ name: e.name.trim(), type: e.type, rest: e.rest, ...levels(e, (v) => ({ sets: v.sets, target: v.target, note: v.note ?? '' })) })) })) }));
      return { ok: true };
    },
  };

  async function body(req) {
    if (req.method !== 'POST') return {};
    // Requiring JSON means another site cannot submit a plain form here.
    if (!req.headers['content-type']?.startsWith('application/json')) throw new Bad(415, 'Send JSON.');
    const parts = []; let size = 0;
    for await (const c of req) { if ((size += c.length) > 200000) throw new Bad(413, 'Too large.'); parts.push(c); }
    try {
      const v = JSON.parse(Buffer.concat(parts).toString());
      if (v && typeof v === 'object') return v;
    } catch { /* reported below */ }
    throw new Bad(400, 'Bad JSON.');
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
    const json = (status, v) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
    try {
      const url = new URL(req.url, 'http://x');
      const route = `${req.method} ${url.pathname}`;
      if (!url.pathname.startsWith('/api/')) {
        const f = req.method === 'GET' && Object.hasOwn(FILES, url.pathname) && FILES[url.pathname];
        if (!f) throw new Bad(404, 'Not found.');
        res.writeHead(200, { 'Content-Type': MIME[extname(f)], 'Cache-Control': 'no-cache' });
        return res.end(readFileSync(join(root, 'public', f)));
      }
      const token = /(?:^|;\s*)sid=([0-9a-f]{64})/.exec(req.headers.cookie ?? '')?.[1];
      const ctx = { res, url, token, secure: req.headers['x-forwarded-proto'] === 'https' };
      if (Object.hasOwn(open, route)) return json(200, open[route](await body(req), ctx));
      ctx.user = token && q('SELECT u.* FROM logins l JOIN users u ON u.id=l.user_id WHERE l.token=? AND l.expires>?').get(hash(token), Date.now());
      if (!ctx.user) throw new Bad(401, 'Please log in.');
      if (!Object.hasOwn(authed, route)) throw new Bad(404, 'Not found.');
      json(200, authed[route](await body(req), ctx));
    } catch (e) {
      if (!e.status) console.error(e);
      if (!res.headersSent) json(e.status ?? 500, { error: e.status ? e.message : 'Something went wrong.' });
    }
  });
  server.on('close', () => db.close());
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createApp(process.env.DB_PATH || join(root, 'data', 'workouts.db')).listen(port, () => console.log(`Workout app on http://localhost:${port}`));
}
