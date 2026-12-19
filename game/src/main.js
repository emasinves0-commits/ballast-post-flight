// BALLAST POST — main loop. Fly the Kestrel K-9 mail plane up Skardvik Fjord:
// thread the gold ring to collect, the green ring to deliver, and carry the
// reputation you earn — every signed parcel makes the next one heavier.
import { CAST, clamp } from './config.js';
import { newFlightState, stepFlight, distanceTo, weatherFor } from './physics.js';
import { buildSortie, activeJob, deliveredCount, ledgerLine } from './missions.js';
import { makeCamera, projector, drawSky, drawTerrain, drawVillagesAndTrees, drawRunway, drawRing, drawThermals, drawCloudsAndBirds } from './render.js';
import { drawAircraftChase, drawCockpit } from './aircraft.js';
import { drawHud, drawTitleScreen, drawDebrief, drawToast } from './hud.js';
import { createInput } from './input.js';
import { startAudio, updateEngine, ringChime, deliveryFanfare, thud, warningBlip } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state = newFlightState();
let jobs = buildSortie();
let ledger = [ledgerLine(0, `${CAST.dispatcher}: "Twelve parcels, relief pilot. Mind the weight."`, 0)];
let earnedKr = 0;
let mode = 'title';            // title → play → debrief
let cameraMode = 'chase';
let paused = false;
let toast = null;
let toastUntil = 0;
let verdict = null;
let wasAirborne = false;
let warnedFuel = false;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const parked = applyShot(shot, state, jobs, ledger);
  if (parked) {
    mode = parked.mode;
    cameraMode = parked.camera;
    earnedKr = parked.earned;
    verdict = parked.verdict || null;
  }
}

function say(message, seconds = 3.4) {
  toast = message;
  toastUntil = state.time + seconds;
  statusEl.textContent = message;
}

function reset() {
  state = newFlightState();
  jobs = buildSortie();
  ledger = [ledgerLine(0, `${CAST.dispatcher}: "Twelve parcels, relief pilot. Mind the weight."`, 0)];
  earnedKr = 0;
  verdict = null;
  warnedFuel = false;
  mode = 'play';
  say('Throttle up with W — rotate at the stall speed, thread the gold ring.');
}

