// Baste & Bolt — shots.js
// Deterministic screenshot states via ?shot=01..04.
// Each state is frozen: the main loop renders it without advancing the
// simulation, so every headless capture is identical.

// Shot plans (from the design lock):
// 01 cover   — Kitchen Hero Action. camX 6120..7400, Clover x=6600 at jump
//              apex y_feet=389 above Oven 4; SCORE 1800 (Z=2,C=8,Td=2,To=2),
//              DIST 216m, 3/3 plumes, TIME 00:44, avg 147.3 px/s.
//              Oswald on Counter B x=6290 ("!"), under Pot 3.
// 02 title   — Title screen illustration.
// 03 farmyard— Autumn Farmyard Stealth. camX 1120..2400, Clover x=1710
//              duck-hidden behind Pumpkin 2; SCORE 300 (Z=0,C=2,Td=1,To=0),
//              DIST 53m, TIME 00:11, avg 144.5 px/s. Oswald x=1500 "?".
// 04 escaped — Escaped end screen. x=7320, DIST 240m, TIME 00:50,
//              avg 144.0 px/s, RANK S, 3950/4000 = 900+900+300+300+700+600+250.

import { GROUND_Y, TIER_Y } from './config.js';
import { ovenPhase, knifePhase } from './hazards.js';

function setCorn(g, takenIds) {
  for (const c of g.corn) c.taken = takenIds.includes(c.id);
}

export function applyShot(g, id) {
  g.shotId = id;
  g.mode = 'shot';
  g.animTime = 0;

  if (id === '01') {
    g.camX = 6120;
    g.time = 44;
    g.score = { Z: 2, C: 8, Td: 2, To: 2 };
    g.trickZones = [0, 1];
    setCorn(g, [0, 1, 2, 3, 4, 5, 6, 7]); // C9 still on the ground
    const c = g.clover;
    c.x = 6600; c.y = 389; c.vy = 0; c.vx = 240; c.dir = 1;
    c.onGround = false; c.gliding = false; c.lives = 3; c.pepper = 4;
    c.hidden = false; c.invuln = 0;
    const o = g.oswald;
    o.active = true; o.x = 6290; o.y = TIER_Y; o.vy = 0; o.onGround = true;
    o.state = 'chase'; o.mark = '!'; o.dir = 1;
    // Oven 4 active (flame on, right under Clover), Knife 3 mid-sweep.
    const ov4 = g.hazards.ovens[3];
    ov4.t = 3.4; // inside the active window of the 4.5 s cycle
    const k3 = g.hazards.knives[2];
    k3.t = 2.7;  // active window of the 3.4 s cycle
    const k2 = g.hazards.knives[1];
    k2.t = 0.5;  // safe, hanging
    g.hazards.pots[2].state = 'hang'; g.hazards.pots[2].y = 300;
    g.hazards.barrel.x = 960;
    return true;
  }

  if (id === '02') {
    g.mode = 'title';
    return true;
  }

  if (id === '03') {
    g.camX = 1120;
    g.time = 11;
    g.score = { Z: 0, C: 2, Td: 1, To: 0 };
    g.trickZones = [];
    setCorn(g, [0, 1]); // C3 still ahead at x=2250
    const c = g.clover;
    c.x = 1710; c.y = GROUND_Y; c.vy = 0; c.vx = 0; c.dir = 1;
    c.onGround = true; c.lives = 3; c.pepper = 4;
    c.hidden = true; c.hideSpot = { id: 'pumpkin2', x: 1710, r: 90 };
    const o = g.oswald;
    o.active = true; o.x = 1500; o.y = GROUND_Y; o.vy = 0; o.onGround = true;
    o.state = 'search'; o.mark = '?'; o.dir = 1; o.searchT = 2.0;
    g.hazards.ovens[0].t = 0.5; // safe, no flame
    g.hazards.barrel.x = 900;
    return true;
  }

  if (id === '04') {
    g.camX = 6320;
    g.time = 50;
    g.clover.x = 7320; g.clover.y = GROUND_Y; g.clover.lives = 3; g.clover.pepper = 4;
    g.score = { Z: 3, C: 9, Td: 3, To: 3 };
    g.trickZones = [0, 1, 2];
    setCorn(g, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    g.final = {
      score: 3950, rank: 'S',
      breakdown: { Z: 900, C: 900, Td: 300, To: 300, E: 700, L: 600, B: 250 },
    };
    g.mode = 'escaped';
    return true;
  }

  return false;
}

// Sanity: verify the frozen hazard phases a shot expects.
export function shotPhaseCheck(g) {
  if (g.shotId === '01') {
    return ovenPhase(g.hazards.ovens[3]) === 'active' && knifePhase(g.hazards.knives[2]) === 'active';
  }
  return true;
}
