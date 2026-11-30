// Ember Clash — entry point: the loop, the screens and the wiring.
// One clear job: own the canvas, read the keys, step the match, draw it.

import { CANVAS_H, CANVAS_W, CONTROLS } from './config.js';
import { Input } from './input.js';
import { Match } from './world.js';
import { render, renderTitle } from './render.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const input = new Input();
const sounds = new SoundBank();
const match = new Match(1);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const shotState = shot ? applyShot(match, shot) : null;

let screen = shotState && shotState.mode === 'title' ? 'title' : 'game';
let frame = 0;
let prevP1Health = match.p1.health;
let prevP2Health = match.p2.health;

function readCommands() {
  const c = (map) => ({
    left: input.isHeld(map.left),
    right: input.isHeld(map.right),
    jump: input.wasPressed(map.jump),
    block: input.isHeld(map.block),
    punch: input.wasPressed(map.punch),
    kick: input.wasPressed(map.kick),
    special: input.wasPressed(map.special),
  });
  return { cmd1: c(CONTROLS.p1), cmd2: c(CONTROLS.p2) };
}

function playHitSounds() {
  if (match.p1.health < prevP1Health) {
    if (match.p1.health <= 0) sounds.ko();
    else if (match.p1.state === 'hit') sounds.punch();
  }
  if (match.p2.health < prevP2Health) {
    if (match.p2.health <= 0) sounds.ko();
    else if (match.p2.state === 'hit') sounds.punch();
  }
  prevP1Health = match.p1.health;
  prevP2Health = match.p2.health;
}

function startGame() {
  sounds.unlock();
  sounds.bell();
  match.startMatch();
  screen = 'game';
  prevP1Health = match.p1.health;
  prevP2Health = match.p2.health;
}

canvas.addEventListener('click', () => {
  if (screen === 'title') startGame();
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && screen === 'title') startGame();
  if (event.code === 'KeyR' && match.phase === 'matchEnd') {
    sounds.unlock();
    match.startMatch();
    prevP1Health = match.p1.health;
    prevP2Health = match.p2.health;
  }
  // Keep arrow keys and space from scrolling the page.
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
});

function tick() {
  frame++;
  if (screen === 'title') {
    renderTitle(ctx, frame);
  } else if (shotState && shotState.mode === 'frozen') {
    // Screenshot pose: render the exact posed frame, never advance it.
    render(ctx, match, frame);
  } else {
    const { cmd1, cmd2 } = readCommands();
    if (match.phase === 'intro' && match.phaseFrame === 99) sounds.bell();
    match.update(cmd1, cmd2);
    playHitSounds();
    render(ctx, match, frame);
  }
  input.endFrame();
  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
