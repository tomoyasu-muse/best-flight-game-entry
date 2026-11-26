// Aurora Skyways — boot and the one game loop.
// One job: read input every frame, advance the sortie in fixed 1/60 s steps,
// and paint what is there. Screens: title, play, paused, over and won.
//
// ?seed=N fixes the island chain. ?shot=start|play|cockpit|land|over
// (with &seed=N and &mission=0|1|2) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, MISSIONS, STEP } from './config.js';
import { createWorld, EVENT_CRASH, EVENT_LANDED, EVENT_RING, EVENT_WIN, resetWorld, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MISSION_NEXT, ACTION_PAUSE, ACTION_RESTART, ACTION_VIEW, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const missionParam = Number.parseInt(params.get('mission') ?? '1', 10);
const startMission = Number.isInteger(missionParam) ? Math.max(0, Math.min(MISSIONS.length - 1, missionParam)) : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed, startMission);
const renderer = createRenderer(canvas);
const audio = createAudio();
let cameraView = 'chase';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

/** Paint a staged screenshot scene twice, then signal the screenshot tool. */
function runShot(name) {
  const scene = stageShot(name, world);
  cameraView = scene.camera || 'chase';
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world, scene.best, 12, cameraView, world.missionIndex);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let missionIndex = startMission;
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function announce(message) {
    status.textContent = message;
  }

  /** Start the selected sortie from the beginning. */
  function startGame() {
    const fresh = createWorld(world.seed, missionIndex);
    world.islands = fresh.islands;
    world.clouds = fresh.clouds;
    world.rings = fresh.rings;
    world.mission = fresh.mission;
    world.missionIndex = fresh.missionIndex;
    resetWorld(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    audio.click();
    announce('Flying ' + world.mission.name + '.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WON : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce((won ? 'Sortie complete. ' : 'Flight over. ') + 'Score ' + world.state.score + '. Best ' + best + '.');
  }

  function handleActions() {
    const taken = input.takeActions();
    if (taken.missionPick !== undefined && screen === SCREEN_TITLE) {
      missionIndex = taken.missionPick;
      audio.click();
      return;
    }
    if (taken.actions & ACTION_VIEW) {
      cameraView = cameraView === 'chase' ? 'cockpit' : 'chase';
      announce(cameraView === 'chase' ? 'Chase view.' : 'Cockpit view.');
    }
    if (taken.actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    if (taken.actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WON)) {
      startGame();
    } else if (taken.actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (taken.actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (taken.actions & ACTION_MISSION_NEXT && screen === SCREEN_TITLE) {
      missionIndex = (missionIndex + 1) % MISSIONS.length;
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title flies itself: a gentle autopilot demo over the islands.
      const state = world.state;
      const ring = world.rings.find((item) => !item.passed);
      const target = ring || { x: 0, y: 800, z: state.z + 400 };
      const dx = target.x - state.x;
      const dz = Math.max(20, target.z - state.z);
      const wanted = (Math.atan2(dx, dz) * 180) / Math.PI;
      let error = wanted - state.heading;
      while (error > 180) error -= 360;
      while (error < -180) error += 360;
      stepWorld(world, STEP, { pitch: 0, roll: Math.max(-1, Math.min(1, error / 28)), throttle: 0, boost: false });
      if (world.state.crashed || world.state.won) resetWorld(world);
      return;
    }
    const events = stepWorld(world, STEP, input.controls());
    audio.setEngine(world.state.throttle, world.state.speed, screen === SCREEN_PLAY);
    if (events & EVENT_RING) audio.ring();
    if (events & EVENT_LANDED) audio.land();
    if (events & EVENT_CRASH) {
      audio.crash();
      endGame(false);
    } else if (events & EVENT_WIN) {
      audio.land();
      endGame(true);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed += delta;
    accumulator += delta;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world, best, elapsed, cameraView, missionIndex);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') audio.toggleMute();
  });

  announce('Aurora Skyways. Press Space or click to fly. 1, 2 or 3 chooses a sortie.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
