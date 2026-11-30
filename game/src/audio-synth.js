// Procedural WebAudio sound synthesizer (zero external audio files):
// impact sounds scaled by collision impulse and material, shatters, explosions, UI, and victory.

export function createAudioSynth() {
  let ctx = null;
  let lastImpactAt = 0;
  let muted = false;

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function playImpact(intensity, materialId) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    if (now - lastImpactAt < 0.04) return;
    lastImpactAt = now;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const baseFreq = materialId === 'steel' ? 320 : materialId === 'glass' ? 680 : materialId === 'rubber' ? 140 : 190;
    osc.type = materialId === 'steel' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(55, baseFreq * 0.42), now + 0.09);

    const vol = Math.min(0.24, Math.max(0.03, intensity * 0.22));
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playBreak(materialId) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = materialId === 'glass' ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(materialId === 'glass' ? 1480 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(materialId === 'glass' ? 420 : 85, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function playExplosion() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;

    // Low boom oscillator
    const osc = audio.createOscillator();
    const g1 = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);
    g1.gain.setValueAtTime(0.32, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g1);
    g1.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    // Filtered noise burst
    const len = Math.floor(audio.sampleRate * 0.35);
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = audio.createBufferSource();
    noise.buffer = buf;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    const g2 = audio.createGain();
    g2.gain.setValueAtTime(0.26, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    noise.connect(filter);
    filter.connect(g2);
    g2.connect(audio.destination);
    noise.start(now);
  }

  function playUiClick() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.04);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  function playSuccess() {
    const audio = ensureContext();
    if (!audio) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = audio.currentTime;
    for (let i = 0; i < notes.length; i += 1) {
      const t = now + i * 0.08;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    }
  }

  function flushWorldSounds(world) {
    while (world.soundEvents.length > 0) {
      const ev = world.soundEvents.shift();
      if (ev.kind === 'explosion') playExplosion();
      else if (ev.kind === 'break' || ev.kind === 'snap') playBreak(ev.materialId);
      else if (ev.kind === 'impact') playImpact(ev.intensity, ev.materialId);
      else if (ev.kind === 'success') playSuccess();
    }
  }

  return {
    unlock: ensureContext,
    playUiClick,
    playSuccess,
    flushWorldSounds,
  };
}
