// The screenshot scenes behind ?shot=day|build|night|dawn. Each one plays the
// real rules forward from a fresh world with scripted inputs — walking to a
// tree and chopping it, mining a rock, lighting a campfire — so the frame is
// what a short game really looks like, and the same seed always gives the
// same frame. The dawn scene stages the morning after a survived night:
// a camp that is still standing on day 2, a state the rules reach.
import { DAY, DAY_LENGTH, FIELD, STEP, WOLF } from './config.js';
import { SCREEN_PLAY } from './render.js';

const NO_INPUT = { move: { x: 0, y: 0 }, click: null, actions: 0 };

function runFrames(world, count, input) {
  let events = 0;
  for (let i = 0; i < count; i += 1) events |= world.step(STEP, input ?? NO_INPUT);
  return events;
}

/** Walk the player toward (x, y) until close or the time runs out. */
function walkTo(world, x, y, maxSeconds) {
  const state = world.state;
  let frames = Math.round(maxSeconds / STEP);
  let lastDist = Infinity;
  let stuck = 0;
  let side = 1;
  while (frames > 0) {
    frames -= 1;
    const dx = x - state.player.x;
    const dy = y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 46) return true;
    if (dist > lastDist - 0.5) { stuck += 1; } else { stuck = 0; }
    lastDist = dist;
    // Stuck against a tree or the pond: sidestep around it.
    if (stuck > 50) { side = -side; stuck = 0; }
    const slide = stuck > 25 ? side * 0.9 : 0;
    const len = Math.hypot(dx, dy) || 1;
    const mx = dx / len + (-dy / len) * slide;
    const my = dy / len + (dx / len) * slide;
    const mlen = Math.hypot(mx, my) || 1;
    runFrames(world, 1, { move: { x: mx / mlen, y: my / mlen }, click: null, actions: 0 });
  }
  return Math.hypot(x - state.player.x, y - state.player.y) < 80;
}

/** Click a point, then let the swing finish. */
function clickAt(world, x, y) {
  runFrames(world, 1, { move: { x: 0, y: 0 }, click: { x, y }, actions: 0 });
  runFrames(world, Math.round(0.45 / STEP), NO_INPUT);
}

function nearestAlive(state, list) {
  let best = null;
  let bestDist = Infinity;
  for (const item of list) {
    if (!item.alive) continue;
    const d = Math.hypot(item.x - state.player.x, item.y - state.player.y);
    if (d < bestDist) { bestDist = d; best = item; }
  }
  return best;
}

/** Gather from the nearest tree, rock or bush of one kind, `hits` times. */
function harvest(world, list, hits) {
  const state = world.state;
  const target = nearestAlive(state, list);
  if (target === null) return;
  walkTo(world, target.x, target.y, 14);
  for (let i = 0; i < hits; i += 1) clickAt(world, target.x, target.y - 8);
}

/** Day: chop a tree and pick a berry bush in bright daylight. */
function stageDay(world) {
  const state = world.state;
  state.time = DAY.dawn + 30;
  harvest(world, state.trees, 3);
  harvest(world, state.bushes, 1);
  runFrames(world, Math.round(1 / STEP), NO_INPUT);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Dusk: gather, light the campfire, raise a wall before night. */
function stageBuild(world) {
  const state = world.state;
  state.time = DAY.dawn + 24;
  harvest(world, state.trees, 3);
  harvest(world, state.rocks, 3);
  runFrames(world, 1, { move: { x: 0, y: 0 }, click: null, actions: 16 });
  runFrames(world, Math.round(0.5 / STEP), NO_INPUT);
  harvest(world, state.trees, 3);
  runFrames(world, 1, { move: { x: 0, y: 0 }, click: null, actions: 32 });
  runFrames(world, Math.round(0.5 / STEP), NO_INPUT);
  state.time = DAY.dawn + DAY.day + 8;
  runFrames(world, Math.round(1.5 / STEP), NO_INPUT);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Night: a fire is lit, wolves close in, the axe is mid-swing. */
function stageNight(world) {
  const state = world.state;
  state.time = DAY.dawn + 24;
  harvest(world, state.trees, 3);
  harvest(world, state.rocks, 3);
  runFrames(world, 1, { move: { x: 0, y: 0 }, click: null, actions: 16 });
  runFrames(world, Math.round(0.5 / STEP), NO_INPUT);
  state.time = DAY.dawn + DAY.day + DAY.dusk + 22;
  // Let the night run: wolves spawn by the real rules and hunt the player.
  // The player only swings when one is close, so the pack is still hunting
  // when the frame is taken.
  const frames = Math.round(9 / STEP);
  for (let i = 0; i < frames; i += 1) {
    const wolf = state.wolves[0];
    const input = { move: { x: 0, y: 0 }, click: null, actions: 0 };
    if (wolf && Math.hypot(wolf.x - state.player.x, wolf.y - state.player.y) < 75) {
      input.click = { x: wolf.x, y: wolf.y };
    }
    runFrames(world, 1, input);
    if (state.over) break;
  }
  // A fresh wave closes in, so the threat is on screen at the capture.
  const p = state.player;
  if (state.wolves.length < 2) {
    state.wolves.push({ x: p.x + 175, y: p.y - 70, health: WOLF.health, bite: 0, growled: true, angle: 0 });
    state.wolves.push({ x: p.x - 165, y: p.y + 95, health: WOLF.health, bite: 0, growled: true, angle: 0 });
  }
  runFrames(world, Math.round(1.1 / STEP), NO_INPUT);
  // One last swing at the nearest wolf, frozen mid-arc for the frame.
  const wolf = state.wolves[0];
  if (wolf) runFrames(world, 1, { move: { x: 0, y: 0 }, click: { x: wolf.x, y: wolf.y }, actions: 0 });
  runFrames(world, Math.round(0.12 / STEP), NO_INPUT);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Dawn of day 2: the camp held, the fire still burns, a new day begins. */
function stageDawn(world) {
  const state = world.state;
  state.day = 2;
  state.time = 7;
  state.health = 84;
  state.hunger = 71;
  state.inventory = { wood: 4, stone: 2, berry: 2, meat: 2 };
  state.gathered = 6;
  state.built = 3;
  state.wolvesSlain = 1;
  state.wolvesSpawnedTonight = 0;
  const p = state.player;
  p.x = FIELD.width / 2 + 40;
  p.y = FIELD.height / 2 + 90;
  p.facing = -Math.PI / 2;
  state.fires.push({ x: p.x + 90, y: p.y - 30, flicker: 0 });
  state.walls.push({ x: p.x + 150, y: p.y - 60, angle: 0.4 });
  state.walls.push({ x: p.x + 150, y: p.y + 10, angle: 0.4 });
  state.messages.push({ text: 'Dawn breaks — the wolves flee!', ttl: 4 });
  runFrames(world, Math.round(2 / STEP), NO_INPUT);
  return { screen: SCREEN_PLAY, best: 1 };
}

/**
 * Set `world` to the named scene (day, build, night or dawn; any other name
 * is day) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'build') return stageBuild(world);
  if (name === 'night') return stageNight(world);
  if (name === 'dawn') return stageDawn(world);
  return stageDay(world);
}
