// Aurora Skyways — the flight model and the sortie state.
// One job: move the aircraft, score rings, burn fuel and decide crashes and landings.

import { FLIGHT, MISSIONS, SCORE, WORLD } from './config.js';
import { buildClouds, buildIslands, createRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_RING = 1;
export const EVENT_CRASH = 2;
export const EVENT_LANDED = 4;
export const EVENT_WIN = 8;
export const EVENT_FUEL_LOW = 16;
export const EVENT_STALL = 32;

/** Clamp a number into a range. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Wrap an angle in degrees into [-180, 180). */
export function wrapAngle(degrees) {
  let value = degrees % 360;
  if (value >= 180) value -= 360;
  if (value < -180) value += 360;
  return value;
}

/**
 * Ground height at a point: the sea is flat, each island is a smooth gaussian
 * bump, so the terrain reads as islands in water from any altitude.
 */
export function groundHeightAt(islands, x, z) {
  let height = WORLD.seaLevel;
  for (let index = 0; index < islands.length; index += 1) {
    const island = islands[index];
    const dx = (x - island.x) / island.radius;
    const dz = (z - island.z) / island.radius;
    const falloff = Math.exp(-(dx * dx + dz * dz) * 1.6);
    height += island.peak * falloff;
  }
  // The runway strip is graded flat: a landing never meets a hillside.
  if (Math.abs(x) < 34 && Math.abs(z - WORLD.runwayZ) < 300) height = Math.min(height, 4);
  return height;
}

/** Ring positions for a mission: a weaving line down the course, over the islands. */
export function buildRings(random, mission) {
  const rings = [];
  for (let index = 0; index < mission.rings; index += 1) {
    // The first ring sits well ahead and near the start altitude, so the
    // pilot has time to line up; later rings weave and climb or dive.
    // A landing sortie's rings end early, leaving a long final approach.
    const endZ = mission.needsLanding ? 3600 : WORLD.runwayZ - 500;
    const along = 700 + index * ((endZ - 700) / Math.max(1, mission.rings - 1));
    rings.push({
      x: Math.sin(index * 1.35) * 130 + (random() - 0.5) * 60,
      y: 780 + Math.sin(index * 0.9) * 220 + (random() - 0.5) * 80,
      z: along,
      radius: 42,
      passed: false,
    });
  }
  return rings;
}

/** A fresh sortie for a mission index and a seed. */
export function createWorld(seed, missionIndex) {
  const random = createRandom(seed);
  const mission = MISSIONS[missionIndex % MISSIONS.length];
  const islands = buildIslands(random, WORLD.islandCount, WORLD.worldLength);
  const clouds = buildClouds(random, 26);
  const rings = buildRings(random, mission);
  return {
    seed,
    missionIndex: missionIndex % MISSIONS.length,
    mission,
    islands,
    clouds,
    rings,
    state: freshState(mission),
  };
}

/** The aircraft and sortie numbers at the start of a flight. */
export function freshState(mission) {
  return {
    x: 0,
    y: FLIGHT.startAltitude,
    z: 0,
    heading: 0,
    pitch: 0,
    roll: 0,
    speed: FLIGHT.startSpeed,
    throttle: 62,
    fuel: mission.fuel,
    damage: 0,
    score: 0,
    ringsPassed: 0,
    time: 0,
    message: '',
    messageTime: 0,
    landed: false,
    crashed: false,
    won: false,
    fuelWarned: false,
    stalled: false,
    verticalSpeed: 0,
    touchdown: null,
  };
}

/** Put a world back at the start of its sortie. */
export function resetWorld(world) {
  const mission = world.mission;
  for (let index = 0; index < world.rings.length; index += 1) world.rings[index].passed = false;
  world.state = freshState(mission);
}

/** The next ring still to fly, or null when the course is clear. */
export function nextRing(world) {
  for (let index = 0; index < world.rings.length; index += 1) {
    if (!world.rings[index].passed) return world.rings[index];
  }
  return null;
}

/** True when the aircraft is over the runway strip, low and slow enough to land. */
export function overRunway(world) {
  const state = world.state;
  const dz = state.z - WORLD.runwayZ;
  return Math.abs(state.x) < WORLD.runwayHalfWidth + 6 && dz > -WORLD.runwayLength / 2 && dz < WORLD.runwayLength / 2;
}

/**
 * Advance the sortie one fixed step. `controls` carries pitch, roll and throttle
 * in [-1, 1] (throttle as a delta), plus a boost flag. Returns an event mask.
 */
export function stepWorld(world, step, controls) {
  const state = world.state;
  if (state.crashed || state.landed || state.won) return EVENT_NONE;
  let events = EVENT_NONE;
  state.time += step;

  // Throttle sets a target speed; the aircraft chases it, faster with boost.
  state.throttle = clamp(state.throttle + controls.throttle * step * 42, 0, 100);
  const targetSpeed = FLIGHT.minSpeed + (state.throttle / 100) * (FLIGHT.maxSpeed - FLIGHT.minSpeed);
  const boost = controls.boost && state.fuel > 0 ? 1.7 : 1;
  state.speed += clamp(targetSpeed * boost - state.speed, -26 * step, 34 * step);

  // Roll banks the aircraft and turns the heading; pitch climbs or sinks.
  const targetRoll = controls.roll * 62;
  state.roll += clamp(targetRoll - state.roll, -FLIGHT.rollRate * 62 * step, FLIGHT.rollRate * 62 * step);
  // Banking right (positive roll) turns the heading right, banking left turns it left.
  state.heading = wrapAngle(state.heading + (state.roll / 62) * FLIGHT.turnRate * 57.3 * step * (state.speed / 170));
  const targetPitch = controls.pitch * 24;
  state.pitch += clamp(targetPitch - state.pitch, -FLIGHT.pitchRate * 24 * step, FLIGHT.pitchRate * 24 * step);

  // Lift: pitch is the climb control, speed is the lift behind it, and the
  // wing always wants to sink a little — level flight takes a touch of pitch.
  // climb is metres per second, so the pilot can reach a ring or flare to land.
  const lift = (state.speed - FLIGHT.stallSpeed) / 60;
  state.stalled = state.speed < FLIGHT.stallSpeed + 6;
  if (state.stalled) events |= EVENT_STALL;
  const climb = clamp(lift * 4 + state.pitch * 2.8 - 4, -90, 90);
  state.verticalSpeed = climb * 196.85;
  state.y += climb * step;

  // Forward motion follows the heading, in feet of altitude per metre of course.
  const headingRadians = (state.heading * Math.PI) / 180;
  const forward = state.speed * 0.514 * step;
  state.x += Math.sin(headingRadians) * forward;
  state.z += Math.cos(headingRadians) * forward;

  // Fuel burns with throttle, faster on boost; warn once at a quarter tank.
  const burn = FLIGHT.fuelBurn * (0.4 + state.throttle / 90) * (controls.boost ? FLIGHT.boostBurn : 1);
  state.fuel = Math.max(0, state.fuel - burn * step);
  if (state.fuel < 25 && !state.fuelWarned) {
    state.fuelWarned = true;
    events |= EVENT_FUEL_LOW;
    state.message = 'FUEL LOW — find the runway';
    state.messageTime = 3;
  }
  if (state.messageTime > 0) state.messageTime -= step;

  // Rings: flying through the hoop scores, with a bonus for a fast line.
  const ring = nextRing(world);
  if (ring) {
    const dx = state.x - ring.x;
    const dy = state.y - ring.y;
    const dz = state.z - ring.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (Math.abs(dz) < 26 && Math.sqrt(dx * dx + dy * dy) < ring.radius) {
      ring.passed = true;
      state.ringsPassed += 1;
      const bonus = Math.max(0, Math.round(SCORE.ringTimeBonus - state.time * 0.4));
      state.score += SCORE.ring + bonus;
      events |= EVENT_RING;
      state.message = `RING ${state.ringsPassed}/${world.rings.length}  +${SCORE.ring + bonus}`;
      state.messageTime = 2.2;
    } else if (Math.abs(dz) < 30 && distance < ring.radius + 26) {
      state.score += 0;
    }
  }

  // The course is clear: a ring-only sortie is won, a landing sortie needs the runway.
  if (!ring && !world.mission.needsLanding) {
    state.won = true;
    events |= EVENT_WIN;
    state.message = 'COURSE CLEAR — sortie complete';
    state.messageTime = 4;
    return events;
  }

  // Landing: over the strip, slow, level and not sinking like a stone.
  // A firm touchdown still counts; only a wild one is a crash.
  const ground = groundHeightAt(world.islands, state.x, state.z);
  if (!ring && world.mission.needsLanding && overRunway(world) && state.y <= 60) {
    const gentle = Math.abs(state.verticalSpeed) < 820 && Math.abs(state.roll) < 18 && Math.abs(state.pitch) < 12;
    const slow = state.speed < FLIGHT.landingSpeedMax;
    const survivable = state.verticalSpeed > -3000 && Math.abs(state.roll) < 20 && Math.abs(state.pitch) < 14;
    if (slow && survivable) {
      state.landed = true;
      state.y = 12;
      state.score += SCORE.landing + (gentle ? SCORE.landingSoftBonus : 0);
      state.touchdown = { speed: Math.round(state.speed), vertical: Math.round(state.verticalSpeed) };
      events |= EVENT_LANDED | EVENT_WIN;
      state.message = 'TOUCHDOWN — welcome home';
      state.messageTime = 4;
      return events;
    }
    if (state.y <= 14) {
      state.crashed = true;
      state.damage = 100;
      events |= EVENT_CRASH;
      state.message = 'HARD LANDING — too fast or too steep';
      return events;
    }
  }

  // Terrain: flying into a hillside or the sea ends the sortie.
  if (state.y <= ground + 4) {
    state.crashed = true;
    state.damage = 100;
    events |= EVENT_CRASH;
    state.message = ground > 8 ? 'TERRAIN STRIKE — you hit the island' : 'DITCHED IN THE SEA';
    return events;
  }
  // A glancing brush with a ridge costs damage instead of ending it outright.
  // Low flight over the open sea is safe: only land counts as a brush.
  if (ground > 8 && state.y <= ground + 14 && state.damage < 100) {
    state.damage = Math.min(100, state.damage + 30 * step);
    if (state.damage >= 100) {
      state.crashed = true;
      events |= EVENT_CRASH;
      state.message = 'AIRFRAME LOST — too much damage';
    }
  }

  // Out of fuel: glide on, but the sortie is lost once the sea or ground arrives.
  if (state.fuel <= 0) {
    state.speed = Math.max(FLIGHT.minSpeed * 0.72, state.speed - 12 * step);
    if (!state.message) {
      state.message = 'OUT OF FUEL — glide to the runway';
      state.messageTime = 3;
    }
  }

  // Flying past the end of the world turns the aircraft back toward the course.
  if (state.z > WORLD.worldLength + 500 || Math.abs(state.x) > 900) {
    state.heading = wrapAngle(state.heading + 180);
    state.x = clamp(state.x, -700, 700);
    state.z = Math.min(state.z, WORLD.worldLength + 400);
    state.message = 'TURNING BACK TO THE COURSE';
    state.messageTime = 2;
  }
  if (state.y > 2600) state.y = 2600;
  return events;
}
