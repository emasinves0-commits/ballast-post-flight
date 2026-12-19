// Numbers-dense HUD: objective panel, lit instruments, mission queue, transaction
// ledger, rival race bar, compass strip and minimap — the whole system on one screen.
import { TITLE, TAGLINE, SORTIE_LINE, CAST, PLANE, clamp, headingDeg, compassPoint, KEYS_HELP } from './config.js';
import { stallSpeedKmh, weatherFor, fuelBurnPerHour, bearingTo, distanceTo } from './physics.js';
import { activeJob, deliveredCount, rivalProgress } from './missions.js';
import { channelCentreX } from './world.js';

const INK = '#eef4fa';
const DIM = '#a9bfd2';
const GOLD = '#ffd76a';
const PANEL = 'rgba(9,20,33,0.82)';
const EDGE = 'rgba(140,180,215,0.45)';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, weight = 600, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
function bar(ctx, x, y, w, h, frac, colour, label, value) {
  text(ctx, label, x, y - 4, 11, DIM, 700);
  text(ctx, value, x + w, y - 4, 11, INK, 800, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(3, w * clamp(frac, 0, 1)), h, 4); ctx.fill();
}

export function drawHud(ctx, w, h, state, jobs, ledger, earnedKr) {
  const job = activeJob(jobs);
  const done = deliveredCount(jobs);
  const weather = weatherFor(done);
  const rival = rivalProgress(state.time, done);

  // Top strip: title, weather band, clock, earnings.
  panel(ctx, 14, 12, w - 28, 52);
  text(ctx, TITLE, 28, 38, 24, GOLD, 900);
  text(ctx, TAGLINE, 28 + ctx.measureText(TITLE).width + 34, 38, 14, DIM, 600);
  const clock = `${String(Math.floor(state.time / 60)).padStart(2, '0')}:${String(Math.floor(state.time % 60)).padStart(2, '0')}`;
  text(ctx, `${weather.name} · wind ${Math.round(state.windKmh)} km/h`, w - 28, 32, 14, INK, 700, 'right');
  text(ctx, `sortie ${clock} · earned ${earnedKr.toLocaleString('en-GB')} kr · deliveries ${done}/12`, w - 28, 54, 14, GOLD, 800, 'right');

  // Left instrument stack: altitude, speed, heading big enough to read shrunk.
  panel(ctx, 14, 78, 208, 252);
  text(ctx, 'KESTREL K-9 · LN-BAL', 28, 102, 12, DIM, 800);
  const rows = [
    ['ALTITUDE', `${Math.round(state.alt)} m`, state.alt < 60 && state.airborne ? '#ff9f43' : INK],
    ['AIRSPEED', `${Math.round(state.speedKmh)} km/h`, state.stalled ? '#ff6b5e' : INK],
    ['HEADING', `${String(Math.round(headingDeg(state.heading))).padStart(3, '0')}° ${compassPoint(headingDeg(state.heading))}`, INK],
    ['VERT SPEED', `${state.vspeed >= 0 ? '+' : ''}${state.vspeed.toFixed(1)} m/s`, state.vspeed < -4 ? '#ff9f43' : INK],
    ['STALL SPEED', `${Math.round(stallSpeedKmh(state))} km/h`, state.cargoKg > 120 ? '#ff9f43' : DIM],
    ['G LOAD', `${state.gLoad.toFixed(1)} g`, INK],
    ['THERMAL LIFT', state.liftMs > 0.2 ? `+${state.liftMs.toFixed(1)} m/s` : '—', '#7ee2a8'],
  ];
  rows.forEach(([label, value, colour], i) => {
    const y = 132 + i * 28;
    text(ctx, label, 28, y, 11, DIM, 700);
    text(ctx, value, 208, y, 17, colour, 850, 'right');
  });
  if (state.stalled) {
    ctx.fillStyle = Math.floor(state.time * 3) % 2 ? '#c0392b' : '#7c241a';
    ctx.beginPath(); ctx.roundRect(28, 292, 180, 26, 6); ctx.fill();
    text(ctx, '⚠ STALL — nose down, add power', 118, 310, 12, '#fff', 900, 'center');
  }

  // Right objective panel: current job, queue, rival race, ledger.
  const rx = w - 352;
  panel(ctx, rx, 78, 338, 424);
  text(ctx, 'OBJECTIVE — BALLAST POST LEDGER', rx + 16, 102, 12, GOLD, 900);
  if (job) {
    const target = job.state === 'pickup' ? job.pickup : job.deliver;
    const dist = Math.round(distanceTo(state, target));
    const verb = job.state === 'pickup' ? 'THREAD THE GOLD RING' : `DELIVER to ${job.deliver.village}`;
    text(ctx, `#${job.n} ${verb}`, rx + 16, 128, 15, INK, 850);
    text(ctx, `${job.kg} kg ${job.kind}${job.fragile ? ' · FRAGILE — fly gentle' : ''}`, rx + 16, 150, 13, DIM, 650);
    text(ctx, `for ${job.customer} · ${job.payKr} kr · ${dist} m`, rx + 16, 170, 13, DIM, 650);
    // Bearing arrow to the ring.
    const rel = bearingTo(state, target);
    ctx.save();
    ctx.translate(rx + 300, 140); ctx.rotate(rel);
    ctx.fillStyle = job.state === 'pickup' ? GOLD : '#39e07a';
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(9, 10); ctx.lineTo(0, 4); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, 'ring', rx + 300, 172, 10, DIM, 700, 'center');
  } else {
    text(ctx, 'All 12 delivered. Land at Skardvik Strip for the debrief.', rx + 16, 130, 14, '#7ee2a8', 800);
  }
  text(ctx, 'QUEUE — reputation loads each next parcel heavier:', rx + 16, 198, 11, DIM, 800);
  jobs.slice(Math.min(done, 8), Math.min(done, 8) + 4).forEach((j, i) => {
    const y = 220 + i * 21;
    const mark = j.state === 'done' ? '✓' : j.state === 'spoiled' ? '✗' : j === job ? '▶' : '·';
    const colour = j === job ? GOLD : j.state === 'done' ? '#7ee2a8' : DIM;
    text(ctx, `${mark} #${j.n} ${j.kg} kg ${j.kind} → ${j.deliver.village}`, rx + 16, y, 12.5, colour, 700);
    text(ctx, `${j.payKr} kr`, rx + 322, y, 12.5, colour, 800, 'right');
  });
  // Rival race bar.
  const ry = 312;
  text(ctx, `RIVAL — ${CAST.rival}`, rx + 16, ry, 11, DIM, 800);
  bar(ctx, rx + 16, ry + 18, 306, 10, done / 12, '#39e07a', 'YOU', `${done}/12`);
  bar(ctx, rx + 16, ry + 48, 306, 10, rival.petra / 12, '#ff6b5e', 'PETRA', `${rival.petra}/12`);
  text(ctx, rival.gap >= 0 ? `You lead Petra by ${rival.gap} — keep the weight moving.` : `Petra leads by ${-rival.gap} — thread rings, skip the sightseeing.`, rx + 16, ry + 84, 12, DIM, 650);
  // Transaction ledger, latest at the bottom.
  text(ctx, 'LEDGER', rx + 16, ry + 112, 11, DIM, 800);
  ledger.slice(-3).forEach((line, i) => {
    const y = ry + 132 + i * 19;
    text(ctx, `${line.clock} ${line.text}`, rx + 16, y, 11.5, DIM, 600);
    if (line.kr) text(ctx, `${line.kr > 0 ? '+' : ''}${line.kr} kr`, rx + 322, y, 11.5, line.kr > 0 ? '#7ee2a8' : '#ff9f43', 800, 'right');
  });

  // Bottom-left systems: throttle, fuel, hull, cargo — the four decisions.
  panel(ctx, 14, h - 168, 300, 154);
  bar(ctx, 28, h - 132, 272, 12, state.throttle, GOLD, 'THROTTLE', `${Math.round(state.throttle * 100)}%`);
  bar(ctx, 28, h - 98, 272, 12, state.fuel / PLANE.fuelLitres, state.fuel < 24 ? '#ff6b5e' : '#5bb8e8',
    `FUEL · burn ${fuelBurnPerHour(state).toFixed(0)} L/h`, `${Math.round(state.fuel)} L`);
  bar(ctx, 28, h - 64, 272, 12, state.hull / PLANE.hullMax, state.hull < 40 ? '#ff6b5e' : '#7ee2a8', 'HULL', `${Math.round(state.hull)}%`);
  bar(ctx, 28, h - 30, 272, 12, state.cargoKg / PLANE.maxCargoKg, state.cargoKg > 150 ? '#ff6b5e' : '#e8a24e',
    'CARGO BALLAST', `${Math.round(state.cargoKg)} / ${PLANE.maxCargoKg} kg`);

  // Compass strip across the top centre.
  const cw = 380, cx0 = w / 2 - cw / 2;
  panel(ctx, cx0, 78, cw, 40);
  const hdg = headingDeg(state.heading);
  for (let d = -60; d <= 60; d += 30) {
    const deg = ((Math.round((hdg + d) / 30) * 30) % 360 + 360) % 360;
    const x = w / 2 + (deg - hdg > 180 ? deg - hdg - 360 : deg - hdg < -180 ? deg - hdg + 360 : deg - hdg) * 3;
    if (x < cx0 + 14 || x > cx0 + cw - 14) continue;
    const label = deg % 90 === 0 ? compassPoint(deg) : String(deg / 10).padStart(2, '0');
    text(ctx, label, x, 104, deg % 90 === 0 ? 16 : 12, deg % 90 === 0 ? GOLD : DIM, 850, 'center');
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(w / 2 - 7, 82); ctx.lineTo(w / 2 + 7, 82); ctx.lineTo(w / 2, 92); ctx.closePath(); ctx.fill();
  // Flap / gear / brake telltales under the compass.
  const tell = (x, label, on) => {
    ctx.fillStyle = on ? 'rgba(255,215,106,0.92)' : 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.roundRect(x, 126, 76, 22, 6); ctx.fill();
    text(ctx, label, x + 38, 141, 11, on ? '#231a05' : DIM, 900, 'center');
  };
  tell(w / 2 - 124, `FLAPS ${Math.round(state.flaps * 100)}%`, state.flaps > 0.1);
  tell(w / 2 - 38, state.gearDown ? 'GEAR DOWN' : 'GEAR UP', state.gearDown);
  tell(w / 2 + 48, 'BRAKE', state.brake && !state.airborne);

  drawMinimap(ctx, w, h, state, jobs);
}

