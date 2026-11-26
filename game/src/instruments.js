// Aurora Skyways — the lit instrument panel and the HUD.
// One job: show altitude, speed and heading (and fuel, damage and score)
// as instruments that look flown, in both chase and cockpit views.

import { FLIGHT, PALETTE } from './config.js';

/** A round dial: face, ticks, a needle and a lit digital readout beneath it. */
export function drawDial(context, x, y, radius, label, value, max, unit, accent) {
  context.save();
  context.translate(x, y);
  // Face and bezel.
  context.fillStyle = PALETTE.panelEdge;
  context.beginPath();
  context.arc(0, 0, radius + 4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = PALETTE.glass;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(244,247,255,0.25)';
  context.lineWidth = 1;
  context.beginPath();
  context.arc(0, 0, radius - 3, 0, Math.PI * 2);
  context.stroke();
  // Ticks around three quarters of the dial.
  for (let tick = 0; tick <= 10; tick += 1) {
    const angle = -Math.PI * 0.75 + (tick / 10) * Math.PI * 1.5;
    const inner = radius - (tick % 5 === 0 ? 12 : 7);
    context.strokeStyle = tick % 5 === 0 ? PALETTE.text : PALETTE.muted;
    context.lineWidth = tick % 5 === 0 ? 2 : 1;
    context.beginPath();
    context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    context.lineTo(Math.cos(angle) * (radius - 3), Math.sin(angle) * (radius - 3));
    context.stroke();
  }
  // Needle, glowing at the tip.
  const fraction = Math.max(0, Math.min(1, value / max));
  const needleAngle = -Math.PI * 0.75 + fraction * Math.PI * 1.5;
  context.strokeStyle = accent;
  context.lineWidth = 3;
  context.shadowColor = accent;
  context.shadowBlur = 8;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(Math.cos(needleAngle) * (radius - 10), Math.sin(needleAngle) * (radius - 10));
  context.stroke();
  context.shadowBlur = 0;
  context.fillStyle = accent;
  context.beginPath();
  context.arc(0, 0, 4, 0, Math.PI * 2);
  context.fill();
  // Label above the centre, digital value below it, so neither overlaps.
  context.fillStyle = PALETTE.muted;
  context.font = '11px monospace';
  context.textAlign = 'center';
  context.fillText(label, 0, -radius * 0.42);
  context.fillStyle = accent;
  context.font = 'bold 17px monospace';
  context.fillText(String(Math.round(value)), 0, radius * 0.58);
  context.fillStyle = PALETTE.muted;
  context.font = '10px monospace';
  context.fillText(unit, 0, radius * 0.58 + 14);
  context.restore();
}

/** The artificial horizon: a ball that rolls and pitches with the aircraft. */
export function drawHorizon(context, x, y, radius, state) {
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.clip();
  context.rotate((-state.roll * Math.PI) / 180);
  const pitchOffset = state.pitch * 1.6;
  context.fillStyle = '#3f7fd0';
  context.fillRect(-radius, -radius + pitchOffset, radius * 2, radius);
  context.fillStyle = '#7a5a34';
  context.fillRect(-radius, pitchOffset, radius * 2, radius);
  context.strokeStyle = 'rgba(255,255,255,0.8)';
  context.lineWidth = 1;
  for (let line = -2; line <= 2; line += 1) {
    const lineY = pitchOffset + line * 12;
    context.beginPath();
    context.moveTo(-radius * 0.5, lineY);
    context.lineTo(radius * 0.5, lineY);
    context.stroke();
  }
  context.restore();
  // Fixed wings and bezel over the ball.
  context.strokeStyle = PALETTE.litAmber;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x - radius - 2, y);
  context.lineTo(x - 8, y);
  context.moveTo(x + 8, y);
  context.lineTo(x + radius + 2, y);
  context.stroke();
  context.fillStyle = PALETTE.litAmber;
  context.beginPath();
  context.arc(x, y, 3, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 4;
  context.beginPath();
  context.arc(x, y, radius + 3, 0, Math.PI * 2);
  context.stroke();
}

/** A horizontal bar gauge: fuel, damage or throttle. */
export function drawBarGauge(context, x, y, width, label, fraction, accent, dangerAt) {
  context.fillStyle = PALETTE.muted;
  context.font = '11px monospace';
  context.textAlign = 'left';
  context.fillText(label, x, y - 5);
  context.fillStyle = PALETTE.glass;
  context.fillRect(x, y, width, 10);
  const safe = fraction > dangerAt;
  context.fillStyle = safe ? accent : PALETTE.litRed;
  context.shadowColor = safe ? accent : PALETTE.litRed;
  context.shadowBlur = 6;
  context.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * width, 10);
  context.shadowBlur = 0;
  context.fillStyle = PALETTE.text;
  context.textAlign = 'right';
  context.fillText(String(Math.round(fraction * 100)) + '%', x + width + 34, y + 9);
}

