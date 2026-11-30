// Ember Clash — everything drawn: stage, fighters, effects and HUD.
// One clear job: given the match state, paint one frame on the canvas.

import { ARENA_LEFT, ARENA_RIGHT, CANVAS_H, CANVAS_W, GROUND_Y, MAX_HEALTH, MAX_METER, ROUNDS_TO_WIN } from './config.js';
import { FIGHTER_W } from './fighter.js';
import { mulberry32, range } from './random.js';

const titleRng = mulberry32(7);
const titleEmbers = Array.from({ length: 30 }, () => ({
  x: range(titleRng, 0, 1280),
  y: range(titleRng, 0, 800),
  size: range(titleRng, 1, 3.5),
  speed: 0,
  drift: 0,
  warm: titleRng() < 0.6,
}));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, match) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241536');
  sky.addColorStop(0.45, '#6b2d5c');
  sky.addColorStop(0.75, '#c65a3a');
  sky.addColorStop(1, '#f2a541');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y + 4);

  // Low sun and its glow.
  const glow = ctx.createRadialGradient(640, 430, 20, 640, 430, 260);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(340, 130, 600, 600);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(640, 430, 74, 0, Math.PI * 2);
  ctx.fill();

  // Mountain ridges, far and near.
  ctx.fillStyle = '#4a2b52';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 470);
  ctx.lineTo(180, 380);
  ctx.lineTo(360, 480);
  ctx.lineTo(560, 360);
  ctx.lineTo(760, 480);
  ctx.lineTo(960, 390);
  ctx.lineTo(1130, 470);
  ctx.lineTo(1280, 420);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33203f';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 560);
  ctx.lineTo(220, 500);
  ctx.lineTo(430, 570);
  ctx.lineTo(700, 505);
  ctx.lineTo(950, 575);
  ctx.lineTo(1280, 520);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Cliff platform.
  ctx.fillStyle = '#3d2b1f';
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = '#5d7a3a';
  ctx.fillRect(0, GROUND_Y, CANVAS_W, 14);
  ctx.fillStyle = '#6f8f45';
  for (let x = 0; x < CANVAS_W; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 14);
    ctx.lineTo(x + 12, GROUND_Y + 26);
    ctx.lineTo(x + 26, GROUND_Y + 14);
    ctx.closePath();
    ctx.fill();
  }
  // Arena edge markers.
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ARENA_LEFT, GROUND_Y + 2);
  ctx.lineTo(ARENA_LEFT, GROUND_Y + 30);
  ctx.moveTo(ARENA_RIGHT, GROUND_Y + 2);
  ctx.lineTo(ARENA_RIGHT, GROUND_Y + 30);
  ctx.stroke();

  // Drifting embers.
  for (const e of match.embers) {
    ctx.fillStyle = e.warm ? 'rgba(255, 150, 60, 0.75)' : 'rgba(140, 210, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09) * 2 : 0;
  const airLift = GROUND_Y - f.y;
  ctx.save();
  ctx.translate(f.x, f.y - bob - airLift * 0);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, GROUND_Y - f.y + 8, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -airLift);

  if (f.state === 'ko') {
    // Lying flat on the ground, stars circling.
    ctx.rotate(dir * Math.PI * 0.5 * 0.94);
    ctx.translate(0, -FIGHTER_W / 2 + 20);
  } else {
    const lean = f.state === 'hit' ? -dir * 0.16 : f.state === 'block' ? dir * 0.08 : 0;
    ctx.rotate(lean);
  }
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.body;
  const dark = flash ? '#e8e8e8' : d.bodyDark;
  const belly = flash ? '#ffffff' : d.belly;

  // Tail (behind the body).
  ctx.fillStyle = dark;
  ctx.beginPath();
  const tailSwing = Math.sin(t * 0.07 + f.x * 0.01) * 8;
  ctx.moveTo(-dir * 18, -96);
  ctx.quadraticCurveTo(-dir * 74, -120 + tailSwing, -dir * 66, -58 + tailSwing);
  ctx.quadraticCurveTo(-dir * 40, -66, -dir * 18, -70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.moveTo(-dir * 30, -92);
  ctx.quadraticCurveTo(-dir * 62, -104 + tailSwing, -dir * 56, -66 + tailSwing);
  ctx.quadraticCurveTo(-dir * 38, -72, -dir * 28, -74);
  ctx.closePath();
  ctx.fill();

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -78);
  ctx.lineTo(-14 + step, -4);
  ctx.moveTo(10, -78);
  ctx.lineTo(16 - step, -4);
  ctx.stroke();
  // Kick: front leg stretched out.
  if (f.state === 'kick' && f.stateFrame > 6 && f.stateFrame < 16) {
    ctx.strokeStyle = body;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(0, -80);
    ctx.lineTo(dir * 92, -96);
    ctx.stroke();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.arc(dir * 96, -96, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -108, 34, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(dir * 8, -100, 20, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back arm.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-dir * 6, -128);
  ctx.lineTo(-dir * 30, -92);
  ctx.stroke();

  // Front arm: punch extends, block raises a guard, special glows.
  const punchExt = (f.state === 'punch' && f.stateFrame > 3 && f.stateFrame < 10) ? 58 : 0;
  const specialExt = (f.state === 'special' && f.stateFrame > 8 && f.stateFrame < 18) ? 74 : 0;
  const ext = Math.max(punchExt, specialExt);
  ctx.strokeStyle = body;
  ctx.lineWidth = 12;
  ctx.beginPath();
  if (f.state === 'block') {
    ctx.moveTo(dir * 8, -128);
    ctx.lineTo(dir * 26, -150);
    ctx.moveTo(dir * 8, -128);
    ctx.lineTo(dir * 30, -112);
  } else {
    ctx.moveTo(dir * 10, -128);
    ctx.lineTo(dir * (34 + ext), -128 + (ext ? -6 : 8));
  }
  ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.arc(dir * (34 + ext), -128 + (ext ? -6 : 8), 9, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'special' && f.stateFrame > 6 && f.stateFrame < 20) {
    ctx.fillStyle = d.aura;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(dir * (44 + ext), -128, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Head with ears and snout.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(dir * 6, -168, 30, 0, Math.PI * 2);
  ctx.fill();
  // Ears: Pyra's are tall triangles, Nivalis's shorter and wider.
  const earH = d.id === 'pyra' ? 26 : 16;
  const earW = d.id === 'pyra' ? 13 : 18;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(dir * 6 - earW, -188);
  ctx.lineTo(dir * 6 - earW / 2, -188 - earH);
  ctx.lineTo(dir * 6 + 2, -190);
  ctx.closePath();
  ctx.moveTo(dir * 6 + earW - 4, -188);
  ctx.lineTo(dir * 6 + earW + 2, -188 - earH + 4);
  ctx.lineTo(dir * 6 + earW + 10, -186);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.moveTo(dir * 6 - earW + 4, -190);
  ctx.lineTo(dir * 6 - earW / 2, -188 - earH + 8);
  ctx.lineTo(dir * 6, -190);
  ctx.closePath();
  ctx.fill();
  // Snout and eye.
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(dir * 30, -160, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(dir * 40, -162, 4, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'ko') {
    // X eyes when knocked out.
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 3;
    const ex = dir * 14, ey = -174;
    ctx.beginPath();
    ctx.moveTo(ex - 5, ey - 5); ctx.lineTo(ex + 5, ey + 5);
    ctx.moveTo(ex + 5, ey - 5); ctx.lineTo(ex - 5, ey + 5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(dir * 14, -174, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(dir * 16, -176, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Frost mane for Nivalis, ember crest for Pyra.
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  if (d.id === 'pyra') {
    ctx.moveTo(dir * 6 - 12, -192);
    ctx.lineTo(dir * 6, -210);
    ctx.lineTo(dir * 6 + 12, -192);
    ctx.closePath();
  } else {
    ctx.moveTo(dir * 6 - 22, -186);
    ctx.lineTo(dir * 6 - 6, -200);
    ctx.lineTo(dir * 6 + 8, -188);
    ctx.lineTo(dir * 6 + 20, -198);
    ctx.lineTo(dir * 6 + 24, -184);
    ctx.closePath();
  }
  ctx.fill();

  // Block shield shimmer.
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(160, 210, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 44, -120, 46, -Math.PI * 0.6, Math.PI * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparks(ctx, match) {
  for (const s of match.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * a + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x - s.size * 2 * a, s.y);
    ctx.lineTo(s.x + s.size * 2 * a, s.y);
    ctx.moveTo(s.x, s.y - s.size * 2 * a);
    ctx.lineTo(s.x, s.y + s.size * 2 * a);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawHealthBar(ctx, x, y, w, fighter, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 4, y - 4, w + 8, 30, 8);
  ctx.fill();
  // Trailing damage (white-red) then current health.
  const frac = Math.max(0, fighter.displayHealth / MAX_HEALTH);
  const realFrac = Math.max(0, fighter.health / MAX_HEALTH);
  ctx.fillStyle = '#2a0d0d';
  ctx.fillRect(x, y, w, 22);
  ctx.fillStyle = '#ff5a4e';
  if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, 22);
  else ctx.fillRect(x, y, w * frac, 22);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) {
    grad.addColorStop(0, '#7fe3a0');
    grad.addColorStop(1, '#ffd23e');
  } else {
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(1, '#7fe3a0');
  }
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w * (1 - realFrac), y, w * realFrac, 22);
  else ctx.fillRect(x, y, w * realFrac, 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 22);
  // Name and title share one line above the bar.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  const nameX = flip ? x + w : x;
  const nameW = ctx.measureText(fighter.def.name).width;
  ctx.fillText(fighter.def.name, nameX, y - 10);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  const title = fighter.def.title;
  if (flip) {
    ctx.fillText(title, nameX - nameW - 12, y - 10);
  } else {
    ctx.fillText(title, nameX + nameW + 12, y - 10);
  }
}

function drawMeter(ctx, x, y, w, fighter, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 14, 7);
  ctx.fill();
  const frac = fighter.meter / MAX_METER;
  ctx.fillStyle = '#123';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = fighter.def.aura;
  if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, 8);
  else ctx.fillRect(x, y, w * frac, 8);
  if (fighter.meter >= 50) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(fighter.def.specialName + ' READY', flip ? x + w : x, y + 24);
  }
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  drawHealthBar(ctx, 40, 44, 480, p1, false);
  drawHealthBar(ctx, 760, 44, 480, p2, true);
  drawMeter(ctx, 40, 84, 200, p1, false);
  drawMeter(ctx, 1040, 84, 200, p2, true);
  // Round pips.
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(70 + i * 26, 128, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1210 - i * 26, 128, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), 640, 74);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`ROUND ${match.round}`, 640, 116);
}

function drawBanner(ctx, text, sub, t) {
  const scale = 1 + Math.max(0, 0.25 - t * 0.004);
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

export function renderTitle(ctx, t) {
  drawStage(ctx, { embers: titleEmbers });
  ctx.fillStyle = 'rgba(20, 8, 30, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('EMBER CLASH', 640, 250);
  const grad = ctx.createLinearGradient(320, 170, 960, 250);
  grad.addColorStop(0, '#ff7a1a');
  grad.addColorStop(0.5, '#ffd23e');
  grad.addColorStop(1, '#4db8ff');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 250);
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PYRA the Ember Fox  vs  NIVALIS the Frost Wolf', 640, 310);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('A two-player fighting game — first to 2 rounds wins', 640, 352);
  // Controls card.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 240, 400, 800, 190, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('PLAYER 1 — PYRA', 280, 444);
  ctx.fillStyle = '#7fe3ff';
  ctx.fillText('PLAYER 2 — NIVALIS', 700, 444);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A / D move    W jump    S block', 280, 478);
  ctx.fillText('F punch    G kick    H Ember Rush', 280, 508);
  ctx.fillText('← / → move    ↑ jump    ↓ block', 700, 478);
  ctx.fillText(', punch    . kick    / Frost Rush', 700, 508);
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = t % 60 < 40 ? '#ffd23e' : '#ffffff';
  ctx.fillText('Press ENTER or click START to fight', 640, 632);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#c9b8d8';
  ctx.fillText('Block to shrug off hits · land hits to charge your meter · 50 meter unleashes your Rush', 640, 700);
}

export function render(ctx, match, t) {
  drawStage(ctx, match);
  // Fighters: the one further back draws first.
  const order = match.p1.y === match.p2.y
    ? (match.p1.x < match.p2.x ? [match.p1, match.p2] : [match.p2, match.p1])
    : (match.p1.y > match.p2.y ? [match.p1, match.p2] : [match.p2, match.p1]);
  for (const f of order) drawFighter(ctx, f, t);
  drawSparks(ctx, match);
  drawHud(ctx, match);

  if (match.phase === 'intro') {
    drawBanner(ctx, match.banner, match.phaseFrame > 55 ? 'FIGHT!' : '', match.phaseFrame);
  } else if (match.phase === 'roundEnd') {
    const text = match.banner;
    const sub = match.matchWinner
      ? `${match.matchWinner.def.name} TAKES THE MATCH`
      : match.winner ? `${match.winner.def.name} WINS THE ROUND` : 'NO ONE SCORES';
    drawBanner(ctx, text, sub, match.phaseFrame);
  } else if (match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(20, 8, 30, 0.5)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    drawBanner(ctx, `${match.matchWinner.def.name} WINS!`, `${match.matchWinner.def.name} ${match.matchWinner.def.title} — champion of the cliff`, match.phaseFrame);
    ctx.textAlign = 'center';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Press R to run it back', 640, 430);
  }
}
