// Ember Clash — the match: rounds, timer, hitstop, sparks and the winner.
// One clear job: own the two fighters, the clock and the phase of the match.

import { FIGHTERS, MAX_HEALTH, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighter.js';
import { mulberry32, range } from './random.js';

export class Match {
  constructor(seed = 1) {
    this.rng = mulberry32(seed);
    this.p1 = new Fighter(FIGHTERS.pyra, 430, 1);
    this.p2 = new Fighter(FIGHTERS.nivalis, 850, -1);
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerFrame = 0;
    this.hitstop = 0;
    this.sparks = [];
    this.embers = [];
    this.banner = 'ROUND 1';
    this.winner = null;
    this.matchWinner = null;
    for (let i = 0; i < 40; i++) {
      this.embers.push({
        x: range(this.rng, 0, 1280),
        y: range(this.rng, 0, 800),
        size: range(this.rng, 1, 3.5),
        speed: range(this.rng, 0.2, 0.9),
        drift: range(this.rng, -0.3, 0.3),
        warm: this.rng() < 0.6,
      });
    }
  }

  startRound() {
    this.p1.reset(430, 1);
    this.p2.reset(850, -1);
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.timer = ROUND_TIME;
    this.timerFrame = 0;
    this.hitstop = 0;
    this.sparks = [];
    this.banner = `ROUND ${this.round}`;
    this.winner = null;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.matchWinner = null;
    this.startRound();
  }

  spawnSparks(x, y, color, count, power) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = range(this.rng, 2, power);
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 14 + Math.floor(this.rng() * 10),
        maxLife: 24,
        color,
        size: range(this.rng, 2, 5),
      });
    }
  }

  resolveHit(hit) {
    const result = hit.target.takeHit(hit.move, hit.attacker.facing);
    const hx = hit.target.x - hit.target.facing * 30;
    const hy = hit.target.y - 110;
    this.spawnSparks(hx, hy, result.blocked ? '#9fb4d8' : '#ffd23e', result.blocked ? 6 : 16, result.blocked ? 4 : 8);
    this.hitstop = hit.move.hitstop;
    if (result.ko) this.endRound(hit.attacker);
  }

  endRound(winner) {
    this.winner = winner;
    winner.roundsWon++;
    winner.state = 'win';
    winner.stateFrame = 0;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.banner = 'K.O.!';
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.matchWinner = winner;
    }
  }

  endRoundTimeout() {
    if (this.p1.health === this.p2.health) {
      // A drawn round: nobody scores, replay it.
      this.phase = 'roundEnd';
      this.phaseFrame = 0;
      this.banner = 'DRAW';
      this.winner = null;
      return;
    }
    this.endRound(this.p1.health > this.p2.health ? this.p1 : this.p2);
    this.banner = 'TIME UP';
  }

  update(cmd1, cmd2) {
    this.phaseFrame++;
    // Ambient embers drift forever.
    for (const e of this.embers) {
      e.y -= e.speed;
      e.x += e.drift + Math.sin((e.y + this.phaseFrame) * 0.01) * 0.2;
      if (e.y < -10) {
        e.y = 810;
        e.x = range(this.rng, 0, 1280);
      }
    }
    for (const s of this.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.25;
      s.life--;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);

    if (this.phase === 'intro') {
      if (this.phaseFrame >= 100) {
        this.phase = 'fight';
        this.phaseFrame = 0;
      }
      return;
    }
    if (this.phase === 'roundEnd') {
      if (this.phaseFrame >= 150) {
        if (this.matchWinner) {
          this.phase = 'matchEnd';
          this.phaseFrame = 0;
        } else {
          if (this.winner) this.round++;
          this.startRound();
        }
      }
      return;
    }
    if (this.phase === 'matchEnd') return;

    // Fight phase.
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }
    this.timerFrame++;
    if (this.timerFrame >= 60) {
      this.timerFrame = 0;
      this.timer--;
      if (this.timer <= 0) {
        this.endRoundTimeout();
        return;
      }
    }
    this.p1.faceOpponent(this.p2);
    this.p2.faceOpponent(this.p1);
    const hit1 = this.p1.update(cmd1, this.p2);
    const hit2 = this.p2.update(cmd2, this.p1);
    if (hit1) this.resolveHit(hit1);
    if (hit2) this.resolveHit(hit2);
  }
}

export { MAX_HEALTH };
