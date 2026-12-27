// Exercise pictures. Each frame gives the hip, the torso angle (degrees, 90 = upright), and where the
// hands and ankles go; elbows and knees are solved so limbs keep the same length in every picture.
// A bend of 0 draws the limb straight.
// Limb: [x, y, bend(1|-1|0), toeX?, toeY?]. arms/legs: [near, far]. kb: [x, y, up?].
const FLOOR = 136, stand = { hip: [90, 80], ang: 90, legs: [[94, FLOOR, 0], [84, FLOOR, 0]] };
const up = { hip: [96.6, 113], ang: 19.9, arms: [[138, FLOOR, 0], [138, FLOOR, 0]], legs: [[44, 132, 0, 48, 139], [44, 132, 0, 48, 139]] };
const down = { hip: [96.5, 126], ang: 5.8, arms: [[134, FLOOR, 1], [134, FLOOR, 1]], legs: [[41, 131, 0, 45, 139], [41, 131, 0, 45, 139]] };
const knees = { cap: 'Easier: knees down', hip: [100, 120], ang: 30, arms: [[138, FLOOR, 0], [138, FLOOR, 0]], legs: [[52, 120, -1, 44, 113], [52, 120, -1, 44, 113]] };
const supine = { hip: [100, 131], ang: 180, arms: [[92, 137, 0], [92, 137, 0]], legs: [[134, FLOOR, -1], [134, FLOOR, -1]] };
const squat = { hip: [72, 112], ang: 62, legs: [[94, FLOOR, -1], [86, FLOOR, -1]] };
const crawl = { hip: [78, 108], ang: 10, arms: [[121, 137, 0], [121, 137, 0]], legs: [[50, 136, -1, 41, 138], [50, 136, -1, 41, 138]] };
const hang = [[96, 75, 0], [96, 75, 0]];
const f = (cap, base, more) => ({ ...base, ...more, cap });
const plank = f('Hold', {}, { hip: [90.7, 122], ang: 10.4, arms: [[154, 134, 1], [154, 134, 1]], legs: [[36, 131, 0, 40, 139], [36, 131, 0, 40, 139]] });
const hamstring = f('Hold', {}, { hip: [76, 88], ang: 50, arms: [[98, 90, 1], [98, 90, 1]], legs: [[116, 132, 0, 121, 122], [74, FLOOR, -1]] });

