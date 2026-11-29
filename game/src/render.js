// render.js — RIVET FALLS drawing: blueprint sky, terrain, parts, HUD, toolbar.
// One clear job: turn game state into pixels. No logic, no input.
import { COLORS, VIEW_W, VIEW_H, TOOLBAR_H, TOOLS, GAME_TITLE, GAME_TAGLINE } from './config.js';

export function drawBlueprintGrid(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= VIEW_W; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); ctx.stroke();
  }
  for (let y = 0; y <= VIEW_H; y += 20) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  ctx.strokeStyle = COLORS.gridBold;
  for (let x = 0; x <= VIEW_W; x += 100) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); ctx.stroke();
  }
  for (let y = 0; y <= VIEW_H; y += 100) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  // moon + stars, pure decoration
  ctx.fillStyle = '#f4f1de';
  ctx.beginPath(); ctx.arc(1120, 90, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.skyTop;
  ctx.beginPath(); ctx.arc(1132, 82, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,241,222,0.8)';
  for (const [sx, sy] of [[180, 70], [420, 50], [640, 110], [880, 60], [300, 150], [760, 150]]) {
    ctx.fillRect(sx, sy, 2, 2);
  }
}

export function drawTerrain(ctx, world) {
  for (const g of world.grounds) {
    ctx.strokeStyle = COLORS.groundTop;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2); ctx.stroke();
    ctx.strokeStyle = COLORS.ground;
    ctx.lineWidth = 22;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo(g.x1, g.y1 + 12); ctx.lineTo(g.x2, g.y2 + 12); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export function drawFlag(ctx, flag, reached) {
  const bob = Math.sin(Date.now() / 300) * 3;
  ctx.strokeStyle = COLORS.chalk;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(flag.x, flag.y + 40); ctx.lineTo(flag.x, flag.y - 44); ctx.stroke();
  ctx.fillStyle = reached ? COLORS.good : COLORS.flag;
  ctx.beginPath();
  ctx.moveTo(flag.x, flag.y - 44);
  ctx.lineTo(flag.x + 42, flag.y - 34 + bob);
  ctx.lineTo(flag.x, flag.y - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.chalk;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FLAG', flag.x - 12, flag.y + 58);
}

export function drawParts(ctx, world) {
  // beams first (under rivets)
  for (const b of world.beams) {
    if (b.broken) continue;
    const stress = b.stress ?? 0;
    ctx.lineWidth = b.material === 'steel' ? 7 : b.material === 'rope' ? 2 : 5;
    if (stress > 0.75) ctx.strokeStyle = '#ef476f';
    else if (b.material === 'steel') ctx.strokeStyle = COLORS.steel;
    else if (b.material === 'rope') ctx.strokeStyle = COLORS.rope;
    else ctx.strokeStyle = COLORS.wood;
    ctx.beginPath(); ctx.moveTo(b.a.x, b.a.y); ctx.lineTo(b.b.x, b.b.y); ctx.stroke();
    if (stress > 0.4) {
      ctx.fillStyle = stress > 0.75 ? '#ef476f' : '#ffb703';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('!', (b.a.x + b.b.x) / 2 - 3, (b.a.y + b.b.y) / 2 - 6);
    }
  }
  for (const p of world.particles) {
    if (p.dead) continue;
    if (p.kind === 'wheel') {
      ctx.fillStyle = '#22223b';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.chalk;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + world.time;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(a) * p.radius, p.y + Math.sin(a) * p.radius);
      }
      ctx.stroke();
      continue;
    }
    if (p.kind === 'thruster') {
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb8500';
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y + 8); ctx.lineTo(p.x - 2, p.y + 22 + Math.random() * 6);
      ctx.lineTo(p.x + 4, p.y + 8); ctx.closePath(); ctx.fill();
      continue;
    }
    if (p.kind === 'bomb') {
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ef476f';
      ctx.font = 'bold 12px monospace'; ctx.fillText('💣', p.x - 7, p.y + 5);
      continue;
    }
    if (p.kind === 'ball') {
      ctx.fillStyle = '#6c757d';
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.chalk; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.stroke();
      continue;
    }
    // rivet / joint / cart node: glowing dot
    ctx.fillStyle = p.pinned ? COLORS.rivet : COLORS.chalk;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    if (p.pinned) {
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 3, 0, Math.PI * 2); ctx.stroke();
    }
  }
  for (const e of world.explosions) {
    ctx.globalAlpha = Math.max(0, e.life);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb8500';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const s of world.sparks) {
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    ctx.globalAlpha = 1;
  }
}

