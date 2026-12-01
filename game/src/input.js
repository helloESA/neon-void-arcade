// NEON VOID — keyboard and mouse state. Raw events land here; main.js
// samples them once per frame into the plain control shape the world eats.

const HANDLED_CODES = [
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'
];

function createInputState() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouseDown: false
  };
}

function attachInput(input, keyTarget, pointerTarget) {
  keyTarget.addEventListener('keydown', (event) => {
    if (HANDLED_CODES.includes(event.code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  keyTarget.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  keyTarget.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  pointerTarget.addEventListener('mousedown', () => {
    input.mouseDown = true;
  });
  pointerTarget.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  pointerTarget.addEventListener('mouseleave', () => {
    input.mouseDown = false;
  });
}

// The world's view of the controls for one step.
function sampleControls(input) {
  const keys = input.keys;
  return {
    left: keys.has('ArrowLeft') || keys.has('KeyA'),
    right: keys.has('ArrowRight') || keys.has('KeyD'),
    up: keys.has('ArrowUp') || keys.has('KeyW'),
    down: keys.has('ArrowDown') || keys.has('KeyS'),
    fire: keys.has('Space') || input.mouseDown
  };
}

// Edge-triggered key reads for menus and pause: true once per physical press.
function takePress(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}

function clearPresses(input) {
  input.pressed.clear();
}
