// Deterministic screenshot states (?shot=cover|cockpit|storm|debrief): each parks the
// sortie at a real moment of play — ring ahead, instruments lit, ledger mid-race — so
// the four hand-in screenshots are honest renders of the game's own code.
import { ledgerLine } from './missions.js';

export function applyShot(name, state, jobs, ledger) {
  const set = (patch) => Object.assign(state, patch);
  const sign = (count) => {
    jobs.forEach((job, i) => {
      job.state = i < count ? 'done' : i === count ? 'carrying' : 'queued';
    });
  };
  if (name === 'cover') {
    // Chase view up the fjord: gold pickup ring dead ahead, runway astern, cargo aboard.
    sign(3);
    set({ x: 330, z: 3050, alt: 315, heading: 0.05, pitch: 0.05, roll: -0.14, speedKmh: 171,
      vspeed: 2.4, throttle: 0.78, cargoKg: jobs[3].kg, fuel: 88, hull: 96, airborne: true,
      gearDown: false, flaps: 0, time: 372, windKmh: 7 });
    jobs[3].state = 'pickup';
    jobs[3].pickup = { x: 300, z: 3820, alt: 340 };
    ledger.push(
      ledgerLine(96, '#1 16 kg mail sacks → Hamnoy', 168),
      ledgerLine(205, '#2 36 kg medicine crate → Vikra', 812),
      ledgerLine(318, '#3 49 kg salted fish → Oddane', 402),
      ledgerLine(360, 'Ingrid loads #4 heavier: reputation!', 0),
    );
    return { mode: 'play', camera: 'chase', earned: 1382 };
  }
  if (name === 'cockpit') {
    // Cockpit on final approach to Skardvik Strip: runway ahead, gauges lit, gear down.
    sign(5);
    set({ x: 26, z: -1500, alt: 205, heading: -0.02, pitch: -0.06, roll: 0.05, speedKmh: 118,
      vspeed: -3.1, throttle: 0.34, cargoKg: jobs[5].kg, fuel: 61, hull: 92, airborne: true,
      gearDown: true, flaps: 1, time: 655, windKmh: 14 });
    jobs[5].state = 'carrying';
    jobs[5].deliver = { x: 0, z: 720, alt: 165, village: 'Skardvik' };
    ledger.push(
      ledgerLine(470, '#4 66 kg lamp oil → Fjellheim', 1089),
      ledgerLine(588, '#5 79 kg wedding cake → Hamnoy', 2690),
      ledgerLine(640, 'Tomas: hull patched, 12 kr of rivets', -12),
    );
    return { mode: 'play', camera: 'cockpit', earned: 5149 };
  }
  if (name === 'storm') {
    // Katabatic band, delivery 9: heavy, gusty, green ring over the village ahead.
    sign(8);
    set({ x: 640, z: 6100, alt: 420, heading: -0.34, pitch: 0.09, roll: 0.38, speedKmh: 186,
      vspeed: 1.2, throttle: 0.92, cargoKg: jobs[8].kg, fuel: 44, hull: 81, airborne: true,
      gearDown: false, flaps: 0.3, time: 1044, windKmh: 38 });
    jobs[8].deliver = { x: -180, z: 7060, alt: 430, village: 'Oddane' };
    ledger.push(
      ledgerLine(812, '#7 106 kg salted fish → Vikra', 884),
      ledgerLine(940, '#8 126 kg lamp oil → Oddane', 2130),
      ledgerLine(1010, 'Katabatic gusts off the ridge!', 0),
    );
    return { mode: 'play', camera: 'chase', earned: 10360 };
  }
  if (name === 'debrief') {
    sign(12);
    jobs[11].state = 'done';
    set({ x: 0, z: 60, alt: 10, heading: 0, pitch: 0, roll: 0, speedKmh: 0, vspeed: 0,
      throttle: 0, cargoKg: 0, fuel: 23, hull: 78, airborne: false, gearDown: true, time: 1286 });
    ledger.push(
      ledgerLine(1090, '#10 146 kg medicine crate → Vikra', 3950),
      ledgerLine(1198, '#11 159 kg salted fish → Oddane', 1420),
      ledgerLine(1271, '#12 176 kg wedding cake → Fjellheim', 6210),
    );
    return { mode: 'debrief', camera: 'chase', earned: 21940,
      verdict: { title: 'LEDGER CLOSED — YOU BEAT PETRA', line: 'Twelve parcels signed. Ingrid is already loading a thirteenth, heavier one.' } };
  }
  return null;
}
