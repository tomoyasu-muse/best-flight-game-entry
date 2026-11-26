// Aurora Skyways — the aircraft and the cockpit frame.
// One job: draw a built-looking plane in chase view, and the cockpit that
// surrounds the same view when the pilot switches to the nose camera.

/** Draw the chase-view aircraft: fuselage, wings, tail, cockpit glass and lights. */
export function drawAircraft(context, state, view, time) {
  const centreX = view.width / 2;
  const centreY = view.height * 0.66;
  const roll = (state.roll * Math.PI) / 180;
  const scale = 1 + Math.min(0.12, state.speed / 2400);
  context.save();
  context.translate(centreX, centreY);
  context.rotate(roll * 0.85);
  context.scale(scale, scale);
  // Main wings, swept back, with lit tips.
  context.fillStyle = '#dfe7f5';
  context.beginPath();
  context.moveTo(-14, 6);
  context.lineTo(-118, 34);
  context.lineTo(-112, 46);
  context.lineTo(-10, 18);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(14, 6);
  context.lineTo(118, 34);
  context.lineTo(112, 46);
  context.lineTo(10, 18);
  context.closePath();
  context.fill();
  // Tailplane and fin.
  context.fillStyle = '#c3d2ea';
  context.beginPath();
  context.moveTo(-8, -52);
  context.lineTo(-46, -38);
  context.lineTo(-42, -28);
  context.lineTo(-6, -40);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(8, -52);
  context.lineTo(46, -38);
  context.lineTo(42, -28);
  context.lineTo(6, -40);
  context.closePath();
  context.fill();
  context.fillStyle = '#e2574c';
  context.beginPath();
  context.moveTo(-4, -46);
  context.lineTo(0, -82);
  context.lineTo(5, -46);
  context.closePath();
  context.fill();
  // Fuselage: a tapered body with a red cheatline and a lit cockpit.
  const body = context.createLinearGradient(-16, 0, 16, 0);
  body.addColorStop(0, '#f4f7ff');
  body.addColorStop(0.5, '#ffffff');
  body.addColorStop(1, '#c9d6ea');
  context.fillStyle = body;
  context.beginPath();
  context.moveTo(0, -88);
  context.quadraticCurveTo(15, -52, 14, 10);
  context.quadraticCurveTo(13, 34, 0, 40);
  context.quadraticCurveTo(-13, 34, -14, 10);
  context.quadraticCurveTo(-15, -52, 0, -88);
  context.closePath();
  context.fill();
  context.fillStyle = '#e2574c';
  context.fillRect(-14, -18, 28, 5);
  context.fillStyle = '#123a5e';
  context.beginPath();
  context.ellipse(0, -62, 8.5, 15, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#9fd8ff';
  context.beginPath();
  context.ellipse(0, -62, 5.5, 10, 0, 0, Math.PI * 2);
  context.fill();
  // Navigation lights: red port, green starboard, blinking white tail.
  context.fillStyle = '#ff4d4d';
  context.beginPath();
  context.arc(-116, 40, 4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#4dff88';
  context.beginPath();
  context.arc(116, 40, 4, 0, Math.PI * 2);
  context.fill();
  if (Math.floor(time * 2) % 2 === 0) {
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(0, 40, 4.5, 0, Math.PI * 2);
    context.fill();
  }
  // Engine glow under each wing when the throttle is up.
  if (state.throttle > 55) {
    context.fillStyle = 'rgba(255,190,90,0.85)';
    context.beginPath();
    context.ellipse(-58, 40, 7, 12 + (state.throttle - 55) * 0.2, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(58, 40, 7, 12 + (state.throttle - 55) * 0.2, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/** Draw the cockpit frame for the nose view: glareshield, pillars and nose. */
export function drawCockpitFrame(context, view, state) {
  const width = view.width;
  const height = view.height;
  // Glareshield across the bottom, with the nose peeking over it.
  context.fillStyle = '#141a26';
  context.beginPath();
  context.moveTo(0, height);
  context.lineTo(0, height * 0.82);
  context.quadraticCurveTo(width * 0.5, height * 0.74, width, height * 0.82);
  context.lineTo(width, height);
  context.closePath();
  context.fill();
  context.fillStyle = '#232c40';
  context.beginPath();
  context.moveTo(0, height * 0.82);
  context.quadraticCurveTo(width * 0.5, height * 0.74, width, height * 0.82);
  context.lineTo(width, height * 0.80);
  context.quadraticCurveTo(width * 0.5, height * 0.72, 0, height * 0.80);
  context.closePath();
  context.fill();
  // The nose, low in the centre, banking with the roll.
  context.save();
  context.translate(width / 2, height * 0.86);
  context.rotate((state.roll * Math.PI) / 180 * 0.5);
  context.fillStyle = '#e8eef7';
  context.beginPath();
  context.moveTo(-26, 0);
  context.quadraticCurveTo(0, -26, 26, 0);
  context.quadraticCurveTo(0, 14, -26, 0);
  context.closePath();
  context.fill();
  context.fillStyle = '#e2574c';
  context.fillRect(-26, -4, 52, 4);
  context.restore();
  // Windscreen pillars.
  context.fillStyle = '#101623';
  context.beginPath();
  context.moveTo(width * 0.16, 0);
  context.lineTo(width * 0.22, height * 0.78);
  context.lineTo(width * 0.26, height * 0.78);
  context.lineTo(width * 0.21, 0);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(width * 0.84, 0);
  context.lineTo(width * 0.78, height * 0.78);
  context.lineTo(width * 0.74, height * 0.78);
  context.lineTo(width * 0.79, 0);
  context.closePath();
  context.fill();
  // The heading already shows on the HUD and the panel dials, so the
  // glareshield stays clean: no text is drawn where the panel covers it.
}
