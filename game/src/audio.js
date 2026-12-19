// Procedural WebAudio: radial-engine hum tied to throttle, ring chimes, stall horn,
// delivery cash-register and the soft thud of a landing that was almost gentle.
let ctx = null;
let engineOsc = null;
let engineGain = null;
let windGain = null;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    // Wind: filtered noise whose gain follows airspeed.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 900; band.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
  } catch { ctx = null; }
}

export function updateEngine(throttle, speedKmh, stalled) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + throttle * 88, t, 0.08);
  engineGain.gain.setTargetAtTime(0.015 + throttle * 0.075, t, 0.1);
  windGain.gain.setTargetAtTime(Math.min(0.09, speedKmh / 2600), t, 0.15);
  if (stalled && Math.floor(t * 2) % 2 === 0) beep(880, 0.09, 0.05, 'square');
}

function beep(freq, dur, gain, type = 'sine', when = 0) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  const start = ctx.currentTime + when;
  g.gain.setValueAtTime(gain, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(start); osc.stop(start + dur + 0.02);
}

export function ringChime() { beep(1046, 0.22, 0.09); beep(1568, 0.3, 0.07, 'sine', 0.09); }
export function deliveryFanfare() {
  [784, 988, 1175, 1568].forEach((f, i) => beep(f, 0.26, 0.09, 'triangle', i * 0.1));
  beep(2093, 0.4, 0.06, 'sine', 0.42);
}
export function thud(hard) { beep(hard ? 64 : 92, 0.32, hard ? 0.22 : 0.1, 'sine'); }
export function warningBlip() { beep(622, 0.14, 0.07, 'square'); beep(622, 0.14, 0.07, 'square', 0.2); }
