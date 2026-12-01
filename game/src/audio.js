// Procedural WebAudio effects: short synth blips, no audio files and no network requests.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx) return ctx;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }
  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const now = ac.currentTime;
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    paddle() { tone(220, 0.06, 'square', 0.06, 330); },
    wall() { tone(180, 0.05, 'square', 0.04); },
    brick(combo) { tone(420 + Math.min(combo, 20) * 24, 0.07, 'triangle', 0.09, 700); },
    crack() { tone(140, 0.08, 'sawtooth', 0.07, 90); },
    power() { tone(520, 0.16, 'triangle', 0.1, 980); },
    laser() { tone(900, 0.08, 'sawtooth', 0.05, 300); },
    lose() { tone(320, 0.35, 'sawtooth', 0.09, 70); },
    clear() { tone(523, 0.14, 'triangle', 0.1); setTimeout(() => tone(659, 0.14, 'triangle', 0.1), 90); setTimeout(() => tone(784, 0.22, 'triangle', 0.1), 180); },
    over() { tone(392, 0.2, 'triangle', 0.1, 196); setTimeout(() => tone(262, 0.35, 'triangle', 0.1, 131), 160); },
  };
}
