// Baste & Bolt: Thanksgiving Escape — v4 (fresh build)
// config.js — all locked numbers for the game (FINAL LOCK v4.3.2).
// Canvas 1280x720, world 0..7600 px, ground y=600, tier-2 y=500.
// 30 px = 1 m. Start x=120, Backdoor x=7320, distance 7200 px = 240 m.

export const W = 1280;
export const H = 720;
export const GROUND_Y = 600;
export const TIER_Y = 500;
export const WORLD_W = 7600;
export const START_X = 120;
export const EXIT_X = 7320;
export const PX_PER_M = 30;
export const TIME_LIMIT = 90; // seconds, 01:30

// --- Clover (the turkey) ---
export const CLOVER = {
  w: 68, h: 72, rollH: 36,
  runSpeed: 240,          // px/s
  jumpVy: -560, gravity: 1400, // jump height 112 px, air 0.80 s
  glideGravity: 320, glideMaxVy: 110, glideMax: 0.90, // seconds
  rollSpeed: 340, rollTime: 0.35, rollCooldown: 1.40,
  pepperSpeed: 640, pepperCooldown: 1.2, pepperMax: 4,
  duckHideTime: 0.25,     // hold to hide
  invulnTime: 1.4, knockback: 120,
  lives: 3,
};

// --- Oswald (the farmer) ---
export const OSWALD = {
  w: 82, h: 110, stoopH: 82,
  startX: 0, activateX: 260,      // active once clover.x >= 260
  prowlSpeed: 115, searchTime: 2.5, lantern: 240,
  chaseSpeed: 210, chaseLos: 320, // line of sight
  catchUpSpeed: 255, catchUpGap: 420, catchUpBack: 320,
  cornerSpeed: 235, cornerX: 6600, // zone 3 cut-off
  pepperStun: 1.8, potStun: 2.4,
  catchDist: 42,
};

// --- Hazard cycles ---
export const OVEN = {
  w: 164, h: 104, top: 496,        // body y 496..600
  flameY0: 440, flameY1: 496, flameHalfW: 60,
  cycle: 4.5, safe: 2.3, telegraph: 0.9, active: 1.3,
  label: '450°F',
};
export const KNIFE = {
  w: 160, h: 32, bladeY0: 524, bladeY1: 556,
  cycle: 3.4, safe: 1.8, telegraph: 0.7, active: 0.9,
};
export const BARREL = { x0: 780, x1: 1140, speed: 130, r: 35 };
export const SLICK = { x0: 3600, x1: 3960, speed: 180 };

// --- Scoring ---
// S = 300Z + 100C + 100Td + 100To + E*(700 + 200L + B(t))
// B(t) = max(0, 300 - 10*max(0, ceil(t)-45)); caps Z<=3 C<=9 Td<=3 To<=3
// Max total 4000. Ranks: S>=3400, A>=2700, B>=1900, else C.
export const SCORE = {
  perZone: 300, perCorn: 100, perDodge: 100, perTrick: 100,
  escape: 700, perLife: 200, timeBonusMax: 300, timeBonusFree: 45,
  max: 4000,
  ranks: [ ['S', 3400], ['A', 2700], ['B', 1900], ['C', 0] ],
};

export const ZONE_NAMES = ['Farmyard', 'Barn & Pantry', 'Roasting Kitchen'];
export const CONTROLS_TEXT = '←/→ or A/D move · ↑/W/Space jump · Shift glide · S/↓ roll & hide · F pepper-pop · P pause · M mute';
