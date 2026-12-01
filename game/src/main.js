// NEON VOID — entry point: wires input, world and renderer together and
// runs the fixed-step loop. The simulation always advances in 1/60 steps
// however fast the display refreshes, so the game plays at one speed
// everywhere and input lands in the same step it arrives in.

const FIXED_STEP = 1 / 60;
const HISCORE_KEY = 'neon-void-hiscore';

function loadHiScore(world) {
  try {
    const saved = Number(window.localStorage.getItem(HISCORE_KEY));
    if (Number.isFinite(saved) && saved > 0) world.hiScore = Math.floor(saved);
  } catch (error) {
    // Storage can be unavailable (private mode, file origin): play on.
  }
}

function saveHiScore(world) {
  try {
    window.localStorage.setItem(HISCORE_KEY, String(world.hiScore));
  } catch (error) {
    // Same as above: a hi-score that cannot persist is not an error.
  }
}

function bootNeonVoid() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const input = createInputState();
  attachInput(input, window, canvas);

  const shotName = new URLSearchParams(window.location.search).get('shot');
  if (shotName) {
    const shotWorld = createWorld(SHOT_SEEDS[shotName] || 777);
    shotWorld.hiScore = 9750;
    applyShotScene(shotWorld, shotName);
    drawScene(ctx, shotWorld);
    window.__shotWorld = shotWorld;
    window.__shotReady = true;
    return;
  }

  const world = createWorld((Math.random() * 1000000000) | 0);
  loadHiScore(world);
  let lastTime = performance.now();
  let accumulator = 0;
  let hiScoreSaved = false;

  function handleMenuKeys() {
    if (takePress(input, 'Enter')) {
      if (world.mode === 'title' || world.mode === 'gameover') {
        startGame(world);
        hiScoreSaved = false;
      }
    }
    if (takePress(input, 'KeyP') || takePress(input, 'Escape')) {
      if (world.mode === 'playing' || world.mode === 'waveclear') {
        world.paused = !world.paused;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = (now - lastTime) / 1000;
    lastTime = now;
    if (elapsed > 0.25) elapsed = 0.25;
    handleMenuKeys();
    if (world.paused) {
      accumulator = 0;
    } else {
      accumulator += elapsed;
      const controls = sampleControls(input);
      while (accumulator >= FIXED_STEP) {
        updateWorld(world, controls, FIXED_STEP);
        accumulator -= FIXED_STEP;
      }
    }
    if (world.mode === 'gameover' && !hiScoreSaved) {
      saveHiScore(world);
      hiScoreSaved = true;
    }
    drawScene(ctx, world);
    clearPresses(input);
  }

  requestAnimationFrame(frame);
}

bootNeonVoid();
