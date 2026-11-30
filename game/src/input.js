// Keyboard and mouse, edge-triggered: a press is reported once, a held key
// reports its direction every frame. The mouse reports its logical position
// (the renderer scales the 1280x720 field to the window).
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_EAT_BERRY = 4;
export const ACTION_EAT_MEAT = 8;
export const ACTION_BUILD_FIRE = 16;
export const ACTION_BUILD_WALL = 32;
export const ACTION_MUTE = 64;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_EAT_BERRY,
  KeyR: ACTION_EAT_MEAT,
  KeyF: ACTION_BUILD_FIRE,
  KeyB: ACTION_BUILD_WALL,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let click = null;
  let mouse = { x: FIELD.width / 2, y: FIELD.height / 2 };

  function logicalPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) {
      queued |= action;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => { mouse = logicalPosition(event); });
  canvas.addEventListener('mousedown', (event) => {
    mouse = logicalPosition(event);
    if (event.button === 0) click = { ...mouse };
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** -1, 0 or 1 on each axis from WASD or the arrow keys. */
    direction() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      const up = held.has('KeyW') || held.has('ArrowUp');
      const down = held.has('KeyS') || held.has('ArrowDown');
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    mouse() { return mouse; },
    /** The latest click, once; null afterwards. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The actions pressed since the last call, once. */
    takeActions() {
      const taken = queued;
      queued = 0;
      return taken;
    },
  };
}
