// physics.js — RIVET FALLS custom verlet physics engine.
// One clear job: particles, beams (breakable constraints), gravity,
// ground collision and thruster/bomb forces. No library, no network.
export const GRAVITY = 0.55;
export const ITERATIONS = 6;

export function createParticle(x, y, opts = {}) {
  return {
    x, y, px: x, py: y,
    pinned: !!opts.pinned,
    radius: opts.radius ?? 5,
    kind: opts.kind ?? 'rivet', // rivet | wheel | ball | cart | thruster | bomb
    mass: opts.mass ?? 1,
    color: opts.color ?? '#f4f1de',
    dead: false,
    wheel: opts.kind === 'wheel',
  };
}

export function createBeam(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy);
  return {
    a, b, rest,
    material: opts.material ?? 'wood', // wood | steel | rope
    // strain at which the beam snaps, as a fraction of its rest length
    breakStrain: opts.material === 'steel' ? 0.3 : opts.material === 'rope' ? 0.55 : 0.2,
    broken: false,
    stress: 0, // 0..1, refreshed every step for the renderer
  };
}

export function createWorld(width, height) {
  return {
    width, height,
    particles: [],
    beams: [],
    grounds: [], // {x1,y1,x2,y2} solid segments
    time: 0,
    stepCount: 0,
    snapped: 0, // beams broken so far
    explosions: [], // {x,y,r,life} visual + force events
    sparks: [], // {x,y,vx,vy,life,color}
  };
}

export function addGround(world, x1, y1, x2, y2) {
  world.grounds.push({ x1, y1, x2, y2 });
}

export function addParticle(world, p) {
  world.particles.push(p);
  return p;
}

export function addBeam(world, beam) {
  world.beams.push(beam);
  return beam;
}

export function removeParticle(world, p) {
  p.dead = true;
  world.beams = world.beams.filter((b) => b.a !== p && b.b !== p);
  world.particles = world.particles.filter((q) => q !== p);
}

export function nearestParticle(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function collideGround(world, p) {
  for (const g of world.grounds) {
    const dx = g.x2 - g.x1;
    const dy = g.y2 - g.y1;
    const len2 = dx * dx + dy * dy || 1;
    const len = Math.sqrt(len2);
    // crossing check: a fast particle can jump clean through a thin segment
    // in one step, so catch it when its signed distance flips sides.
    const nx = -dy / len;
    const ny = dx / len;
    const s = (p.x - g.x1) * nx + (p.y - g.y1) * ny;
    const sPrev = (p.px - g.x1) * nx + (p.py - g.y1) * ny;
    if (s * sPrev < 0) {
      let t = ((p.x - g.x1) * dx + (p.y - g.y1) * dy) / len2;
      if (t >= -0.05 && t <= 1.05) {
        const side = sPrev >= 0 ? 1 : -1;
        const cx = p.x - nx * s + nx * side * (p.radius + 1);
        const cy = p.y - ny * s + ny * side * (p.radius + 1);
        p.x = cx;
        p.y = cy;
        p.py = p.y;
        continue;
      }
    }
    let t = ((p.x - g.x1) * dx + (p.y - g.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = g.x1 + dx * t;
    const cy = g.y1 + dy * t;
    const ddx = p.x - cx;
    const ddy = p.y - cy;
    const d = Math.hypot(ddx, ddy);
    const min = p.radius + 1;
    if (d < min && d > 0.0001) {
      const nx = ddx / d;
      const ny = ddy / d;
      p.x = cx + nx * min;
      p.y = cy + ny * min;
      // friction: damp the tangential velocity a little
      p.px += (p.x - p.px) * 0.12 * Math.abs(nx);
      p.py += (p.y - p.py) * 0.05;
    } else if (d <= 0.0001) {
      p.y = cy - min;
    }
  }
  // canvas walls + floor
  if (p.x < p.radius) { p.x = p.radius; }
  if (p.x > world.width - p.radius) { p.x = world.width - p.radius; }
  if (p.y > world.height - p.radius) { p.y = world.height - p.radius; p.py = p.y; }
  if (p.y < p.radius) { p.y = p.radius; }
}

export function explode(world, x, y, power = 260) {
  world.explosions.push({ x, y, r: 12, life: 1 });
  for (const p of world.particles) {
    if (p.pinned) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < power) {
      const f = (1 - d / power) * 26;
      p.px -= (dx / d) * f;
      p.py -= (dy / d) * f;
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const sp = 2 + (i % 5);
    world.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 1, color: i % 3 ? '#ffb703' : '#fb8500' });
  }
}

export function stepPhysics(world, dt = 1) {
  world.stepCount++;
  world.time += dt / 60;
  // integrate: verlet with gravity
  for (const p of world.particles) {
    if (p.pinned || p.dead) continue;
    const vx = (p.x - p.px) * 0.985;
    const vy = (p.y - p.py) * 0.985;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + GRAVITY * dt;
    // thrusters push up-right while the sim runs
    if (p.kind === 'thruster') {
      p.x += 0.9;
      p.y -= 1.35;
      if (world.stepCount % 3 === 0) {
        world.sparks.push({ x: p.x - 6, y: p.y + 8, vx: -1 - Math.random() * 2, vy: 2 + Math.random() * 2, life: 0.7, color: '#ff9f1c' });
      }
    }
    // wheels roll: a small constant push so carts actually drive
    if (p.kind === 'wheel') {
      p.x += 0.12;
    }
  }
  // satisfy beam constraints, several passes for stiffness
  for (let iter = 0; iter < ITERATIONS; iter++) {
    for (const b of world.beams) {
      if (b.broken) continue;
      const dx = b.b.x - b.a.x;
      const dy = b.b.y - b.a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const strain = Math.abs(d - b.rest) / b.rest;
      b.stress = Math.min(1, strain / b.breakStrain);
      if (strain > b.breakStrain) {
        b.broken = true;
        world.snapped++;
        const mx = (b.a.x + b.b.x) / 2;
        const my = (b.a.y + b.b.y) / 2;
        for (let i = 0; i < 8; i++) {
          world.sparks.push({ x: mx, y: my, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 0.8, color: '#e07a5f' });
        }
        continue;
      }
      const diff = (d - b.rest) / d;
      const wa = b.a.pinned ? 0 : 0.5;
      const wb = b.b.pinned ? 0 : 0.5;
      const sum = wa + wb;
      if (sum === 0) continue;
      const ox = dx * diff;
      const oy = dy * diff;
      if (!b.a.pinned) { b.a.x += (ox * wa) / sum; b.a.y += (oy * wa) / sum; }
      if (!b.b.pinned) { b.b.x -= (ox * wb) / sum; b.b.y -= (oy * wb) / sum; }
    }
  }
  // rope beams never hold compression: they go slack, handled by breakStrain
  for (const p of world.particles) collideGround(world, p);
  // bombs detonate on a timer once the sim runs
  for (const p of [...world.particles]) {
    if (p.kind === 'bomb' && world.stepCount > 0 && world.stepCount % 150 === 0) {
      explode(world, p.x, p.y);
      removeParticle(world, p);
    }
  }
  // decay effects
  for (const e of world.explosions) { e.r += 6; e.life -= 0.08; }
  world.explosions = world.explosions.filter((e) => e.life > 0);
  for (const s of world.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.15; s.life -= 0.05; }
  world.sparks = world.sparks.filter((s) => s.life > 0);
}

export function countParts(world) {
  return world.particles.filter((p) => !p.pinned).length + world.beams.length;
}
