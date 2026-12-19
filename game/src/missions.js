// The 12-delivery sortie ledger. Reputation is the trap: each signed delivery lets
// Ingrid load the next parcel heavier, so the ledger below is also a weight schedule.
import { CARGO_KINDS, WORLD } from './config.js';

const CUSTOMERS = [
  'Ingrid Voss', 'Old Man Strand', 'Dr. Aila Berg', 'the Hamnoy school',
  'Ferry-master Ruud', 'Baker Solveig', 'the Vikra lighthouse', 'Nurse Petter',
  'Wedding at Oddane', 'Tomas Ree', 'the Fjellheim choir', 'Petra Hale (final)',
];

// Pickup rings hang over the fjord; delivery rings hang over the villages. Both are
// threaded in the air — landing is for fuel, repairs and pride.
export function buildSortie() {
  const jobs = [];
  for (let i = 0; i < 12; i++) {
    const village = WORLD.villages[1 + (i % 4)];
    const cargo = CARGO_KINDS[i % CARGO_KINDS.length];
    const kg = Math.round(16 + i * 13.5 + (i % 3) * 6);      // the ballast schedule: 16 kg → ~176 kg
    jobs.push({
      n: i + 1,
      customer: CUSTOMERS[i],
      kind: cargo.kind,
      fragile: cargo.fragile,
      kg,
      payKr: Math.round(kg * cargo.payPerKg * (1 + i * 0.06)),
      pickup: { x: (i % 2 ? -1 : 1) * (380 + i * 55), z: 1300 + i * 780, alt: 210 + (i % 4) * 65 },
      deliver: { x: village.x, z: village.z, alt: 150 + (i % 3) * 45, village: village.name },
      state: i === 0 ? 'pickup' : 'queued',   // queued → pickup → carrying → done / spoiled
    });
  }
  return jobs;
}

export function activeJob(jobs) {
  return jobs.find((j) => j.state === 'pickup' || j.state === 'carrying') || null;
}
export function deliveredCount(jobs) {
  return jobs.filter((j) => j.state === 'done').length;
}

// Petra Hale flies the same ledger on her own clock. She is steady, never brilliant —
// beatable, but only if the weight does not beat you first.
export function rivalProgress(elapsedSec, deliveries) {
  const petra = Math.min(12, Math.floor(elapsedSec / 95));
  return { petra, you: deliveries, gap: deliveries - petra };
}

export function ledgerLine(timeSec, text, kr) {
  const m = Math.floor(timeSec / 60), s = Math.floor(timeSec % 60);
  return { clock: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, text, kr };
}
