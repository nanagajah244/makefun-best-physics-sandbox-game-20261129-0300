// config.js — RIVET FALLS constants: canvas, colours, tools, budgets.
// One clear job: every tunable number in one place.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOOLBAR_H = 96;
export const GRID = 20;

export const COLORS = {
  skyTop: '#0d2137',
  skyBottom: '#132e4d',
  grid: 'rgba(120,180,255,0.10)',
  gridBold: 'rgba(120,180,255,0.18)',
  wood: '#e9c46a',
  woodDark: '#b0893c',
  steel: '#8ecae6',
  steelDark: '#4a7fa5',
  rope: '#f4a261',
  rivet: '#ffb703',
  chalk: '#f4f1de',
  chalkDim: '#9db4c8',
  danger: '#ef476f',
  good: '#06d6a0',
  flag: '#06d6a0',
  ground: '#1d3557',
  groundTop: '#457b9d',
  hud: '#0a192f',
};

export const TOOLS = [
  { id: 'beam', key: '1', label: 'BEAM', hint: 'drag rivet-rivet', cost: 1 },
  { id: 'steel', key: '2', label: 'STEEL', hint: 'strong beam', cost: 2 },
  { id: 'wheel', key: '3', label: 'WHEEL', hint: 'click to place', cost: 2 },
  { id: 'thruster', key: '4', label: 'THRUST', hint: 'rocket push', cost: 3 },
  { id: 'bomb', key: '5', label: 'BOMB', hint: 'blows on PLAY', cost: 2 },
  { id: 'ball', key: '6', label: 'BALL', hint: 'wrecking ball', cost: 1 },
  { id: 'erase', key: '7', label: 'ERASE', hint: 'click to remove', cost: 0 },
];

export const GAME_TITLE = 'RIVET FALLS';
export const GAME_TAGLINE = 'BUILD THE BRIDGE — WATCH GRAVITY JUDGE IT';