/** The compass strip across the top: cardinal points sliding with heading. */
export function drawCompass(context, view, heading) {
  const centreX = view.width / 2;
  const top = 8;
  context.fillStyle = 'rgba(10,22,46,0.72)';
  context.fillRect(centreX - 190, top, 380, 30);
  context.strokeStyle = PALETTE.panelEdge;
  context.strokeRect(centreX - 190, top, 380, 30);
  const points = [
    [0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'],
    [225, 'SW'], [270, 'W'], [315, 'NW'], [360, 'N'],
  ];
  context.font = 'bold 14px monospace';
  context.textAlign = 'center';
  for (let index = 0; index < points.length; index += 1) {
    const [degrees, name] = points[index];
    let offset = degrees - heading;
    while (offset > 180) offset -= 360;
    while (offset < -180) offset += 360;
    const x = centreX + offset * 1.5;
    if (x < centreX - 185 || x > centreX + 185) continue;
    context.fillStyle = name.length === 1 ? PALETTE.litAmber : PALETTE.text;
    context.fillText(name, x, top + 20);
  }
  context.fillStyle = PALETTE.litRed;
  context.beginPath();
  context.moveTo(centreX, top + 30);
  context.lineTo(centreX - 6, top + 38);
  context.lineTo(centreX + 6, top + 38);
  context.closePath();
  context.fill();
}

/** The top HUD bar: altitude, speed, heading, rings, score and the clock. */
export function drawHud(context, view, world, missionName) {
  const state = world.state;
  const heading = Math.round(((state.heading % 360) + 360) % 360);
  context.fillStyle = 'rgba(10,22,46,0.66)';
  context.fillRect(0, 44, view.width, 40);
  context.font = 'bold 19px monospace';
  context.textAlign = 'left';
  context.fillStyle = PALETTE.litCyan;
  context.fillText('ALT ' + String(Math.round(state.y * 3.28)).padStart(5, '0') + ' FT', 18, 71);
  context.fillStyle = PALETTE.litGreen;
  context.fillText('SPD ' + String(Math.round(state.speed)).padStart(3, '0') + ' KT', 250, 71);
  context.fillStyle = PALETTE.litAmber;
  context.fillText('HDG ' + String(heading).padStart(3, '0') + '°', 470, 71);
  context.fillStyle = PALETTE.text;
  context.textAlign = 'right';
  context.fillText('RINGS ' + state.ringsPassed + '/' + world.rings.length, view.width - 330, 71);
  context.fillText('SCORE ' + state.score, view.width - 180, 71);
  const minutes = Math.floor(state.time / 60);
  const seconds = Math.floor(state.time % 60);
  context.fillText(String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0'), view.width - 18, 71);
  context.fillStyle = PALETTE.muted;
  context.font = '13px monospace';
  context.textAlign = 'left';
  context.fillText(missionName, 18, 102);
  drawCompass(context, view, heading);
  // Stall and fuel warnings flash in the middle of the bar.
  if (state.stalled) {
    context.fillStyle = Math.floor(state.time * 4) % 2 === 0 ? PALETTE.litRed : PALETTE.text;
    context.font = 'bold 16px monospace';
    context.textAlign = 'center';
    context.fillText('STALL — NOSE DOWN, THROTTLE UP', view.width / 2, 108);
  } else if (state.fuel < 25) {
    context.fillStyle = Math.floor(state.time * 4) % 2 === 0 ? PALETTE.litRed : PALETTE.litAmber;
    context.font = 'bold 16px monospace';
    context.textAlign = 'center';
    context.fillText('LOW FUEL', view.width / 2, 108);
  }
}

/** The bottom instrument panel: horizon, dials and bar gauges. */
export function drawPanel(context, view, world) {
  const state = world.state;
  const panelTop = view.height - 132;
  context.fillStyle = 'rgba(16,22,35,0.92)';
  context.fillRect(0, panelTop, view.width, 132);
  context.fillStyle = PALETTE.panelEdge;
  context.fillRect(0, panelTop, view.width, 3);
  drawHorizon(context, 92, panelTop + 66, 46, state);
  drawDial(context, 218, panelTop + 62, 44, 'ALTITUDE', state.y * 3.28, 9000, 'FT', PALETTE.litCyan);
  drawDial(context, 348, panelTop + 62, 44, 'AIRSPEED', state.speed, FLIGHT.maxSpeed, 'KT', PALETTE.litGreen);
  drawDial(context, 478, panelTop + 62, 44, 'HEADING', ((state.heading % 360) + 360) % 360, 360, 'DEG', PALETTE.litAmber);
  drawDial(context, 608, panelTop + 62, 44, 'THROTTLE', state.throttle, 100, '%', PALETTE.litCyan);
  // Fuel, damage and the next-target readout on the right.
  drawBarGauge(context, 700, panelTop + 34, 170, 'FUEL', state.fuel / 100, PALETTE.litGreen, 0.25);
  drawBarGauge(context, 700, panelTop + 74, 170, 'HULL', 1 - state.damage / 100, PALETTE.litAmber, 0.3);
  const next = world.rings.find((ring) => !ring.passed);
  context.fillStyle = PALETTE.muted;
  context.font = '12px monospace';
  context.textAlign = 'left';
  context.fillText('NEXT TARGET', 940, panelTop + 30);
  context.fillStyle = PALETTE.text;
  context.font = 'bold 16px monospace';
  if (next) {
    const distance = Math.round(Math.hypot(next.x - state.x, next.y - state.y, next.z - state.z));
    context.fillText('RING ' + (state.ringsPassed + 1) + ' — ' + distance + ' m', 940, panelTop + 54);
  } else if (world.mission.needsLanding) {
    context.fillText('RUNWAY 27 — land slow & level', 940, panelTop + 54);
  } else {
    context.fillText('COURSE CLEAR', 940, panelTop + 54);
  }
  context.fillStyle = PALETTE.muted;
  context.font = '12px monospace';
  context.fillText('W/S pitch · A/D bank · Shift throttle', 940, panelTop + 84);
  if (state.message && state.messageTime > 0) {
    context.fillStyle = PALETTE.ringNext;
    context.font = 'bold 22px monospace';
    context.textAlign = 'center';
    context.fillText(state.message, view.width / 2, panelTop - 18);
  }
}
