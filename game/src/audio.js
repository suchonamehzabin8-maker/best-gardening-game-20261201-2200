// WebAudio synth: soft pluck melody plus one-shot gardening sounds.
// Everything is generated — no audio files, no network.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let melodyTimer = 0;
  let noteIndex = 0;
  const MELODY = [392, 440, 523, 587, 523, 440, 392, 330, 349, 392, 440, 392, 330, 294, 330, 392];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, freq) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  function play(event) {
    if (muted) return;
    if (event === 'plant') { tone(300, 0.12, 'sine', 0.25, 180); noise(0.08, 0.12, 700); }
    else if (event === 'water') { noise(0.35, 0.3, 1400); tone(520, 0.2, 'sine', 0.08, 300); }
    else if (event === 'harvest') { tone(660, 0.12, 'triangle', 0.25); setTimeout(() => tone(880, 0.16, 'triangle', 0.25), 70); }
    else if (event === 'hoe') { noise(0.12, 0.3, 500); tone(140, 0.1, 'square', 0.1, 90); }
    else if (event === 'coin') { tone(990, 0.08, 'square', 0.12); setTimeout(() => tone(1320, 0.14, 'square', 0.12), 60); }
    else if (event === 'refill') { noise(0.4, 0.25, 900); tone(240, 0.3, 'sine', 0.12, 360); }
    else if (event === 'error') { tone(160, 0.14, 'square', 0.12, 120); }
    else if (event === 'dawn') { tone(523, 0.2, 'triangle', 0.2); setTimeout(() => tone(784, 0.3, 'triangle', 0.2), 120); }
    else if (event === 'over') { tone(392, 0.3, 'triangle', 0.25); setTimeout(() => tone(523, 0.3, 'triangle', 0.25), 180); setTimeout(() => tone(659, 0.5, 'triangle', 0.25), 360); }
  }

  function tick(dt, playing) {
    if (!playing || muted) return;
    melodyTimer -= dt;
    if (melodyTimer <= 0) {
      melodyTimer = 0.85;
      tone(MELODY[noteIndex % MELODY.length], 0.5, 'triangle', 0.07);
      noteIndex += 1;
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { play, tick, toggleMute, unlock: ensure, isMuted: () => muted };
}
