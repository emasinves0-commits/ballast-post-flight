// Chase-view renderer: perspective-projected fjord terrain, runway, target rings,
// villages, boats and thermals — drawn far to near so the world occludes honestly.
import { WORLD, clamp, headingDeg } from './config.js';
import { terrainHeight, terrainColour, channelCentreX, THERMALS, scatterTrees, villageHouses, fjordBoats } from './world.js';

const HOUSES = villageHouses();
const BOATS = fjordBoats();

// Camera sits behind and above the Kestrel, looking along its heading with a touch
// of pitch, so the aircraft, the ring ahead and the terrain share one readable frame.
export function makeCamera(state, mode) {
  const back = mode === 'cockpit' ? 0 : 34;
  const up = mode === 'cockpit' ? 2.2 : 10.5;
  return {
    x: state.x - Math.sin(state.heading) * back,
    z: state.z - Math.cos(state.heading) * back,
    alt: state.alt + up,
    heading: state.heading,
    pitch: state.pitch * 0.55 - 0.055,
    roll: state.roll * 0.32,
  };
}

export function projector(cam, w, h) {
  const f = h * 1.18;
  const cosH = Math.cos(cam.heading), sinH = Math.sin(cam.heading);
  return function project(x, z, alt) {
    const dx = x - cam.x, dz = z - cam.z;
    const rx = dx * cosH - dz * sinH;   // right of the nose
    const rz = dx * sinH + dz * cosH;   // ahead of the nose
    if (rz < 6) return null;
    const dy = alt - cam.alt;
    let sx = w / 2 + (rx / rz) * f;
    let sy = h * 0.52 - (dy / rz) * f + Math.tan(cam.pitch) * f;
    // Camera roll tilts the whole horizon, gently.
    const cx = sx - w / 2, cy = sy - h * 0.52;
    const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
    sx = w / 2 + cx * cr - cy * sr;
    sy = h * 0.52 + cx * sr + cy * cr;
    return { x: sx, y: sy, depth: rz, scale: f / rz };
  };
}

export function drawSky(ctx, w, h, cam, storm) {
  const horizon = h * 0.52 + Math.tan(cam.pitch) * h * 1.18; // pitch up pushes the horizon down-frame
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  if (storm) { sky.addColorStop(0, '#2c3e50'); sky.addColorStop(0.7, '#5d7488'); sky.addColorStop(1, '#93a7b4'); }
  else { sky.addColorStop(0, '#1d4e79'); sky.addColorStop(0.55, '#5b93c4'); sky.addColorStop(0.85, '#b9cfdd'); sky.addColorStop(1, '#d9c9a3'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, Math.max(horizon, 1));
  // Below the horizon line the far fjord haze sits, never bare sky colour.
  ctx.fillStyle = storm ? '#4d6474' : '#7d9db0';
  ctx.fillRect(0, Math.max(horizon, 1), w, h);
  // Low northern sun with a warm halo, off the port bow.
  const sunX = w * 0.78 - Math.sin(cam.heading) * w * 0.2, sunY = horizon - h * 0.3;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.34);
  halo.addColorStop(0, storm ? 'rgba(220,228,235,0.5)' : 'rgba(255,226,160,0.85)');
  halo.addColorStop(1, 'rgba(255,226,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = storm ? '#dfe6ec' : '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.028, 0, Math.PI * 2); ctx.fill();
  // Distant ridge silhouettes in two haze layers.
  for (const [amp, colour, phase] of [[0.16, 'rgba(70,98,128,0.55)', 0.6], [0.1, 'rgba(52,80,108,0.7)', 2.4]]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= w; x += 24) {
      const t = x / w + cam.heading * 0.9 + phase;
      const y = horizon - h * amp * (0.45 + 0.55 * Math.abs(Math.sin(t * 5.1) * Math.cos(t * 2.3)));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, horizon);
    ctx.closePath(); ctx.fill();
  }
  return horizon;
}