// First match wins, so specific names come before general ones.
const MOVES = [
  [/pike/, [f('Start', {}, { hip: [90, 86], ang: -22, arms: [[146, FLOOR, 0], [146, FLOOR, 0]], legs: [[64, 132, 0, 69, 139], [64, 132, 0, 69, 139]] }), f('Lower', {}, { hip: [90, 86], ang: -42, arms: [[146, FLOOR, -1], [146, FLOOR, -1]], legs: [[64, 132, 0, 69, 139], [64, 132, 0, 69, 139]] })],
    ['Lift your hips high so your body makes an upside-down V.', 'Bend your elbows and lower the top of your head toward the floor.', 'Press back up without letting your hips drop.']],
  [/close.?grip/, [f('Start: hands close', up, { arms: [[132, FLOOR, 0], [132, FLOOR, 0]] }), f('Lower, elbows in', down, { arms: [[126, FLOOR, 1], [126, FLOOR, 1]] }), knees],
    ['Set your hands just inside shoulder width.', 'Lower with your elbows brushing your ribs.', 'Press up, keeping your body in one straight line.']],
  [/push.?up/, [f('Start', up), f('Lower', down), knees],
    ['Hands slightly wider than your shoulders, body straight from head to heels.', 'Lower your chest toward the floor, elbows angled back.', 'Press the floor away. For an easier version, put your knees down or your hands on a sturdy raised surface.']],
  [/floor press/, [f('Start', supine, { arms: [[62, 108, 1], [92, 137, 0]], kb: [62, 108, 1] }), f('Press', supine, { arms: [[56, 92, 0], [92, 137, 0]], kb: [56, 92, 1] })],
    ['Lie on your back with knees bent. Roll the kettlebell into position with both hands.', 'Start with your upper arm resting on the floor and your wrist straight.', 'Press straight up, lower with control, then switch sides.']],
  [/side plank/, [f('Hold, then switch sides', plank, { hip: [87, 122], arms: [[146, 134, 1], [131, 74, 0]] })],
    ['Set your elbow directly under your shoulder and stack your feet.', 'Lift your hips until your body is one straight line.', 'Keep breathing, then do the other side. Bend your knees to make it easier.']],
  [/plank/, [plank], ['Elbows under your shoulders, forearms flat.', 'Squeeze your glutes and brace your stomach.', 'Keep a straight line and stop when your hips sag.']],
  [/goblet/, [f('Start', stand, { arms: [[106, 54, 1], [106, 54, 1]], kb: [106, 54] }), f('Squat', squat, { arms: [[111, 86, 1], [111, 86, 1]], kb: [111, 86] })],
    ['Hold the kettlebell close to your chest, feet about shoulder width.', 'Sit down between your hips with your chest up and heels flat.', 'Drive through your whole foot to stand.']],
  [/sumo/, [f('Start', {}, { front: 1, hip: [90, 92], ang: 90, arms: [[90, 86, 1], [90, 86, -1]], legs: [[56, FLOOR, 1, 45, 138], [124, FLOOR, -1, 135, 138]], kb: [90, 86] }), f('Squat', {}, { front: 1, hip: [90, 110], ang: 90, arms: [[90, 104, 1], [90, 104, -1]], legs: [[56, FLOOR, 1, 45, 138], [124, FLOOR, -1, 135, 138]], kb: [90, 104] })],
    ['Stand wide with your toes turned out, kettlebell hanging in both hands.', 'Lower straight down, pushing your knees out over your toes.', 'Stand tall and squeeze your glutes.']],
  [/split squat/, [f('Start', {}, { hip: [92, 84], ang: 88, arms: [[94, 78, 0], [94, 78, 0]], legs: [[104, FLOOR, -1], [46, 104, -1, 37, 106]], chair: [18, 50, 109] }), f('Lower', {}, { hip: [88, 108], ang: 82, arms: [[96, 103, 0], [96, 103, 0]], legs: [[108, FLOOR, -1], [46, 104, -1, 37, 106]], chair: [18, 50, 109] })],
    ['Rest the top of your back foot on a sturdy chair that cannot slide.', 'Lower straight down until your front thigh is near level.', 'Push through your front heel. Finish one side, then switch.']],
  [/lunge/, [f('Start', stand, { arms: hang }), f('Step back and lower', {}, { hip: [88, 108], ang: 88, arms: [[92, 103, 0], [92, 103, 0]], legs: [[112, FLOOR, -1], [50, 132, -1, 54, 139]] })],
    ['Stand tall, then step one foot straight back.', 'Lower until your back knee is just above the floor.', 'Push through your front foot to return. Hold a wall for balance if needed.']],
  [/romanian|rdl/, [f('Start', stand, { arms: hang, kb: [96, 75] }), f('Hinge', {}, { hip: [72, 84], ang: 15, arms: [[112, 110, 0], [112, 110, 0]], legs: [[90, FLOOR, -1], [82, FLOOR, -1]], kb: [112, 110] })],
    ['Stand with soft knees, kettlebell in both hands.', 'Push your hips back with a flat back, keeping the weight close to your legs.', 'Stop when your hamstrings feel tight, then drive your hips forward.']],
  [/deadlift/, [f('Start', {}, { hip: [70, 98], ang: 35, arms: [[102, 111, 0], [102, 111, 0]], legs: [[92, FLOOR, -1], [84, FLOOR, -1]], kb: [102, 111] }), f('Stand', stand, { arms: hang, kb: [96, 75] })],
    ['Stand over the kettlebell and hinge down with a flat back.', 'Grip the handle, brace, and push the floor away.', 'Stand tall, then return the weight to the floor with control.']],
  [/single.?leg glute/, [f('Start', supine, { legs: [[134, FLOOR, -1], [152, 112, 0, 159, 103]] }), f('Lift', supine, { hip: [98, 112], ang: 207, legs: [[132, FLOOR, -1], [148, 87, 0, 155, 78]] })],
    ['Lie on your back with one foot planted and the other leg straight.', 'Push through the planted heel to lift your hips.', 'Keep your hips level and lower slowly. Switch sides.']],
  [/glute bridge|hip thrust/, [f('Start', supine), f('Lift', supine, { hip: [98, 112], ang: 207, legs: [[132, FLOOR, -1], [132, FLOOR, -1]] })],
    ['Lie on your back with knees bent and feet flat.', 'Push through your heels until your shoulders, hips and knees line up.', 'Squeeze your glutes at the top and lower slowly.']],
  [/wall sit/, [f('Hold', {}, { hip: [66, 108], ang: 90, arms: [[86, 101, 1], [86, 101, 1]], legs: [[94, FLOOR, -1], [94, FLOOR, -1]], wall: 58 })],
    ['Lean your back flat against a wall.', 'Slide down until your knees are bent about 90 degrees.', 'Keep your heels down and breathe. Sit higher to make it easier.']],
  [/row/, [f('Start', {}, { hip: [66, 92], ang: 20, arms: [[108, 115, 0], [92, 104, 1]], legs: [[50, 134, -1], [88, FLOOR, -1]], kb: [108, 115] }), f('Pull', {}, { hip: [66, 92], ang: 20, arms: [[92, 94, 1], [92, 104, 1]], legs: [[50, 134, -1], [88, FLOOR, -1]], kb: [92, 94] })],
    ['Stagger your feet, hinge forward and brace your free hand on your thigh.', 'Pull the kettlebell toward your hip and squeeze for 2 seconds.', 'Lower fully without twisting. Finish one side, then switch.']],
  [/superman/, [f('Lift and hold', {}, { hip: [84, 131], ang: 13, arms: [[165, 110, 0], [165, 110, 0]], legs: [[29, 122, 0, 19, 120], [29, 122, 0, 19, 120]] })],
    ['Lie face down with your arms stretched ahead.', 'Lift your arms, chest and legs a little way off the floor.', 'Look at the floor and hold without straining your lower back.']],
  [/curl/, [f('Start', stand, { arms: [[94, 75, 0], [86, 75, 0]], kb: [94, 75] }), f('Curl', stand, { arms: [[109, 50, 1], [86, 75, 0]], kb: [109, 50] })],
    ['Stand tall with your palm facing in.', 'Keep your elbow by your side and curl without swinging.', 'Lower slowly, then switch sides.']],
  [/snow angel/, [f('Seen from above: start', {}, { front: 1, top: 1, hip: [90, 88], ang: 90, arms: [[62, 76, 1], [118, 76, -1]], legs: [[80, 142, 0, 78, 148], [100, 142, 0, 102, 148]] }), f('Sweep overhead', {}, { front: 1, top: 1, hip: [90, 88], ang: 90, arms: [[64, 10, 1], [116, 10, -1]], legs: [[80, 142, 0, 78, 148], [100, 142, 0, 102, 148]] })],
    ['Lie face down with your arms by your sides, palms down.', 'Lift your arms and chest slightly off the floor.', 'Sweep your arms out and overhead, then back, without touching down.']],
  [/dead bug/, [f('Start', supine, { arms: [[56, 92, 0], [60, 92, 0]], legs: [[128, 103, -1, 131, 93], [128, 103, -1, 131, 93]] }), f('Reach', supine, { arms: [[56, 92, 0], [20, 117, 0]], legs: [[155, 124, 0, 161, 115], [128, 103, -1, 131, 93]] })],
    ['Lie on your back with arms up and knees over your hips.', 'Reach one arm back and the opposite leg out, keeping your lower back down.', 'Return and switch sides. Move slowly.']],
  [/calf/, [f('Start', stand, { arms: hang }), f('Rise', { ...stand, hip: [90, 71] }, { arms: [[96, 66, 0], [96, 66, 0]], legs: [[94, 127, 0, 103, 138], [84, 127, 0, 93, 138]] })],
    ['Stand tall with your feet under your hips. Touch a wall for balance.', 'Rise onto the balls of your feet as high as you can.', 'Pause, then lower your heels slowly.']],
  [/reverse crunch/, [f('Start', supine, { legs: [[134, 105, -1, 138, 96], [134, 105, -1, 138, 96]] }), f('Curl up', supine, { hip: [96, 120], ang: 195, legs: [[92, 78, -1, 88, 68], [92, 78, -1, 88, 68]] })],
    ['Lie on your back with your knees bent and feet lifted.', 'Curl your knees toward your chest and lift your hips off the floor.', 'Lower slowly without swinging your legs.']],
  [/mountain/, [f('Start', up), f('Drive one knee in', up, { legs: [[98, 128, -1, 104, 135], [44, 132, 0, 48, 139]] })],
    ['Start at the top of a push-up.', 'Bring one knee toward your chest, then switch legs.', 'Keep your hips level. Step slowly to make it easier.']],
  [/walk/, [f('Easy pace', stand, { arms: [[108, 68, 1], [73, 70, 1]], legs: [[72, 133, -1, 80, 139], [112, 131, -1, 121, 128]] })],
    ['Walk at a pace where you can chat comfortably.', 'Stand tall and let your arms swing.', 'You should finish fresher than you started.']],
  [/bird dog/, [f('Start', crawl), f('Reach', crawl, { arms: [[121, 137, 0], [160, 93, 0]], legs: [[23, 98, 0, 14, 102], [50, 136, -1, 41, 138]] })],
    ['Start on hands and knees with a flat back.', 'Reach one arm forward and the opposite leg back.', 'Pause without tipping, then switch sides.']],
  [/hip.?flexor/, [f('Hold, then switch sides', {}, { hip: [84, 107], ang: 88, arms: [[96, 94, 1], [96, 94, 1]], legs: [[112, FLOOR, -1], [46, 134, -1, 37, 138]] })],
    ['Kneel on one knee with the other foot in front.', 'Tuck your hips under and shift gently forward.', 'Feel it at the front of the back hip. Switch sides.']],
  [/chest stretch/, [f('Hold in a doorway', {}, { front: 1, hip: [90, 84], ang: 90, arms: [[54, 23, -1], [126, 23, 1]], legs: [[80, FLOOR, 0, 74, 138], [100, FLOOR, 0, 106, 138]], door: 1 })],
    ['Rest your forearms on both sides of a doorway.', 'Step through gently until your chest feels a stretch.', 'Keep your ribs down and breathe.']],
  [/hamstring stretch|gentle stretch/, [hamstring],
    ['Put one heel in front with that leg nearly straight.', 'Hinge forward with a flat back until you feel a mild stretch.', 'Breathe, never bounce, and switch sides. On a longer stretch, add your hips and chest too.']],
  [/squat/, [f('Start', stand, { arms: hang }), f('Squat', squat, { arms: [[131, 80, 0], [131, 80, 0]] })],
    ['Stand with your feet about shoulder width.', 'Sit back and down with your chest up and heels flat.', 'Drive through your whole foot to stand.']],
];

