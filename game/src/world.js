// NEON VOID — the whole simulation: player, drone formation, divers,
// bullets both ways, collisions, combo, power-ups, waves and lives.
// No DOM and no drawing here; render.js only reads what this file maintains,
// and main.js steps it at a fixed 60 steps a second.

function createWorld(seed) {
  const rng = mulberry32((seed >>> 0) || 1);
  const world = {
    rng: rng,
    mode: 'title',
    paused: false,
    time: 0,
    score: 0,
    hiScore: 0,
    lives: STARTING_LIVES,
    wave: 0,
    comboChain: 0,
    comboTimer: 0,
    multiplier: 1,
    player: null,
    drones: [],
    divers: [],
    playerBullets: [],
    enemyBullets: [],
    powerups: [],
    particles: [],
    formationDir: 1,
    formationOffsetX: 0,
    formationBaseY: FORMATION_TOP,
    fireTimer: 0,
    diverTimer: 0,
    bannerTimer: 0,
    shakeTimer: 0,
    stars: []
  };
  for (let i = 0; i < 160; i++) {
    world.stars.push({
      x: rng() * FIELD_WIDTH,
      y: rng() * FIELD_HEIGHT,
      size: rng() < 0.85 ? 1 : 2,
      phase: rng() * Math.PI * 2
    });
  }
  resetPlayer(world);
  return world;
}

function resetPlayer(world) {
  world.player = {
    x: FIELD_WIDTH / 2,
    y: PLAYER_Y,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    fireCooldown: 0,
    invulnerableTimer: 0,
    spreadTimer: 0,
    shield: false,
    alive: true
  };
}

function startGame(world) {
  world.score = 0;
  world.lives = STARTING_LIVES;
  world.wave = 0;
  world.comboChain = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.playerBullets = [];
  world.enemyBullets = [];
  world.powerups = [];
  world.particles = [];
  world.divers = [];
  world.paused = false;
  resetPlayer(world);
  nextWave(world);
  world.mode = 'playing';
}

function nextWave(world) {
  world.wave += 1;
  spawnFormation(world);
  world.divers = [];
  world.enemyBullets = [];
  world.powerups = [];
  world.fireTimer = 1.4;
  world.diverTimer = 2.2;
  world.bannerTimer = 1.6;
}

function spawnFormation(world) {
  const settings = waveSettings(world.wave);
  world.drones = [];
  for (let row = 0; row < settings.rows; row++) {
    for (let col = 0; col < FORMATION_COLS; col++) {
      world.drones.push({ col: col, row: row, alive: true, flashTimer: 0 });
    }
  }
  world.formationDir = 1;
  world.formationOffsetX = 0;
  world.formationBaseY = FORMATION_TOP;
}

function droneCenterX(world, drone) {
  return FORMATION_LEFT + world.formationOffsetX + drone.col * FORMATION_GAP_X;
}

function droneCenterY(world, drone) {
  return world.formationBaseY + drone.row * FORMATION_GAP_Y;
}

function aliveDroneCount(world) {
  let count = 0;
  for (const drone of world.drones) if (drone.alive) count += 1;
  return count;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) * 2 < aw + bw && Math.abs(ay - by) * 2 < ah + bh;
}

function explode(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = randRange(world.rng, 40, 260);
    const life = randRange(world.rng, 0.3, 0.85);
    world.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: life,
      maxLife: life,
      color: color,
      size: randRange(world.rng, 2, 4.5)
    });
  }
}

// A kill feeds the combo: chained kills inside the window raise the
// multiplier one step at a time, up to the cap, and the score pays it.
function registerKill(world, baseScore, x, y, color) {
  if (world.comboTimer > 0) world.comboChain += 1;
  else world.comboChain = 1;
  world.comboTimer = COMBO_WINDOW_SECONDS;
  world.multiplier = clamp(world.comboChain, 1, COMBO_MAX_MULTIPLIER);
  world.score += baseScore * world.multiplier;
  explode(world, x, y, color, 14);
  maybeDropPowerup(world, x, y);
}