export function drawGhostBeam(ctx, from, to) {
  if (!from || !to) return;
  ctx.strokeStyle = 'rgba(244,241,222,0.6)';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.setLineDash([]);
}

export function drawHud(ctx, state) {
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = COLORS.rivet;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(GAME_TITLE, 16, 34);
  ctx.fillStyle = COLORS.chalk;
  ctx.font = '13px monospace';
  ctx.fillText(state.level.name, 16, 54);
  ctx.fillStyle = COLORS.chalkDim;
  ctx.font = '13px monospace';
  ctx.fillText(state.level.goal, 330, 26);
  const parts = state.partsUsed;
  ctx.fillStyle = parts > state.level.budget ? COLORS.danger : COLORS.chalk;
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`PARTS ${parts}/${state.level.budget}`, 330, 50);
  ctx.fillStyle = COLORS.chalk;
  ctx.fillText(`SNAPPED ${state.world.snapped}`, 560, 50);
  ctx.fillText(`TIME ${Math.floor(state.world.time)}s`, 700, 50);
  // mode + result banner
  const mode = state.mode === 'play' ? '▶ PLAYING' : '✎ BUILD MODE';
  ctx.fillStyle = state.mode === 'play' ? COLORS.good : COLORS.rivet;
  ctx.font = 'bold 15px monospace';
  ctx.fillText(mode, 900, 34);
  if (state.result === 'win') {
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('★ FLAG! ' + state.stars + '★ — N = next level', 900, 56);
  } else if (state.result === 'collapse') {
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 16px monospace';
    ctx.fillText('✖ COLLAPSED — rebuild!', 900, 56);
  }
  // play / build button (top right)
  ctx.fillStyle = state.mode === 'play' ? '#ef476f' : '#06d6a0';
  ctx.fillRect(1150, 10, 114, 44);
  ctx.fillStyle = '#0a192f';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(state.mode === 'play' ? '■ STOP' : '▶ PLAY', 1172, 38);
}

export function drawToolbar(ctx, state) {
  const y = VIEW_H - TOOLBAR_H;
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(0, y, VIEW_W, TOOLBAR_H);
  ctx.fillStyle = COLORS.rivet;
  ctx.font = 'bold 13px monospace';
  ctx.fillText('BUILD TOOLBAR — click a tool, then click / drag on the canvas', 16, y + 20);
  let x = 12;
  for (const t of TOOLS) {
    const active = state.tool === t.id;
    ctx.fillStyle = active ? COLORS.rivet : '#1d3557';
    ctx.fillRect(x, y + 30, 112, 52);
    ctx.strokeStyle = active ? '#fff3b0' : COLORS.chalkDim;
    ctx.lineWidth = active ? 3 : 1;
    ctx.strokeRect(x, y + 30, 112, 52);
    ctx.fillStyle = active ? '#0a192f' : COLORS.chalk;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`[${t.key}] ${t.label}`, x + 7, y + 52);
    ctx.fillStyle = active ? '#0a192f' : COLORS.chalkDim;
    ctx.font = '11px monospace';
    ctx.fillText(t.hint, x + 7, y + 70);
    x += 120;
  }
  // level buttons on the right of the toolbar
  ctx.fillStyle = '#1d3557';
  ctx.fillRect(868, y + 30, 400, 52);
  ctx.fillStyle = COLORS.chalk;
  ctx.font = 'bold 13px monospace';
  ctx.fillText('[L] LEVEL   [D] DEMO   [R] RESET', 880, y + 52);
  ctx.font = '11px monospace';
  ctx.fillStyle = COLORS.chalkDim;
  ctx.fillText('SPACE = play/stop  •  drag beams between glowing rivets', 880, y + 70);
}

export function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(10,25,47,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.rivet;
  ctx.font = 'bold 72px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(GAME_TITLE, VIEW_W / 2, 240);
  ctx.fillStyle = COLORS.chalk;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(GAME_TAGLINE, VIEW_W / 2, 290);
  ctx.font = '16px monospace';
  ctx.fillStyle = COLORS.chalkDim;
  ctx.fillText('A physics sandbox: build with beams, wheels, thrusters and bombs,', VIEW_W / 2, 340);
  ctx.fillText('then press PLAY and watch gravity judge your work.', VIEW_W / 2, 366);
  ctx.fillStyle = COLORS.good;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('— CLICK TO START BUILDING —', VIEW_W / 2, 440);
  ctx.textAlign = 'left';
}
