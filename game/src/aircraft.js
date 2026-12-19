// The Kestrel K-9 herself: chase-view airframe with spinning prop, cargo pods that
// visibly sag as the ballast grows, and a cockpit with lit instruments for camera C.
import { clamp, headingDeg, compassPoint } from './config.js';
import { stallSpeedKmh } from './physics.js';

// Chase view: fuselage, high wing with dihedral, tail feathers, canopy glass,
// wheel spats, nav lights and the parcel pods slung under the wing roots.
export function drawAircraftChase(ctx, w, h, state) {
  const cx = w / 2, cy = h * 0.7 + Math.sin(state.time * 2.1) * 2;
  const s = Math.min(w, h) / 780;
  const sag = clamp(state.cargoKg / 240, 0, 1) * 7 * s;   // heavy cargo visibly bends the wing
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.82);
  // Exhaust puffs trailing from the cowl.
  for (let i = 0; i < 6; i++) {
    const t = (state.time * 2.4 + i / 6) % 1;
    ctx.fillStyle = `rgba(235,240,244,${0.34 * (1 - t) * (0.3 + state.throttle)})`;
    ctx.beginPath();
    ctx.ellipse(16 * s + t * 30 * s, 30 * s + t * 90 * s, (7 + t * 20) * s, (5 + t * 13) * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Main wing: long, tapered, red tips, slight dihedral that sags under ballast.
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 14 * s, -34 * s);
    ctx.lineTo(side * 252 * s, -58 * s + sag);
    ctx.lineTo(side * 258 * s, -34 * s + sag);
    ctx.lineTo(side * 16 * s, -8 * s);
    ctx.closePath();
  };
  ctx.fillStyle = '#f3ead8';
  wing(-1); ctx.fill(); wing(1); ctx.fill();
  ctx.fillStyle = '#c0392b';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 214 * s, -54 * s + sag);
    ctx.lineTo(side * 252 * s, -58 * s + sag);
    ctx.lineTo(side * 258 * s, -34 * s + sag);
    ctx.lineTo(side * 218 * s, -30 * s + sag);
    ctx.closePath(); ctx.fill();
  }
  // Aileron hinge lines and struts.
  ctx.strokeStyle = 'rgba(90,70,50,0.55)'; ctx.lineWidth = 1.6 * s;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 40 * s, -16 * s); ctx.lineTo(side * 240 * s, -38 * s + sag); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 18 * s, 26 * s); ctx.lineTo(side * 128 * s, -34 * s + sag * 0.5); ctx.stroke();
  }
  // Cargo pods under the wing roots — they fill and droop as kilograms accumulate.
  for (const side of [-1, 1]) {
    const px = side * 74 * s, py = -2 * s + sag * 0.6;
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.ellipse(px, py, 34 * s, (13 + clamp(state.cargoKg / 14, 0, 12)) * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d3c20'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(px - 30 * s, py); ctx.lineTo(px + 30 * s, py); ctx.stroke();
    if (state.cargoKg > 0) {
      ctx.fillStyle = '#fff7e6';
      ctx.font = `700 ${13 * s}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(state.cargoKg / 2)} kg`, px, py + 4 * s);
    }
  }
  // Fuselage tapering to the tail, cream over postal red.
  const body = ctx.createLinearGradient(0, -60 * s, 0, 120 * s);
  body.addColorStop(0, '#f7efdd'); body.addColorStop(0.55, '#e8dcc2'); body.addColorStop(1, '#c0392b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-24 * s, -52 * s);
  ctx.quadraticCurveTo(-30 * s, 30 * s, -13 * s, 108 * s);
  ctx.lineTo(13 * s, 108 * s);
  ctx.quadraticCurveTo(30 * s, 30 * s, 24 * s, -52 * s);
  ctx.quadraticCurveTo(0, -66 * s, -24 * s, -52 * s);
  ctx.closePath(); ctx.fill();
  // Canopy glass with sky reflection and the pilot's helmet inside.
  const glass = ctx.createLinearGradient(0, -58 * s, 0, 6 * s);
  glass.addColorStop(0, '#bfe0f2'); glass.addColorStop(1, '#3d6e96');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -26 * s, 19 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(0, -18 * s, 9.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(-12 * s, -46 * s); ctx.quadraticCurveTo(-4 * s, -30 * s, -10 * s, -12 * s); ctx.stroke();
  // Tailplane and fin with the postal kestrel mark.
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath();
  ctx.moveTo(-86 * s, 96 * s); ctx.lineTo(86 * s, 96 * s); ctx.lineTo(74 * s, 116 * s); ctx.lineTo(-74 * s, 116 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-4 * s, 62 * s); ctx.lineTo(4 * s, 62 * s); ctx.lineTo(9 * s, 122 * s); ctx.lineTo(-9 * s, 122 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.font = `800 ${17 * s}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('K-9', 0, 104 * s);
  // Registration along the rear fuselage.
  ctx.fillStyle = '#5d4632';
  ctx.font = `700 ${12 * s}px system-ui, sans-serif`;
  ctx.fillText('LN-BAL · SKARDVIK POST', 0, 52 * s);
  // Landing gear with spats, or tucked away.
  if (state.gearDown) {
    ctx.strokeStyle = '#3a3f45'; ctx.lineWidth = 5 * s;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 16 * s, 22 * s); ctx.lineTo(side * 34 * s, 66 * s); ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.ellipse(side * 36 * s, 74 * s, 10 * s, 17 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22262b';
      ctx.beginPath(); ctx.ellipse(side * 36 * s, 84 * s, 8 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Propeller blur disc ahead of the cowl — seen edge-on from behind, a shimmering arc.
  ctx.strokeStyle = `rgba(240,246,250,${0.28 + state.throttle * 0.4})`;
  ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.ellipse(0, -58 * s, 96 * s, 15 * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,50,40,0.8)'; ctx.lineWidth = 4 * s;
  const pa = state.propAngle;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * 92 * s, -58 * s + Math.sin(pa) * 13 * s);
  ctx.lineTo(-Math.cos(pa) * 92 * s, -58 * s - Math.sin(pa) * 13 * s);
  ctx.stroke();
  // Nav lights: port red, starboard green, tail strobe.
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(-256 * s, -44 * s + sag, 5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#39e07a'; ctx.beginPath(); ctx.arc(256 * s, -44 * s + sag, 5 * s, 0, Math.PI * 2); ctx.fill();
  if (blink) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 124 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Cockpit: windshield frame, nose and prop ahead, and a panel of lit round gauges —
// altimeter, airspeed, heading, vertical speed, fuel and the all-important cargo scale.
export function drawCockpit(ctx, w, h, state) {
  const horizonY = h * 0.52;
  // Nose and spinning prop in the lower centre of the windscreen.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(w * 0.44, h * 0.78); ctx.quadraticCurveTo(w / 2, h * 0.6, w * 0.56, h * 0.78);
  ctx.lineTo(w * 0.58, h); ctx.lineTo(w * 0.42, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(240,246,250,${0.16 + state.throttle * 0.26})`;
  ctx.lineWidth = Math.max(3, h * 0.008);
  ctx.beginPath(); ctx.arc(w / 2, h * 0.66, h * 0.145, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(50,42,34,0.85)';
  const pa = state.propAngle;
  ctx.beginPath();
  ctx.moveTo(w / 2 + Math.cos(pa) * h * 0.14, h * 0.66 + Math.sin(pa) * h * 0.14);
  ctx.lineTo(w / 2 - Math.cos(pa) * h * 0.14, h * 0.66 - Math.sin(pa) * h * 0.14);
  ctx.stroke();
  // Windshield pillars and glareshield.
  ctx.fillStyle = '#1c242e';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.09, 0); ctx.lineTo(w * 0.2, h * 0.72); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.91, 0); ctx.lineTo(w * 0.8, h * 0.72); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);
  const panelY = h * 0.72;
  ctx.fillStyle = '#141b24';
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h); ctx.lineTo(w * 0.2, panelY); ctx.quadraticCurveTo(w / 2, panelY - h * 0.05, w * 0.8, panelY);
  ctx.lineTo(w * 0.86, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,130,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // Six lit gauges.
  const gauges = [
    ['ALT m', state.alt, 0, 1200, Math.round(state.alt)],
    ['SPD km/h', state.speedKmh, 0, 260, Math.round(state.speedKmh)],
    ['HDG °', headingDeg(state.heading), 0, 360, `${Math.round(headingDeg(state.heading))} ${compassPoint(headingDeg(state.heading))}`],
    ['V/S m/s', state.vspeed + 8, 0, 16, state.vspeed.toFixed(1)],
    ['FUEL L', state.fuel, 0, 120, Math.round(state.fuel)],
    ['CARGO kg', state.cargoKg, 0, 240, Math.round(state.cargoKg)],
  ];
  gauges.forEach(([label, value, lo, hi, text], i) => {
    const gx = w * (0.305 + i * 0.084), gy = h * 0.855, gr = h * 0.054;
    ctx.fillStyle = '#0a0f16';
    ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8c87a'; ctx.lineWidth = 2.4; ctx.stroke();
    for (let t = 0; t <= 10; t++) {
      const a = Math.PI * 0.75 + (t / 10) * Math.PI * 1.5;
      ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * gr * 0.78, gy + Math.sin(a) * gr * 0.78);
      ctx.lineTo(gx + Math.cos(a) * gr * 0.92, gy + Math.sin(a) * gr * 0.92);
      ctx.stroke();
    }
    const frac = clamp((value - lo) / (hi - lo), 0, 1);
    const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = label === 'CARGO kg' && state.cargoKg > 150 ? '#ff6b5e' : '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * gr * 0.8, gy + Math.sin(na) * gr * 0.8); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `700 ${Math.max(11, h * 0.017)}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(label, gx, gy + gr * 0.52);
    ctx.font = `800 ${Math.max(13, h * 0.021)}px system-ui, sans-serif`;
    ctx.fillText(String(text), gx, gy - gr * 0.28);
  });
  // Stall lamp and gear lamps, lit like they mean it.
  const lamp = (x, label, on, colour) => {
    ctx.fillStyle = on ? colour : '#2a333f';
    ctx.beginPath(); ctx.arc(x, h * 0.755, h * 0.016, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfe0ee'; ctx.font = `700 ${Math.max(10, h * 0.014)}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(label, x, h * 0.79);
  };
  lamp(w * 0.3, 'STALL', state.stalled, '#ff4d4d');
  lamp(w * 0.38, 'GEAR', state.gearDown, '#39e07a');
  lamp(w * 0.46, 'FLAPS', state.flaps > 0.1, '#ffd76a');
  lamp(w * 0.54, 'FUEL LOW', state.fuel < 24, '#ff9f43');
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `700 ${Math.max(12, h * 0.018)}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText(`stall ${Math.round(stallSpeedKmh(state))} km/h at ${Math.round(state.cargoKg)} kg`, w * 0.68, h * 0.775);
  // Yoke.
  ctx.strokeStyle = '#0a0f16'; ctx.lineWidth = h * 0.018;
  ctx.beginPath(); ctx.moveTo(w / 2, h); ctx.lineTo(w / 2, h * 0.93); ctx.stroke();
  ctx.save();
  ctx.translate(w / 2, h * 0.93); ctx.rotate(state.roll * 0.7);
  ctx.strokeStyle = '#232d38'; ctx.lineWidth = h * 0.016;
  ctx.beginPath(); ctx.arc(0, 0, w * 0.055, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.restore();
  void horizonY;
}