function joint([x1, y1], [x2, y2, bend], len) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, k = d > 2 * len ? (2 * len) / d : 1;
  if (!bend) return { mid: [(x1 + x2) / 2, (y1 + y2) / 2], end: [x2, y2] };
  const h = Math.sqrt(Math.max(len * len - (d * k) ** 2 / 4, 0)) * bend;
  return { mid: [x1 + (dx * k) / 2 - (dy / d) * h, y1 + (dy * k) / 2 + (dx / d) * h], end: [x1 + dx * k, y1 + dy * k] };
}
const mix = (a, b, t) => a + (b - a) * t;
const lerp = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const xy = (p) => p.map((n) => n.toFixed(1)).join(' ');

// A soft closed curve through points.
function smooth(p) {
  const mid = (i) => lerp(p[i % p.length], p[(i + 1) % p.length], 0.5);
  return `M${xy(mid(0))}` + p.map((_, i) => `Q${xy(p[(i + 1) % p.length])} ${xy(mid(i + 1))}`).join('') + 'Z';
}

// One flowing shape along a line of joints. Corners are rounded, and the width swells and
// narrows between stops: [distance along the line 0-1, radius].
// Clothes reuse the limb's own outline: `to` stops part-way along and `grow` adds a little width.
function flow(joints, stops, to = 1, grow = 0) {
  const line = [joints[0]];
  for (let i = 1; i < joints.length - 1; i++) {
    const [p, q, r] = [joints[i - 1], joints[i], joints[i + 1]];
    const cut = (o) => Math.min(0.45, 8 / (Math.hypot(o[0] - q[0], o[1] - q[1]) || 1));
    const from = lerp(q, p, cut(p)), to = lerp(q, r, cut(r));
    for (let t = 0; t <= 1; t += 0.125) line.push(lerp(lerp(from, q, t), lerp(q, to, t), t));
  }
  line.push(joints.at(-1));
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = run.at(-1) || 1;
  const spot = (d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; return lerp(line[i - 1], line[i], (d - run[i - 1]) / (run[i] - run[i - 1] || 1)); };
  const width = (t) => { let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++; const [a, b] = [stops[i - 1], stops[i]], k = (t - a[0]) / (b[0] - a[0]); return mix(a[1], b[1], k * k * (3 - 2 * k)); };
  const N = 22, left = [], right = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * to, c = spot(t * total), q = spot(Math.min(t * total + 1, total)), o = spot(Math.max(t * total - 1, 0));
    const l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, r = width(t) + grow, n = [(-(q[1] - o[1]) / l) * r, ((q[0] - o[0]) / l) * r];
    left.push([c[0] + n[0], c[1] + n[1]]); right.unshift([c[0] - n[0], c[1] - n[1]]);
  }
  const r0 = (width(0) + grow).toFixed(1), r1 = (width(to) + grow).toFixed(1);
  return `M${left.map(xy).join('L')}A${r1} ${r1} 0 0 0 ${xy(right[0])}L${right.slice(1).map(xy).join('L')}A${r0} ${r0} 0 0 0 ${xy(left[0])}Z`;
}
const PROP = [[0, 2.6], [0.5, 3.2], [1, 2.6]];

