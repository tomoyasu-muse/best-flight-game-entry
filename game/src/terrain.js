// Aurora Skyways — projection and the world outside the cockpit.
// One job: turn world coordinates into screen positions and paint sky, sea,
// islands, clouds, the runway and the target rings.

import { CAMERA, PALETTE, VIEW, WORLD } from './config.js';
import { groundHeightAt } from './world.js';

/** Pinhole projection: world point -> screen point, or null when behind the camera. */
export function project(state, x, y, z, view) {
  const headingRadians = (state.heading * Math.PI) / 180;
  const dx = x - state.x;
  const dz = z - state.z;
  const forward = dx * Math.sin(headingRadians) + dz * Math.cos(headingRadians);
  const sideways = dx * Math.cos(headingRadians) - dz * Math.sin(headingRadians);
  if (forward < 8) return null;
  const scale = CAMERA.focal / forward;
  const horizon = view.height * CAMERA.horizonBase - state.pitch * 6;
  return {
    x: view.width / 2 + sideways * scale - state.roll * 0.4,
    y: horizon - (y - state.y) * scale * 0.9,
    scale,
    forward,
  };
}

/** The horizon line on screen, dipping with pitch and tilting with roll. */
export function horizonY(state, view) {
  return view.height * CAMERA.horizonBase - state.pitch * 6;
}

