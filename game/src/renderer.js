// Baste & Bolt — renderer.js
// All art is procedural Canvas 2D (no external assets). Autumn palette,
// 2.5-3 px dark outlines (#1E1614), contact shadows under every entity.
// Parallax: 3 layers per zone (far 0.2x, mid 0.5x, ground 1x).

import { W, H, GROUND_Y, TIER_Y, CONTROLS_TEXT } from './config.js';
import { ZONES, PLATFORMS, SOLIDS, PUMPKINS, TABLE_COVERS, CHECKPOINTS, BACKDOOR, zoneAt } from './world.js';
import { ovenPhase, knifePhase } from './hazards.js';
import { liveScore, fmtTime, fmtDist } from './scoring.js';
import { OVEN, KNIFE, BARREL, SLICK } from './config.js';

const INK = '#1E1614';
const CREAM = '#FFF3D6';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function outline(ctx, lw) { ctx.lineWidth = lw || 2.5; ctx.strokeStyle = INK; ctx.stroke(); }
function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(20,10,5,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, w / 2, 6, 0, 0, Math.PI * 2); ctx.fill();
}

// ---------- background ----------
function skyFor(zone) {
  if (zone === 0) return ['#FFC978', '#F08A4B', '#B65C33']; // farmyard dusk
  if (zone === 1) return ['#8A5A33', '#6B4226', '#4A2C17']; // barn interior
  return ['#D98A4A', '#A8542C', '#6E3319'];                 // kitchen glow
}

