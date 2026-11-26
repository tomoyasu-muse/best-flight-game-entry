// Aurora Skyways — the deterministic screenshot scenes behind ?shot=.
// One job: fly the real rules forward from a fresh sortie with a simple
// autopilot, so each named scene is what a short real flight looks like
// and the same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_CRASH, EVENT_LANDED, EVENT_WIN, nextRing, overRunway, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';

/** Steer toward a point: roll toward its bearing, pitch toward its height. */
function steerToward(state, targetX, targetY, targetZ) {
  const dx = targetX - state.x;
  const dy = targetY - state.y;
  const dz = Math.max(20, targetZ - state.z);
  const wantedHeading = (Math.atan2(dx, dz) * 180) / Math.PI;
  let headingError = wantedHeading - state.heading;
  while (headingError > 180) headingError -= 360;
  while (headingError < -180) headingError += 360;
  const roll = Math.max(-1, Math.min(1, headingError / 28));
  const pitch = Math.max(-1, Math.min(1, dy / 180));
  // Hold the throttle where it started: full power overshoots the rings.
  return { pitch, roll, throttle: 0, boost: false };
}

/** The autopilot for one step: ring, then runway, then straight and level. */
function autopilot(world) {
  const state = world.state;
  const ring = nextRing(world);
  if (ring) return steerToward(state, ring.x, ring.y, ring.z);
  if (world.mission.needsLanding) {
    // A glide slope to the runway: stay high over the islands, then ride
    // a steady descent to the strip instead of diving at one waypoint.
    // A touchdown above 185 kt is a crash, so ease the throttle back too.
    // Aim to be low at the runway threshold, not at its middle: the strip
    // is short, so the descent is finished before the threshold.
    const glideY = 40 + Math.max(0, 4420 - state.z) * 0.45;
    const leg = steerToward(state, 0, Math.min(500, glideY), 4700);
    // Answer the glide harder than a ring chase, and flare over the strip.
    if (!overRunway(world)) leg.pitch = Math.max(-1, Math.min(1, leg.pitch * 1.6));
    if (overRunway(world) && state.y < 80) leg.pitch = Math.max(leg.pitch, -0.15);
    leg.throttle = state.throttle > 22 ? -0.3 : 0;
    return leg;
  }
  return { pitch: 0, roll: 0, throttle: 0, boost: false };
}

/**
 * Stage a named scene (start, play, cockpit, land or over) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'start') {
    for (let index = 0; index < 5 / STEP; index += 1) stepWorld(world, STEP, autopilot(world));
    return { screen: SCREEN_TITLE, best: 1250, camera: 'chase' };
  }
  if (name === 'cockpit') {
    for (let index = 0; index < 16 / STEP; index += 1) stepWorld(world, STEP, autopilot(world));
    return { screen: SCREEN_PLAY, best: 1250, camera: 'cockpit' };
  }
  if (name === 'land') {
    // Fly the whole landing sortie; if the autopilot misses, settle for a
    // late play frame over the runway instead of a crash frame.
    for (let index = 0; index < 240 / STEP; index += 1) {
      const events = stepWorld(world, STEP, autopilot(world));
      if (events & (EVENT_LANDED | EVENT_WIN)) return { screen: SCREEN_WON, best: 2750, camera: 'chase' };
      if (events & EVENT_CRASH) break;
    }
    return { screen: SCREEN_PLAY, best: 1250, camera: 'chase' };
  }
  if (name === 'over') {
    // A short, careless flight: full throttle into the first island.
    for (let index = 0; index < 90 / STEP; index += 1) {
      const events = stepWorld(world, STEP, { pitch: -0.9, roll: 0.4, throttle: 1, boost: true });
      if (events & EVENT_CRASH) return { screen: SCREEN_OVER, best: 1250, camera: 'chase' };
    }
    return { screen: SCREEN_OVER, best: 1250, camera: 'chase' };
  }
  // Default: the play scene, about twenty seconds into the ring course.
  for (let index = 0; index < 21 / STEP; index += 1) {
    const events = stepWorld(world, STEP, autopilot(world));
    if (events & (EVENT_CRASH | EVENT_WIN)) break;
  }
  return { screen: SCREEN_PLAY, best: 1250, camera: 'chase' };
}
