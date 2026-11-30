// Ember Clash — shared constants: arena, fighters and moves.
// One clear job: every number the rest of the game tunes lives here.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const GROUND_Y = 648;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.75;
export const WALK_SPEED = 4.2;
export const JUMP_SPEED = -13.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// A move: startup / active / recovery in frames at 60fps, reach in px,
// damage, hitstun in frames, knockback in px, and hitstop frames.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 8, range: 78, damage: 6, hitstun: 13, knockback: 5, hitstop: 4 },
  kick: { startup: 8, active: 4, recovery: 14, range: 108, damage: 10, hitstun: 17, knockback: 9, hitstop: 6 },
  special: { startup: 10, active: 6, recovery: 18, range: 138, damage: 14, hitstun: 21, knockback: 13, hitstop: 8 },
};

export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Fox',
    body: '#e8632c',
    bodyDark: '#a83c14',
    belly: '#ffb347',
    accent: '#ffd23e',
    aura: '#ff7a1a',
    specialName: 'EMBER RUSH',
  },
  nivalis: {
    id: 'nivalis',
    name: 'NIVALIS',
    title: 'the Frost Wolf',
    body: '#3f7fd0',
    bodyDark: '#1f4d8f',
    belly: '#cfe8ff',
    accent: '#7fe3ff',
    aura: '#4db8ff',
    specialName: 'FROST RUSH',
  },
};

export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' },
};
