// Ember Clash — deterministic screenshot poses.
// One clear job: given ?shot=start|play|end, pose the match exactly the same
// way every time so the screenshots are real renders of the game.

import { Match } from './world.js';

export function applyShot(match, shot) {
  if (shot === 'start') {
    return { mode: 'title' };
  }
  if (shot === 'play') {
    // Round 2, mid-fight: Pyra's punch is landing on Nivalis, sparks flying.
    match.round = 2;
    match.p1.roundsWon = 1;
    match.p2.roundsWon = 0;
    match.phase = 'fight';
    match.phaseFrame = 0;
    match.timer = 41;
    match.p1.x = 560;
    match.p1.y = 648;
    match.p1.facing = 1;
    match.p1.health = 88;
    match.p1.displayHealth = 88;
    match.p1.meter = 62;
    match.p1.state = 'punch';
    match.p1.stateFrame = 6;
    match.p1.move = 'punch';
    match.p2.x = 640;
    match.p2.y = 648;
    match.p2.facing = -1;
    match.p2.health = 71;
    match.p2.displayHealth = 71;
    match.p2.meter = 34;
    match.p2.state = 'hit';
    match.p2.stateFrame = 3;
    match.p2.flash = 4;
    match.spawnSparks(610, 540, '#ffd23e', 16, 8);
    match.spawnSparks(610, 540, '#ff7a1a', 10, 6);
    return { mode: 'frozen' };
  }
  if (shot === 'end') {
    // Match over: Nivalis knocked out, Pyra champion.
    match.round = 3;
    match.p1.roundsWon = 2;
    match.p2.roundsWon = 1;
    match.phase = 'matchEnd';
    match.phaseFrame = 20;
    match.timer = 12;
    match.p1.x = 480;
    match.p1.y = 648;
    match.p1.facing = 1;
    match.p1.health = 46;
    match.p1.displayHealth = 46;
    match.p1.meter = 12;
    match.p1.state = 'win';
    match.p1.stateFrame = 20;
    match.p2.x = 780;
    match.p2.y = 648;
    match.p2.facing = -1;
    match.p2.health = 0;
    match.p2.displayHealth = 0;
    match.p2.meter = 48;
    match.p2.state = 'ko';
    match.p2.stateFrame = 20;
    match.matchWinner = match.p1;
    match.winner = match.p1;
    match.banner = 'K.O.!';
    return { mode: 'frozen' };
  }
  return { mode: 'title' };
}

export { Match };