function drawBackground(ctx, camX) {
  const zone = zoneAt(camX + W / 2);
  const [top, mid, bot] = skyFor(zone);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Sun / hanging lamp.
  if (zone === 0) {
    ctx.fillStyle = '#FFE9A8';
    ctx.beginPath(); ctx.arc(1050 - (camX * 0.05 % 200), 120, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,233,168,0.25)';
    ctx.beginPath(); ctx.arc(1050 - (camX * 0.05 % 200), 120, 84, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#FFD98A';
    const lx = 640 - ((camX * 0.05) % 320);
    ctx.beginPath(); ctx.arc(lx, 90, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,138,0.18)';
    ctx.beginPath(); ctx.arc(lx, 90, 70, 0, Math.PI * 2); ctx.fill();
  }

  // Far layer (0.2x): hills / roofline silhouettes.
  ctx.fillStyle = zone === 0 ? 'rgba(122,74,43,0.55)' : 'rgba(40,20,10,0.5)';
  const off1 = -(camX * 0.2 % 640);
  for (let i = -1; i < 3; i++) {
    const bx = off1 + i * 640;
    ctx.beginPath();
    ctx.moveTo(bx, 600);
    ctx.quadraticCurveTo(bx + 160, 420, bx + 320, 600);
    ctx.quadraticCurveTo(bx + 480, 470, bx + 640, 600);
    ctx.closePath(); ctx.fill();
  }

  // Mid layer (0.5x): trees / barn posts / kitchen shelves.
  const off2 = -(camX * 0.5 % 420);
  ctx.fillStyle = zone === 0 ? 'rgba(90,52,26,0.65)' : 'rgba(52,28,14,0.6)';
  for (let i = -1; i < 4; i++) {
    const tx = off2 + i * 420;
    if (zone === 0) {
      ctx.fillRect(tx, 470, 14, 130); // trunk
      ctx.beginPath(); ctx.arc(tx + 7, 440, 62, 0, Math.PI * 2); ctx.fill(); // canopy
      ctx.beginPath(); ctx.arc(tx - 40, 470, 42, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(tx + 54, 470, 42, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(tx, 300, 18, 300); // post / beam
      ctx.fillRect(tx - 30, 300, 78, 16);
    }
  }
  // Falling autumn leaves in zone 0.
  if (zone === 0) {
    ctx.fillStyle = 'rgba(214,120,40,0.8)';
    for (let i = 0; i < 10; i++) {
      const lx = ((i * 173 + camX * 0.3) % 1400) - 60;
      const ly = (i * 67 + (camX * 0.1)) % 560;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(i);
      ctx.fillRect(-4, -3, 8, 6); ctx.restore();
    }
  }
}

// ---------- ground & platforms ----------
function drawGround(ctx, camX) {
  const zone = zoneAt(camX + W / 2);
  // Ground band.
  if (zone === 0) {
    ctx.fillStyle = '#7A8A3F'; ctx.fillRect(0, GROUND_Y, W, 120);
    ctx.fillStyle = '#A8763E'; ctx.fillRect(0, GROUND_Y, W, 26);
    ctx.fillStyle = '#8A5A2B';
    for (let x = -((camX % 90)); x < W; x += 90) ctx.fillRect(x, GROUND_Y + 40, 46, 8);
  } else if (zone === 1) {
    ctx.fillStyle = '#6B4A2F'; ctx.fillRect(0, GROUND_Y, W, 120);
    ctx.fillStyle = '#8A6742';
    for (let x = -((camX % 120)); x < W; x += 120) { ctx.fillRect(x, GROUND_Y, 4, 120); }
    ctx.fillStyle = '#5A3A22'; ctx.fillRect(0, GROUND_Y + 58, W, 5);
  } else {
    ctx.fillStyle = '#B98A5A'; ctx.fillRect(0, GROUND_Y, W, 120);
    ctx.fillStyle = '#8A5F38';
    for (let x = -((camX % 80)); x < W; x += 80) ctx.fillRect(x, GROUND_Y, 3, 120);
    for (let y = GROUND_Y; y < H; y += 40) ctx.fillRect(0, y, W, 3);
  }
  // Zone boundary posts.
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const z of ZONES) {
    const sx = z.x0 - camX;
    if (sx > -40 && sx < W + 40) {
      ctx.fillStyle = '#FFF3D6';
      ctx.fillRect(sx - 2, GROUND_Y - 118, 4, 118);
      ctx.fillStyle = INK;
      ctx.fillText(z.name.toUpperCase(), sx, GROUND_Y - 126);
    }
  }
}

function drawPlatform(ctx, p, camX) {
  const sx = p.x1 - camX, w = p.x2 - p.x1;
  if (sx + w < -20 || sx > W + 20) return;
  if (p.kind === 'haystack') {
    ctx.fillStyle = '#E0A83C';
    ctx.beginPath(); ctx.moveTo(sx, TIER_Y);
    ctx.quadraticCurveTo(sx + w / 2, TIER_Y - 96, sx + w, TIER_Y);
    ctx.closePath(); ctx.fill(); outline(ctx, 3);
    ctx.strokeStyle = '#B57F22'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(sx + 20 + i * 36, TIER_Y - 8);
      ctx.quadraticCurveTo(sx + 30 + i * 36, TIER_Y - 52, sx + 24 + i * 36, TIER_Y - 84); ctx.stroke();
    }
  } else if (p.kind === 'fence') {
    ctx.fillStyle = '#9A6B3F';
    ctx.fillRect(sx, TIER_Y - 14, w, 14); outline(ctx, 2.5);
    ctx.fillStyle = '#7A5230';
    for (let x = sx + 8; x < sx + w; x += 34) ctx.fillRect(x, TIER_Y - 14, 10, 14);
    ctx.fillStyle = '#B57F4E';
    ctx.fillRect(sx, TIER_Y - 34, 8, 20); ctx.fillRect(sx + w - 8, TIER_Y - 34, 8, 20);
  } else if (p.kind === 'beam') {
    ctx.fillStyle = '#8A5A2B';
    ctx.fillRect(sx, TIER_Y - 16, w, 16); outline(ctx, 3);
    ctx.fillStyle = '#6B4226';
    for (let x = sx + 60; x < sx + w; x += 220) ctx.fillRect(x, TIER_Y, 12, 100);
  } else { // counter
    ctx.fillStyle = '#A8763E';
    ctx.fillRect(sx, TIER_Y - 18, w, 18); outline(ctx, 3);
    ctx.fillStyle = '#7A4A22';
    ctx.fillRect(sx + 6, TIER_Y, w - 12, 100);
    ctx.fillStyle = '#C89A5A';
    for (let x = sx + 18; x < sx + w - 20; x += 56) ctx.fillRect(x, TIER_Y + 12, 40, 30);
  }
}

// ---------- props ----------
function drawPumpkin(ctx, x, camX, t) {
  const sx = x - camX;
  if (sx < -80 || sx > W + 80) return;
  shadow(ctx, sx, GROUND_Y, 84);
  ctx.fillStyle = '#E07820';
  ellipse(ctx, sx, GROUND_Y - 30, 42, 32); outline(ctx, 3);
  ctx.strokeStyle = '#B85A10'; ctx.lineWidth = 2.5;
  for (const dx of [-20, 0, 20]) {
    ctx.beginPath(); ctx.ellipse(sx + dx, GROUND_Y - 30, 10, 30, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#5A7A2A'; ctx.fillRect(sx - 4, GROUND_Y - 68, 8, 12);
}

function drawCorn(ctx, x, y, camX, t, taken) {
  if (taken) return;
  const sx = x - camX;
  if (sx < -40 || sx > W + 40) return;
  const bob = Math.sin(t * 3 + x) * 3;
  ctx.fillStyle = '#F2C230';
  ellipse(ctx, sx, y + bob, 13, 22); outline(ctx, 2.5);
  ctx.fillStyle = '#5A8A2A';
  ctx.beginPath(); ctx.moveTo(sx - 12, y + 18 + bob); ctx.lineTo(sx, y - 6 + bob); ctx.lineTo(sx + 12, y + 18 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFF3D6';
  ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★', sx, y - 26 + bob);
}

function drawOven(ctx, o, camX, t) {
  const sx = o.cx - camX;
  if (sx < -160 || sx > W + 160) return;
  const ph = ovenPhase(o);
  shadow(ctx, sx, GROUND_Y, 180);
  // Brick body 164x104, y 496..600.
  ctx.fillStyle = '#A84A32';
  rr(ctx, sx - 82, 496, 164, 104, 10); ctx.fill(); outline(ctx, 3);
  ctx.strokeStyle = '#7A3220'; ctx.lineWidth = 2;
  for (let y = 516; y < 600; y += 22) { ctx.beginPath(); ctx.moveTo(sx - 82, y); ctx.lineTo(sx + 82, y); ctx.stroke(); }
  for (let x = sx - 50; x < sx + 82; x += 32) { ctx.beginPath(); ctx.moveTo(x, 496); ctx.lineTo(x, 600); ctx.stroke(); }
  // Arch opening.
  ctx.fillStyle = '#2A140C';
  ctx.beginPath(); ctx.arc(sx, 560, 34, Math.PI, 0); ctx.fill();
  ctx.fillRect(sx - 34, 560, 68, 40);
  // Flame y 440..496 when active; telegraph glow.
  if (ph === 'active') {
    const f = 0.5 + 0.5 * Math.sin(t * 22);
    ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * f)},20,0.95)`;
    for (let i = -2; i <= 2; i++) {
      const fh = 34 + 14 * Math.sin(t * 18 + i * 2);
      ctx.beginPath();
      ctx.moveTo(sx + i * 24 - 12, 496);
      ctx.quadraticCurveTo(sx + i * 24, 496 - fh - 16, sx + i * 24 + 12, 496);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.beginPath(); ctx.moveTo(sx - 20, 496); ctx.quadraticCurveTo(sx, 440, sx + 20, 496); ctx.closePath(); ctx.fill();
  } else if (ph === 'telegraph') {
    ctx.fillStyle = `rgba(255,120,30,${0.25 + 0.2 * Math.sin(t * 14)})`;
    ctx.beginPath(); ctx.arc(sx, 470, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFD23E';
    ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', sx, 470);
  }
  // Label.
  ctx.fillStyle = '#FFF3D6';
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(OVEN.label, sx, 486);
}

function drawKnife(ctx, k, camX, t) {
  const sx = k.x - camX;
  if (sx < -220 || sx > W + 220) return;
  const ph = knifePhase(k);
  if (k.kind === 'sweep') {
    const bladeY = ph === 'active' ? 540 : (ph === 'telegraph' ? 512 : 478);
    if (ph === 'telegraph' || ph === 'active') {
      ctx.strokeStyle = `rgba(230,30,30,${ph === 'telegraph' ? 0.5 + 0.4 * Math.sin(t * 16) : 0.9})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx - 90, bladeY); ctx.lineTo(sx + 90, bladeY); ctx.stroke();
    }
    // Metallic blade 160x32 with shine.
    const grad = ctx.createLinearGradient(sx - 80, 0, sx + 80, 0);
    grad.addColorStop(0, '#D8DDE2'); grad.addColorStop(0.5, '#FFFFFF'); grad.addColorStop(1, '#9AA2AB');
    ctx.fillStyle = grad;
    rr(ctx, sx - 80, bladeY - 16, 160, 32, 6); ctx.fill(); outline(ctx, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(sx - 70, bladeY - 12, 140, 5);
    // Handle.
    ctx.fillStyle = '#4A2C17'; rr(ctx, sx + 80, bladeY - 10, 34, 20, 6); ctx.fill(); outline(ctx, 2.5);
  } else {
    // Drop knife: hangs from a ceiling hook, falls when active.
    const drop = k.dropY || 0;
    const bladeTop = 200 + drop * 320;
    ctx.strokeStyle = '#8A8F96'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, bladeTop); ctx.stroke();
    const grad = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0);
    grad.addColorStop(0, '#D8DDE2'); grad.addColorStop(0.5, '#FFFFFF'); grad.addColorStop(1, '#9AA2AB');
    ctx.fillStyle = grad;
    rr(ctx, sx - 40, bladeTop, 80, 60, 8); ctx.fill(); outline(ctx, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(sx - 34, bladeTop + 8, 68, 6);
    if (ph === 'telegraph') {
      ctx.strokeStyle = `rgba(230,30,30,${0.5 + 0.4 * Math.sin(t * 16)})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx - 46, bladeTop + 70); ctx.lineTo(sx + 46, bladeTop + 70); ctx.stroke();
    }
  }
}

function drawBarrel(ctx, hz, camX, t) {
  const sx = hz.barrel.x - camX;
  if (sx < -80 || sx > W + 80) return;
  shadow(ctx, sx, GROUND_Y, 76);
  ctx.fillStyle = '#8A5A2B';
  ctx.beginPath(); ctx.arc(sx, GROUND_Y - 35, 35, 0, Math.PI * 2); ctx.fill(); outline(ctx, 3);
  ctx.strokeStyle = '#5A3A1A'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sx, GROUND_Y - 35, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(sx, GROUND_Y - 35); ctx.rotate(hz.barrel.x / 35);
  ctx.strokeStyle = '#C89A5A'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-35, 0); ctx.lineTo(35, 0); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#F2C230';
  ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CIDER', sx, GROUND_Y - 40);
}

function drawPot(ctx, p, camX) {
  const sx = p.x - camX;
  if (sx < -80 || sx > W + 80) return;
  if (p.state === 'hang') {
    ctx.strokeStyle = '#6B4A2A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, p.y - 20); ctx.stroke();
  }
  ctx.fillStyle = '#C8702A';
  ctx.beginPath(); ctx.arc(sx, p.y, 26, 0, Math.PI); ctx.fill();
  ctx.fillRect(sx - 26, p.y - 4, 52, 8);
  ctx.fillStyle = '#E8A050';
  ctx.beginPath(); ctx.arc(sx - 8, p.y + 6, 8, 0, Math.PI * 2); ctx.fill();
  outline(ctx, 2.5);
}

function drawSlick(ctx, camX) {
  const sx0 = SLICK.x0 - camX, sx1 = SLICK.x1 - camX;
  if (sx1 < 0 || sx0 > W) return;
  ctx.fillStyle = 'rgba(245,240,225,0.85)';
  rr(ctx, sx0, GROUND_Y - 8, sx1 - sx0, 14, 7); ctx.fill();
  ctx.fillStyle = '#8A7A5A';
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FLOUR — SLIPPERY', (sx0 + sx1) / 2, GROUND_Y - 16);
}

function drawTableCover(ctx, x, camX) {
  const sx = x - camX;
  if (sx < -90 || sx > W + 90) return;
  shadow(ctx, sx, GROUND_Y, 100);
  ctx.fillStyle = '#F5EFE0';
  ctx.beginPath(); ctx.moveTo(sx - 44, GROUND_Y);
  ctx.quadraticCurveTo(sx - 40, GROUND_Y - 66, sx, GROUND_Y - 70);
  ctx.quadraticCurveTo(sx + 40, GROUND_Y - 66, sx + 44, GROUND_Y);
  ctx.closePath(); ctx.fill(); outline(ctx, 3);
  ctx.strokeStyle = '#C8B890'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx - 30, GROUND_Y - 20); ctx.lineTo(sx + 30, GROUND_Y - 20); ctx.stroke();
}

function drawBackdoor(ctx, camX, t) {
  const sx = BACKDOOR.x0 - camX;
  if (sx < -120 || sx > W + 120) return;
  // Celebration area: trees + bunting.
  ctx.fillStyle = '#3F6B2A';
  for (const tx of [sx + 90, sx + 190, sx + 260]) {
    ctx.beginPath(); ctx.moveTo(tx, GROUND_Y - 150);
    ctx.lineTo(tx - 42, GROUND_Y); ctx.lineTo(tx + 42, GROUND_Y); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx, GROUND_Y - 210); ctx.quadraticCurveTo(sx + 140, GROUND_Y - 170, sx + 280, GROUND_Y - 210); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const fx = sx + 20 + i * 40, fy = GROUND_Y - 205 + Math.sin(i * 1.2) * 10 + 18;
    ctx.fillStyle = ['#E04040', '#F2C230', '#3F8A40', '#3F6BBF'][i % 4];
    ctx.beginPath(); ctx.moveTo(fx - 9, fy); ctx.lineTo(fx + 9, fy); ctx.lineTo(fx, fy + 18); ctx.closePath(); ctx.fill();
  }
  // Door.
  ctx.fillStyle = '#5A3A22';
  rr(ctx, sx - 52, GROUND_Y - 190, 104, 190, 8); ctx.fill(); outline(ctx, 3);
  ctx.fillStyle = '#FFD98A';
  rr(ctx, sx - 40, GROUND_Y - 176, 80, 162, 6); ctx.fill();
  ctx.fillStyle = `rgba(255,240,180,${0.5 + 0.3 * Math.sin(t * 4)})`;
  rr(ctx, sx - 40, GROUND_Y - 176, 80, 162, 6); ctx.fill();
  ctx.fillStyle = '#2A7A2A';
  rr(ctx, sx - 46, GROUND_Y - 226, 92, 30, 6); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EXIT', sx, GROUND_Y - 205);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(sx + 32, GROUND_Y - 92, 5, 0, Math.PI * 2); ctx.fill();
}

function drawCheckpoint(ctx, cp, camX, reached) {
  const sx = cp.x - camX;
  if (sx < -60 || sx > W + 60) return;
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx, GROUND_Y); ctx.lineTo(sx, GROUND_Y - 120); ctx.stroke();
  ctx.fillStyle = reached ? '#3F8A40' : '#F2C230';
  ctx.beginPath(); ctx.moveTo(sx, GROUND_Y - 120); ctx.lineTo(sx + 52, GROUND_Y - 106); ctx.lineTo(sx, GROUND_Y - 92); ctx.closePath(); ctx.fill();
  outline(ctx, 2.5);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CHECKPOINT', sx + 26, GROUND_Y - 128);
}

// ---------- entities ----------
function drawClover(ctx, c, camX, t) {
  const sx = c.x - camX;
  if (sx < -90 || sx > W + 90) return;
  if (c.invuln > 0 && Math.floor(t * 12) % 2 === 0 && c.invuln < 1.2) return; // blink
  const rolling = c.rollT > 0;
  const feetY = c.y;
  shadow(ctx, sx, c.onGround ? GROUND_Y : feetY, rolling ? 60 : 72);
  ctx.save();
  ctx.translate(sx, feetY);
  ctx.scale(c.dir, 1);
  if (rolling) {
    ctx.fillStyle = '#8B5A2B';
    ctx.beginPath(); ctx.arc(0, -18, 24, 0, Math.PI * 2); ctx.fill(); outline(ctx, 3);
    ctx.strokeStyle = '#E07820'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -18, 14, t * 10, t * 10 + 4); ctx.stroke();
    ctx.restore();
    return;
  }
  const ducked = c.hidden;
  const bodyY = ducked ? -22 : -38;
  const bob = c.onGround && Math.abs(c.vx) > 10 ? Math.sin(c.anim * 14) * 2 : 0;
  // Tail feathers.
  ctx.fillStyle = '#C85A20';
  for (let i = -2; i <= 2; i++) {
    ctx.save(); ctx.translate(-16, bodyY - 6); ctx.rotate(i * 0.35 - 0.3);
    ctx.beginPath(); ctx.ellipse(0, -22, 9, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath(); ctx.ellipse(0, bodyY + bob, 30, 24, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 3);
  // Wing (spread when gliding).
  ctx.fillStyle = '#6B4226';
  ctx.save(); ctx.translate(-4, bodyY - 4 + bob);
  ctx.rotate(c.gliding ? -0.9 : 0.25 + Math.sin(c.anim * 14) * 0.05);
  ctx.beginPath(); ctx.ellipse(-12, 0, 20, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // Head.
  ctx.fillStyle = '#A86A35';
  ctx.beginPath(); ctx.arc(24, bodyY - 22 + bob, 15, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  // Beak + wattle.
  ctx.fillStyle = '#F2A020';
  ctx.beginPath(); ctx.moveTo(36, bodyY - 24 + bob); ctx.lineTo(50, bodyY - 19 + bob); ctx.lineTo(36, bodyY - 14 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#D84040';
  ctx.beginPath(); ctx.ellipse(33, bodyY - 10 + bob, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Eye.
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(28, bodyY - 26 + bob, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(30, bodyY - 26 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  // Legs.
  if (!ducked) {
    ctx.strokeStyle = '#F2A020'; ctx.lineWidth = 3;
    const step = c.onGround && Math.abs(c.vx) > 10 ? Math.sin(c.anim * 16) * 8 : 0;
    ctx.beginPath(); ctx.moveTo(-8, bodyY + 20); ctx.lineTo(-8 + step, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, bodyY + 20); ctx.lineTo(8 - step, 0); ctx.stroke();
  }
  ctx.restore();
  // "HIDDEN" tag.
  if (c.hidden) {
    ctx.fillStyle = 'rgba(20,16,12,0.75)';
    rr(ctx, sx - 44, feetY - 108, 88, 22, 8); ctx.fill();
    ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', sx, feetY - 92);
  }
}

function drawOswald(ctx, o, camX, t) {
  const sx = o.x - camX;
  if (sx < -140 || sx > W + 140 || !o.active) return;
  const stoop = o.state === 'search';
  const feetY = o.y;
  const bodyH = stoop ? 82 : 110;
  shadow(ctx, sx, o.onGround ? GROUND_Y : feetY, 84);
  // Lantern cone (prowl / search).
  if (o.state === 'prowl' || o.state === 'search') {
    ctx.fillStyle = 'rgba(255,220,120,0.20)';
    ctx.beginPath();
    ctx.moveTo(sx, feetY - 70);
    ctx.lineTo(sx + o.dir * 240, feetY - 130);
    ctx.lineTo(sx + o.dir * 240, feetY - 10);
    ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, feetY);
  ctx.scale(o.dir, 1);
  // Legs + overalls.
  ctx.fillStyle = '#3F6BBF';
  ctx.fillRect(-18, -52, 14, 52); ctx.fillRect(4, -52, 14, 52);
  ctx.fillRect(-20, -78, 40, 30);
  outline(ctx, 2.5);
  // Shirt.
  ctx.fillStyle = '#C84040';
  ctx.fillRect(-22, -96, 44, 24); outline(ctx, 2.5);
  // Arms (one holds the lantern).
  ctx.strokeStyle = '#C84040'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(18, -88); ctx.lineTo(34, -64); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-18, -88); ctx.lineTo(-30, -66); ctx.stroke();
  // Lantern.
  ctx.fillStyle = '#F2C230';
  rr(ctx, 26, -72, 16, 20, 4); ctx.fill(); outline(ctx, 2.5);
  // Head + hat.
  ctx.fillStyle = '#E8B88A';
  ctx.beginPath(); ctx.arc(0, -104, 15, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#E0A83C';
  ctx.beginPath(); ctx.ellipse(0, -114, 30, 7, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  ctx.fillRect(-14, -134, 28, 20); outline(ctx, 2.5);
  // Moustache.
  ctx.fillStyle = INK; ctx.fillRect(-8, -96, 16, 4);
  // Stun stars.
  if (o.state === 'stunned') {
    ctx.fillStyle = '#FFD23E';
    ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✶ ✶ ✶', 0, -150 + Math.sin(t * 6) * 4);
  }
  ctx.restore();
  // "?" / "!" bubble.
  if (o.mark) {
    ctx.fillStyle = o.mark === '!' ? '#E04040' : '#F2C230';
    ctx.beginPath(); ctx.arc(sx, feetY - bodyH - 34, 16, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(o.mark, sx, feetY - bodyH - 27);
  }
}

function drawPepperShots(ctx, shots, camX) {
  for (const s of shots) {
    const sx = s.x - camX;
    ctx.fillStyle = '#D84040';
    ctx.beginPath(); ctx.arc(sx, s.y, 7, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.fillStyle = 'rgba(216,64,64,0.35)';
    ctx.beginPath(); ctx.arc(sx - s.dir * 12, s.y, 10, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- HUD ----------
function drawHUD(ctx, g) {
  const score = g.final ? g.final.score : liveScore(g.score);
  ctx.fillStyle = 'rgba(20,14,10,0.72)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('SCORE ' + score.toLocaleString('en-US') + ' / 4,000', 18, 36);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('DIST ' + fmtDist(g.clover.x) + 'm / 240m', 330, 34);
  // Plumes (lives).
  ctx.fillText('PLUMES', 560, 34);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < g.clover.lives ? '#F2C230' : 'rgba(255,243,214,0.25)';
    ctx.beginPath(); ctx.ellipse(650 + i * 26, 28, 8, 13, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // Pepper charges.
  ctx.fillStyle = CREAM; ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('PEPPER', 760, 34);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < g.clover.pepper ? '#D84040' : 'rgba(255,243,214,0.25)';
    ctx.beginPath(); ctx.arc(838 + i * 20, 28, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('TIME ' + fmtTime(g.time) + ' / 01:30', W - 18, 36);
  // Zone label under the bar.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.9)';
  ctx.fillText('ZONE: ' + ZONES[zoneAt(g.clover.x)].name.toUpperCase(), 18, 80);
  if (g.time < 12 && g.mode === 'play') {
    ctx.fillStyle = 'rgba(255,243,214,0.85)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(CONTROLS_TEXT, 18, H - 14);
  }
  if (g.paused) {
    ctx.fillStyle = 'rgba(20,14,10,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = CREAM; ctx.textAlign = 'center';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to resume', W / 2, H / 2 + 30);
  }
}

function drawTitleTurkey(ctx, x, feetY) {
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(-1.6, 1.6); // faces left, towards the farmer
  shadow(ctx, 0, 0, 72);
  ctx.fillStyle = '#C85A20';
  for (let i = -2; i <= 2; i++) {
    ctx.save(); ctx.translate(-16, -44); ctx.rotate(i * 0.35 - 0.3);
    ctx.beginPath(); ctx.ellipse(0, -22, 9, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath(); ctx.ellipse(0, -38, 30, 24, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 3);
  ctx.fillStyle = '#6B4226';
  ctx.beginPath(); ctx.ellipse(-16, -42, 20, 10, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#A86A35';
  ctx.beginPath(); ctx.arc(24, -60, 15, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#F2A020';
  ctx.beginPath(); ctx.moveTo(36, -62); ctx.lineTo(50, -57); ctx.lineTo(36, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#D84040';
  ctx.beginPath(); ctx.ellipse(33, -48, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(28, -64, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(30, -64, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#F2A020'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(-14, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -18); ctx.lineTo(14, 0); ctx.stroke();
  ctx.restore();
}

function drawTitleFarmer(ctx, x, feetY) {
  ctx.save();
  ctx.translate(x, feetY);
  shadow(ctx, 0, 0, 84);
  ctx.fillStyle = 'rgba(255,220,120,0.20)';
  ctx.beginPath();
  ctx.moveTo(0, -70); ctx.lineTo(240, -130); ctx.lineTo(240, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3F6BBF';
  ctx.fillRect(-18, -52, 14, 52); ctx.fillRect(4, -52, 14, 52);
  ctx.fillRect(-20, -78, 40, 30); outline(ctx, 2.5);
  ctx.fillStyle = '#C84040';
  ctx.fillRect(-22, -96, 44, 24); outline(ctx, 2.5);
  ctx.fillStyle = '#F2C230';
  rr(ctx, 26, -72, 16, 20, 4); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#E8B88A';
  ctx.beginPath(); ctx.arc(0, -104, 15, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  ctx.fillStyle = '#E0A83C';
  ctx.beginPath(); ctx.ellipse(0, -114, 30, 7, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.5);
  ctx.fillRect(-14, -134, 28, 20); outline(ctx, 2.5);
  ctx.fillStyle = INK; ctx.fillRect(-8, -96, 16, 4);
  ctx.restore();
}

// ---------- screens ----------
function drawButton(ctx, b, label, primary) {
  ctx.fillStyle = primary ? '#3F8A40' : 'rgba(20,14,10,0.75)';
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill(); outline(ctx, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 8);
}

function drawTitle(ctx, g) {
  // Illustrated dusk panorama: farmyard fading into the kitchen.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2E3A5C'); grad.addColorStop(0.45, '#E07856'); grad.addColorStop(0.75, '#8A4A2B'); grad.addColorStop(1, '#3E2723');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFE9A8';
  ctx.beginPath(); ctx.arc(150, 110, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,233,168,0.22)';
  ctx.beginPath(); ctx.arc(150, 110, 88, 0, Math.PI * 2); ctx.fill();
  // Barn silhouette left, kitchen window glow right.
  ctx.fillStyle = 'rgba(40,20,10,0.85)';
  ctx.fillRect(60, 380, 260, 220);
  ctx.beginPath(); ctx.moveTo(40, 380); ctx.lineTo(190, 280); ctx.lineTo(340, 380); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFD98A';
  ctx.fillRect(120, 440, 60, 60); ctx.fillRect(220, 440, 60, 60);
  ctx.fillStyle = 'rgba(40,20,10,0.85)';
  ctx.fillRect(880, 420, 340, 180);
  ctx.fillStyle = '#FFD98A';
  for (let i = 0; i < 4; i++) ctx.fillRect(910 + i * 80, 450, 50, 70);
  // Ground + pumpkins + corn.
  ctx.fillStyle = '#5A6B2F'; ctx.fillRect(0, 600, W, 120);
  ctx.fillStyle = '#A8763E'; ctx.fillRect(0, 600, W, 22);
  drawPumpkin(ctx, 420, 0, 0); drawPumpkin(ctx, 200, 0, 0);
  // Clover, big and in full colour, running in from the right; Oswald
  // chasing with his lantern on the left.
  drawTitleTurkey(ctx, 1010, 600);
  drawTitleFarmer(ctx, 300, 600);
  // Logo.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFF3D6';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('BASTE & BOLT', W / 2, 150);
  ctx.fillStyle = '#F2C230';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('· THANKSGIVING ESCAPE ·', W / 2, 200);
  ctx.fillStyle = '#FFE9A8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('“Dodge the knife. Duck the oven. Bolt for the woods.”', W / 2, 240);
  // Play button + controls.
  const play = { x: W / 2 - 130, y: 300, w: 260, h: 64, id: 'play' };
  drawButton(ctx, play, '▶  PLAY', true);
  g.uiButtons = [play];
  ctx.fillStyle = '#FFF3D6';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(CONTROLS_TEXT, W / 2, 400);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('3 lives  ·  90 seconds  ·  240 m to the backdoor  ·  9 corn  ·  4 ovens  ·  3 knives', W / 2, 432);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.75)';
  ctx.fillText('Collect corn, dodge the flames, trick Oswald — escape before dinner.', W / 2, 470);
}

function drawEnd(ctx, g) {
  const f = g.final;
  ctx.fillStyle = 'rgba(20,12,8,0.78)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (g.mode === 'escaped') {
    ctx.fillStyle = '#F2C230';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('ESCAPED!', W / 2, 130);
    ctx.fillStyle = '#FFF3D6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Clover bolted out the backdoor and vanished into the woods.', W / 2, 168);
    ctx.fillStyle = '#FFF3D6';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('RANK', W / 2, 218);
    ctx.fillStyle = '#3F8A40';
    ctx.beginPath(); ctx.arc(W / 2, 268, 52, 0, Math.PI * 2); ctx.fill(); outline(ctx, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(f.rank, W / 2, 288);
    ctx.fillStyle = '#FFF3D6';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(f.score.toLocaleString('en-US') + ' / 4,000', W / 2, 350);
    ctx.font = '19px system-ui, sans-serif';
    const b = f.breakdown;
    ctx.fillText(`Zones ${b.Z}  ·  Corn ${b.C}  ·  Dodges ${b.Td}  ·  Tricks ${b.To}`, W / 2, 392);
    ctx.fillText(`Escape ${b.E}  ·  Lives ${b.L}  ·  Time bonus ${b.B}`, W / 2, 420);
    ctx.fillText(`Time ${fmtTime(g.time)}  ·  Distance 240m / 240m`, W / 2, 448);
    const again = { x: W / 2 - 290, y: 500, w: 260, h: 60, id: 'again' };
    const title = { x: W / 2 + 30, y: 500, w: 260, h: 60, id: 'title' };
    drawButton(ctx, again, '↻  PLAY AGAIN', true);
    drawButton(ctx, title, 'TITLE', false);
    g.uiButtons = [again, title];
  } else {
    ctx.fillStyle = '#E04040';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('CAUGHT!', W / 2, 150);
    ctx.fillStyle = '#FFF3D6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Oswald has Clover by the drumstick. Dinner is served… unless you retry.', W / 2, 192);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('SCORE ' + liveScore(g.score).toLocaleString('en-US') + ' / 4,000', W / 2, 260);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`Distance ${fmtDist(g.clover.x)}m / 240m  ·  Time ${fmtTime(g.time)} / 01:30`, W / 2, 300);
    const retry = { x: W / 2 - 290, y: 380, w: 260, h: 60, id: 'retry' };
    const title = { x: W / 2 + 30, y: 380, w: 260, h: 60, id: 'title' };
    drawButton(ctx, retry, '↻  RETRY', true);
    drawButton(ctx, title, 'TITLE', false);
    g.uiButtons = [retry, title];
  }
}

// ---------- main draw ----------
export function draw(ctx, g) {
  ctx.clearRect(0, 0, W, H);
  g.uiButtons = [];
  if (g.mode === 'title') { drawTitle(ctx, g); return; }
  if (g.mode === 'escaped' || g.mode === 'caught') {
    drawWorld(ctx, g);
    drawHUD(ctx, g);
    drawEnd(ctx, g);
    return;
  }
  // play / shot
  drawWorld(ctx, g);
  drawHUD(ctx, g);
}

function drawWorld(ctx, g) {
  const camX = g.camX;
  const t = g.animTime || 0;
  drawBackground(ctx, camX);
  drawGround(ctx, camX);
  drawSlick(ctx, camX);
  for (const p of PLATFORMS) drawPlatform(ctx, p, camX);
  for (const s of SOLIDS) if (s.kind === 'apple') drawAppleBarrel(ctx, s, camX);
  for (const pk of PUMPKINS) drawPumpkin(ctx, pk.x, camX, t);
  for (const tc of TABLE_COVERS) drawTableCover(ctx, tc.x, camX);
  for (const cp of CHECKPOINTS) drawCheckpoint(ctx, cp, camX, g.score.Z > cp.id);
  for (const o of g.hazards.ovens) drawOven(ctx, o, camX, t);
  for (const k of g.hazards.knives) drawKnife(ctx, k, camX, t);
  drawBarrel(ctx, g.hazards, camX, t);
  for (const p of g.hazards.pots) drawPot(ctx, p, camX);
  for (const c of g.corn) drawCorn(ctx, c.x, c.y, camX, t, c.taken);
  drawBackdoor(ctx, camX, t);
  drawPepperShots(ctx, g.pepperShots, camX);
  drawOswald(ctx, g.oswald, camX, t);
  drawClover(ctx, g.clover, camX, t);
  // When Clover hides, the prop covers him: redraw the hide prop on top.
  if (g.clover.hidden && g.clover.hideSpot) {
    const s = g.clover.hideSpot;
    if (s.id === 'pumpkin1' || s.id === 'pumpkin2') drawPumpkin(ctx, s.x, camX, t);
    else if (s.id === 'hay') drawPlatform(ctx, PLATFORMS[0], camX);
    else drawTableCover(ctx, { x: s.x }, camX);
  }
}

function drawAppleBarrel(ctx, s, camX) {
  const sx = (s.x1 + s.x2) / 2 - camX;
  if (sx < -60 || sx > W + 60) return;
  shadow(ctx, sx, GROUND_Y, 64);
  ctx.fillStyle = '#8A5A2B';
  rr(ctx, sx - 28, GROUND_Y - 72, 56, 72, 8); ctx.fill(); outline(ctx, 3);
  ctx.fillStyle = '#D84040';
  ctx.beginPath(); ctx.arc(sx - 12, GROUND_Y - 78, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(sx + 10, GROUND_Y - 76, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(sx, GROUND_Y - 84, 9, 0, Math.PI * 2); ctx.fill();
}
