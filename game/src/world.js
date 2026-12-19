// Skardvik Fjord terrain: an analytic heightfield — a carved water channel between two
// snow ridges, so every screenshot reads as recognisable fjord country, never a flat plane.
import { WORLD, clamp } from './config.js';

// Deterministic value noise so the fjord is the same fjord on every load and screenshot.
function hash2(ix, iz) {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function smoothNoise(x, z, scale) {
  const gx = x / scale, gz = z / scale;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const fx = gx - ix, fz = gz - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

// The channel centreline meanders; the runway sits on a flattened shelf beside it.
export function channelCentreX(z) {
  return Math.sin(z * 0.00042) * 620 + Math.sin(z * 0.0011 + 1.7) * 210;
}

export function terrainHeight(x, z) {
  const dx = Math.abs(x - channelCentreX(z));
  const shore = clamp((dx - WORLD.fjordHalfWidth) / 1500, 0, 1);
  const ridge = Math.pow(shore, 1.55) * WORLD.ridgeHeight;
  const detail = (smoothNoise(x, z, 900) - 0.5) * 260 * shore
    + (smoothNoise(x, z, 260) - 0.5) * 90 * shore
    + (smoothNoise(x, z, 70) - 0.5) * 16 * shore;
  let h = -14 + ridge + detail + shore * 26;
  // Flatten the airfield shelf around Skardvik Strip so landings have somewhere honest to happen.
  const r = WORLD.runway;
  const shelf = clamp(1 - Math.hypot(x - r.x, z - r.z) / 900, 0, 1);
  h = h * (1 - shelf * shelf) + 6 * shelf * shelf;
  // Village benches: gentle flats where the houses stand.
  for (const v of WORLD.villages) {
    const t = clamp(1 - Math.hypot(x - v.x, z - v.z) / 420, 0, 1);
    if (t > 0) h = h * (1 - t * t * 0.85) + 14 * t * t * 0.85;
  }
  return h;
}

export function isWater(x, z) {
  return terrainHeight(x, z) < 1.5;
}

// Colour ramp by altitude and slope: deep fjord water, shore shingle, pine green,
// rock, then snow — one style from waterline to ridge crest.
export function terrainColour(h, slope, seed) {
  if (h < 1.5) return shade([18, 74, 96], 0.85 + seed * 0.3);          // fjord water
  if (h < 4) return shade([128, 118, 92], 0.9 + seed * 0.2);          // shingle shore
  if (h < 70) return shade([74, 116, 62], 0.85 + seed * 0.3);         // meadow
  if (h < 240) return shade(slope > 0.55 ? [96, 92, 86] : [44, 86, 52], 0.82 + seed * 0.36); // pine / rock
  if (h < 420) return shade([110, 104, 100], 0.85 + seed * 0.3);      // bare rock
  return shade([238, 243, 248], 0.92 + seed * 0.1);                   // snow
}
function shade(rgb, f) {
  return `rgb(${Math.round(clamp(rgb[0] * f, 0, 255))},${Math.round(clamp(rgb[1] * f, 0, 255))},${Math.round(clamp(rgb[2] * f, 0, 255))})`;
}

// Thermals: sun-warmed lift columns over the south-facing slopes. Riding one is how a
// heavily loaded Kestrel buys back the altitude its cargo keeps taxing away.
export const THERMALS = [
  { x: -1150, z: 1500, radius: 260, lift: 3.4 },
  { x: 1300, z: 3200, radius: 300, lift: 4.1 },
  { x: -1400, z: 5400, radius: 280, lift: 4.6 },
  { x: 1250, z: 7600, radius: 320, lift: 5.2 },
  { x: -900, z: 9800, radius: 300, lift: 5.6 },
];
export function thermalLiftAt(x, z, alt) {
  let lift = 0;
  for (const t of THERMALS) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d < t.radius && alt < 900) lift = Math.max(lift, t.lift * (1 - d / t.radius));
  }
  return lift;
}

// Seeded scatter: pines on the green band, houses in the villages, boats on the water.
export function scatterTrees(cx, cz, count) {
  const trees = [];
  for (let i = 0; i < count; i++) {
    const x = cx + (hash2(i * 7 + 11, 3) - 0.5) * 5200;
    const z = cz + (hash2(5, i * 13 + 7) - 0.5) * 5200;
    const h = terrainHeight(x, z);
    if (h > 12 && h < 230) trees.push({ x, z, h, s: 0.7 + hash2(i, 99) * 0.9 });
  }
  return trees;
}
export function villageHouses() {
  const houses = [];
  for (const v of WORLD.villages) {
    for (let i = 0; i < v.houses; i++) {
      const a = hash2(i * 3 + v.x, v.z) * Math.PI * 2;
      const d = 40 + hash2(v.x, i * 5 + v.z) * 240;
      const x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
      houses.push({ x, z, h: terrainHeight(x, z), rot: hash2(i, v.x) * Math.PI, village: v.name });
    }
  }
  return houses;
}
export function fjordBoats() {
  const boats = [];
  for (let i = 0; i < 9; i++) {
    const z = 700 + i * 1150;
    boats.push({ x: channelCentreX(z) + (hash2(i, 41) - 0.5) * 500, z, heading: hash2(i, 43) * 0.6 - 0.3 });
  }
  return boats;
}