// The two people. Torso stops: [distance up from the hip, depth in front, depth behind].
const PEOPLE = {
  woman: {
    leg: [[0, 9.6], [0.18, 9.6], [0.42, 5.8], [0.56, 6.4], [0.8, 3.3], [0.88, 3.7], [1, 2.7]], arm: [[0, 4.7], [0.25, 4.4], [0.46, 3.4], [0.6, 3.7], [0.84, 2.4], [0.93, 3.2], [1, 1.9]],
    side: [[-8, 6, 8], [2, 8, 10], [16, 6, 6], [29, 9.5, 7], [37, 8, 7.5], [44, 4.5, 5], [48, 3, 3.3], [55, 3, 3.3]], front: [[-8, 8], [2, 11], [17, 7.5], [30, 10], [40, 12], [45, 6], [48, 3.3], [55, 3.3]],
    top: [21, 40], waist: 10, pants: 0.7, sleeve: 0,
  },
  man: {
    leg: [[0, 9.2], [0.18, 9.2], [0.42, 6.2], [0.56, 7], [0.8, 3.8], [0.88, 4.1], [1, 3]], arm: [[0, 6.2], [0.25, 5.8], [0.46, 4.2], [0.6, 4.8], [0.84, 3], [0.93, 3.8], [1, 2.3]],
    side: [[-8, 6, 8], [2, 8, 9], [16, 7.5, 7], [30, 10, 8.5], [38, 9, 9], [44, 5, 6], [48, 3.8, 4.2], [55, 3.6, 4]], front: [[-8, 8], [2, 10], [17, 9.5], [30, 13], [40, 14.5], [45, 7.5], [48, 4.2], [55, 4]],
    top: [2, 43], waist: 5, pants: 0.36, sleeve: 0.3,
  },
};

