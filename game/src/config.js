// Aurora Skyways — tuning constants and the three sorties.
// One job: every number the flight model, the missions and the renderer agree on.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'aurora-skyways-best';

// Flight envelope. Speeds are knots, altitudes feet, distances metres.
export const FLIGHT = {
  minSpeed: 90,
  maxSpeed: 285,
  cruiseSpeed: 185,
  climbRate: 9.5,
  sinkRate: 7.0,
  turnRate: 0.55,
  rollRate: 2.4,
  pitchRate: 1.6,
  stallSpeed: 105,
  landingSpeedMax: 185,
  groundLevel: 0,
  startAltitude: 900,
  startSpeed: 170,
  startFuel: 100,
  fuelBurn: 0.55,
  boostBurn: 1.6,
};

// Camera and projection.
export const CAMERA = {
  focal: 620,
  chaseDistance: 26,
  chaseHeight: 7,
  horizonBase: 0.42,
};

// The world: a chain of islands in a wide sea, one runway island.
export const WORLD = {
  seaLevel: 0,
  islandCount: 9,
  worldLength: 5200,
  runwayZ: 4700,
  runwayHalfWidth: 16,
  runwayLength: 560,
  ringCount: 10,
};

// Colours: one dusk palette for sky, sea, terrain and the lit panel.
export const PALETTE = {
  skyTop: '#1c2f63',
  skyMid: '#4a6fae',
  skyLow: '#e8a06a',
  sunCore: '#ffe9a8',
  sunGlow: '#ffb347',
  seaDeep: '#123a5e',
  seaShallow: '#2e7d9e',
  seaSparkle: '#bfe8ff',
  sand: '#e8d29a',
  grass: '#4d8a4a',
  grassDark: '#356b38',
  rock: '#6b5a52',
  snow: '#f2f5f7',
  tree: '#1f5c2e',
  cloud: '#ffffff',
  runway: '#3a3f4a',
  runwayLine: '#f5d76e',
  ringGold: '#ffc93c',
  ringNext: '#ffe27a',
  panel: '#101623',
  panelEdge: '#2c3a55',
  glass: '#0a1a2e',
  litGreen: '#7dffb0',
  litAmber: '#ffcf5e',
  litRed: '#ff6b5e',
  litCyan: '#7de3ff',
  text: '#f4f7ff',
  muted: '#b9c6de',
  danger: '#ff5d47',
};

// The three sorties. Each names its rings, its fuel and how it is won.
export const MISSIONS = [
  {
    id: 'rings',
    name: 'RING RUN',
    tag: 'Fly all 10 golden rings',
    rings: 10,
    fuel: 100,
    needsLanding: false,
    briefing: 'Thread every golden ring over the islands. Smooth throttle and gentle banks win.',
  },
  {
    id: 'landing',
    name: 'ISLAND LANDING',
    tag: 'Clear rings, then land on Runway 27',
    rings: 6,
    fuel: 100,
    needsLanding: true,
    briefing: 'Clear 6 rings, then line up on the runway island and touch down slow and level.',
  },
  {
    id: 'rescue',
    name: 'STORM RESCUE',
    tag: 'Low fuel: rings, then land',
    rings: 8,
    fuel: 62,
    needsLanding: true,
    briefing: 'A storm is coming and the tanks are low. Rings first, runway second, no second chances.',
  },
];

export const SCORE = {
  ring: 250,
  ringTimeBonus: 40,
  landing: 1500,
  landingSoftBonus: 500,
  nearMiss: 50,
};
