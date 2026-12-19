// BALLAST POST — world constants, aircraft numbers and the named cast of Skardvik Fjord.
// The twist in one line: every parcel you deliver raises your reputation, and the post
// office answers reputation with heavier cargo — success literally weighs the plane down.

export const TITLE = 'BALLAST POST';
export const TAGLINE = 'every parcel you deliver makes the next climb heavier';
export const SORTIE_LINE = '12 fjord deliveries · 5 cargo kinds · 3 weather bands · 1 rival courier';

export const WORLD = {
  name: 'Skardvik Fjord',
  currency: 'kr',
  fjordHalfWidth: 520,          // metres of open water either side of the channel centreline
  ridgeHeight: 640,             // highest snow ridge above the water, metres
  runway: { x: 0, z: 0, headingDeg: 0, length: 620, width: 46, name: 'Skardvik Strip 18/36' },
  villages: [
    { name: 'Skardvik', x: 340, z: 260, houses: 26 },
    { name: 'Hamnoy', x: -980, z: 2400, houses: 18 },
    { name: 'Vikra', x: 1150, z: 4300, houses: 15 },
    { name: 'Oddane', x: -1250, z: 6600, houses: 12 },
    { name: 'Fjellheim', x: 900, z: 8900, houses: 10 },
  ],
};

export const CAST = {
  pilot: 'You — relief pilot, Kestrel K-9',
  dispatcher: 'Ingrid Voss, dispatcher',
  mechanic: 'Tomas Ree, mechanic',
  rival: 'Petra Hale, “the Ledger Hawk”',
};

export const PLANE = {
  name: 'Kestrel K-9 mail plane',
  emptyKg: 612,
  maxCargoKg: 240,
  baseStallKmh: 74,             // clean, no cargo
  stallPerKg: 0.16,             // each kg of cargo raises the stall speed
  maxSpeedKmh: 238,
  cruiseKmh: 168,
  fuelLitres: 120,
  burnPerHourBase: 21,          // litres at full throttle, empty
  burnPerKg: 0.055,             // extra burn the ballast twist quietly charges you
  hullMax: 100,
};

export const WEATHER_BANDS = [
  { name: 'Calm dawn', windKmh: 6, gustKmh: 4, untilDelivery: 4 },
  { name: 'Fjord breeze', windKmh: 16, gustKmh: 11, untilDelivery: 8 },
  { name: 'Katabatic gusts', windKmh: 27, gustKmh: 21, untilDelivery: 12 },
];

export const CARGO_KINDS = [
  { kind: 'mail sacks', fragile: false, payPerKg: 9 },
  { kind: 'medicine crate', fragile: true, payPerKg: 22 },
  { kind: 'salted fish', fragile: false, payPerKg: 7 },
  { kind: 'lamp oil', fragile: true, payPerKg: 15 },
  { kind: 'wedding cake', fragile: true, payPerKg: 31 },
];

export const KEYS_HELP = [
  ['W / S or Shift / Ctrl', 'throttle up / down'],
  ['← → or A / D', 'roll into the turn'],
  ['↑ ↓', 'pitch (mouse also steers)'],
  ['Q / E', 'rudder'],
  ['F', 'flaps — slower stall, more drag'],
  ['G', 'landing gear'],
  ['B', 'wheel brake on the strip'],
  ['C', 'chase / cockpit camera'],
  ['P', 'pause'],
  ['R', 'restart the sortie'],
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const deg2rad = (d) => (d * Math.PI) / 180;
export const rad2deg = (r) => (r * 180) / Math.PI;
export function headingDeg(rad) {
  const d = rad2deg(rad) % 360;
  return (d + 360) % 360;
}
export function compassPoint(deg) {
  const pts = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return pts[Math.round(deg / 45) % 8];
}
