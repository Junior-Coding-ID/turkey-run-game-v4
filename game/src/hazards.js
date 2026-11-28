// Baste & Bolt — hazards.js
// Ovens (4.5 s cycle: 2.3 safe -> 0.9 telegraph -> 1.3 flame active),
// carving knives (3.4 s cycle: 1.8 safe -> 0.7 telegraph -> 0.9 active),
// the rolling cider barrel, falling copper pots, and the flour slick.
// Phase of a cycle: 'safe' | 'telegraph' | 'active'.

import { OVEN, KNIFE, BARREL, GROUND_Y } from './config.js';
import { OVENS, KNIVES, POTS } from './world.js';

export function cyclePhase(t, cycle, safe, tele, active) {
  const p = ((t % cycle) + cycle) % cycle;
  if (p < safe) return 'safe';
  if (p < safe + tele) return 'telegraph';
  return 'active';
}

export function createHazards() {
  return {
    ovens: OVENS.map((o) => ({ ...o, t: o.phase, dodged: false, hit: false })),
    knives: KNIVES.map((k) => ({ ...k, t: k.phase, dodged: false, hit: false, dropY: 0 })),
    barrel: { x: 960, dir: 1 },
    pots: POTS.map((p) => ({ ...p, y: p.hangY, state: 'hang', vy: 0, resetT: 0 })),
    time: 0,
  };
}

export function updateHazards(hz, dt, ctx) {
  hz.time += dt;
  for (const o of hz.ovens) o.t += dt;
  for (const k of hz.knives) {
    k.t += dt;
    if (k.kind === 'drop') {
      const ph = cyclePhase(k.t, KNIFE.cycle, KNIFE.safe, KNIFE.telegraph, KNIFE.active);
      if (ph === 'active') k.dropY = Math.min(1, k.dropY + dt * 6);
      else if (ph === 'safe') k.dropY = Math.max(0, k.dropY - dt * 3);
    }
  }
  // Rolling cider barrel bounces between 780 and 1140.
  hz.barrel.x += hz.barrel.dir * BARREL.speed * dt;
  if (hz.barrel.x >= BARREL.x1) { hz.barrel.x = BARREL.x1; hz.barrel.dir = -1; }
  if (hz.barrel.x <= BARREL.x0) { hz.barrel.x = BARREL.x0; hz.barrel.dir = 1; }

  // Copper pots: drop when Clover passes underneath, fall, reset.
  const c = ctx.clover;
  for (const p of hz.pots) {
    if (p.state === 'hang') {
      if (Math.abs(c.x - p.x) < 80 && Math.abs(c.y - 500) < 90) {
        p.state = 'fall'; p.vy = 0;
        ctx.sfx('pot');
      }
    } else if (p.state === 'fall') {
      p.vy += 1800 * dt;
      p.y += p.vy * dt;
      if (p.y >= GROUND_Y - 24) {
        p.y = GROUND_Y - 24; p.state = 'landed'; p.resetT = 4;
        ctx.events.push({ type: 'pot-landed', pot: p });
      }
    } else if (p.state === 'landed') {
      p.resetT -= dt;
      if (p.resetT <= 0) { p.state = 'hang'; p.y = p.hangY; p.vy = 0; }
    }
  }
}

export function ovenPhase(o) {
  return cyclePhase(o.t, OVEN.cycle, OVEN.safe, OVEN.telegraph, OVEN.active);
}
export function knifePhase(k) {
  return cyclePhase(k.t, KNIFE.cycle, KNIFE.safe, KNIFE.telegraph, KNIFE.active);
}

// AABB hit tests against Clover (feet y, height h). Returns 'oven' |
// 'knife' | 'barrel' | 'pot' | null.
export function hazardHit(hz, c) {
  const top = c.y - c.h, bot = c.y;
  const cx0 = c.x - c.w / 2, cx1 = c.x + c.w / 2;
  for (const o of hz.ovens) {
    if (ovenPhase(o) !== 'active') continue;
    if (cx1 > o.cx - OVEN.flameHalfW && cx0 < o.cx + OVEN.flameHalfW &&
        bot > OVEN.flameY0 && top < OVEN.flameY1) return { kind: 'oven', ref: o };
  }
  for (const k of hz.knives) {
    if (knifePhase(k) !== 'active') continue;
    if (k.kind === 'sweep') {
      if (cx1 > k.x - KNIFE.w / 2 && cx0 < k.x + KNIFE.w / 2 &&
          bot > KNIFE.bladeY0 && top < KNIFE.bladeY1) return { kind: 'knife', ref: k };
    } else {
      // Drop knife: blade hangs at y 200..(200+dropY*380) while falling.
      const bladeTop = 200 + k.dropY * 320;
      const bladeBot = bladeTop + 60;
      if (cx1 > k.x - 40 && cx0 < k.x + 40 && bot > bladeTop && top < bladeBot)
        return { kind: 'knife', ref: k };
    }
  }
  const b = hz.barrel;
  if (cx1 > b.x - BARREL.r && cx0 < b.x + BARREL.r && bot > GROUND_Y - 70 && top < GROUND_Y)
    return { kind: 'barrel', ref: b };
  // Falling pots never hurt Clover: they are his weapon against Oswald
  // (a pot that lands on Oswald stuns him; see pot-landed in main.js).
  return null;
}

// Dodge bonus: Clover passed a hazard's centre +120 px without ever
// being hurt by it. Called once per frame by the game.
export function checkDodges(hz, c, onDodge) {
  for (const o of hz.ovens) {
    if (!o.dodged && c.x > o.cx + 120) {
      o.dodged = true;
      if (!o.hit) onDodge('oven');
    }
  }
  for (const k of hz.knives) {
    if (!k.dodged && c.x > k.x + 120) {
      k.dodged = true;
      if (!k.hit) onDodge('knife');
    }
  }
}