function maybeDropPowerup(world, x, y) {
  if (!chance(world.rng, POWERUP_DROP_CHANCE)) return;
  const type = world.rng() < 0.5 ? 'spread' : 'shield';
  world.powerups.push({ x: x, y: y, type: type, width: 26, height: 26, caught: false });
}

function applyPowerup(world, type) {
  if (type === 'spread') world.player.spreadTimer = SPREAD_SECONDS;
  else if (type === 'shield') world.player.shield = true;
}

// The one place a life is lost, so a death always has a visible cause:
// an enemy bullet, a diver's body, or the formation overrunning the line.
function damagePlayer(world) {
  const player = world.player;
  world.lives -= 1;
  world.comboChain = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.shakeTimer = 0.35;
  explode(world, player.x, player.y, PALETTE.player, 26);
  if (world.lives <= 0) {
    endGame(world);
    return;
  }
  player.invulnerableTimer = INVULNERABLE_SECONDS;
  player.spreadTimer = 0;
}

function blockHitWithShield(world) {
  world.player.shield = false;
  world.player.invulnerableTimer = 0.9;
  explode(world, world.player.x, world.player.y, PALETTE.shield, 10);
}

function endGame(world) {
  world.mode = 'gameover';
  world.player.alive = false;
  if (world.score > world.hiScore) world.hiScore = world.score;
}

function updateWorld(world, controls, dt) {
  world.time += dt;
  updateParticles(world, dt);
  if (world.shakeTimer > 0) world.shakeTimer -= dt;
  if (world.mode === 'playing') {
    updatePlaying(world, controls, dt);
  } else if (world.mode === 'waveclear') {
    updatePlayer(world, controls, dt);
    world.bannerTimer -= dt;
    if (world.bannerTimer <= 0) {
      nextWave(world);
      world.mode = 'playing';
    }
  }
}

function updatePlaying(world, controls, dt) {
  const settings = waveSettings(world.wave);
  updatePlayer(world, controls, dt);
  updateFormation(world, settings, dt);
  updateDivers(world, settings, dt);
  updateEnemyFire(world, settings, dt);
  updateBullets(world, dt);
  updatePowerups(world, dt);
  updateCombo(world, dt);
  resolveCollisions(world);
  if (world.mode !== 'playing') return;
  if (aliveDroneCount(world) === 0) {
    world.mode = 'waveclear';
    world.bannerTimer = 1.8;
    world.divers = [];
    world.enemyBullets = [];
  }
}

function updatePlayer(world, controls, dt) {
  const player = world.player;
  if (!player.alive) return;
  if (controls.left) player.x -= PLAYER_SPEED * dt;
  if (controls.right) player.x += PLAYER_SPEED * dt;
  if (controls.up) player.y -= PLAYER_SPEED * dt;
  if (controls.down) player.y += PLAYER_SPEED * dt;
  player.x = clamp(player.x, 40, FIELD_WIDTH - 40);
  player.y = clamp(player.y, FIELD_HEIGHT / 2, FIELD_HEIGHT - 36);
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (player.invulnerableTimer > 0) player.invulnerableTimer -= dt;
  if (player.spreadTimer > 0) player.spreadTimer -= dt;
  if (controls.fire && player.fireCooldown <= 0) {
    firePlayerGuns(world);
    player.fireCooldown = PLAYER_FIRE_INTERVAL;
  }
}

function firePlayerGuns(world) {
  const player = world.player;
  spawnPlayerBullet(world, player.x, player.y - 24, 0);
  if (player.spreadTimer > 0) {
    spawnPlayerBullet(world, player.x - 16, player.y - 16, -55);
    spawnPlayerBullet(world, player.x + 16, player.y - 16, 55);
  }
}

function spawnPlayerBullet(world, x, y, vx) {
  world.playerBullets.push({ x: x, y: y, vx: vx, vy: -PLAYER_BULLET_SPEED, width: 5, height: 14, dead: false });
}

