// Baste & Bolt — world.js
// Fixed layout of all three zones. No dynamic pathfinding: Oswald uses the
// explicit NAV_LINKS below (fixed x points where he jumps up / walks down).
// All coordinates are world px. Ground y=600, tier-2 platforms y=500.

import { GROUND_Y, TIER_Y, START_X, EXIT_X } from './config.js';

export const ZONES = [
  { id: 0, name: 'Farmyard',        x0: 120,  x1: 2520, cp: 2520 },
  { id: 1, name: 'Barn & Pantry',   x0: 2520, x1: 4920, cp: 4920 },
  { id: 2, name: 'Roasting Kitchen',x0: 4920, x1: 7320, cp: 7320 },
];

export function zoneAt(x) {
  if (x < 2520) return 0;
  if (x < 4920) return 1;
  return 2;
}

// One-way platforms (jump through from below, land on top). top y = 500.
export const PLATFORMS = [
  { id: 'hay',     x1: 1200, x2: 1440, y: TIER_Y, kind: 'haystack' },
  { id: 'fence',   x1: 1780, x2: 1950, y: TIER_Y, kind: 'fence' },
  { id: 'beam',    x1: 2950, x2: 4270, y: TIER_Y, kind: 'beam' },
  { id: 'counterA',x1: 5280, x2: 5530, y: TIER_Y, kind: 'counter' },
  { id: 'counterB',x1: 6240, x2: 6490, y: TIER_Y, kind: 'counter' },
];

// Solid blocks: oven bodies (standable tops) and apple barrels.
// {x1,x2,top} — block horizontal movement while feet are below `top`.
export const SOLIDS = [
  { id: 'oven1', x1: 1978, x2: 2142, top: 496, kind: 'oven' },
  { id: 'oven2', x1: 4298, x2: 4462, top: 496, kind: 'oven' },
  { id: 'oven3', x1: 5558, x2: 5722, top: 496, kind: 'oven' },
  { id: 'oven4', x1: 6518, x2: 6682, top: 496, kind: 'oven' },
  { id: 'apple1', x1: 3152, x2: 3208, top: 528, kind: 'apple' },
  { id: 'apple2', x1: 4052, x2: 4108, top: 528, kind: 'apple' },
];

// Corn pickups: x, y (center), onTier flag.
export const CORN = [
  { id: 0, x: 720,  y: 545, tier: false },
  { id: 1, x: 1320, y: 455, tier: true  }, // on Haystack A
  { id: 2, x: 2250, y: 545, tier: false },
  { id: 3, x: 3120, y: 455, tier: true  }, // on Balok Atas
  { id: 4, x: 3900, y: 455, tier: true  }, // on Balok Atas
  { id: 5, x: 4620, y: 545, tier: false },
  { id: 6, x: 5340, y: 455, tier: true  }, // on Counter A
  { id: 7, x: 6140, y: 545, tier: false },
  { id: 8, x: 7080, y: 545, tier: false },
];

// Hide spots for Duck-Hide (pumpkins, haystack, table covers).
export const HIDE_SPOTS = [
  { id: 'pumpkin1', x: 600,  r: 90 },
  { id: 'pumpkin2', x: 1710, r: 90 },
  { id: 'hay',      x: 1320, r: 120 },
  { id: 'cover1',   x: 5160, r: 90 },
  { id: 'cover2',   x: 6080, r: 90 },
];

export const PUMPKINS = [ { x: 600 }, { x: 1710 } ];
export const TABLE_COVERS = [ { x: 5160 }, { x: 6080 } ]; // covers span x-40..x+40

// Ovens (hazard): centre x. Flame hitbox y 440..496, half-width 60.
export const OVENS = [
  { id: 0, cx: 2060, phase: 0.0 },
  { id: 1, cx: 4380, phase: 1.7 },
  { id: 2, cx: 5640, phase: 3.1 },
  { id: 3, cx: 6600, phase: 0.9 },
];

// Carving knives: sweep = horizontal blade y 524..556; drop = falls vertically.
export const KNIVES = [
  { id: 0, x: 3420, kind: 'sweep', phase: 0.4 },
  { id: 1, x: 5920, kind: 'drop',  phase: 2.2 },
  { id: 2, x: 6940, kind: 'sweep', phase: 1.3 },
];

