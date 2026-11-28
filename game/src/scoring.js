// Baste & Bolt — scoring.js
// S = 300Z + 100C + 100Td + 100To + E*(700 + 200L + B(t))
// B(t) = max(0, 300 - 10*max(0, ceil(t)-45))
// Caps: Z<=3, C<=9, Td<=3, To<=3, E in {0,1}, L<=3, B<=300. Total max 4000.
// Ranks: S>=3400, A>=2700, B>=1900, else C.

import { SCORE } from './config.js';

export function timeBonus(t) {
  return Math.max(0, SCORE.timeBonusMax - 10 * Math.max(0, Math.ceil(t) - SCORE.timeBonusFree));
}

// Live score during a run (escape bonus not yet added).
export function liveScore(p) {
  return SCORE.perZone * Math.min(3, p.Z)
    + SCORE.perCorn * Math.min(9, p.C)
    + SCORE.perDodge * Math.min(3, p.Td)
    + SCORE.perTrick * Math.min(3, p.To);
}

export function finalScore(p, t, lives) {
  const base = liveScore(p);
  return base + SCORE.escape + SCORE.perLife * Math.min(3, lives) + timeBonus(t);
}

export function rankFor(score) {
  for (const [r, min] of SCORE.ranks) if (score >= min) return r;
  return 'C';
}

export function fmtTime(t) {
  const s = Math.max(0, Math.floor(t));
  const m = Math.floor(s / 60);
  return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

export function fmtDist(x) {
  return Math.max(0, Math.min(240, Math.floor((x - 120) / 30)));
}