function updateFormation(world, settings, dt) {
  world.formationOffsetX += world.formationDir * settings.swaySpeed * dt;
  let minX = Infinity;
  let maxX = -Infinity;
  let lowestY = 0;
  for (const drone of world.drones) {
    if (drone.flashTimer > 0) drone.flashTimer -= dt;
    if (!drone.alive) continue;
    const x = droneCenterX(world, drone);
    const y = droneCenterY(world, drone);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y > lowestY) lowestY = y;
  }
  if (maxX > FIELD_WIDTH - 56 || minX < 56) {
    world.formationDir *= -1;
    world.formationOffsetX += world.formationDir * 2;
    world.formationBaseY += settings.stepDown;
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (lowestY + DRONE_HEIGHT / 2 >= world.player.y - 26) {
    if (world.player.alive && world.player.invulnerableTimer <= 0) {
      if (world.player.shield) blockHitWithShield(world);
      else damagePlayer(world);
    }
    world.formationBaseY = FORMATION_TOP;
  }
}

// Divers break off and swoop at the player: each one steers toward the
// ship's current position with a limited turn rate, so it can be dodged
// or shot down, but standing still is never safe.
function spawnDiver(world) {
  const fromLeft = world.rng() < 0.5;
  world.divers.push({
    x: fromLeft ? -30 : FIELD_WIDTH + 30,
    y: randRange(world.rng, 120, 220),
    vx: (fromLeft ? 1 : -1) * 150,
    vy: 20,
    speed: randRange(world.rng, 185, 215),
    phase: world.rng() * Math.PI * 2,
    age: 0,
    alive: true,
    width: DIVER_WIDTH,
    height: DIVER_HEIGHT
  });
}

function updateDivers(world, settings, dt) {
  world.diverTimer -= dt;
  if (world.diverTimer <= 0) {
    spawnDiver(world);
    world.diverTimer = settings.diverInterval * randRange(world.rng, 0.8, 1.25);
  }
  const player = world.player;
  for (const diver of world.divers) {
    diver.age += dt;
    const dx = player.x - diver.x;
    const dy = player.y - diver.y;
    const length = Math.hypot(dx, dy) || 1;
    const turn = Math.min(1, 2.1 * dt);
    diver.vx += ((dx / length) * diver.speed - diver.vx) * turn;
    diver.vy += ((dy / length) * diver.speed - diver.vy) * turn;
    diver.x += diver.vx * dt;
    diver.y += diver.vy * dt + Math.sin(diver.age * 3 + diver.phase) * 12 * dt;
    if (diver.x < -70 || diver.x > FIELD_WIDTH + 70 || diver.y > FIELD_HEIGHT + 40 || diver.y < -70) {
      diver.alive = false;
    }
  }
  world.divers = world.divers.filter((diver) => diver.alive);
}

function pickShooterDrone(world) {
  const alive = world.drones.filter((drone) => drone.alive);
  if (alive.length === 0) return null;
  return alive[Math.floor(world.rng() * alive.length)];
}

function fireEnemyBullet(world, x, y) {
  const settings = waveSettings(world.wave);
  const dx = world.player.x - x;
  const dy = world.player.y - y;
  const length = Math.hypot(dx, dy) || 1;
  world.enemyBullets.push({
    x: x,
    y: y,
    vx: (dx / length) * settings.bulletSpeed,
    vy: (dy / length) * settings.bulletSpeed,
    width: 9,
    height: 9,
    dead: false
  });
}

function updateEnemyFire(world, settings, dt) {
  if (settings.fireInterval <= 0) return;
  world.fireTimer -= dt;
  if (world.fireTimer > 0) return;
  const shooter = pickShooterDrone(world);
  if (shooter) {
    fireEnemyBullet(world, droneCenterX(world, shooter), droneCenterY(world, shooter) + 18);
  }
  world.fireTimer = settings.fireInterval * randRange(world.rng, 0.75, 1.3);
}

