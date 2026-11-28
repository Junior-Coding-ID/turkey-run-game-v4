// Baste & Bolt — turkey.js
// Clover the turkey. 68x72 standing, 68x36 rolling.
// Run 240 px/s, jump vy -560 / g 1400 (112 px, 0.80 s air), glide g 320
// (vy max 110, max 0.90 s), tuck-roll 340 px/s x 0.35 s, cooldown 1.40 s
// after the roll ends (1.75 s cycle). Roll hitbox y 564..600 clears the
// knife blade at y 524..556 by 8 px. No invulnerability while rolling.

import { CLOVER, GROUND_Y, SLICK, START_X } from './config.js';
import { physicsStep, blockHorizontal, levelOf, hideSpotNear, platformUnder } from './world.js';

export function createTurkey() {
  return {
    x: START_X, y: GROUND_Y, vy: 0, w: CLOVER.w, h: CLOVER.h,
    vx: 0, dir: 1, onGround: true, ground: null,
    rollT: 0, rollCd: 0, glideT: CLOVER.glideMax, gliding: false,
    duckT: 0, hidden: false, hideSpot: null,
    pepper: CLOVER.pepperMax, pepperCd: 0,
    lives: CLOVER.lives, invuln: 0,
    anim: 0, hurtT: 0,
  };
}

// `ctx` = { input, sfx, firePepper(x, y, dir), events[] }
// `world` = { hazards } for slick query. Returns events via ctx.events.
export function updateTurkey(t, dt, ctx) {
  const inp = ctx.input;
  const inSlick = t.onGround && t.y >= GROUND_Y - 1 && t.x >= SLICK.x0 && t.x <= SLICK.x1;

  // --- Duck-hide: hold Down while stopped near a hide spot ---
  const spot = hideSpotNear(t.x);
  const wantHide = inp.held('down') && Math.abs(t.vx) < 20 && t.onGround && spot && t.rollT <= 0;
  if (wantHide) {
    t.duckT += dt;
    if (t.duckT >= CLOVER.duckHideTime && !t.hidden) {
      t.hidden = true; t.hideSpot = spot;
      ctx.events.push({ type: 'hide', spot });
    }
  } else {
    t.duckT = 0;
    if (t.hidden && (inp.held('left') || inp.held('right') || inp.wasPressed('jump'))) {
      t.hidden = false; t.hideSpot = null;
    }
  }
  if (t.hidden) {
    t.vx = 0; t.anim += dt;
    if (t.invuln > 0) t.invuln -= dt;
    return; // hidden: no movement, no physics
  }

  // --- Roll: S / Down pressed while moving (or standing) ---
  if (inp.wasPressed('down') && t.rollCd <= 0 && t.rollT <= 0 && t.onGround) {
    t.rollT = CLOVER.rollTime;
    ctx.sfx('roll');
  }
  const rolling = t.rollT > 0;
  if (t.rollT > 0) {
    t.rollT -= dt;
    if (t.rollT <= 0) t.rollCd = CLOVER.rollCooldown;
  }
  if (t.rollCd > 0) t.rollCd -= dt;

  // --- Horizontal movement ---
  let target = 0;
  if (inp.held('left')) { target = -1; t.dir = -1; }
  if (inp.held('right')) { target = 1; t.dir = 1; }
  const maxSpeed = rolling ? CLOVER.rollSpeed : (inSlick ? SLICK.speed : CLOVER.runSpeed);
  const accel = inSlick ? 500 : 2600;
  if (rolling) {
    t.vx = t.dir * CLOVER.rollSpeed;
  } else if (target !== 0) {
    const want = target * maxSpeed;
    const d = want - t.vx;
    const step = accel * dt;
    t.vx += Math.max(-step, Math.min(step, d));
  } else {
    // Friction: slick slides, normal ground stops fast.
    const f = inSlick ? 120 : 2400;
    const s = f * dt;
    t.vx = Math.abs(t.vx) <= s ? 0 : t.vx - Math.sign(t.vx) * s;
  }
  t.x = blockHorizontal(t, t.x + t.vx * dt);

  // --- Jump / glide ---
  if (inp.wasPressed('jump') && t.onGround && !rolling) {
    t.vy = CLOVER.jumpVy;
    t.onGround = false;
    t.glideT = CLOVER.glideMax;
    ctx.sfx('jump');
  }
  t.gliding = false;
  if (!t.onGround && inp.held('glide') && t.glideT > 0 && t.vy > -80) {
    t.gliding = true;
    t.glideT -= dt;
  }
  const g = t.gliding ? CLOVER.glideGravity : CLOVER.gravity;
  physicsStep(t, dt, g);
  if (t.gliding && t.vy > CLOVER.glideMaxVy) t.vy = CLOVER.glideMaxVy;

  // --- Pepper-pop: F / X ---
  if (t.pepperCd > 0) t.pepperCd -= dt;
  if (inp.wasPressed('pepper') && t.pepper > 0 && t.pepperCd <= 0) {
    t.pepper -= 1;
    t.pepperCd = CLOVER.pepperCooldown;
    ctx.firePepper(t.x + t.dir * 40, t.y - 40, t.dir);
    ctx.sfx('pepper');
  }

  if (t.invuln > 0) t.invuln -= dt;
  if (t.hurtT > 0) t.hurtT -= dt;
  t.anim += dt;
  t.h = rolling ? CLOVER.rollH : CLOVER.h;
}

export function turkeyLevel(t) { return levelOf(t.y); }
export function turkeyPlatform(t) { return platformUnder(t.x); }
