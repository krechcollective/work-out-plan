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
  [/close.?grip/, [f('Start: hands close', up, { arms: [[132, FLOOR, 0], [132, FLOOR, 0]] }), f('Elbows tucked', down, { arms: [[126, FLOOR, 1], [126, FLOOR, 1]] }), knees],
    ['Set your hands just inside shoulder width.', 'Lower with your elbows brushing your ribs.', 'Press up, keeping your body in one straight line.']],
  [/push.?up/, [f('Start', up), f('Lower', down), knees],
    ['Hands slightly wider than your shoulders, body straight from head to heels.', 'Lower your chest toward the floor, elbows angled back.', 'Press the floor away. For an easier version, put your knees down or your hands on a sturdy raised surface.']],
  [/floor press/, [f('Start', supine, { arms: [[62, 108, 1], [92, 137, 0]], kb: [62, 108, 1] }), f('Press', supine, { arms: [[56, 92, 0], [92, 137, 0]], kb: [56, 92, 0] })],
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
const pts = (...p) => p.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ');

// Highest point of a pose, used to crop the empty space above floor exercises.
const top = (p) => Math.min(p.hip[1] - Math.sin((p.ang * Math.PI) / 180) * 59 - 9, ...p.arms.map((a) => a[1]), ...p.legs.map((l) => l[4] ?? l[1]), p.kb?.[2] ? p.kb[1] - 22 : 150);

function frame(p, crop) {
  const a = (p.ang * Math.PI) / 180, dir = [Math.cos(a), -Math.sin(a)];
  const at = (d, side = 0) => [p.hip[0] + dir[0] * d + side, p.hip[1] + dir[1] * d];
  const s = p.front ? [-11, 11] : [0, 0], h = p.front ? [-6, 6] : [0, 0];
  const arm = (i) => { const o = at(42, s[i]), j = joint(o, p.arms[i], 20); return `<polyline class="${i && !p.front ? 'far' : 'near'} arm" points="${pts(o, j.mid, j.end)}"/>`; };
  const leg = (i) => { const l = p.legs[i], o = at(0, h[i]), j = joint(o, l, 28); return `<polyline class="${i && !p.front ? 'far' : 'near'}" points="${pts(o, j.mid, j.end, [l[3] ?? l[0] + 11, l[4] ?? l[1] + 2])}"/>`; };
  const [hx, hy] = at(59);
  const props = (p.top ? '' : '<path class="prop" d="M4 142H176"/>') + (p.wall ? `<path class="prop" d="M${p.wall} 20V142"/>` : '') + (p.door ? '<path class="prop" d="M47 6V142M133 6V142"/>' : '')
    + (p.chair ? `<path class="prop" d="M${p.chair[0]} ${p.chair[2]}H${p.chair[1]}M${p.chair[0] + 3} ${p.chair[2] - 34}V142M${p.chair[1] - 3} ${p.chair[2]}V142"/>` : '');
  const kb = p.kb ? `<g class="kb"><circle cx="${p.kb[0]}" cy="${p.kb[1] + (p.kb[2] ? -13 : 15)}" r="9"/><path d="M${p.kb[0] - 5} ${p.kb[1] + (p.kb[2] ? -7 : 9)}V${p.kb[1]}H${p.kb[0] + 5}V${p.kb[1] + (p.kb[2] ? -7 : 9)}"/></g>` : '';
  const torso = p.front ? `<polygon class="torso" points="${pts(at(42, -9), at(42, 9), at(0, 6), at(0, -6))}"/>` : `<polyline class="torso" points="${pts(at(0), at(42))}"/>`;
  return `<svg viewBox="0 ${crop} 180 ${150 - crop}" aria-hidden="true">${props}${arm(1)}${leg(1)}${torso}<circle class="head" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="9"/>${leg(0)}${arm(0)}${kb}</svg>`;
}

export function findMove(name) {
  const m = MOVES.find(([re]) => re.test(name.toLowerCase()));
  return m && { frames: m[1], cues: m[2] };
}
export function picture(name) {
  const m = findMove(name);
  if (!m) return '';
  const crop = m.frames.every((p) => top(p) > 66) ? 58 : 0;
  return `<div class="pics">${m.frames.map((p, i) => `<figure>${frame(p, crop)}<figcaption>${m.frames.length > 1 && i < 2 ? `${i + 1}. ` : ''}${p.cap}</figcaption></figure>`).join('')}</div><ol class="cues">${m.cues.map((c) => `<li>${c}</li>`).join('')}</ol>`;
}
