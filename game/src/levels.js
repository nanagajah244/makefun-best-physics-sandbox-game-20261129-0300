// levels.js — RIVET FALLS levels: terrain, anchors, cart, flag and goal.
// One clear job: define each named world and build its starting scene.
import { createParticle, createBeam, addGround, addParticle, addBeam } from './physics.js';
import { VIEW_W, VIEW_H } from './config.js';

export const LEVELS = [
  {
    id: 'first-span',
    name: 'LEVEL 1 — FIRST SPAN',
    goal: 'Bridge the gap. Get the cart to the green flag.',
    budget: 48,
    par: 30,
    flag: { x: 1130, y: 470 },
    cartStart: { x: 150, y: 470 },
  },
  {
    id: 'high-tower',
    name: 'LEVEL 2 — HIGH TOWER',
    goal: 'Build a tower that reaches the flag on the cliff.',
    budget: 44,
    par: 24,
    flag: { x: 1060, y: 190 },
    cartStart: { x: 150, y: 470 },
  },
  {
    id: 'rocket-cart',
    name: 'LEVEL 3 — ROCKET CART',
    goal: 'Build a rocket cart. Thrusters + wheels beat the big gap.',
    budget: 40,
    par: 20,
    flag: { x: 1150, y: 470 },
    cartStart: { x: 140, y: 470 },
  },
  {
    id: 'sandbox',
    name: 'SANDBOX — FREE PLAY',
    goal: 'No budget, no flag. Just build, break and laugh.',
    budget: 999,
    par: 0,
    flag: { x: 1150, y: 300 },
    cartStart: { x: 150, y: 470 },
  },
];

function groundFor(level, world) {
  // left bank, right bank, and a floor — the gap differs per level
  if (level.id === 'high-tower') {
    addGround(world, 0, 560, 620, 560);
    addGround(world, 620, 560, 620, 615);
    addGround(world, 940, 330, 1280, 330); // cliff ledge with the flag
    addGround(world, 940, 330, 940, 615);
    addGround(world, 620, 615, 1280, 615);
    addGround(world, 0, 600, 1280, 600);
    return;
  }
  if (level.id === 'rocket-cart') {
    addGround(world, 0, 560, 430, 560);
    addGround(world, 430, 560, 430, 615);
    addGround(world, 980, 560, 1280, 560);
    addGround(world, 430, 615, 1280, 615);
    addGround(world, 0, 600, 1280, 600);
    return;
  }
  if (level.id === 'sandbox') {
    addGround(world, 0, 600, 1280, 600);
    addGround(world, 0, 600, 1280, 600);
    return;
  }
  // first-span: a 420px gap between two banks
  addGround(world, 0, 560, 420, 560);
  addGround(world, 420, 560, 420, 615);
  addGround(world, 840, 560, 1280, 560);
  addGround(world, 420, 615, 1280, 615);
  addGround(world, 0, 600, 1280, 600);
}

export function buildLevelScene(level, world) {
  groundFor(level, world);
  // anchor rivets: pinned points the player builds from, on both banks
  const anchors = [];
  const bankY = 540;
  const xs = level.id === 'high-tower' ? [80, 200, 320, 440, 560] : [80, 200, 320, 900, 1020, 1140];
  for (const x of xs) {
    const p = createParticle(x, bankY, { pinned: true, radius: 7, color: '#ffb703' });
    addParticle(world, p);
    anchors.push(p);
  }
  if (level.id === 'high-tower') {
    const p = createParticle(1000, 310, { pinned: true, radius: 7, color: '#ffb703' });
    addParticle(world, p);
    anchors.push(p);
  }
  return anchors;
}

// The little cart the player must deliver to the flag.
export function spawnCart(world, x, y) {
  const w1 = createParticle(x, y + 14, { kind: 'wheel', radius: 13, color: '#22223b' });
  const w2 = createParticle(x + 52, y + 14, { kind: 'wheel', radius: 13, color: '#22223b' });
  const c1 = createParticle(x + 8, y - 8, { kind: 'cart', radius: 5, color: '#ef476f' });
  const c2 = createParticle(x + 44, y - 8, { kind: 'cart', radius: 5, color: '#ef476f' });
  for (const p of [w1, w2, c1, c2]) addParticle(world, p);
  addBeam(world, createBeam(w1, c1, { material: 'steel' }));
  addBeam(world, createBeam(w2, c2, { material: 'steel' }));
  addBeam(world, createBeam(c1, c2, { material: 'steel' }));
  addBeam(world, createBeam(w1, c2, { material: 'steel' }));
  addBeam(world, createBeam(w2, c1, { material: 'steel' }));
  return [w1, w2, c1, c2];
}

// A pre-built demo bridge across the gap: used by the screenshot presets
// and by the "DEMO" button, so a new player sees a bridge sag and snap.
export function buildDemoBridge(world, anchors) {
  const pts = [];
  const y = 520;
  for (let x = 400; x <= 860; x += 46) {
    const p = createParticle(x, y, { radius: 5, color: '#f4f1de' });
    addParticle(world, p);
    pts.push(p);
  }
  // deck beams + a sagging triangle truss underneath
  for (let i = 0; i < pts.length - 1; i++) {
    addBeam(world, createBeam(pts[i], pts[i + 1], { material: 'steel' }));
  }
  const low = [];
  for (let i = 0; i < pts.length - 1; i += 2) {
    const p = createParticle((pts[i].x + pts[i + 1].x) / 2, y + 44, { radius: 5 });
    addParticle(world, p);
    low.push(p);
    addBeam(world, createBeam(pts[i], p, { material: 'wood' }));
    addBeam(world, createBeam(pts[i + 1], p, { material: 'wood' }));
  }
  // tie the ends to the bank anchors so it starts held, then sags
  addBeam(world, createBeam(anchors[2], pts[0], { material: 'steel' }));
  addBeam(world, createBeam(pts[pts.length - 1], anchors[3], { material: 'steel' }));
  return pts;
}

// A demo rocket-cart: chassis + wheels + two thrusters, for the cover shot.
export function buildDemoRocketCart(world, x, y) {
  const parts = spawnCart(world, x, y);
  const t1 = createParticle(x + 10, y - 34, { kind: 'thruster', radius: 7, color: '#ff9f1c' });
  const t2 = createParticle(x + 42, y - 34, { kind: 'thruster', radius: 7, color: '#ff9f1c' });
  addParticle(world, t1);
  addParticle(world, t2);
  addBeam(world, createBeam(parts[2], t1, { material: 'steel' }));
  addBeam(world, createBeam(parts[3], t2, { material: 'steel' }));
  addBeam(world, createBeam(t1, t2, { material: 'steel' }));
  return parts.concat([t1, t2]);
}

export function flagReached(world, flag) {
  for (const p of world.particles) {
    if (p.dead) continue;
    if (Math.hypot(p.x - flag.x, p.y - flag.y) < 46) return true;
  }
  return false;
}