const input = createInput(canvas, {
  start() {
    startAudio();
    if (mode === 'title') { mode = 'play'; say('Throttle up with W — rotate at the stall speed, thread the gold ring.'); }
  },
  toggleCamera() { cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase'; },
  togglePause() { paused = !paused; },
  restart() { startAudio(); reset(); },
  wheelThrottle(delta) { state.throttle = clamp(state.throttle + delta, 0, 1); },
});

// Ring threading: pass within the hoop's mouth at flying speed to collect or deliver.
function checkRings() {
  const job = activeJob(jobs);
  if (!job || !state.airborne) return;
  if (job.state === 'pickup' && distanceTo(state, job.pickup) < 58) {
    job.state = 'carrying';
    state.cargoKg = job.kg;
    ringChime();
    ledger.push(ledgerLine(state.time, `#${job.n} collected: ${job.kg} kg ${job.kind} aboard`, 0));
    say(`Aboard: ${job.kg} kg of ${job.kind}. Stall speed just climbed — deliver to ${job.deliver.village}.`);
  } else if (job.state === 'carrying' && distanceTo(state, job.deliver) < 58) {
    const rough = Math.abs(state.roll) > 0.62 || state.vspeed < -6;
    if (job.fragile && rough) {
      job.state = 'spoiled';
      state.cargoKg = 0;
      warningBlip();
      ledger.push(ledgerLine(state.time, `#${job.n} ${job.kind} spoiled by rough flying`, -Math.round(job.payKr * 0.3)));
      earnedKr -= Math.round(job.payKr * 0.3);
      say(`The ${job.kind} did not survive that arrival. Ingrid is writing it down.`);
    } else {
      job.state = 'done';
      state.cargoKg = 0;
      earnedKr += job.payKr;
      deliveryFanfare();
      ledger.push(ledgerLine(state.time, `#${job.n} ${job.kg} kg ${job.kind} → ${job.deliver.village} signed`, job.payKr));
      const next = jobs.find((j) => j.state === 'queued');
      if (next) {
        next.state = 'pickup';
        say(`Signed! +${job.payKr} kr. Ingrid loads #${next.n} at ${next.kg} kg — reputation is heavy.`);
      } else {
        say('Twelve signed! Land at Skardvik Strip to close the ledger.');
      }
    }
    const following = jobs.find((j) => j.state === 'queued');
    if (following && !activeJob(jobs)) following.state = 'pickup';
  }
}

function checkEndings() {
  if (mode !== 'play') return;
  if (state.crashed) {
    mode = 'debrief';
    verdict = { title: 'THE FJORD KEEPS THE PARCELS', line: `${CAST.mechanic}: "She can be rebuilt. The ledger, less so."` };
    thud(true);
    return;
  }
  if (deliveredCount(jobs) >= 12 && !state.airborne && Math.abs(state.x) < 320 && Math.abs(state.z) < 520) {
    mode = 'debrief';
    verdict = { title: 'LEDGER CLOSED — YOU BEAT PETRA', line: 'Twelve parcels signed. Ingrid is already loading a thirteenth, heavier one.' };
    return;
  }
  if (state.fuel < 18 && !warnedFuel) {
    warnedFuel = true;
    warningBlip();
    say('Fuel low — the strip sells litres, and Tomas sells sympathy at a markup.');
  }
  // Refuel and patch on the strip, for kroner, while parked.
  if (!state.airborne && state.speedKmh < 2 && Math.abs(state.x) < 160 && Math.abs(state.z) < 420) {
    if (state.fuel < 119) {
      const litres = Math.min(119 - state.fuel, 14);
      state.fuel += litres;
      earnedKr -= Math.round(litres * 2);
    }
    if (state.hull < 99 && earnedKr > 40) {
      state.hull = Math.min(100, state.hull + 6);
      earnedKr -= 9;
    }
  }
  if (wasAirborne && !state.airborne) {
    thud(state.hull < 70);
    if (state.landed) say('Greased it. Tomas nods once — high praise.');
  }
  wasAirborne = state.airborne;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'play' && !paused && !shot) {
    stepFlight(state, input.read(), dt, deliveredCount(jobs));
    checkRings();
    checkEndings();
    updateEngine(state.throttle, state.speedKmh, state.stalled);
  } else if (shot) {
    state.time += dt * 0.12;   // gentle life in parked screenshot states: prop, lights, pulse
    state.propAngle += dt * (4 + state.throttle * 46);
  } else if (mode === 'title') {
    state.time += dt;
    state.propAngle += dt * 6;
    // Title backdrop: the Kestrel parked on the strip, fjord behind her.
    state.x = 0; state.z = -60; state.alt = 10; state.heading = 0.12;
  }
  draw();
  requestAnimationFrame(frame);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}
function draw() {
  const w = window.innerWidth, h = window.innerHeight;
  const storm = weatherFor(deliveredCount(jobs)).name === 'Katabatic gusts' && mode !== 'title';
  const cam = makeCamera(state, cameraMode);
  const project = projector(cam, w, h);
  drawSky(ctx, w, h, cam, storm);
  drawTerrain(ctx, w, h, cam, project);
  drawVillagesAndTrees(ctx, w, h, state, project);
  drawRunway(ctx, project, state);
  drawThermals(ctx, project, state);
  drawCloudsAndBirds(ctx, w, h, state, project, storm);
  const job = activeJob(jobs);
  if (job && mode !== 'title') {
    if (job.state === 'pickup') {
      drawRing(ctx, project, job.pickup, '#ffd76a', `COLLECT #${job.n} · ${job.kg} kg`, state, true);
      drawRing(ctx, project, job.deliver, 'rgba(57,224,122,0.55)', null, state, false);
    } else {
      drawRing(ctx, project, job.deliver, '#39e07a', `DELIVER #${job.n} · ${job.deliver.village}`, state, true);
    }
  }
  if (cameraMode === 'cockpit' && mode !== 'title') drawCockpit(ctx, w, h, state);
  else drawAircraftChase(ctx, w, h, state);
  if (mode === 'title') drawTitleScreen(ctx, w, h, state);
  else {
    drawHud(ctx, w, h, state, jobs, ledger, earnedKr);
    if (toast && state.time < toastUntil) drawToast(ctx, w, toast);
    if (paused) drawToast(ctx, w, 'PAUSED — P to resume');
    if (mode === 'debrief' && verdict) drawDebrief(ctx, w, h, state, jobs, ledger, earnedKr, verdict);
  }
}
window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