// A pebble-like backdrop, a little different for every picture.
function pebble(seed, crop) {
  const cy = (crop + 146) / 2, ry = (146 - crop) / 2;
  return smooth(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 2 * Math.PI + seed, k = 0.98 + 0.16 * Math.sin(seed * 5 + i * 2.4); return [90 + Math.cos(a) * 84 * k, cy + Math.sin(a) * ry * k]; }));
}

// Highest point of a pose, used to crop the empty space above floor exercises.
const top = (p) => Math.min(p.hip[1] - Math.sin((p.ang * Math.PI) / 180) * 59 - 9, ...p.arms.map((a) => a[1]), ...p.legs.map((l) => l[4] ?? l[1]), p.kb?.[2] ? p.kb[1] - 22 : 150);

function frame(p, crop, seed, who) {
  const W = PEOPLE[who], a = (p.ang * Math.PI) / 180, dir = [Math.cos(a), -Math.sin(a)], fwd = [Math.sin(a), Math.cos(a)];
  const at = (d, side = 0) => [p.hip[0] + dir[0] * d + side, p.hip[1] + dir[1] * d];
  const local = (u, v) => [p.hip[0] + dir[0] * u + fwd[0] * v, p.hip[1] + dir[1] * u + fwd[1] * v];
  const s = p.front ? (who === 'man' ? [-11, 11] : [-9.5, 9.5]) : [0, 0], h = p.front ? [-5, 5] : [0, 0];
  const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;

  const arm = (i) => {
    const g = p.arms[i], o = at(40, s[i]), j = joint(o, g, 20), far = i && !p.front ? ' far' : '';
    const l = Math.hypot(j.end[0] - j.mid[0], j.end[1] - j.mid[1]) || 1;
    // Hands lie flat on the floor, close around the kettlebell, and otherwise follow the forearm.
    const reach = p.kb && Math.hypot(p.kb[0] - g[0], p.kb[1] - g[1]) < 1 ? 1.5 : 6;
    const tip = !p.front && g[1] >= 134 ? [j.end[0] + (dir[0] < 0 ? -7 : 7), Math.max(j.end[1], 137.5)] : [j.end[0] + ((j.end[0] - j.mid[0]) / l) * reach, j.end[1] + ((j.end[1] - j.mid[1]) / l) * reach];
    const line = [o, j.mid, j.end, tip];
    return path('skin limb' + far, flow(line, W.arm)) + (W.sleeve ? path('top' + far, flow(line, W.arm, W.sleeve, 1)) : '');
  };
  const leg = (i) => {
    const l = p.legs[i], j = joint(at(0, h[i]), l, 28), far = i && !p.front ? ' far' : '';
    const line = [at(0, h[i]), j.mid, j.end, [l[3] ?? l[0] + 11, l[4] ?? l[1] + 3]];
    return path('skin' + far, flow(line, W.leg)) + path('pants' + far, flow(line, W.leg, W.pants, 0.5));
  };

  // A slice of the torso, so clothes follow the body's own outline. `dip` curves the top edge.
  const slice = (from, to, grow = 0, dip = 0) => {
    const stops = p.front ? W.front.map(([u, w]) => [u, w, w]) : W.side, f = [], b = [];
    for (let n = 0; n <= 14; n++) {
      const u = mix(from, to, n / 14); let i = 1; while (i < stops.length - 1 && stops[i][0] < u) i++;
      const [q, z] = [stops[i - 1], stops[i]], t = (u - q[0]) / (z[0] - q[0]), k = t * t * (3 - 2 * t);
      f.push(local(u, mix(q[1], z[1], k) + grow)); b.unshift(local(u, -mix(q[2], z[2], k) - grow));
    }
    return `M${f.map(xy).join('L')}Q${xy(local(to - dip, 0))} ${xy(b[0])}L${b.slice(1).map(xy).join('L')}Q${xy(local(from - 2, 0))} ${xy(f[0])}Z`;
  };
  const torso = path('skin', slice(4, 55)) + path('top', slice(W.top[0], W.top[1], 0.5, p.front && !p.top ? 5 : 1)) + path('pants', slice(-8, W.waist, 0.6, -1));

  // Head: measured up from the chin-to-crown centre and forward toward the face.
  const H = (v, u) => local(60 + u, v + (p.front ? 0 : 1)), ring = (pts) => smooth(pts.map(([v, u]) => H(v, u)));
  const line = (...q) => path('line', `M${xy(H(...q[0]))}Q${xy(H(...q[1]))} ${xy(H(...q[2]))}`);
  const dot = (cls, v, u, r) => { const c = H(v, u); return `<circle class="${cls}" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r}"/>`; };
  const woman = who === 'woman';
  let head;
  if (p.front) {
    const skull = [[-9, 4], [-8.5, -5], [-3.5, -11], [3.5, -11], [8.5, -5], [9, 4], [6, 11], [-6, 11]];
    head = (woman ? dot('hair', 0, p.top ? 3 : 13, 5) : '') + path('skin', ring(skull)) + (p.top
      ? path('hair', ring([[-10, 4], [-9.5, -6], [-4, -11], [4, -11], [9.5, -6], [10, 4], [6, 12], [-6, 12]])) + (woman ? dot('bun', 0, 1, 4.6) : '')
      : dot('skin', -8.3, -1, 1.8) + dot('skin', 8.3, -1, 1.8) + path('hair', ring(woman ? [[-10, 0], [-10.5, 8], [-5, 13], [5, 13], [10.5, 8], [10, 0], [7, 4], [0, 9], [-7, 4]] : [[-9.5, 3], [-10, 9], [-4, 13], [5, 13], [10, 9], [9.5, 3], [7, 6.5], [0, 6], [-7, 6.5]]))
        + line([-5, 0], [-3.4, -1.6], [-1.8, 0]) + line([1.8, 0], [3.4, -1.6], [5, 0]) + line([-2.2, -5], [0, -6.8], [2.2, -5]));
  } else {
    head = (woman ? dot('hair', -9.5, 7.5, 4.6) : '') + path('skin', ring([[-7, 6], [-7.5, -3], [-2, -8], [3, -11], [7, -9], [7, -4.5], [10.5, -2.2], [7.2, 1.5], [7.5, 6], [3, 11], [-4, 11]]))
      + path('hair', ring(woman ? [[8, 6.5], [6, 12], [-3, 12.5], [-10.5, 7], [-10, -2], [-5.5, -6], [-4, -1], [-1.5, 3.5], [3, 5.5]] : [[8.5, 6], [8, 12], [-2, 12.5], [-9.5, 8], [-9.5, 0], [-6.5, -4], [-4.5, 0], [-2.5, 5], [3, 6.5]]))
      + dot('skin', -2.4, -1.2, 2) + line([3, 1], [4.6, -0.8], [6, 0.8]) + line([3.6, -5.4], [5, -6.8], [6.4, -5.2]);
  }

  const bar = (...q) => path('prop', flow(q, PROP));
  const props = (p.top ? '' : path('prop', 'M6 144C40 139 62 142 92 141S150 139 174 144C150 149 34 149 6 144Z'))
    + (p.wall ? bar([p.wall - 6, 22], [p.wall - 7, 80], [p.wall - 6, 141]) : '') + (p.door ? bar([44, 8], [43, 76], [44, 141]) + bar([136, 8], [137, 76], [136, 141]) : '')
    + (p.chair ? bar([p.chair[0], p.chair[2] + 3], [34, p.chair[2] + 4], [p.chair[1], p.chair[2] + 3]) + bar([p.chair[0], p.chair[2] - 34], [p.chair[0] + 2, p.chair[2]], [p.chair[0], 141]) + bar([p.chair[1] - 2, p.chair[2] + 3], [p.chair[1] - 1, 126], [p.chair[1], 141]) : '');
  let kb = '';
  if (p.kb) {
    const [x, y, over] = p.kb, u = over ? -1 : 1, q = (dx, dy) => [x + dx, y + dy * u];
    kb = `<path class="grip" d="M${xy(q(-5, 9))}C${xy(q(-9, -3))} ${xy(q(9, -3))} ${xy(q(5, 9))}"/>` + path('kb', smooth([q(-6, 6), q(6, 6), q(12, 14), q(9, 25), q(-9, 25), q(-12, 14)]));
  }
  return `<svg class="${who}" viewBox="0 ${crop} 180 ${150 - crop}" aria-hidden="true">${path('pebble', pebble(seed, crop))}${props}${p.front ? leg(1) + leg(0) : arm(1) + leg(1)}${torso}${head}${p.front ? arm(1) : leg(0)}${kb}${arm(0)}</svg>`;
}

