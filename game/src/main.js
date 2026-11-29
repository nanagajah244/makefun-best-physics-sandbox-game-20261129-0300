// main.js — RIVET FALLS game loop, input, build tools and level flow.
// One clear job: wire physics + levels + rendering into a playable game.
import { VIEW_W, VIEW_H, TOOLBAR_H, GRID, TOOLS, GAME_TITLE } from './config.js';
import { createWorld, createParticle, createBeam, addParticle, addBeam, removeParticle, nearestParticle, stepPhysics, countParts, explode } from './physics.js';
import { LEVELS, buildLevelScene, spawnCart, buildDemoBridge, flagReached } from './levels.js';
import { drawBlueprintGrid, drawTerrain, drawFlag, drawParts, drawGhostBeam, drawHud, drawToolbar, drawTitleScreen } from './render.js';
import { ensureAudio, playPlaceSound, playSnapSound, playBoomSound, playWinSound } from './audio.js';
import { shotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const state = {
  levelIndex: 0,
  level: LEVELS[0],
  world: null,
  anchors: [],
  cart: [],
  mode: 'build', // build | play
  tool: 'beam',
  result: null, // null | win | collapse
  stars: 0,
  partsUsed: 0,
  started: false,
  dragFrom: null,
  dragPos: null,
  mouse: { x: 0, y: 0 },
  shotApplied: false,
};

export function loadLevel(index) {
  state.levelIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
  state.level = LEVELS[state.levelIndex];
  state.world = createWorld(VIEW_W, VIEW_H);
  state.anchors = buildLevelScene(state.level, state.world);
  state.cart = spawnCart(state.world, state.level.cartStart.x, state.level.cartStart.y);
  state.mode = 'build';
  state.result = null;
  state.stars = 0;
  state.dragFrom = null;
  state.dragPos = null;
  refreshParts();
  announce(`${state.level.name}. ${state.level.goal}`);
}

export function refreshParts() {
  // parts the player added beyond the starting cart (4 nodes + 5 beams = 9)
  const base = 9;
  state.partsUsed = Math.max(0, countParts(state.world) - base);
}

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function snap(v) {
  return Math.round(v / GRID) * GRID;
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * VIEW_W,
    y: ((e.clientY - r.top) / r.height) * VIEW_H,
  };
}

function inPlayArea(p) {
  return p.y < VIEW_H - TOOLBAR_H && p.y > 64;
}

function placeBeamTool(from, to) {
  const a = nearestParticle(state.world, from.x, from.y, 26) ?? createParticle(snap(from.x), snap(from.y), {});
  if (!state.world.particles.includes(a)) addParticle(state.world, a);
  const b = nearestParticle(state.world, to.x, to.y, 26) ?? createParticle(snap(to.x), snap(to.y), {});
  if (!state.world.particles.includes(b)) addParticle(state.world, b);
  if (a === b) return;
  const exists = state.world.beams.some((beam) => (beam.a === a && beam.b === b) || (beam.a === b && beam.b === a));
  if (exists) return;
  const material = state.tool === 'steel' ? 'steel' : 'wood';
  addBeam(state.world, createBeam(a, b, { material }));
  playPlaceSound();
  refreshParts();
}

function placeSingle(kind) {
  const p = state.mouse;
  if (!inPlayArea(p)) return;
  const x = snap(p.x);
  const y = snap(p.y);
  let part;
  if (kind === 'wheel') part = createParticle(x, y, { kind: 'wheel', radius: 13 });
  else if (kind === 'thruster') part = createParticle(x, y, { kind: 'thruster', radius: 7 });
  else if (kind === 'bomb') part = createParticle(x, y, { kind: 'bomb', radius: 11 });
  else part = createParticle(x, y, { kind: 'ball', radius: 14 });
  addParticle(state.world, part);
  playPlaceSound();
  refreshParts();
}

function eraseAt(p) {
  const target = nearestParticle(state.world, p.x, p.y, 30);
  if (!target || target.pinned || state.cart.includes(target)) return;
  removeParticle(state.world, target);
  playPlaceSound();
  refreshParts();
}

function startPlay() {
  if (state.mode === 'play') return;
  state.mode = 'play';
  state.result = null;
  state.world.snapped = 0;
  announce('Playing. Gravity is judging your build.');
}

function stopPlay() {
  state.mode = 'build';
  announce('Build mode. Drag to build, SPACE to test.');
}

