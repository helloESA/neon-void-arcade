// NEON VOID — staged scenes for screenshots. Opening the game with
// ?shot=start|play|frenzy|end freezes one honest frame of the real game:
// the same world, the same renderer, arranged by hand instead of played.
// Each scene uses its own fixed seed, so a scene renders identically
// every time it is opened.

const SHOT_SEEDS = { start: 1103, play: 2207, frenzy: 3313, end: 4417 };

function applyShotScene(world, name) {
  if (name === 'play') stagePlayScene(world);
  else if (name === 'frenzy') stageFinaleScene(world);
  else if (name === 'end') stageEndScene(world);
  else world.mode = 'title';
}

function knockOutPattern(world, modulus, offset) {
  for (const drone of world.drones) {
    if ((drone.col + drone.row * 2 + offset) % modulus === 0) drone.alive = false;
  }
}

function stagePlayScene(world) {
  startGame(world);
  world.wave = 2;
  spawnFormation(world);
  world.bannerTimer = 0;
  world.score = 2400;
  world.hiScore = 9750;
  knockOutPattern(world, 4, 0);
  world.player.x = 430;
  world.comboChain = 2;
  world.comboTimer = 1.9;
  world.multiplier = 2;
  spawnPlayerBullet(world, 430, 470, 0);
  spawnPlayerBullet(world, 430, 296, 0);
  world.divers.push({
    x: 905, y: 232, vx: -150, phase: 1.2, age: 1.4,
    alive: true, width: DIVER_WIDTH, height: DIVER_HEIGHT
  });
  world.enemyBullets.push(
    { x: 706, y: 322, vx: -42, vy: 232, width: 9, height: 9, dead: false },
    { x: 812, y: 428, vx: -88, vy: 214, width: 9, height: 9, dead: false }
  );
}

// The photogenic mid-action frame: the formation partly shot up, divers
// swooping, bullets both ways in flight, a power-up core dropping, the
// combo sitting at x3 and the spread shot visibly on the ship.
function stageFinaleScene(world) {
  startGame(world);
  world.wave = 3;
  spawnFormation(world);
  world.bannerTimer = 0;
  world.score = 7650;
  world.hiScore = 9750;
  world.lives = 2;
  knockOutPattern(world, 3, 1);
  knockOutPattern(world, 7, 3);
  world.player.x = 640;
  world.player.spreadTimer = 6.4;
  world.comboChain = 3;
  world.comboTimer = 2.1;
  world.multiplier = 3;
  spawnPlayerBullet(world, 624, 428, -55);
  spawnPlayerBullet(world, 640, 404, 0);
  spawnPlayerBullet(world, 656, 428, 55);
  spawnPlayerBullet(world, 640, 238, 0);
  world.divers.push(
    { x: 296, y: 208, vx: 162, phase: 0.6, age: 1.1, alive: true, width: DIVER_WIDTH, height: DIVER_HEIGHT },
    { x: 984, y: 306, vx: -172, phase: 2.4, age: 0.7, alive: true, width: DIVER_WIDTH, height: DIVER_HEIGHT }
  );
  world.enemyBullets.push(
    { x: 520, y: 300, vx: 36, vy: 238, width: 9, height: 9, dead: false },
    { x: 768, y: 388, vx: -30, vy: 240, width: 9, height: 9, dead: false },
    { x: 1058, y: 262, vx: -96, vy: 208, width: 9, height: 9, dead: false }
  );
  world.powerups.push({ x: 520, y: 392, type: 'spread', width: 26, height: 26, caught: false });
  explode(world, 778, 174, PALETTE.drone[1], 14);
}

function stageEndScene(world) {
  startGame(world);
  world.score = 12850;
  world.hiScore = 9750;
  world.wave = 4;
  spawnFormation(world);
  knockOutPattern(world, 5, 2);
  world.lives = 0;
  explode(world, world.player.x, world.player.y, PALETTE.player, 22);
  endGame(world);
}