export const FIGURES = { woman: 'Woman', man: 'Man' };
export const portrait = (who) => frame(f('', stand, { arms: [[106, 54, 1], [106, 54, 1]], kb: [106, 54] }), -8, 3, who);

export function findMove(name) {
  const m = MOVES.find(([re]) => re.test(name.toLowerCase()));
  return m && { frames: m[1], cues: m[2] };
}
// One drawing on its own: 0 is the start, 1 the working position.
export function pose(name, who, n) {
  const m = findMove(name), p = m && (m.frames[n] ?? (n === 1 ? m.frames[0] : null));
  return p && !(n === 0 && m.frames.length < 2) ? frame(p, m.frames.every((x) => top(x) > 66) ? 58 : -8, name.length, who) : '';
}
export function picture(name, who) {
  const m = findMove(name);
  if (!m) return '';
  const crop = m.frames.every((p) => top(p) > 66) ? 58 : -8;
  return `<div class="pics">${m.frames.map((p, i) => `<figure>${frame(p, crop, name.length + i * 1.7, who)}<figcaption>${m.frames.length > 1 && i < 2 ? `${i + 1}. ` : ''}${p.cap}</figcaption></figure>`).join('')}</div><ol class="cues">${m.cues.map((c) => `<li>${c}</li>`).join('')}</ol>`;
}
