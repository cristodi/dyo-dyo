(() => {
  "use strict";

  // Traditional melody "Ah! vous dirai-je, maman" (public domain).
  // The instrumental arrangement and recording are synthesized here.
  const melody = [
    0, 0, 7, 7, 9, 9, 7, null, 5, 5, 4, 4, 2, 2, 0, null,
    7, 7, 5, 5, 4, 4, 2, null, 7, 7, 5, 5, 4, 4, 2, null,
    0, 0, 7, 7, 9, 9, 7, null, 5, 5, 4, 4, 2, 2, 0, null,
  ];
  let context, source, buffer;

  function ready() {
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return false;
      context ??= new Audio();
      if (context.state !== "running") context.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  function musicBuffer() {
    const rate = 22050;
    const beat = .34;
    const song = context.createBuffer(1, Math.round(melody.length * beat * rate), rate);
    const samples = song.getChannelData(0);
    function pluck(note, at, duration, volume) {
      const start = Math.round(at * beat * rate);
      const count = Math.min(samples.length - start, Math.round(duration * beat * rate));
      const step = 2 * Math.PI * 261.626 * 2 ** (note / 12) / rate;
      for (let i = 0; i < count; i++) {
        const time = i / rate;
        const envelope = Math.min(1, time / .012, (count - i) / (rate * .055));
        const tone = Math.sin(i * step) + .21 * Math.sin(i * step * 2);
        samples[start + i] += volume * envelope * Math.exp(-time * 4.5) * tone;
      }
    }
    const bass = [0, 5, 0, 5, 0, 7, 0, 7, 0, 5, 0, 0];
    melody.forEach((note, i) => {
      if (note !== null) pluck(note + 12, i, melody[i + 1] === null ? 1.8 : .92, .21);
      if (i % 4 === 0) pluck(bass[i / 4] - 24, i, 3.5, .18);
    });
    return song;
  }

  function music(enabled) {
    if (!enabled && source) {
      source.stop();
      source = null;
    }
    if (!enabled || source || !ready()) return;
    try {
      buffer ??= musicBuffer();
      const next = context.createBufferSource();
      const gain = context.createGain();
      next.buffer = buffer;
      next.loop = true;
      gain.gain.value = .23;
      next.connect(gain);
      gain.connect(context.destination);
      next.onended = () => { next.disconnect(); gain.disconnect(); };
      next.start();
      source = next;
    } catch {
      // Gameplay remains available when the device blocks Web Audio.
    }
  }

  function effect(kind) {
    if (!ready()) return;
    const notes = kind === "match" ? [659, 880] : kind === "finish" ? [523, 659, 784] : [476];
    notes.forEach((pitch, i) => {
      const now = context.currentTime + i * .075;
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = pitch;
      volume.gain.setValueAtTime(.09, now);
      volume.gain.exponentialRampToValueAtTime(.001, now + .11);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
      oscillator.start(now);
      oscillator.stop(now + .12);
    });
  }

  globalThis.DyoAudio = { music, effect };
})();
