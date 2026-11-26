// Aurora Skyways — keyboard and mouse input.
// One job: turn keys, mouse and clicks into flight controls and menu actions.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_VIEW = 4;
export const ACTION_RESTART = 8;
export const ACTION_MISSION_NEXT = 16;
export const ACTION_MISSION_PREV = 32;

/** Fresh input state: held keys, the mouse position and queued actions. */
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: 0,
    mouseY: 0,
    mouseActive: false,
    mouseDown: false,
    actions: 0,
  };
  let lastMouseMove = 0;

  function codeOf(event) {
    return event.code || event.key || '';
  }

  window.addEventListener('keydown', (event) => {
    const code = codeOf(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(code);
    if (code === 'Space' || code === 'Enter') state.actions |= ACTION_CONFIRM;
    if (code === 'KeyP' || code === 'Escape') state.actions |= ACTION_PAUSE;
    if (code === 'KeyV') state.actions |= ACTION_VIEW;
    if (code === 'KeyR') state.actions |= ACTION_RESTART;
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      state.actions |= ACTION_MISSION_NEXT;
      state.missionPick = Number(code.slice(-1)) - 1;
    }
    if (code === 'Tab') {
      event.preventDefault();
      state.actions |= ACTION_MISSION_NEXT;
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(codeOf(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = (event.clientX - rect.left) / Math.max(1, rect.width);
    state.mouseY = (event.clientY - rect.top) / Math.max(1, rect.height);
    state.mouseActive = true;
    lastMouseMove = performance.now();
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    state.mouseDown = true;
    state.actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouseActive = false;
  });

  /** Read the current flight controls: pitch, roll, throttle delta and boost. */
  function controls() {
    let pitch = 0;
    let roll = 0;
    let throttle = 0;
    if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
    if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyE')) throttle += 1;
    if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyQ')) throttle -= 1;
    // Mouse steering: hold the mouse to bank toward it, push up or down to pitch.
    if (state.mouseActive && performance.now() - lastMouseMove < 4000) {
      const steer = (state.mouseX - 0.5) * 2;
      if (Math.abs(steer) > 0.08) roll = Math.max(-1, Math.min(1, steer * 1.4));
      const dive = (state.mouseY - 0.5) * 2;
      if (Math.abs(dive) > 0.18) pitch = Math.max(-1, Math.min(1, -dive));
    }
    return {
      pitch: Math.max(-1, Math.min(1, pitch)),
      roll: Math.max(-1, Math.min(1, roll)),
      throttle,
      boost: keys.has('Space') || state.mouseDown,
    };
  }

  /** Take and clear the queued menu actions since the last call. */
  function takeActions() {
    const taken = state.actions;
    const pick = state.missionPick;
    state.actions = 0;
    state.missionPick = undefined;
    return { actions: taken, missionPick: pick };
  }

  return { controls, takeActions, state };
}
