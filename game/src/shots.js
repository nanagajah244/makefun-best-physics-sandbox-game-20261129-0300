// shots.js — RIVET FALLS screenshot presets (?shot=cover|collapse|toolbar|flight).
// One clear job: deterministic staged scenes so the maker screenshots show
// a real mid-collapse / mid-flight game, never an empty canvas.
// Each preset returns { levelIndex, steps, setup } — setup builds the scene,
// steps runs the physics that many ticks before the first painted frame.
import { buildDemoBridge, buildDemoRocketCart, spawnCart } from './levels.js';
import { createParticle, addParticle, createBeam, addBeam, explode } from './physics.js';

export function shotPreset(name) {
  if (name === 'collapse') {
    return {
      levelIndex: 0,
      steps: 105,
      setup(state) {
        buildDemoBridge(state.world, state.anchors);
        spawnCart(state.world, 150, 470);
        // an extra ball drops onto the bridge mid-span to break it
        const ball = createParticle(640, 180, { kind: 'ball', radius: 14 });
        addParticle(state.world, ball);
      },
    };
  }
  if (name === 'toolbar') {
    return {
      levelIndex: 0,
      steps: 0,
      setup(state) {
        buildDemoBridge(state.world, state.anchors);
        spawnCart(state.world, 150, 470);
        state.tool = 'steel';
      },
    };
  }
  if (name === 'flight') {
    return {
      levelIndex: 2,
      steps: 80,
      setup(state) {
        buildDemoRocketCart(state.world, 140, 470);
        const ball = createParticle(700, 200, { kind: 'ball', radius: 14 });
        addParticle(state.world, ball);
      },
    };
  }
  // cover (default): bridge half-collapsed mid-fall, cart on it, toolbar + HUD visible
  return {
    levelIndex: 0,
    steps: 115,
    setup(state) {
      buildDemoBridge(state.world, state.anchors);
      const cart = spawnCart(state.world, 330, 470);
      // a bomb under the mid-span, detonated at setup time for the collapse
      explode(state.world, 640, 540, 120);
      void cart;
    },
  };
}
