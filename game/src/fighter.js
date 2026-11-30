// Ember Clash — one fighter: state machine, movement and attacks.
// One clear job: given inputs and the opponent, advance one fighter a frame
// and report the hits it lands.

import {
  ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, JUMP_SPEED, MAX_HEALTH,
  MAX_METER, MOVES, SPECIAL_COST, WALK_SPEED,
} from './config.js';

export const FIGHTER_W = 64;
export const FIGHTER_H = 178;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = MAX_HEALTH;
    this.displayHealth = MAX_HEALTH;
    this.meter = 0;
    this.state = 'idle'; // idle | walk | jump | punch | kick | special | block | hit | ko | win
    this.stateFrame = 0;
    this.move = null;
    this.moveHitDone = false;
    this.roundsWon = 0;
    this.walkPhase = 0;
    this.flash = 0;
  }

  get grounded() {
    return this.y >= GROUND_Y;
  }

  get busy() {
    return this.state === 'punch' || this.state === 'kick' || this.state === 'special' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  }

  get blocking() {
    return this.state === 'block';
  }

  startMove(name) {
    this.move = name;
    this.state = name;
    this.stateFrame = 0;
    this.moveHitDone = false;
    if (name === 'special') {
      this.meter -= SPECIAL_COST;
      this.vx = this.facing * 9;
    }
  }

  takeHit(move, attackerFacing) {
    const blocked = this.blocking && this.facing === -attackerFacing;
    const damage = blocked ? 1 : move.damage;
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(MAX_METER, this.meter + 4);
    this.flash = 5;
    if (!blocked) {
      this.state = 'hit';
      this.stateFrame = 0;
      this.move = null;
      this.vx = attackerFacing * move.knockback * 0.9;
      if (this.health <= 0) {
        this.state = 'ko';
        this.stateFrame = 0;
      }
    } else {
      this.vx = attackerFacing * 2;
    }
    return { damage, blocked, ko: this.health <= 0 };
  }

  // One frame of the fighter. `cmd` is {left, right, jump, block, punch, kick, special}
  // of booleans for this frame; `foe` is the other fighter. Returns a hit
  // description when this fighter's attack connects this frame, else null.
  update(cmd, foe) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    // Display health eases toward real health so the bar drains visibly.
    if (this.displayHealth > this.health) this.displayHealth = Math.max(this.health, this.displayHealth - 0.9);

    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
      this.x += this.vx;
      this.clampToArena();
      return null;
    }

    if (this.state === 'hit') {
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.stateFrame >= 14) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyGravity();
      this.clampToArena();
      return null;
    }

    if (this.move) {
      const spec = MOVES[this.move];
      const total = spec.startup + spec.active + spec.recovery;
      if (this.move === 'special') {
        this.x += this.vx;
        this.vx *= 0.94;
      }
      // Active frames: the attack's reach box overlaps the foe's body.
      if (!this.moveHitDone && this.stateFrame > spec.startup && this.stateFrame <= spec.startup + spec.active) {
        const reach = this.facing * spec.range;
        const front = this.x + this.facing * (FIGHTER_W / 2);
        const foeFront = foe.x - foe.facing * (FIGHTER_W / 2);
        const gap = this.facing === 1 ? foeFront - front : front - foeFront;
        const verticalOverlap = Math.abs(this.y - foe.y) < 120;
        if (gap <= 0 && gap > -FIGHTER_W && verticalOverlap) {
          this.moveHitDone = true;
          this.meter = Math.min(MAX_METER, this.meter + 8);
          return { move: spec, name: this.move, attacker: this, target: foe };
        }
      }
      if (this.stateFrame >= total) {
        this.move = null;
        this.state = 'idle';
        this.stateFrame = 0;
        this.vx = 0;
      }
      this.applyGravity();
      this.clampToArena();
      return null;
    }

    // Free control.
    const dir = (cmd.right ? 1 : 0) - (cmd.left ? 1 : 0);
    if (cmd.block && this.grounded) {
      this.state = 'block';
      this.vx = 0;
    } else if (dir !== 0) {
      this.state = 'walk';
      this.walkPhase += 0.28;
      this.vx = dir * WALK_SPEED;
      // Never walk through the opponent: stop at body distance.
      const nextX = this.x + this.vx;
      const gap = Math.abs(nextX - foe.x);
      if (gap < FIGHTER_W * 0.9 && Math.abs(this.y - foe.y) < 120) {
        this.vx = 0;
      }
    } else {
      this.state = this.grounded ? 'idle' : 'jump';
      this.vx = 0;
    }

    if (cmd.jump && this.grounded && !cmd.block) {
      this.vy = JUMP_SPEED;
      this.state = 'jump';
    }
    if (cmd.punch) this.startMove('punch');
    else if (cmd.kick) this.startMove('kick');
    else if (cmd.special && this.meter >= SPECIAL_COST) this.startMove('special');

    this.x += this.vx;
    this.applyGravity();
    this.clampToArena();
    return null;
  }

  applyGravity() {
    if (!this.grounded || this.vy < 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateFrame = 0;
        }
      }
    }
  }

  clampToArena() {
    this.x = Math.max(ARENA_LEFT + FIGHTER_W / 2, Math.min(ARENA_RIGHT - FIGHTER_W / 2, this.x));
  }

  faceOpponent(foe) {
    if (!this.busy || this.state === 'hit') {
      this.facing = foe.x >= this.x ? 1 : -1;
    }
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.displayHealth = MAX_HEALTH;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.moveHitDone = false;
    this.flash = 0;
  }
}