function drawMinimap(ctx, w, h, state, jobs) {
  const mw = 196, mh = 196, x0 = w - mw - 14, y0 = h - mh - 14;
  panel(ctx, x0, y0, mw, mh);
  text(ctx, 'SKARDVIK FJORD', x0 + 12, y0 + 20, 11, DIM, 900);
  const mapX = (x) => x0 + mw / 2 + (x - channelCentreX(state.z)) * 0.028;
  const mapY = (z) => y0 + mh - 18 - (z - (state.z - 2400)) * 0.026;
  // Fjord channel ribbon.
  ctx.strokeStyle = 'rgba(91,184,232,0.85)'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = state.z - 2400; z <= state.z + 4200; z += 300) {
    const x = mapX(channelCentreX(z)), y = mapY(z);
    if (z === state.z - 2400) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.lineCap = 'butt';
  // Runway tick and village dots.
  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(mapX(0) - 2, mapY(0) - 9, 4, 18);
  text(ctx, 'STRIP', mapX(0) + 8, mapY(0) + 4, 9, DIM, 800);
  const job = activeJob(jobs);
  if (job) {
    const target = job.state === 'pickup' ? job.pickup : job.deliver;
    ctx.fillStyle = job.state === 'pickup' ? GOLD : '#39e07a';
    ctx.beginPath(); ctx.arc(mapX(target.x), mapY(target.z), 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // Own ship arrow.
  ctx.save();
  ctx.translate(mapX(state.x), mapY(state.z)); ctx.rotate(state.heading);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'N ↑', x0 + mw - 30, y0 + 20, 11, DIM, 900);
}

export function drawTitleScreen(ctx, w, h, state) {
  ctx.fillStyle = 'rgba(6,16,28,0.55)';
  ctx.fillRect(0, 0, w, h);
  const bw = Math.min(760, w - 60), bx = w / 2 - bw / 2, by = h * 0.1;
  panel(ctx, bx, by, bw, h * 0.8);
  text(ctx, TITLE, w / 2, by + 74, 62, GOLD, 950, 'center');
  text(ctx, TAGLINE, w / 2, by + 112, 21, INK, 700, 'center');
  text(ctx, SORTIE_LINE, w / 2, by + 144, 16, DIM, 700, 'center');
  const lines = [
    `Fly the ${PLANE.name} up Skardvik Fjord for Ingrid Voss.`,
    'Thread the GOLD ring to collect a parcel, the GREEN ring to deliver it.',
    'Every signed delivery raises your reputation — and Ingrid answers',
    'reputation with heavier cargo: higher stall, thirstier engine, slower climb.',
    `Race ${CAST.rival}. Ride thermals, mind the fuel, land soft.`,
  ];
  lines.forEach((line, i) => text(ctx, line, w / 2, by + 188 + i * 27, 16.5, INK, 600, 'center'));
  KEYS_HELP.forEach(([key, what], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = bx + 56 + col * (bw / 2 - 30), y = by + 352 + row * 30;
    text(ctx, key, x, y, 14, GOLD, 900);
    text(ctx, what, x + 168, y, 14, DIM, 600);
  });
  const pulse = 0.72 + Math.sin(state.time * 3) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to start the sortie', w / 2, by + h * 0.8 - 30, 20, '#7ee2a8', 900, 'center');
  ctx.globalAlpha = 1;
}

export function drawDebrief(ctx, w, h, state, jobs, ledger, earnedKr, verdict) {
  ctx.fillStyle = 'rgba(6,16,28,0.62)';
  ctx.fillRect(0, 0, w, h);
  const bw = Math.min(720, w - 60), bx = w / 2 - bw / 2, by = h * 0.09;
  panel(ctx, bx, by, bw, h * 0.82);
  text(ctx, verdict.title, w / 2, by + 62, 33, GOLD, 950, 'center');
  text(ctx, verdict.line, w / 2, by + 98, 17, INK, 650, 'center');
  const done = deliveredCount(jobs);
  const rival = rivalProgress(state.time, done);
  const rows = [
    ['Deliveries signed', `${done} / 12`],
    ['Petra Hale, the Ledger Hawk', `${rival.petra} / 12`],
    ['Earnings', `${earnedKr.toLocaleString('en-GB')} kr`],
    ['Hull remaining', `${Math.round(state.hull)}%`],
    ['Fuel remaining', `${Math.round(state.fuel)} L`],
    ['Heaviest parcel carried', `${Math.max(0, ...jobs.filter((j) => j.state === 'done').map((j) => j.kg))} kg`],
    ['Sortie time', `${Math.floor(state.time / 60)} min ${Math.floor(state.time % 60)} s`],
  ];
  rows.forEach(([label, value], i) => {
    const y = by + 146 + i * 34;
    text(ctx, label, bx + 70, y, 17, DIM, 650);
    text(ctx, value, bx + bw - 70, y, 19, INK, 900, 'right');
  });
  text(ctx, 'FINAL LEDGER', bx + 70, by + 146 + rows.length * 34 + 16, 12, GOLD, 900);
  ledger.slice(-5).forEach((line, i) => {
    const y = by + 146 + rows.length * 34 + 44 + i * 24;
    text(ctx, `${line.clock}  ${line.text}`, bx + 70, y, 14, DIM, 600);
    if (line.kr) text(ctx, `${line.kr > 0 ? '+' : ''}${line.kr} kr`, bx + bw - 70, y, 14, line.kr > 0 ? '#7ee2a8' : '#ff9f43', 850, 'right');
  });
  text(ctx, 'Press R to fly the sortie again', w / 2, by + h * 0.82 - 28, 18, '#7ee2a8', 900, 'center');
}

export function drawToast(ctx, w, toast) {
  if (!toast) return;
  ctx.font = '800 19px system-ui, sans-serif';
  const tw = ctx.measureText(toast).width;
  panel(ctx, w / 2 - tw / 2 - 22, 168, tw + 44, 44);
  text(ctx, toast, w / 2, 197, 19, GOLD, 850, 'center');
}
