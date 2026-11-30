// All sound is synthesised with WebAudio: no audio files, no network.
// Every effect is a short oscillator or filtered-noise burst.
export function createAudio() {
  let context = null;
  let muted = false;
  let crackleTimer = null;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, seconds, type, gainValue, slideTo) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, gainValue, filterFreq) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopCrackle();
      return muted;
    },
    isMuted() { return muted; },
    chop() { noise(0.09, 0.25, 900); tone(140, 0.08, 'triangle', 0.18, 70); },
    mine() { tone(420, 0.07, 'square', 0.1, 180); noise(0.05, 0.16, 2400); },
    pickup() { tone(660, 0.09, 'sine', 0.16, 990); },
    eat() { tone(300, 0.1, 'sine', 0.16, 420); tone(520, 0.08, 'sine', 0.1, 700); },
    build() { tone(220, 0.12, 'triangle', 0.18, 330); noise(0.08, 0.12, 1200); },
    swing() { noise(0.12, 0.1, 1800); },
    hit() { tone(180, 0.12, 'sawtooth', 0.2, 60); noise(0.1, 0.2, 700); },
    hurt() { tone(110, 0.25, 'sawtooth', 0.22, 55); },
    growl() { tone(75, 0.7, 'sawtooth', 0.14, 48); tone(52, 0.7, 'square', 0.07, 40); },
    wolfDie() { tone(320, 0.4, 'sawtooth', 0.14, 90); },
    dawn() { tone(523, 0.25, 'sine', 0.12); setTimeout(() => tone(659, 0.3, 'sine', 0.12), 140); setTimeout(() => tone(784, 0.4, 'sine', 0.12), 280); },
    dusk() { tone(392, 0.3, 'sine', 0.1, 311); },
    over() { tone(220, 0.5, 'triangle', 0.16, 110); setTimeout(() => tone(165, 0.8, 'triangle', 0.14, 82), 300); },
    /** A soft looping crackle while a campfire burns; call stopCrackle when none burns. */
    startCrackle() {
      if (crackleTimer !== null || muted) return;
      crackleTimer = setInterval(() => {
        if (Math.random() < 0.6) noise(0.05 + Math.random() * 0.06, 0.05 + Math.random() * 0.05, 1400);
      }, 260);
    },
    stopCrackle() {
      if (crackleTimer !== null) { clearInterval(crackleTimer); crackleTimer = null; }
    },
  };
}
