// Aurora Skyways — synthesized sound, no audio files.
// One job: an engine hum, a ring chime, a landing fanfare and a crash thud,
// all made with the Web Audio API so the game stays offline and file-free.

/** Create the sound engine; it stays silent until the player first interacts. */
export function createAudio() {
  let context = null;
  let engineOscillator = null;
  let engineGain = null;
  let muted = false;

  /** Start the audio context and the looping engine drone. */
  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
      engineOscillator = context.createOscillator();
      engineOscillator.type = 'sawtooth';
      engineOscillator.frequency.value = 52;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engineOscillator.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(context.destination);
      engineOscillator.start();
    } catch {
      context = null;
    }
  }

  /** Follow the throttle with the engine's pitch and volume. */
  function setEngine(throttle, speed, flying) {
    if (!context || !engineOscillator || !engineGain) return;
    const target = muted || !flying ? 0 : 0.02 + (throttle / 100) * 0.035;
    engineGain.gain.setTargetAtTime(target, context.currentTime, 0.2);
    engineOscillator.frequency.setTargetAtTime(46 + throttle * 0.7 + speed * 0.12, context.currentTime, 0.2);
  }

  /** Play one short tone with an envelope. */
  function tone(frequency, duration, type, volume, delay) {
    if (!context || muted) return;
    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      const start = context.currentTime + (delay || 0);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
    } catch {
      // Sound is garnish: a failed tone never stops the game.
    }
  }

  return {
    ensure,
    setEngine,
    ring() {
      tone(880, 0.5, 'sine', 0.22, 0);
      tone(1318, 0.6, 'sine', 0.16, 0.08);
    },
    land() {
      tone(523, 0.35, 'triangle', 0.2, 0);
      tone(659, 0.35, 'triangle', 0.2, 0.14);
      tone(784, 0.7, 'triangle', 0.22, 0.28);
    },
    crash() {
      tone(90, 0.7, 'sawtooth', 0.3, 0);
      tone(55, 0.9, 'square', 0.2, 0.05);
    },
    click() {
      tone(660, 0.08, 'square', 0.08, 0);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain && context) engineGain.gain.setTargetAtTime(0, context.currentTime, 0.05);
      return muted;
    },
  };
}
