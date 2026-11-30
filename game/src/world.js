// Emberfall's world: one clearing in a pine forest, a pond, and the long night.
// The player gathers wood, stone and berries by day, builds a campfire and
// wooden walls before dusk, and survives the wolves that come at night.
// Everything here is deterministic from the seed: the same seed, the same
// steps and the same inputs give the same world, so screenshots repeat.
import { CRAFT, DAY, DAY_LENGTH, FIELD, GATHER, PLAYER, WOLF } from './config.js';
import { createRandom, randomInt } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_DAWN = 4;
export const EVENT_DUSK = 8;
export const EVENT_WOLF = 16;
export const EVENT_GATHER = 32;
export const EVENT_BUILD = 64;

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';

/** Phase of the day cycle at `time` seconds into the day. */
export function phaseAt(time) {
  if (time < DAY.dawn) return 'dawn';
  if (time < DAY.dawn + DAY.day) return 'day';
  if (time < DAY.dawn + DAY.day + DAY.dusk) return 'dusk';
  return 'night';
}

/** 0 = pitch black, 1 = full daylight, for the lighting pass. */
export function daylightAt(time) {
  const phase = phaseAt(time);
  if (phase === 'day') return 1;
  if (phase === 'night') return 0;
  if (phase === 'dawn') return time / DAY.dawn;
  const into = time - DAY.dawn - DAY.day;
  return 1 - into / DAY.dusk;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = freshState(random);
  return { state, reset, step, buildFire, buildWall, eat };

  function freshState(rng) {
    const trees = [];
    const rocks = [];
    const bushes = [];
    const tufts = [];
    const flowers = [];
    // The pond sits in the north-west; nothing grows in it.
    const pond = { x: 250, y: 150, rx: 130, ry: 80 };
    const inPond = (x, y) => ((x - pond.x) / pond.rx) ** 2 + ((y - pond.y) / pond.ry) ** 2 < 1.15;
    const clearOf = (x, y, min) => {
      for (const t of trees) if (distance(x, y, t.x, t.y) < min) return false;
      for (const r of rocks) if (distance(x, y, r.x, r.y) < min) return false;
      for (const b of bushes) if (distance(x, y, b.x, b.y) < min) return false;
      return true;
    };
    let guard = 0;
    while (trees.length < 14 && guard < 500) {
      guard += 1;
      const x = 60 + rng() * (FIELD.width - 120);
      const y = 60 + rng() * (FIELD.height - 120);
      if (inPond(x, y) || !clearOf(x, y, 74)) continue;
      trees.push({ kind: KIND_TREE, x, y, hits: 0, alive: true, respawn: 0, pine: rng() < 0.6, size: 0.85 + rng() * 0.4, sway: rng() * Math.PI * 2 });
    }
    guard = 0;
    while (rocks.length < 8 && guard < 500) {
      guard += 1;
      const x = 60 + rng() * (FIELD.width - 120);
      const y = 60 + rng() * (FIELD.height - 120);
      if (inPond(x, y) || !clearOf(x, y, 80)) continue;
      rocks.push({ kind: KIND_ROCK, x, y, hits: 0, alive: true, respawn: 0, size: 0.8 + rng() * 0.5 });
    }
    guard = 0;
    while (bushes.length < 7 && guard < 500) {
      guard += 1;
      const x = 60 + rng() * (FIELD.width - 120);
      const y = 60 + rng() * (FIELD.height - 120);
      if (inPond(x, y) || !clearOf(x, y, 70)) continue;
      bushes.push({ kind: KIND_BUSH, x, y, hits: 0, alive: true, respawn: 0, size: 0.9 + rng() * 0.3 });
    }
    for (let i = 0; i < 130; i += 1) {
      tufts.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, size: 3 + rng() * 5 });
    }
    for (let i = 0; i < 26; i += 1) {
      const x = rng() * FIELD.width;
      const y = rng() * FIELD.height;
      if (!inPond(x, y)) flowers.push({ x, y, color: ['#e8e36a', '#e89ac0', '#f2f2f2'][i % 3] });
    }
    return {
      seed: 0,
      day: 1,
      time: DAY.dawn + 6,
      player: { x: FIELD.width / 2, y: FIELD.height / 2 + 60, facing: -Math.PI / 2, swing: 0, swingX: 0, swingY: 0, moving: false },
      health: PLAYER.maxHealth,
      hunger: PLAYER.maxHunger,
      inventory: { wood: 0, stone: 0, berry: 0, meat: 0 },
      trees,
      rocks,
      bushes,
      tufts,
      flowers,
      pond,
      fires: [],
      walls: [],
      wolves: [],
      particles: [],
      messages: [],
      gathered: 0,
      built: 0,
      wolvesSlain: 0,
      wolvesSpawnedTonight: 0,
      over: false,
      wonNight: false,
      phase: 'day',
    };
  }

  function reset() {
    const next = freshState(random);
    for (const key of Object.keys(next)) state[key] = next[key];
  }

  function say(text) {
    state.messages.push({ text, ttl: 4 });
    if (state.messages.length > 4) state.messages.shift();
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: 0.5 + random() * 0.5, max: 1, color, size: 2 + random() * 3 });
    }
  }

  function nearFire(x, y, radius) {
    for (const fire of state.fires) if (distance(x, y, fire.x, fire.y) < radius) return fire;
    return null;
  }

  function blocked(x, y, radius) {
    if (x < radius || x > FIELD.width - radius || y < radius || y > FIELD.height - radius) return true;
    const p = state.pond;
    if (((x - p.x) / (p.rx + radius)) ** 2 + ((y - p.y) / (p.ry + radius)) ** 2 < 1) return true;
    for (const t of state.trees) if (t.alive && distance(x, y, t.x, t.y) < 26 * t.size + radius * 0.6) return true;
    for (const r of state.rocks) if (r.alive && distance(x, y, r.x, r.y) < 24 * r.size + radius * 0.6) return true;
    for (const w of state.walls) if (distance(x, y, w.x, w.y) < 30 + radius * 0.6) return true;
    return false;
  }

  function wolfBlocked(x, y) {
    if (x < 16 || x > FIELD.width - 16 || y < 16 || y > FIELD.height - 16) return true;
    for (const w of state.walls) if (distance(x, y, w.x, w.y) < 30) return true;
    return false;
  }

  function spawnWolf() {
    const edge = randomInt(random, 0, 3);
    const x = edge === 0 ? 30 : edge === 1 ? FIELD.width - 30 : 40 + random() * (FIELD.width - 80);
    const y = edge === 2 ? 30 : edge === 3 ? FIELD.height - 30 : 40 + random() * (FIELD.height - 80);
    state.wolves.push({ x, y, health: WOLF.health, bite: 0, growled: false, angle: 0 });
    state.wolvesSpawnedTonight += 1;
  }

  function eat(kind) {
    if (state.over) return false;
    if (kind === 'berry' && state.inventory.berry > 0) {
      state.inventory.berry -= 1;
      state.hunger = Math.min(PLAYER.maxHunger, state.hunger + CRAFT.berryHunger);
      say('Ate a berry. +hunger');
      return true;
    }
    if (kind === 'meat' && state.inventory.meat > 0) {
      state.inventory.meat -= 1;
      state.hunger = Math.min(PLAYER.maxHunger, state.hunger + CRAFT.meatHunger);
      say('Ate smoked meat. +hunger');
      return true;
    }
    return false;
  }

  function buildFire() {
    if (state.over) return false;
    if (state.inventory.wood < CRAFT.fireWood || state.inventory.stone < CRAFT.fireStone) {
      say(`Campfire needs ${CRAFT.fireWood} wood + ${CRAFT.fireStone} stone`);
      return false;
    }
    const p = state.player;
    const x = p.x + Math.cos(p.facing) * 44;
    const y = p.y + Math.sin(p.facing) * 44;
    if (blocked(x, y, 10)) { say('No room for a fire here'); return false; }
    state.inventory.wood -= CRAFT.fireWood;
    state.inventory.stone -= CRAFT.fireStone;
    state.fires.push({ x, y, flicker: 0 });
    state.built += 1;
    burst(x, y, '#ff9a2e', 16, 70);
    say('Campfire lit — wolves keep their distance');
    return true;
  }

  function buildWall() {
    if (state.over) return false;
    if (state.inventory.wood < CRAFT.wallWood) {
      say(`A wall needs ${CRAFT.wallWood} wood`);
      return false;
    }
    const p = state.player;
    const x = p.x + Math.cos(p.facing) * 52;
    const y = p.y + Math.sin(p.facing) * 52;
    if (blocked(x, y, 10)) { say('No room for a wall here'); return false; }
    state.inventory.wood -= CRAFT.wallWood;
    state.walls.push({ x, y, angle: p.facing + Math.PI / 2 });
    state.built += 1;
    burst(x, y, '#a97c4f', 10, 50);
    say('Wooden wall raised');
    return true;
  }

  function strike(click) {
    const p = state.player;
    p.swing = PLAYER.swingSeconds;
    p.swingX = click.x;
    p.swingY = click.y;
    p.facing = Math.atan2(click.y - p.y, click.x - p.x);
    let events = 0;
    // A wolf in reach of the click takes the blow first.
    let wolf = null;
    let wolfDist = Infinity;
    for (const w of state.wolves) {
      const d = distance(click.x, click.y, w.x, w.y);
      if (d < wolfDist) { wolfDist = d; wolf = w; }
    }
    if (wolf !== null && wolfDist < 64 && distance(p.x, p.y, wolf.x, wolf.y) < PLAYER.reach + 40) {
      wolf.health -= PLAYER.swingDamage;
      burst(wolf.x, wolf.y, '#e5534b', 10, 90);
      if (wolf.health <= 0) {
        state.wolves.splice(state.wolves.indexOf(wolf), 1);
        state.inventory.meat += WOLF.meatDrop;
        state.wolvesSlain += 1;
        burst(wolf.x, wolf.y, '#7a7f8a', 22, 120);
        say(`Wolf down! +${WOLF.meatDrop} meat`);
      }
      return EVENT_GATHER;
    }
    // Otherwise a resource near the click, within the player's reach.
    const resources = [...state.trees, ...state.rocks, ...state.bushes];
    let target = null;
    let targetDist = Infinity;
    for (const r of resources) {
      if (!r.alive) continue;
      const d = distance(click.x, click.y, r.x, r.y);
      if (d < targetDist) { targetDist = d; target = r; }
    }
    if (target !== null && targetDist < 62 && distance(p.x, p.y, target.x, target.y) < PLAYER.reach + 46) {
      target.hits += 1;
      const need = target.kind === KIND_TREE ? GATHER.treeHits : target.kind === KIND_ROCK ? GATHER.rockHits : GATHER.bushHits;
      burst(target.x, target.y - 10, target.kind === KIND_TREE ? '#7a9a3a' : target.kind === KIND_ROCK ? '#8d8d94' : '#c94f5e', 8, 60);
      if (target.hits >= need) {
        target.alive = false;
        target.respawn = GATHER.respawnSeconds;
        if (target.kind === KIND_TREE) { state.inventory.wood += GATHER.treeWood; say(`+${GATHER.treeWood} wood`); }
        else if (target.kind === KIND_ROCK) { state.inventory.stone += GATHER.rockStone; say(`+${GATHER.rockStone} stone`); }
        else { state.inventory.berry += GATHER.bushBerries; say(`+${GATHER.bushBerries} berries`); }
        state.gathered += 1;
        burst(target.x, target.y - 10, '#ffd23e', 14, 80);
      }
      return EVENT_GATHER;
    }
    return events;
  }

  function step(dt, input) {
    if (state.over) return EVENT_OVER;
    let events = 0;
    const p = state.player;
    const before = state.phase;

    // The clock: a new day at dawn, wolves flee with the light.
    state.time += dt;
    if (state.time >= DAY_LENGTH) {
      state.time -= DAY_LENGTH;
      state.day += 1;
      state.wolvesSpawnedTonight = 0;
      if (state.wolves.length > 0) {
        state.wolves = [];
        say('Dawn breaks — the wolves flee!');
      }
      state.wonNight = state.day > 1;
      events |= EVENT_DAWN;
    }
    state.phase = phaseAt(state.time);
    if (before !== 'dusk' && state.phase === 'dusk') events |= EVENT_DUSK;

    // Night spawns its wolves, a few at a time.
    if (state.phase === 'night') {
      const want = Math.min(2 + state.day, 5);
      if (state.wolvesSpawnedTonight < want && state.wolves.length < want && random() < dt * 0.55) {
        spawnWolf();
        events |= EVENT_WOLF;
      }
    }

    // Movement, blocked by trees, rocks, walls and the pond.
    const move = input.move;
    const len = Math.hypot(move.x, move.y);
    p.moving = len > 0;
    if (len > 0) {
      const nx = p.x + (move.x / len) * PLAYER.speed * dt;
      const ny = p.y + (move.y / len) * PLAYER.speed * dt;
      if (!blocked(nx, p.y, PLAYER.radius)) p.x = nx;
      if (!blocked(p.x, ny, PLAYER.radius)) p.y = ny;
      p.facing = Math.atan2(move.y, move.x);
    }
    if (p.swing > 0) p.swing -= dt;

    // The click is a swing of the axe.
    if (input.click) events |= strike(input.click);

    // Eating and building from the hotkeys.
    if (input.actions & 4) { if (eat('berry')) events |= EVENT_GATHER; }
    if (input.actions & 8) { if (eat('meat')) events |= EVENT_GATHER; }
    if (input.actions & 16) { if (buildFire()) events |= EVENT_BUILD; }
    if (input.actions & 32) { if (buildWall()) events |= EVENT_BUILD; }

    // Hunger drains; starving hurts; a full belly slowly heals.
    state.hunger = Math.max(0, state.hunger - PLAYER.hungerPerSecond * dt);
    if (state.hunger <= 0) {
      state.health -= PLAYER.starveDamagePerSecond * dt;
      if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) say('Starving! Eat something!');
    } else if (state.hunger > 60 && state.health < PLAYER.maxHealth) {
      state.health = Math.min(PLAYER.maxHealth, state.health + PLAYER.healPerSecond * dt);
    }

    // Wolves hunt: they circle the firelight and bite when close.
    for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
      const w = state.wolves[i];
      w.bite = Math.max(0, w.bite - dt);
      const d = distance(w.x, w.y, p.x, p.y);
      const fire = nearFire(w.x, w.y, WOLF.fearFireRadius);
      let ax = p.x - w.x;
      let ay = p.y - w.y;
      if (fire) {
        // Back away from the flames, circling the camp.
        const fd = distance(w.x, w.y, fire.x, fire.y) || 1;
        ax = ((w.x - fire.x) / fd) * 0.8 + (p.x - w.x) / (d || 1) * 0.2;
        ay = ((w.y - fire.y) / fd) * 0.8 + (p.y - w.y) / (d || 1) * 0.2;
      }
      const alen = Math.hypot(ax, ay) || 1;
      const speed = (state.phase === 'night' ? WOLF.nightSpeed : WOLF.speed) * (d > 260 ? 1.25 : 1);
      const nx = w.x + (ax / alen) * speed * dt;
      const ny = w.y + (ay / alen) * speed * dt;
      if (!wolfBlocked(nx, w.y)) w.x = nx;
      if (!wolfBlocked(w.x, ny)) w.y = ny;
      w.angle = Math.atan2(p.y - w.y, p.x - w.x);
      if (!w.growled && d < 220) { w.growled = true; events |= EVENT_WOLF; }
      if (d < PLAYER.radius + WOLF.radius + 6 && w.bite <= 0) {
        w.bite = WOLF.biteCooldown;
        state.health -= WOLF.damage;
        burst(p.x, p.y, '#e5534b', 12, 100);
        say('A wolf bites you!');
        events |= EVENT_HIT;
      }
    }

    // Fallen trees, rocks and bushes grow back.
    for (const r of [...state.trees, ...state.rocks, ...state.bushes]) {
      if (!r.alive) {
        r.respawn -= dt;
        if (r.respawn <= 0) { r.alive = true; r.hits = 0; }
      }
    }

    // Firelight flickers; messages and particles fade.
    for (const f of state.fires) f.flicker += dt * 7;
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 40 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.messages.length - 1; i >= 0; i -= 1) {
      state.messages[i].ttl -= dt;
      if (state.messages[i].ttl <= 0) state.messages.splice(i, 1);
    }

    if (state.health <= 0) {
      state.health = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }
}