// Hanging copper pots: hang at y=300, drop when Clover passes underneath.
export const POTS = [
  { id: 0, x: 3840, hangY: 300 },
  { id: 1, x: 5780, hangY: 300 },
  { id: 2, x: 6290, hangY: 300 },
];

export const CHECKPOINTS = [ { x: 2520, id: 0 }, { x: 4920, id: 1 } ];
export const BACKDOOR = { x0: EXIT_X, x1: 7600 };

// Oswald nav-links: fixed x where he jumps UP onto a platform, and the
// platform edge x where he walks DOWN. No dynamic pathfinding.
export const NAV_LINKS = [
  { plat: 'hay',      upX: 1140, downX: 1440 },
  { plat: 'fence',    upX: 1720, downX: 1950 },
  { plat: 'beam',     upX: 2890, downX: 4270 },
  { plat: 'counterA', upX: 5220, downX: 5530 },
  { plat: 'counterB', upX: 6180, downX: 6490 },
];

export function platformAt(x, feetY) {
  // One-way platform whose top is just below/at feetY and spans x.
  for (const p of PLATFORMS) {
    if (x >= p.x1 - 8 && x <= p.x2 + 8 && Math.abs(feetY - p.y) <= 8) return p;
  }
  return null;
}

export function platformUnder(x) {
  for (const p of PLATFORMS) if (x >= p.x1 && x <= p.x2) return p;
  return null;
}

export function solidUnder(x) {
  for (const s of SOLIDS) if (x >= s.x1 && x <= s.x2) return s;
  return null;
}

export function hideSpotNear(x) {
  for (const s of HIDE_SPOTS) if (Math.abs(x - s.x) <= s.r) return s;
  return null;
}

// Level of an entity by feet y: 0 = ground, 1 = tier-2 or higher.
export function levelOf(feetY) { return feetY <= 550 ? 1 : 0; }

// Shared physics step: gravity + landing on platforms/solids + ground,
// plus horizontal blocking by solid blocks. `e` has x, y (feet), vy, w,
// onGround. Returns nothing; mutates e.
export function physicsStep(e, dt, gravity) {
  const prevY = e.y;
  e.vy += gravity * dt;
  e.y += e.vy * dt;
  e.onGround = false;
  if (e.vy >= 0) {
    // Land on a one-way platform (crossed its top this step).
    for (const p of PLATFORMS) {
      if (e.x >= p.x1 - 6 && e.x <= p.x2 + 6 && prevY <= p.y + 1 && e.y >= p.y) {
        e.y = p.y; e.vy = 0; e.onGround = true; e.ground = p; break;
      }
    }
    // Land on a solid block top.
    if (!e.onGround) {
      for (const s of SOLIDS) {
        if (e.x >= s.x1 - 4 && e.x <= s.x2 + 4 && prevY <= s.top + 1 && e.y >= s.top) {
          e.y = s.top; e.vy = 0; e.onGround = true; e.ground = s; break;
        }
      }
    }
    // Ground.
    if (!e.onGround && e.y >= GROUND_Y) {
      e.y = GROUND_Y; e.vy = 0; e.onGround = true; e.ground = null;
    }
  }
  if (e.y > GROUND_Y) { e.y = GROUND_Y; e.vy = 0; e.onGround = true; }
}

// Clamp horizontal movement against solid blocks (only while feet are
// below the block top, i.e. the entity cannot step over it).
export function blockHorizontal(e, newX) {
  const half = (e.w || 68) / 2;
  for (const s of SOLIDS) {
    if (e.y > s.top + 2) {
      if (newX + half > s.x1 && newX - half < s.x2) {
        if (e.x + half <= s.x1) newX = s.x1 - half;
        else if (e.x - half >= s.x2) newX = s.x2 + half;
        else newX = e.x; // inside: stay put
      }
    }
  }
  return Math.max(30, Math.min(7580, newX));
}

export { GROUND_Y, TIER_Y, START_X, EXIT_X };