function togglePlay() {
  if (state.mode === 'play') stopPlay();
  else startPlay();
}

function applyShot() {
  if (!shotName || state.shotApplied) return;
  state.shotApplied = true;
  state.started = true;
  const preset = shotPreset(shotName);
  loadLevel(preset.levelIndex);
  preset.setup(state);
  state.mode = 'play';
  for (let i = 0; i < preset.steps; i++) stepPhysics(state.world);
  refreshParts();
}

// ---- input ----
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  if (!state.started) { state.started = true; return; }
  const p = canvasPos(e);
  state.mouse = p;
  // PLAY/STOP button top-right
  if (p.x >= 1150 && p.x <= 1264 && p.y >= 10 && p.y <= 54) { togglePlay(); return; }
  // toolbar clicks
  if (p.y >= VIEW_H - TOOLBAR_H + 30 && p.y <= VIEW_H - TOOLBAR_H + 82) {
    let x = 12;
    for (const t of TOOLS) {
      if (p.x >= x && p.x <= x + 112) { state.tool = t.id; playPlaceSound(); return; }
      x += 120;
    }
    return;
  }
  if (state.mode === 'play') return;
  if (!inPlayArea(p)) return;
  if (state.tool === 'beam' || state.tool === 'steel') {
    state.dragFrom = p;
    state.dragPos = p;
  } else if (state.tool === 'erase') {
    eraseAt(p);
  } else {
    placeSingle(state.tool);
  }
});

canvas.addEventListener('mousemove', (e) => {
  state.mouse = canvasPos(e);
  if (state.dragFrom) state.dragPos = state.mouse;
});

canvas.addEventListener('mouseup', (e) => {
  if (!state.dragFrom) return;
  const to = canvasPos(e);
  const from = state.dragFrom;
  state.dragFrom = null;
  state.dragPos = null;
  if (Math.hypot(to.x - from.x, to.y - from.y) < 12) return;
  if (state.mode !== 'build') return;
  placeBeamTool(from, to);
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (!state.started) { state.started = true; return; }
  const tool = TOOLS.find((t) => t.key === e.key);
  if (tool) { state.tool = tool.id; return; }
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'r' || e.key === 'R') loadLevel(state.levelIndex);
  else if (e.key === 'c' || e.key === 'C') { loadLevel(state.levelIndex); }
  else if (e.key === 'l' || e.key === 'L') loadLevel(state.levelIndex + 1);
  else if (e.key === 'd' || e.key === 'D') { buildDemoBridge(state.world, state.anchors); refreshParts(); }
  else if (e.key === 'n' || e.key === 'N') { if (state.result === 'win') loadLevel(state.levelIndex + 1); }
  else if (e.key === 'b' || e.key === 'B') {
    const p = state.mouse;
    explode(state.world, p.x, p.y);
    playBoomSound();
  }
});

// ---- loop ----
let lastSnapCheck = 0;

function frame() {
  applyShot();
  if (state.mode === 'play' && state.started) {
    stepPhysics(state.world);
    if (state.world.snapped > lastSnapCheck) {
      lastSnapCheck = state.world.snapped;
      playSnapSound();
    }
    if (state.result !== 'win' && flagReached(state.world, state.level.flag)) {
      state.result = 'win';
      state.stars = state.partsUsed <= state.level.par ? 3 : state.partsUsed <= state.level.budget ? 2 : 1;
      playWinSound();
      announce(`Flag reached! ${state.stars} stars with ${state.partsUsed} parts.`);
    } else if (!state.result && state.world.snapped >= 6 && state.world.time > 4) {
      state.result = 'collapse';
    }
  } else {
    lastSnapCheck = state.world.snapped;
  }

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBlueprintGrid(ctx);
  drawTerrain(ctx, state.world);
  drawFlag(ctx, state.level.flag, state.result === 'win');
  drawParts(ctx, state.world);
  if (state.dragFrom && state.dragPos) drawGhostBeam(ctx, state.dragFrom, state.dragPos);
  drawHud(ctx, state);
  drawToolbar(ctx, state);
  if (!state.started) drawTitleScreen(ctx);
  requestAnimationFrame(frame);
}

loadLevel(0);
document.title = `${GAME_TITLE} — build the bridge, watch gravity judge it`;
requestAnimationFrame(frame);
