/*
  ============================================================================
  KANGRA VALLEY — Zero-Asset Procedural Web Audio Soundscape
  File: src/audio.js
  ============================================================================
  What this file does:
  Synthesizes soothing mountain nature & cultural sounds purely in Web Audio:
  - Location-aware mountain wind (gentle in sheltered valley, swells clearly
    on open bridges, uphill trek & Bodh Math summit!)
  - Babbling glacial stream water sound that swells as you near the river
  - Randomized distant Himalayan bird chirps & occasional Bansuri flute notes
  - 4-harmonic brass Mandir bell (Ghanti) with warm resonant decay
  - Bodh Math Tibetan Singing Bowl & Prayer Wheel harmonic chimes
  - Gentle water splash steps & sheep "baa"

  Where you can customize things:
  - Base wind/stream volume: adjust WIND_BASE_VOL / STREAM_MAX_VOL.
  - Bansuri scale: edit BANSURI_NOTES.
  ==========================================================================
*/

const WIND_BASE_VOL = 0.045;
const WIND_PEAK_VOL = 0.22;
const STREAM_MAX_VOL = 0.11;
const TASK_CHIME_NOTES = [523.25, 659.25, 783.99];
const BANSURI_NOTES = [392.0, 440.0, 493.88, 587.33, 659.25];

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let windGain = null;
  let windFilter = null;
  let streamGain = null;

  let isMuted = false;
  let isStarted = false;
  let birdTimer = 1.6;
  let bansuriTimer = 7.0;

  function start() {
    if (isStarted) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : 1;
    masterGain.connect(ctx.destination);

    setupMountainWind();
    setupStreamBabble();
    isStarted = true;
  }

  function setupMountainWind() {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);

    windGain = ctx.createGain();
    windGain.gain.value = WIND_BASE_VOL;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);

    noise.start();
    lfo.start();
  }

  function setupStreamBabble() {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    filter.Q.value = 0.9;

    streamGain = ctx.createGain();
    streamGain.gain.value = 0.0;

    noise.connect(filter);
    filter.connect(streamGain);
    streamGain.connect(masterGain);
    noise.start();
  }

  /**
   * Dynamically shapes wind & stream volume based on where the player stands:
   * - High ridges / open bridges -> crisp mountain wind swells up
   * - Near the river -> sparkling babbling water sound fades in
   */
  function setEnvironment(elevationY, streamDist) {
    if (!ctx || !isStarted || isMuted) return;

    // Higher elevation (trek & Bodh Math) or open bridge -> stronger wind
    const heightRatio = Math.min(1, Math.max(0, (elevationY - 1.2) / 12.5));
    const bridgeOpenness = streamDist < 7 ? 0.35 : 0;
    const windMix = Math.min(1, Math.max(heightRatio, bridgeOpenness));

    const targetWindVol = WIND_BASE_VOL + windMix * (WIND_PEAK_VOL - WIND_BASE_VOL);
    const targetWindFreq = 320 + windMix * 420;
    windGain.gain.setTargetAtTime(targetWindVol, ctx.currentTime, 0.25);
    windFilter.frequency.setTargetAtTime(targetWindFreq, ctx.currentTime, 0.25);

    // Babbling river volume fades smoothly with distance from stream center
    const riverMix = Math.max(0, 1 - streamDist / 16);
    streamGain.gain.setTargetAtTime(riverMix * riverMix * STREAM_MAX_VOL, ctx.currentTime, 0.2);
  }

  function playBirdChirp() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    const baseFreq = 1900 + Math.random() * 1100;
    const chirps = Math.random() < 0.55 ? 2 : 1;

    for (let i = 0; i < chirps; i++) {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, t + 0.055);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t + 0.11);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  function playBansuriPhrase() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.58;
      const freq = BANSURI_NOTES[Math.floor(Math.random() * BANSURI_NOTES.length)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.98, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.14);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.022, t + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.65);
    }
  }

  function playTempleBell() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 1046.5, 1567.98, 2093.0];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.18 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4 - i * 0.45);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 3.5);
    });
  }

  function playSingingBowl() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    const freqs = [220, 442, 660];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 / (i + 1), now + 0.38);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 5.3);
    });
  }

  function playPrayerChime() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.045, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  function playRefreshment() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  function playWaterStep() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950 + Math.random() * 350;
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
  }

  function playSheepBaa() {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(215 + Math.random() * 30, now);
    osc.frequency.linearRampToValueAtTime(195, now + 0.36);

    filter.type = 'bandpass';
    filter.frequency.value = 650;
    filter.Q.value = 3.5;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  function playTaskChime(allComplete = false) {
    if (!ctx || isMuted) return;
    const now = ctx.currentTime;
    const notes = allComplete ? [...TASK_CHIME_NOTES, 1046.5] : TASK_CHIME_NOTES;

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 1, ctx.currentTime, 0.05);
    }
    return !isMuted;
  }

  function isSoundOn() {
    return !isMuted;
  }

  function update(dt) {
    if (!isStarted || isMuted) return;
    birdTimer -= dt;
    if (birdTimer <= 0) {
      playBirdChirp();
      birdTimer = 2.4 + Math.random() * 3.8;
    }

    bansuriTimer -= dt;
    if (bansuriTimer <= 0) {
      playBansuriPhrase();
      bansuriTimer = 11 + Math.random() * 8;
    }
  }

  return {
    start,
    toggleMute,
    isSoundOn,
    setEnvironment,
    playTaskChime,
    playSheepBaa,
    playTempleBell,
    playSingingBowl,
    playPrayerChime,
    playRefreshment,
    playWaterStep,
    update
  };
}