export function drawTerrain(ctx, w, h, cam, project) {
  const step = 150, range = 26;
  const cx = Math.round(cam.x / step), cz = Math.round(cam.z / step);
  const cells = [];
  for (let iz = -4; iz < range; iz++) {
    for (let ix = -range; ix < range; ix++) {
      const gx = (cx + ix) * step, gz = (cz + iz) * step;
      const corners = [
        [gx, gz], [gx + step, gz], [gx + step, gz + step], [gx, gz + step],
      ].map(([x, z]) => ({ x, z, alt: Math.max(terrainHeight(x, z), 0) }));
      const pts = corners.map((c) => project(c.x, c.z, c.alt));
      if (pts.some((p) => !p)) continue;
      if (pts.every((p) => p.x < -80 || p.x > w + 80 || p.y > h + 80)) continue;
      const midH = corners.reduce((s, c) => s + c.alt, 0) / 4;
      const slope = Math.max(...corners.map((c) => c.alt)) - Math.min(...corners.map((c) => c.alt));
      cells.push({ pts, depth: pts[0].depth, midH, slope: slope / step, seed: ((gx * 31 + gz * 17) % 97) / 97 });
    }
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const cell of cells) {
    const fog = clamp(1 - cell.depth / 5200, 0.25, 1);
    ctx.globalAlpha = 0.55 + fog * 0.45;
    ctx.fillStyle = terrainColour(cell.midH, cell.slope, Math.abs(cell.seed));
    ctx.beginPath();
    cell.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Sun glitter path on the fjord water.
  ctx.strokeStyle = 'rgba(255,236,190,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const z = cam.z + 240 + i * 150;
    const x = channelCentreX(z) + Math.sin(i * 12.9) * 190;
    const a = project(x - 60, z, 1), b = project(x + 60, z, 1);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
}

function drawBox(ctx, project, x, z, baseAlt, wdt, dep, hgt, rot, wall, roof) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const corner = (lx, lz, alt) => project(x + lx * c - lz * s, z + lx * s + lz * c, alt);
  const b = [corner(-wdt, -dep, baseAlt), corner(wdt, -dep, baseAlt), corner(wdt, dep, baseAlt), corner(-wdt, dep, baseAlt)];
  const t = [corner(-wdt, -dep, baseAlt + hgt), corner(wdt, -dep, baseAlt + hgt), corner(wdt, dep, baseAlt + hgt), corner(-wdt, dep, baseAlt + hgt)];
  if ([...b, ...t].some((p) => !p)) return;
  ctx.fillStyle = wall;
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
    ctx.beginPath();
    ctx.moveTo(b[i].x, b[i].y); ctx.lineTo(b[j].x, b[j].y); ctx.lineTo(t[j].x, t[j].y); ctx.lineTo(t[i].x, t[i].y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = roof;
  ctx.beginPath();
  t.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  // Lit windows: the villages look inhabited, not placed.
  ctx.fillStyle = 'rgba(255,214,130,0.95)';
  const mid = corner(0, dep, baseAlt + hgt * 0.55);
  if (mid) ctx.fillRect(mid.x - 1.5, mid.y - 1.5, 3, 3);
}

export function drawVillagesAndTrees(ctx, w, h, state, project) {
  const items = [];
  for (const house of HOUSES) {
    const d = Math.hypot(house.x - state.x, house.z - state.z);
    if (d < 4200) items.push({ d, draw: () => drawBox(ctx, project, house.x, house.z, Math.max(house.h, 4), 11, 9, 10, house.rot, '#e8e0d0', '#8c3b2e') });
  }
  for (const tree of scatterTrees(state.x, state.z, 340)) {
    const d = Math.hypot(tree.x - state.x, tree.z - state.z);
    if (d < 2600) items.push({ d, draw: () => {
      const base = project(tree.x, tree.z, tree.h), top = project(tree.x, tree.z, tree.h + 17 * tree.s);
      if (!base || !top) return;
      const half = clamp(5.5 * tree.s * base.scale, 1.5, 26);
      ctx.fillStyle = '#234d33';
      ctx.beginPath();
      ctx.moveTo(base.x - half, base.y); ctx.lineTo(base.x + half, base.y); ctx.lineTo(top.x, top.y);
      ctx.closePath(); ctx.fill();
    } });
  }
  for (const boat of BOATS) {
    const d = Math.hypot(boat.x - state.x, boat.z - state.z);
    if (d < 4200) items.push({ d, draw: () => drawBox(ctx, project, boat.x, boat.z, 1, 7, 26, 6, boat.heading, '#c94f38', '#f4ead8') });
  }
  items.sort((a, b) => b.d - a.d).forEach((i) => i.draw());
}

export function drawRunway(ctx, project, state) {
  const r = WORLD.runway;
  const corners = [
    [r.x - r.width / 2, r.z - r.length / 2], [r.x + r.width / 2, r.z - r.length / 2],
    [r.x + r.width / 2, r.z + r.length / 2], [r.x - r.width / 2, r.z + r.length / 2],
  ].map(([x, z]) => project(x, z, 7));
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = '#33383e';
  ctx.beginPath();
  corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f5f2e8'; ctx.lineWidth = 2; ctx.stroke();
  // Centreline dashes, threshold bars and edge lights.
  for (let i = 0; i < 11; i++) {
    const z = r.z - r.length / 2 + 40 + i * 52;
    const a = project(r.x, z, 7.4), b = project(r.x, z + 26, 7.4);
    if (a && b) { ctx.strokeStyle = '#f5f2e8'; ctx.lineWidth = Math.max(1, a.scale * 0.05); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let i = 0; i <= 10; i++) {
    const z = r.z - r.length / 2 + i * (r.length / 10);
    for (const side of [-1, 1]) {
      const p = project(r.x + side * (r.width / 2 + 4), z, 8);
      if (p) { ctx.fillStyle = Math.floor(state.time * 2 + i) % 2 ? '#ffd76a' : '#fff3b0'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 0.035), 0, Math.PI * 2); ctx.fill(); }
    }
  }
  const label = project(r.x, r.z - r.length / 2 - 60, 30);
  if (label && label.depth < 3600) {
    ctx.fillStyle = 'rgba(10,24,38,0.72)';
    ctx.font = `600 ${clamp(label.scale * 0.32, 11, 20)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(r.name, label.x, label.y);
  }
}

// The target ring: a glowing hoop on two posts with a pulsing chevron — the single
// most important object in the frame, readable at contact-sheet size.
export function drawRing(ctx, project, point, colour, label, state, active) {
  const c = project(point.x, point.z, point.alt);
  if (!c) return null;
  const radius = clamp(42 * c.scale, 9, 190);
  const pulse = 1 + Math.sin(state.time * 3.2) * 0.05;
  for (const side of [-1, 1]) {
    const foot = project(point.x + side * 40, point.z, Math.max(terrainHeight(point.x + side * 40, point.z), 0));
    const top = project(point.x + side * 40, point.z, point.alt - 38);
    if (foot && top) { ctx.strokeStyle = 'rgba(240,244,248,0.75)'; ctx.lineWidth = Math.max(1, c.scale * 0.03); ctx.beginPath(); ctx.moveTo(foot.x, foot.y); ctx.lineTo(top.x, top.y); ctx.stroke(); }
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(3, radius * 0.11);
  ctx.shadowColor = colour; ctx.shadowBlur = active ? 22 : 8;
  ctx.beginPath(); ctx.arc(c.x, c.y, radius * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1.4, radius * 0.04);
  ctx.beginPath(); ctx.arc(c.x, c.y, radius * pulse * 0.86, 0, Math.PI * 2); ctx.stroke();
  // Chevron above the hoop, bobbing — "thread me".
  const bob = Math.sin(state.time * 3.2) * radius * 0.12;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(c.x - radius * 0.42, c.y - radius * 1.55 + bob);
  ctx.lineTo(c.x + radius * 0.42, c.y - radius * 1.55 + bob);
  ctx.lineTo(c.x, c.y - radius * 1.12 + bob);
  ctx.closePath(); ctx.fill();
  if (label) {
    ctx.font = `700 ${clamp(radius * 0.34, 12, 26)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,20,32,0.78)';
    const tw = ctx.measureText(label).width;
    ctx.fillRect(c.x - tw / 2 - 8, c.y + radius * 1.14, tw + 16, clamp(radius * 0.5, 20, 36));
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, c.x, c.y + radius * 1.14 + clamp(radius * 0.38, 15, 27));
  }
  return c;
}