/** Paint the dusk sky, the low sun and its glow. */
export function drawSky(context, state, view) {
  const gradient = context.createLinearGradient(0, 0, 0, view.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.42, PALETTE.skyMid);
  gradient.addColorStop(0.62, PALETTE.skyLow);
  gradient.addColorStop(1, PALETTE.seaDeep);
  context.fillStyle = gradient;
  context.fillRect(0, 0, view.width, view.height);
  const horizon = horizonY(state, view);
  const sunX = view.width * 0.72 - state.heading * 1.6;
  const sunY = horizon - 58;
  const glow = context.createRadialGradient(sunX, sunY, 6, sunX, sunY, 150);
  glow.addColorStop(0, PALETTE.sunCore);
  glow.addColorStop(0.35, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  context.fillStyle = glow;
  context.fillRect(sunX - 150, sunY - 150, 300, 300);
  context.fillStyle = PALETTE.sunCore;
  context.beginPath();
  context.arc(sunX, sunY, 26, 0, Math.PI * 2);
  context.fill();
}

/** Paint the sea below the horizon, with sun glitter and swell lines. */
export function drawSea(context, state, view, time) {
  const horizon = horizonY(state, view);
  const gradient = context.createLinearGradient(0, horizon, 0, view.height);
  gradient.addColorStop(0, PALETTE.seaShallow);
  gradient.addColorStop(1, PALETTE.seaDeep);
  context.fillStyle = gradient;
  context.fillRect(0, horizon, view.width, view.height - horizon);
  context.strokeStyle = 'rgba(191,232,255,0.28)';
  context.lineWidth = 1;
  for (let row = 0; row < 7; row += 1) {
    const y = horizon + 18 + row * row * 7 + row * 12;
    if (y > view.height) break;
    context.beginPath();
    context.moveTo(0, y);
    for (let x = 0; x <= view.width; x += 64) {
      context.lineTo(x, y + Math.sin(x * 0.02 + time * 0.7 + row) * 2);
    }
    context.stroke();
  }
  // Sun glitter: a scattered path of light on the water toward the sun.
  context.fillStyle = 'rgba(255,233,168,0.5)';
  for (let index = 0; index < 26; index += 1) {
    const spread = 60 + index * 9;
    const x = view.width * 0.72 + Math.sin(index * 12.9 + time) * spread * 0.5;
    const y = horizon + 8 + index * index * 0.55;
    if (y > view.height - 4) break;
    context.fillRect(x, y, 26 - index * 0.7, 2);
  }
}

/** Paint the drifting clouds as soft stacked discs. */
export function drawClouds(context, state, view, clouds, time) {
  for (let index = 0; index < clouds.length; index += 1) {
    const cloud = clouds[index];
    const driftedX = cloud.x + Math.sin(time * 0.05 + index) * 12 + cloud.drift * time * 0.2;
    const point = project(state, driftedX, cloud.y, cloud.z, view);
    if (!point || point.forward > 3600) continue;
    const size = Math.max(8, cloud.size * point.scale * 0.9);
    context.fillStyle = 'rgba(255,255,255,0.92)';
    context.beginPath();
    context.ellipse(point.x, point.y, size, size * 0.34, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(point.x - size * 0.45, point.y + size * 0.1, size * 0.6, size * 0.26, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(point.x + size * 0.5, point.y + size * 0.12, size * 0.55, size * 0.24, 0, 0, Math.PI * 2);
    context.fill();
  }
}

/** Paint one island as a mound with a beach, grass, rock, snow and trees. */
export function drawIsland(context, state, view, island) {
  const base = project(state, island.x, 0, island.z, view);
  if (!base || base.forward > 3400) return;
  const radius = Math.max(6, island.radius * base.scale * 1.15);
  const peak = project(state, island.x, island.peak, island.z, view);
  if (!peak) return;
  const topY = peak.y;
  // Sand ring at the waterline.
  context.fillStyle = PALETTE.sand;
  context.beginPath();
  context.ellipse(base.x, base.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
  context.fill();
  // Grass mound.
  context.fillStyle = PALETTE.grass;
  context.beginPath();
  context.moveTo(base.x - radius, base.y);
  context.quadraticCurveTo(base.x - radius * 0.6, topY + radius * 0.12, base.x, topY);
  context.quadraticCurveTo(base.x + radius * 0.6, topY + radius * 0.12, base.x + radius, base.y);
  context.closePath();
  context.fill();
  // Rock and snow near the peak.
  if (island.peak > 170) {
    context.fillStyle = PALETTE.rock;
    context.beginPath();
    context.moveTo(base.x - radius * 0.32, topY + radius * 0.22);
    context.lineTo(base.x, topY);
    context.lineTo(base.x + radius * 0.32, topY + radius * 0.22);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.snow;
    context.beginPath();
    context.moveTo(base.x - radius * 0.1, topY + radius * 0.06);
    context.lineTo(base.x, topY);
    context.lineTo(base.x + radius * 0.1, topY + radius * 0.06);
    context.closePath();
    context.fill();
  }
  // A few trees on the lower slopes.
  context.fillStyle = PALETTE.tree;
  for (let index = 0; index < island.trees; index += 1) {
    const spread = Math.sin(island.seed + index * 7.3) * radius * 0.7;
    const treeY = base.y - Math.abs(spread) * 0.22 - (index % 3) * 3;
    context.beginPath();
    context.arc(base.x + spread, treeY, Math.max(2, radius * 0.045), 0, Math.PI * 2);
    context.fill();
  }
}

/** Paint every island, farthest first so near ones overlap far ones. */
export function drawIslands(context, state, view, islands) {
  const ordered = islands.slice().sort((a, b) => b.z - a.z);
  for (let index = 0; index < ordered.length; index += 1) drawIsland(context, state, view, ordered[index]);
}

/** Paint the runway island's strip as a perspective trapezoid with markings. */
export function drawRunway(context, state, view) {
  const zNear = WORLD.runwayZ - WORLD.runwayLength / 2;
  const zFar = WORLD.runwayZ + WORLD.runwayLength / 2;
  const nearLeft = project(state, -WORLD.runwayHalfWidth, 2, zNear, view);
  const nearRight = project(state, WORLD.runwayHalfWidth, 2, zNear, view);
  const farLeft = project(state, -WORLD.runwayHalfWidth, 2, zFar, view);
  const farRight = project(state, WORLD.runwayHalfWidth, 2, zFar, view);
  if (!nearLeft || !nearRight || !farLeft || !farRight) return;
  context.fillStyle = PALETTE.runway;
  context.beginPath();
  context.moveTo(nearLeft.x, nearLeft.y);
  context.lineTo(farLeft.x, farLeft.y);
  context.lineTo(farRight.x, farRight.y);
  context.lineTo(nearRight.x, nearRight.y);
  context.closePath();
  context.fill();
  // Centre dashes, shrinking with distance.
  context.fillStyle = PALETTE.runwayLine;
  for (let step = 0; step < 8; step += 1) {
    const zA = zNear + (step * WORLD.runwayLength) / 8;
    const zB = zNear + ((step + 0.45) * WORLD.runwayLength) / 8;
    const a = project(state, 0, 3, zA, view);
    const b = project(state, 0, 3, zB, view);
    if (!a || !b) continue;
    const width = Math.max(1.5, 3.4 * a.scale);
    context.fillRect(a.x - width / 2, b.y, width, a.y - b.y);
  }
  // Threshold bars and the big 27.
  context.fillStyle = '#f4f7ff';
  context.fillRect(farLeft.x + 4, farLeft.y - 3, (farRight.x - farLeft.x) * 0.28, 3);
  context.fillRect(farRight.x - (farRight.x - farLeft.x) * 0.28 - 4, farRight.y - 3, (farRight.x - farLeft.x) * 0.28, 3);
  // A windsock on a pole beside the strip.
  const pole = project(state, WORLD.runwayHalfWidth + 26, 2, zNear + 40, view);
  const poleTop = project(state, WORLD.runwayHalfWidth + 26, 26, zNear + 40, view);
  if (pole && poleTop) {
    context.strokeStyle = '#dfe6f2';
    context.lineWidth = Math.max(1, 2 * pole.scale);
    context.beginPath();
    context.moveTo(pole.x, pole.y);
    context.lineTo(poleTop.x, poleTop.y);
    context.stroke();
    context.fillStyle = '#ff8a3c';
    context.beginPath();
    context.moveTo(poleTop.x, poleTop.y);
    context.lineTo(poleTop.x + 26 * pole.scale, poleTop.y + 4);
    context.lineTo(poleTop.x, poleTop.y + 8);
    context.closePath();
    context.fill();
  }
}

/** Paint one target ring as a glowing hoop facing the aircraft. */
export function drawRing(context, state, view, ring, isNext, time) {
  const point = project(state, ring.x, ring.y, ring.z, view);
  if (!point || point.forward > 3400) return;
  const radius = Math.max(5, ring.radius * point.scale);
  context.save();
  context.globalAlpha = ring.passed ? 0.25 : 1;
  context.strokeStyle = isNext ? PALETTE.ringNext : PALETTE.ringGold;
  context.lineWidth = Math.max(2, radius * 0.14);
  context.shadowColor = PALETTE.ringGold;
  context.shadowBlur = isNext ? 22 : 10;
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, Math.PI * 2);
  context.stroke();
  context.restore();
  if (isNext) {
    // A pulsing chevron above the next ring, so the pilot never hunts for it.
    const pulse = 1 + Math.sin(time * 4) * 0.12;
    context.fillStyle = PALETTE.ringNext;
    context.beginPath();
    context.moveTo(point.x, point.y - radius * 1.45 * pulse);
    context.lineTo(point.x - 10, point.y - radius * 1.45 * pulse - 14);
    context.lineTo(point.x + 10, point.y - radius * 1.45 * pulse - 14);
    context.closePath();
    context.fill();
  }
}

/** Paint the rings, farthest first, with the next one highlighted. */
export function drawRings(context, state, view, rings, next, time) {
  const ordered = rings.slice().sort((a, b) => b.z - a.z);
  for (let index = 0; index < ordered.length; index += 1) {
    drawRing(context, state, view, ordered[index], ordered[index] === next, time);
  }
}

/** A distant ridge line for depth, drawn before the sea so the sea overlaps it. */
export function drawFarRidge(context, state, view, time) {
  const horizon = horizonY(state, view);
  context.fillStyle = 'rgba(58,74,120,0.55)';
  context.beginPath();
  context.moveTo(0, horizon);
  for (let x = 0; x <= view.width; x += 32) {
    const height = 26 + Math.sin(x * 0.006 + state.heading * 0.05 + time * 0.02) * 18 + Math.sin(x * 0.017) * 10;
    context.lineTo(x, horizon - height);
  }
  context.lineTo(view.width, horizon);
  context.closePath();
  context.fill();
}

export { VIEW, groundHeightAt };
