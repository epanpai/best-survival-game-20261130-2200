// Emberfall — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day: dawn 20s, day 80s, dusk 20s, night 80s. */
export const DAY = { dawn: 20, day: 80, dusk: 20, night: 80 };
export const DAY_LENGTH = DAY.dawn + DAY.day + DAY.dusk + DAY.night;

export const PLAYER = {
  radius: 16,
  speed: 210,
  reach: 78,
  swingSeconds: 0.32,
  swingDamage: 34,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.55,
  starveDamagePerSecond: 2.5,
  healPerSecond: 0.8,
};

export const GATHER = {
  treeWood: 3,
  treeHits: 3,
  rockStone: 2,
  rockHits: 3,
  bushBerries: 3,
  bushHits: 1,
  respawnSeconds: 45,
};

export const CRAFT = {
  fireWood: 3,
  fireStone: 2,
  fireLightRadius: 190,
  fireSafeRadius: 150,
  wallWood: 2,
  wallLength: 64,
  berryHunger: 26,
  meatHunger: 34,
};

export const WOLF = {
  radius: 15,
  speed: 132,
  nightSpeed: 148,
  damage: 9,
  biteCooldown: 1.1,
  health: 68,
  spawnPerNight: 3,
  meatDrop: 2,
  fearFireRadius: 150,
};

export const PALETTE = {
  grass: '#5d8a3c',
  grassDark: '#4c7a31',
  grassLight: '#6f9c48',
  dirt: '#8a6b45',
  pond: '#3f7f9e',
  pondDeep: '#2f6a88',
  pine: '#2e6b34',
  pineDark: '#245a2b',
  oak: '#7a9a3a',
  trunk: '#6b4a2f',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c94f5e',
  bush: '#3f7a2e',
  player: '#e8a34c',
  playerDark: '#b97a2e',
  wolf: '#7a7f8a',
  wolfDark: '#565b66',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  wall: '#a97c4f',
  skyDay: '#8ec9e8',
  skyDusk: '#e8935a',
  skyNight: '#0d1526',
  panel: 'rgba(12, 18, 28, 0.72)',
  text: '#f2f5ee',
  muted: '#b9c4ae',
  heart: '#e5534b',
  hunger: '#f2a541',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall.best';
