// Aurora Skyways — the scene composer.
// One job: paint one frame for a screen (title, play, paused, over, won),
// in chase view or cockpit view, from the world state.

import { MISSIONS, PALETTE, VIEW } from './config.js';
import { drawAircraft, drawCockpitFrame } from './aircraft.js';
import { drawHud, drawPanel } from './instruments.js';
import { drawClouds, drawFarRidge, drawIslands, drawRings, drawRunway, drawSea, drawSky, horizonY } from './terrain.js';
import { nextRing } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

/** A centred panel with a title, lines of text and a prompt at the bottom. */
function drawTitlePanel(context, view, title, lines, prompt, accent) {
  const width = 660;
  const lineHeight = 30;
  const height = 150 + lines.length * lineHeight + 62;
  const x = (view.width - width) / 2;
  const y = (view.height - height) / 2;
  context.fillStyle = 'rgba(10,16,30,0.88)';
  context.fillRect(x, y, width, height);
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  context.fillStyle = accent;
  context.font = 'bold 44px monospace';
  context.textAlign = 'center';
  context.fillText(title, view.width / 2, y + 66);
  context.fillStyle = PALETTE.text;
  context.font = '18px monospace';
  for (let index = 0; index < lines.length; index += 1) {
    context.fillText(lines[index], view.width / 2, y + 116 + index * lineHeight);
  }
  context.fillStyle = PALETTE.ringNext;
  context.font = 'bold 19px monospace';
  context.fillText(prompt, view.width / 2, y + height - 26);
}

/** The mission cards on the title screen, with the selected one lit. */
function drawMissionCards(context, view, missionIndex) {
  const cardWidth = 330;
  const cardHeight = 108;
  const gap = 24;
  const total = MISSIONS.length * cardWidth + (MISSIONS.length - 1) * gap;
  const startX = (view.width - total) / 2;
  const y = view.height - 160;
  for (let index = 0; index < MISSIONS.length; index += 1) {
    const mission = MISSIONS[index];
    const x = startX + index * (cardWidth + gap);
    const selected = index === missionIndex;
    context.fillStyle = selected ? '#1c2436' : '#0c1424';
    context.fillRect(x, y, cardWidth, cardHeight);
    context.strokeStyle = selected ? PALETTE.ringGold : PALETTE.panelEdge;
    context.lineWidth = selected ? 3 : 1;
    context.strokeRect(x, y, cardWidth, cardHeight);
    context.fillStyle = selected ? PALETTE.ringNext : PALETTE.text;
    context.font = 'bold 20px monospace';
    context.textAlign = 'left';
    context.fillText((index + 1) + '. ' + mission.name, x + 16, y + 32);
    context.fillStyle = PALETTE.muted;
    context.font = '14px monospace';
    context.fillText(mission.tag, x + 16, y + 60);
    context.fillText('Fuel ' + mission.fuel + '%  ·  Rings ' + mission.rings, x + 16, y + 86);
  }
}

/** The world behind a play frame: sky, ridge, sea, islands, runway, rings, clouds. */
function drawWorld(context, state, view, world, time) {
  drawSky(context, state, view);
  drawFarRidge(context, state, view, time);
  drawSea(context, state, view, time);
  drawIslands(context, state, view, world.islands);
  drawRunway(context, state, view);
  drawRings(context, state, view, world.rings, nextRing(world), time);
  drawClouds(context, state, view, world.clouds, time);
}

/** Paint one frame for a screen. `view` is 'chase' or 'cockpit'. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { width: VIEW.width, height: VIEW.height };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    // Keep the playfield's proportions: the renderer draws in window pixels.
    view.scale = Math.min(view.width / VIEW.width, view.height / VIEW.height);
  }

  /** Draw the flight scene plus HUD and panel, in the chosen camera view.
   *  `hudWorld` (when given) supplies the numbers: the scene may be drawn
   *  from a lifted camera while the instruments stay true to the flight. */
  function drawFlight(world, time, cameraView, hudWorld) {
    const state = world.state;
    const numbers = hudWorld || world;
    drawWorld(context, state, view, world, time);
    if (cameraView === 'cockpit') {
      drawCockpitFrame(context, view, state);
    } else {
      drawAircraft(context, state, view, time);
    }
    drawHud(context, view, numbers, numbers.mission.name);
    drawPanel(context, view, numbers);
  }

  function draw(state, screen, world, best, time, cameraView, missionIndex) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#101623';
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (screen === SCREEN_TITLE) {
      // The title flies over a live demo flight, so the game is visible at once.
      // No bottom panel here: the mission cards take that space instead.
      drawWorld(context, world.state, view, world, time);
      drawAircraft(context, world.state, view, time);
      drawHud(context, view, world, world.mission.name);
      drawTitlePanel(context, view, 'AURORA SKYWAYS', [
        'An original island-hopping flight game.',
        'Thread the golden rings, mind your fuel,',
        'and bring her home to Runway 27.',
        'Best score: ' + best,
      ], 'Press Space or click to fly', PALETTE.ringNext);
      drawMissionCards(context, view, missionIndex);
      return;
    }
    // After a landing or a crash the aircraft sits on the ground, where the
    // world would fill the frame with one beach: lift the camera back up so
    // the end panel sits over the islands it was flown over.
    const displayWorld = (screen === SCREEN_OVER || screen === SCREEN_WON)
      ? { ...world, state: { ...world.state, y: Math.max(world.state.y, 320) } }
      : world;
    drawFlight(displayWorld, time, cameraView, world);
    if (screen === SCREEN_PAUSED) {
      drawTitlePanel(context, view, 'PAUSED', ['The islands will wait for you.', 'Fuel ' + Math.round(world.state.fuel) + '%  ·  Score ' + world.state.score], 'Press P to resume', PALETTE.litCyan);
    } else if (screen === SCREEN_OVER) {
      const reason = world.state.message || 'Flight over';
      drawTitlePanel(context, view, 'FLIGHT OVER', [
        reason,
        'Score ' + world.state.score + '  ·  Rings ' + world.state.ringsPassed + '/' + world.rings.length,
        'Best ' + best,
      ], 'Press Space or click to fly again', PALETTE.litRed);
    } else if (screen === SCREEN_WON) {
      const touchdown = world.state.touchdown;
      drawTitlePanel(context, view, 'SORTIE COMPLETE', [
        world.mission.name + ' — flown and finished.',
        'Score ' + world.state.score + '  ·  Rings ' + world.state.ringsPassed + '/' + world.rings.length,
        touchdown ? 'Touchdown at ' + touchdown.speed + ' kt, ' + touchdown.vertical + ' ft/min' : 'Course clear.',
        'Best ' + best,
      ], 'Press Space or click to fly again', PALETTE.litGreen);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}

export { horizonY };
