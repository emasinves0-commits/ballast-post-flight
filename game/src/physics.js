// Flight model: throttle, turn discipline and the weight tax. Lift comes from speed,
// stall speed climbs with cargo, fuel burn climbs with cargo, and a hard arrival
// spends hull. Thermals and flaps are how a heavy Kestrel argues back.
import { PLANE, WEATHER_BANDS, clamp, deg2rad } from './config.js';
import { terrainHeight, thermalLiftAt } from './world.js';

export function newFlightState() {
  return {
    x: 0, z: -420, alt: 9,            // on Skardvik Strip, facing north up the fjord
    heading: 0, pitch: 0, roll: 0,
    speedKmh: 0, vspeed: 0,            // vertical speed m/s
    throttle: 0, flaps: 0, gearDown: true, brake: false,
    fuel: PLANE.fuelLitres, hull: PLANE.hullMax, cargoKg: 0,
    airborne: false, stalled: false, crashed: false, landed: false,
    gLoad: 1, windKmh: 0, liftMs: 0, propAngle: 0, time: 0,
  };
}

export function stallSpeedKmh(state) {
  const flapRelief = state.flaps * 9;
  return PLANE.baseStallKmh + state.cargoKg * PLANE.stallPerKg - flapRelief;
}
export function weatherFor(deliveries) {
  return WEATHER_BANDS.find((b) => deliveries < b.untilDelivery) || WEATHER_BANDS[2];
}
export function fuelBurnPerHour(state) {
  return state.throttle * (PLANE.burnPerHourBase + state.cargoKg * PLANE.burnPerKg);
}

export function stepFlight(state, input, dt, deliveries) {
  if (state.crashed) return state;
  state.time += dt;
  const weather = weatherFor(deliveries);
  const gust = Math.sin(state.time * 0.7) * Math.sin(state.time * 1.9 + 2) * weather.gustKmh;
  state.windKmh = weather.windKmh + gust;

  // Throttle and controls answer at every speed, but a heavy plane answers slower.
  const agility = clamp(1 - state.cargoKg / 520, 0.55, 1);
  state.throttle = clamp(state.throttle + input.throttle * dt * 0.55, 0, 1);
  if (state.fuel <= 0) state.throttle = 0;
  state.fuel = Math.max(0, state.fuel - (fuelBurnPerHour(state) / 3600) * dt);
  state.flaps = clamp(state.flaps + input.flaps * dt * 1.4, 0, 1);
  if (input.gearToggle) state.gearDown = !state.gearDown;
  state.brake = input.brake;

  const rollTarget = input.roll * deg2rad(52) * agility;
  state.roll += (rollTarget - state.roll) * Math.min(1, dt * 3.2);
  const pitchTarget = input.pitch * deg2rad(24) * agility;
  state.pitch += (pitchTarget - state.pitch) * Math.min(1, dt * 2.6);

  const speedMs = state.speedKmh / 3.6;
  // Banked turn: heading rate follows roll and speed, the honest way.
  if (state.airborne && speedMs > 8) {
    state.heading += (Math.tan(state.roll) * 9.81 / Math.max(speedMs, 18)) * dt;
    state.heading += input.rudder * dt * 0.22;
    state.gLoad = 1 / Math.max(Math.cos(state.roll), 0.45);
  } else {
    state.heading += input.rudder * dt * 0.35 * clamp(speedMs / 12, 0, 1);
    state.gLoad = 1;
  }

  // Energy: thrust minus drag (flaps, gear, climb and cargo all charge drag).
  const drag = 0.012 + state.flaps * 0.02 + (state.gearDown ? 0.008 : 0)
    + Math.max(0, Math.sin(state.pitch)) * 0.05 + state.cargoKg * 0.000028;
  const thrust = state.throttle * 0.165 * (1 - state.cargoKg / 900);
  const accel = (thrust - drag * (speedMs / 46)) * 9.81
    - (state.airborne ? Math.sin(state.pitch) * 9.81 * 0.34 : 0);
  state.speedKmh = clamp(state.speedKmh + accel * 3.6 * dt, 0, PLANE.maxSpeedKmh + 40);
  if (!state.airborne && state.brake) state.speedKmh = Math.max(0, state.speedKmh - 46 * dt);
  if (!state.airborne && state.throttle < 0.05) state.speedKmh = Math.max(0, state.speedKmh - 9 * dt);

  const stall = stallSpeedKmh(state);
  state.stalled = state.airborne && state.speedKmh < stall;
  state.liftMs = thermalLiftAt(state.x, state.z, state.alt);

  const ground = Math.max(terrainHeight(state.x, state.z), 0) + 3;
  if (!state.airborne) {
    state.alt = ground;
    state.vspeed = 0;
    if (state.speedKmh > stall * 0.96 && state.pitch > deg2rad(3)) {
      state.airborne = true;
      state.landed = false;
    }
  } else {
    const climb = Math.sin(state.pitch) * speedMs * clamp(state.speedKmh / stall, 0.25, 1.15);
    const sink = state.stalled ? 6.5 : 0.9 + state.cargoKg * 0.006 - state.flaps * 0.35;
    state.vspeed = climb - sink + state.liftMs;
    state.alt += state.vspeed * dt;
    if (state.stalled) state.pitch -= dt * deg2rad(9);   // the nose drops, as it should
    if (state.alt <= ground) {
      state.alt = ground;
      touchDown(state, ground);
    }
  }

  const fwd = (state.speedKmh / 3.6) * dt;
  state.x += Math.sin(state.heading) * fwd + (state.windKmh / 3.6) * dt * 0.35;
  state.z += Math.cos(state.heading) * fwd;
  state.propAngle += dt * (4 + state.throttle * 46);
  return state;
}

// Landings and crashes read as what happened: gentle on the strip with gear down is a
// landing; fast, steep, gear-up or into a ridge is hull damage or the end of the sortie.
function touchDown(state, ground) {
  const onWater = ground <= 3.5;
  const sink = -state.vspeed;
  state.airborne = false;
  if (sink > 7.5 || state.speedKmh > 205 || Math.abs(state.roll) > deg2rad(34)) {
    state.crashed = true;
    state.hull = 0;
    return;
  }
  let damage = 0;
  if (!state.gearDown) damage += 26;
  if (sink > 3.2) damage += (sink - 3.2) * 7;
  if (onWater && state.speedKmh > 60) damage += 18;
  if (state.speedKmh > 150) damage += (state.speedKmh - 150) * 0.22;
  state.hull = clamp(state.hull - damage, 0, PLANE.hullMax);
  state.landed = damage < 4 && state.gearDown;
  if (state.hull <= 0) state.crashed = true;
  state.pitch = Math.min(state.pitch, deg2rad(4));
}

export function distanceTo(state, point) {
  return Math.hypot(point.x - state.x, point.z - state.z, (point.alt ?? state.alt) - state.alt);
}
export function bearingTo(state, point) {
  const dx = point.x - state.x, dz = point.z - state.z;
  let rel = Math.atan2(dx, dz) - state.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  return rel;
}