function updateBullets(world, dt) {
  for (const bullet of world.playerBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }
  for (const bullet of world.enemyBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.y > FIELD_HEIGHT + 30 || bullet.x < -30 || bullet.x > FIELD_WIDTH + 30) {
      bullet.dead = true;
    }
  }
  world.enemyBullets = world.enemyBullets.filter((bullet) => !bullet.dead);
}

function updatePowerups(world, dt) {
  for (const powerup of world.powerups) {
    powerup.y += POWERUP_FALL_SPEED * dt;
  }
}

function updateCombo(world, dt) {
  if (world.comboTimer <= 0) return;
  world.comboTimer -= dt;
  if (world.comboTimer <= 0) {
    world.comboChain = 0;
    world.multiplier = 1;
  }
}

function updateParticles(world, dt) {
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);
}

function resolveCollisions(world) {
  const player = world.player;
  resolveBulletHits(world);
  if (!player.alive) return;
  resolvePowerupCatches(world);
  if (player.invulnerableTimer > 0) return;
  resolveEnemyBulletHits(world);
  if (!player.alive || player.invulnerableTimer > 0) return;
  resolveBodyHits(world);
}

function resolveBulletHits(world) {
  for (const bullet of world.playerBullets) {
    if (bullet.dead) continue;
    for (const drone of world.drones) {
      if (!drone.alive) continue;
      const x = droneCenterX(world, drone);
      const y = droneCenterY(world, drone);
      if (rectsOverlap(bullet.x, bullet.y, bullet.width, bullet.height, x, y, DRONE_WIDTH, DRONE_HEIGHT)) {
        drone.alive = false;
        bullet.dead = true;
        registerKill(world, SCORE_DRONE, x, y, PALETTE.drone[drone.row % PALETTE.drone.length]);
        break;
      }
    }
    if (bullet.dead) continue;
    for (const diver of world.divers) {
      if (!diver.alive) continue;
      if (rectsOverlap(bullet.x, bullet.y, bullet.width, bullet.height, diver.x, diver.y, diver.width, diver.height)) {
        diver.alive = false;
        bullet.dead = true;
        registerKill(world, SCORE_DIVER, diver.x, diver.y, PALETTE.diver);
        break;
      }
    }
  }
  world.playerBullets = world.playerBullets.filter((bullet) => !bullet.dead && bullet.y > -30);
  world.divers = world.divers.filter((diver) => diver.alive);
}

function resolvePowerupCatches(world) {
  const player = world.player;
  for (const powerup of world.powerups) {
    if (rectsOverlap(powerup.x, powerup.y, powerup.width, powerup.height, player.x, player.y, player.width, player.height)) {
      powerup.caught = true;
      applyPowerup(world, powerup.type);
      explode(world, powerup.x, powerup.y, powerup.type === 'spread' ? PALETTE.spread : PALETTE.shield, 8);
    }
  }
  world.powerups = world.powerups.filter((powerup) => !powerup.caught && powerup.y < FIELD_HEIGHT + 20);
}

function resolveEnemyBulletHits(world) {
  const player = world.player;
  for (const bullet of world.enemyBullets) {
    if (rectsOverlap(bullet.x, bullet.y, bullet.width, bullet.height, player.x, player.y, player.width - 8, player.height - 6)) {
      bullet.dead = true;
      if (player.shield) blockHitWithShield(world);
      else damagePlayer(world);
      break;
    }
  }
  world.enemyBullets = world.enemyBullets.filter((bullet) => !bullet.dead);
}

function resolveBodyHits(world) {
  const player = world.player;
  for (const diver of world.divers) {
    if (!diver.alive) continue;
    if (rectsOverlap(diver.x, diver.y, diver.width, diver.height, player.x, player.y, player.width - 6, player.height - 4)) {
      diver.alive = false;
      explode(world, diver.x, diver.y, PALETTE.diver, 12);
      if (player.shield) blockHitWithShield(world);
      else damagePlayer(world);
      break;
    }
  }
  world.divers = world.divers.filter((diver) => diver.alive);
}
