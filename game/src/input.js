// Ember Clash — keyboard input for both players.
// One clear job: track which keys are held and which were just pressed.

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  isHeld(code) {
    return this.held.has(code);
  }

  // True only on the frame the key went down; consumed by endFrame().
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }

  clear() {
    this.held.clear();
    this.pressed.clear();
  }
}