export function drawThermals(ctx, project, state) {
  for (const t of THERMALS) {
    const base = project(t.x, t.z, Math.max(terrainHeight(t.x, t.z), 4));
    if (!base || base.depth > 4600) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const alt = 60 + ((state.time * 46 + i * 190) % 560);
      const p = project(t.x + Math.sin(alt * 0.02 + i) * 60, t.z, alt);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, clamp(60 * p.scale, 4, 90), 0.2, Math.PI * 1.25); ctx.stroke(); }
    }
    const tag = project(t.x, t.z, 640);
    if (tag && tag.depth < 2400) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`THERMAL +${t.lift.toFixed(1)} m/s`, tag.x, tag.y);
    }
  }
}

export function drawCloudsAndBirds(ctx, w, h, state, project, storm) {
  ctx.fillStyle = storm ? 'rgba(90,108,124,0.82)' : 'rgba(255,255,255,0.88)';
  for (let i = 0; i < 14; i++) {
    const x = state.x + Math.sin(i * 37.7 + 1.3) * 3400 + (i % 3 - 1) * 900;
    const z = state.z + 1400 + ((i * 977) % 4600);
    const p = project(x, z, 860 + (i % 4) * 150);
    if (!p || p.depth < 900) continue;
    const r = clamp(150 * p.scale, 14, 170);
    for (const [ox, oy, s] of [[0, 0, 1], [-0.8, 0.18, 0.7], [0.85, 0.15, 0.75], [0.1, -0.3, 0.65]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * r, p.y + oy * r * 0.4, r * s, r * s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // A skein of geese crossing the fjord — small, alive, unmistakably flight.
  ctx.strokeStyle = 'rgba(20,34,48,0.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const gx = state.x - 500 + ((state.time * 26 + i * 46) % 1100);
    const gz = state.z + 950 + Math.abs(i - 3) * 55;
    const p = project(gx, gz, state.alt + 55 + Math.abs(i - 3) * 7);
    if (!p) continue;
    const flap = Math.sin(state.time * 7 + i) * 5;
    const s = clamp(26 * p.scale * 0.16, 4, 22);
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - flap); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + s, p.y - flap);
    ctx.stroke();
  }
}

export function headingReadout(state) {
  return Math.round(headingDeg(state.heading));
}
