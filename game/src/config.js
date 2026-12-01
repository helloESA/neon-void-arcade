// NEON VOID — tuning, field geometry, palette and the per-wave table.
// Everything numeric about how the game feels lives in this one file.

const FIELD_WIDTH = 1280;
const FIELD_HEIGHT = 720;

const PLAYER_Y = 650;
const PLAYER_SPEED = 430;
const PLAYER_WIDTH = 46;
const PLAYER_HEIGHT = 34;
const PLAYER_FIRE_INTERVAL = 0.16;
const PLAYER_BULLET_SPEED = 780;

const ENEMY_BULLET_BASE_SPEED = 230;
const DRONE_WIDTH = 44;
const DRONE_HEIGHT = 30;
const DIVER_WIDTH = 38;
const DIVER_HEIGHT = 30;

const FORMATION_COLS = 8;
const FORMATION_LEFT = 346;
const FORMATION_TOP = 120;
const FORMATION_GAP_X = 84;
const FORMATION_GAP_Y = 54;

const COMBO_WINDOW_SECONDS = 2.5;
const COMBO_MAX_MULTIPLIER = 5;
const STARTING_LIVES = 3;
const INVULNERABLE_SECONDS = 2.2;
const SPREAD_SECONDS = 10;
const POWERUP_FALL_SPEED = 120;
const POWERUP_DROP_CHANCE = 0.12;

const SCORE_DRONE = 100;
const SCORE_DIVER = 150;

const PALETTE = {
  background: '#04040f',
  backgroundDeep: '#010109',
  star: '#9fd8ff',
  player: '#37f6ff',
  playerCore: '#eaf6ff',
  drone: ['#ff3df0', '#ff5470', '#ffe95a', '#5dff8f', '#57a8ff'],
  diver: '#ff9f1c',
  bullet: '#aefcff',
  enemyBullet: '#ff5470',
  shield: '#57a8ff',
  spread: '#5dff8f',
  text: '#eaf6ff',
  dim: '#7d8fb3',
  accent: '#ffe95a',
  danger: '#ff3df0'
};

// How a wave behaves: more rows and faster sway as waves climb, enemy fire
// only from wave 2 onward, divers arriving steadily sooner.
function waveSettings(wave) {
  return {
    rows: wave >= 3 ? 5 : 4,
    swaySpeed: 36 + wave * 8,
    stepDown: 16,
    fireInterval: wave < 2 ? 0 : Math.max(0.6, 1.45 - wave * 0.12),
    diverInterval: Math.max(2.4, 4.8 - wave * 0.4),
    bulletSpeed: ENEMY_BULLET_BASE_SPEED + wave * 18
  };
}
