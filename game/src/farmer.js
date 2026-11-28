// Baste & Bolt — farmer.js
// Oswald the farmer. 82x110 standing, 82x82 stooped.
// States: prowl (115 px/s, lantern cone 240 px, "?"), search (2.5 s),
// chase ("!", 210 px/s, LOS <= 320 px), catch-up (255 px/s when the gap
// is > 420 px, back to 210 at <= 320 px), corner / cut-off (235 px/s in
// zone 3 at x >= 6600), stunned (pepper 1.8 s, pot 2.4 s).
// Movement between ground and tier-2 uses ONLY the fixed NAV_LINKS in
// world.js — no dynamic pathfinding. Oswald jumps at a link's upX when
// Clover is on that platform, and walks off the platform's down edge
// when Clover is back on the ground.

import { OSWALD, CLOVER, GROUND_Y } from './config.js';
import { physicsStep, blockHorizontal, levelOf, platformUnder, NAV_LINKS, PLATFORMS } from './world.js';

export function createFarmer() {
  return {
    x: OSWALD.startX, y: GROUND_Y, vy: 0, w: OSWALD.w, h: OSWALD.h,
    vx: 0, dir: 1, onGround: true, ground: null,
    state: 'idle', // idle | prowl | search | chase | stunned
    stateT: 0, searchT: 0, stunT: 0, catching: false,
    losLostT: 0, active: false, sawHide: false, anim: 0,
    mark: null, // '?' or '!' shown above his head
  };
}

function platformOf(o) { return o.y <= 550 ? platformUnder(o.x) : null; }

// ctx = { clover, sfx, events[] }
export function updateFarmer(o, dt, ctx) {
  const c = ctx.clover;
  o.anim += dt;

  if (!o.active) {
    if (c.x >= OSWALD.activateX) {
      o.active = true; o.state = 'prowl'; o.stateT = 0;
      ctx.events.push({ type: 'oswald-active' });
    } else {
      return; // still off-stage at x=0
    }
  }

  if (o.stunT > 0) {
    o.stunT -= dt;
    o.vx = 0; o.mark = null;
    if (o.stunT <= 0) { o.state = 'search'; o.searchT = OSWALD.searchTime; o.mark = '?'; }
    physicsStep(o, dt, CLOVER.gravity);
    return;
  }

  const dx = c.x - o.x;
  const gap = Math.abs(dx);
  const sameLevel = levelOf(c.y) === levelOf(o.y);
  const los = gap <= OSWALD.chaseLos && Math.abs(c.y - o.y) < 120 && !c.hidden;

  // --- State transitions ---
  if (o.state === 'search') {
    o.searchT -= dt;
    o.vx = 0; o.mark = '?';
    if (o.searchT <= 0) { o.state = 'prowl'; o.mark = null; }
    if (los && gap <= OSWALD.chaseLos) { o.state = 'chase'; o.mark = '!'; o.losLostT = 0; }
  } else if (o.state === 'chase') {
    o.mark = '!';
    if (!los) {
      o.losLostT += dt;
      if (o.losLostT > 1.0) {
        // Lost him: fall back to searching where he vanished.
        o.state = 'search'; o.searchT = OSWALD.searchTime; o.mark = '?';
        ctx.events.push({ type: 'trick', cause: 'lost' });
      }
    } else o.losLostT = 0;
  } else { // prowl / idle
    o.mark = null;
    if (los) { o.state = 'chase'; o.mark = '!'; o.losLostT = 0; }
  }

  // --- Speed by state (catch-up hysteresis: 255 while gap > 420,
  // back to 210 once the gap closes to <= 320) ---
  let speed = 0;
  if (o.state === 'prowl') speed = OSWALD.prowlSpeed;
  else if (o.state === 'chase') {
    if (gap > OSWALD.catchUpGap) o.catching = true;
    else if (gap <= OSWALD.catchUpBack) o.catching = false;
    speed = o.catching ? OSWALD.catchUpSpeed : OSWALD.chaseSpeed;
    if (o.x >= OSWALD.cornerX && c.x >= OSWALD.cornerX) speed = OSWALD.cornerSpeed; // cut-off, zone 3
  }

  // --- Steering: chase the turkey, or use a nav-link to change level ---
  let moveDir = dx >= 0 ? 1 : -1;
  const cloverLevel = levelOf(c.y);
  const myLevel = levelOf(o.y);
  let wantJump = false;

  if (o.state === 'chase' || o.state === 'prowl') {
    if (cloverLevel === 1 && myLevel === 0) {
      // Need UP: find the platform Clover stands on, run to its nav-link.
      const plat = platformUnder(c.x) || nearestPlatformAhead(o.x, moveDir);
      if (plat) {
        const link = NAV_LINKS.find((l) => l.plat === plat.id);
        if (link) {
          const upX = link.upX;
          moveDir = upX >= o.x ? 1 : -1;
          if (Math.abs(o.x - upX) < 10 && o.onGround) wantJump = true;
          // If Clover left the platform, give up the climb.
          if (cloverLevel === 0) { /* fall through to normal chase */ }
        }
      }
    } else if (cloverLevel === 0 && myLevel === 1) {
      // Need DOWN: walk to the nearest edge of my platform, then off it.
      const plat = platformOf(o);
      if (plat) {
        const edgeX = Math.abs(c.x - plat.x1) < Math.abs(c.x - plat.x2) ? plat.x1 : plat.x2;
        moveDir = edgeX >= o.x ? 1 : -1;
        // Walking off the edge is automatic: no ground past the platform.
      }
    }
  }

  if (o.state === 'search') moveDir = 0;
  o.dir = moveDir !== 0 ? moveDir : o.dir;
  o.vx = moveDir * speed;

  if (wantJump) { o.vy = CLOVER.jumpVy; o.onGround = false; }
  o.x = blockHorizontal(o, o.x + o.vx * dt);
  physicsStep(o, dt, CLOVER.gravity);
  o.x = Math.max(0, Math.min(7580, o.x));
}

// Stun Oswald (pepper-pop 1.8 s / falling pot 2.4 s). Counts as a trick
// if he was chasing: the game awards the per-zone trick bonus.
export function stunFarmer(o, seconds, ctx) {
  o.stunT = seconds;
  o.state = 'stunned';
  if (ctx && ctx.events) ctx.events.push({ type: 'trick', cause: seconds > 2 ? 'pot' : 'pepper' });
}

function nearestPlatformAhead(x, dir) {
  let best = null, bestD = Infinity;
  for (const p of PLATFORMS) {
    const d = dir > 0 ? p.x1 - x : x - p.x2;
    if (d >= -20 && d < bestD) { best = p; bestD = d; }
  }
  return best;
}
