// Baste & Bolt: Thanksgiving Escape — main.js
// Game loop, state machine, scoring events, camera, self-test autopilot.
// 60 FPS fixed step (dt = 1/60). 100% offline: no network requests.

import { W, H, START_X, EXIT_X, TIME_LIMIT, CLOVER, OSWALD } from './config.js';
import { createInput } from './input.js';
import { createTurkey, updateTurkey } from './turkey.js';
import { createFarmer, updateFarmer, stunFarmer } from './farmer.js';
import { createHazards, updateHazards, hazardHit, checkDodges } from './hazards.js';
import { CORN, CHECKPOINTS, zoneAt } from './world.js';
import { liveScore, finalScore, rankFor, fmtDist } from './scoring.js';
import { createAudio } from './audio.js';
import { draw } from './renderer.js';
import { applyShot } from './shots.js';

const DT = 1 / 60;

function newGame() {
  return {
    mode: 'title',
    time: 0, animTime: 0, camX: 0,
    clover: createTurkey(),
    oswald: createFarmer(),
    hazards: createHazards(),
    corn: CORN.map((c) => ({ ...c, taken: false })),
    score: { Z: 0, C: 0, Td: 0, To: 0 },
    trickZones: [],
    pepperShots: [],
    checkpointsHit: [false, false],
    paused: false, muted: false,
    final: null, uiButtons: [], shotId: null,
  };
}

let g = newGame();
let input = null;
let audio = null;
let canvas = null, ctx = null;

function sfx(name) { if (audio) audio.play(name); }

function firePepper(x, y, dir) {
  g.pepperShots.push({ x, y, dir, life: 1.2 });
}

function hurt(sourceX, kind) {
  const c = g.clover;
  if (c.invuln > 0 || g.mode !== 'play') return;
  c.lives -= 1;
  c.invuln = CLOVER.invulnTime;
  c.hurtT = 0.3;
  c.x += (c.x < sourceX ? -1 : 1) * CLOVER.knockback;
  c.x = Math.max(30, Math.min(7580, c.x));
  sfx('hurt');
  if (c.lives <= 0) {
    g.mode = 'caught';
    g.final = null;
    sfx('caught');
  }
}

function awardTrick(cause) {
  const z = zoneAt(g.clover.x);
  if (g.trickZones.includes(z)) return;
  g.trickZones.push(z);
  if (g.score.To < 3) g.score.To += 1;
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'trick') awardTrick(ev.cause);
    else if (ev.type === 'hide') { /* Duck-hide broke the chase; the farmer handles the rest. */ }
    else if (ev.type === 'pot-landed') {
      const p = ev.pot, o = g.oswald;
      if (o.active && Math.abs(o.x - p.x) < 70 && Math.abs(o.y - 600) < 120) {
        stunFarmer(o, OSWALD.potStun, { events: g._events });
        sfx('stun');
      }
    }
  }
}

function update(dt) {
  g.animTime += dt;
  if (g.mode !== 'play') return;
  if (g.paused) return;
  g.time += dt;
  if (g.time >= TIME_LIMIT) {
    g.mode = 'caught'; g.final = null; sfx('caught');
    return;
  }

  const c = g.clover, o = g.oswald;
  g._events = [];
  const tctx = { input, sfx, firePepper, events: g._events };
  updateTurkey(c, dt, tctx);
  updateFarmer(o, dt, { clover: c, sfx, events: g._events });
  updateHazards(g.hazards, dt, { clover: c, sfx, events: g._events });

  // Pepper shots.
  for (const s of g.pepperShots) {
    s.x += s.dir * CLOVER.pepperSpeed * dt;
    s.life -= dt;
    if (o.active && Math.abs(s.x - o.x) < 50 && Math.abs(s.y - (o.y - 55)) < 70) {
      stunFarmer(o, OSWALD.pepperStun, { events: g._events });
      s.life = 0;
      sfx('stun');
    }
  }
  g.pepperShots = g.pepperShots.filter((s) => s.life > 0 && s.x > 0 && s.x < 7600);

  // Corn pickup.
  for (const corn of g.corn) {
    if (!corn.taken && Math.abs(c.x - corn.x) < 42 && Math.abs((c.y - 36) - corn.y) < 62) {
      corn.taken = true;
      g.score.C = Math.min(9, g.score.C + 1);
      sfx('corn');
    }
  }

  // Checkpoints: +1 zone, +1 pepper charge (cap 4).
  for (const cp of CHECKPOINTS) {
    const idx = cp.id;
    if (!g.checkpointsHit[idx] && c.x >= cp.x) {
      g.checkpointsHit[idx] = true;
      g.score.Z = Math.min(3, g.score.Z + 1);
      c.pepper = Math.min(CLOVER.pepperMax, c.pepper + 1);
      sfx('checkpoint');
    }
  }

  // Dodge bonuses.
  checkDodges(g.hazards, c, () => {
    if (g.score.Td < 3) g.score.Td += 1;
  });

  // Hazard damage.
  const hit = hazardHit(g.hazards, c);
  if (hit) {
    if (hit.ref) hit.ref.hit = true;
    const srcX = hit.kind === 'oven' ? hit.ref.cx
      : hit.kind === 'knife' ? hit.ref.x
      : hit.kind === 'barrel' ? g.hazards.barrel.x : c.x;
    hurt(srcX, hit.kind);
  }

  // Oswald catches Clover.
  if (o.active && o.state !== 'stunned' && c.invuln <= 0 && !c.hidden) {
    const gap = Math.abs(o.x - c.x);
    if (gap < OSWALD.catchDist && Math.abs(o.y - c.y) < 70) hurt(o.x, 'farmer');
  }

  handleEvents(g._events);

  // Escape!
  if (c.x >= EXIT_X) {
    g.mode = 'escaped';
    g.score.Z = 3;
    const score = finalScore(g.score, g.time, c.lives);
    const t = g.time;
    const B = Math.max(0, 300 - 10 * Math.max(0, Math.ceil(t) - 45));
    g.final = {
      score, rank: rankFor(score),
      breakdown: {
        Z: 300 * g.score.Z, C: 100 * g.score.C, Td: 100 * g.score.Td,
        To: 100 * g.score.To, E: 700, L: 200 * c.lives, B,
      },
    };
    sfx('escape');
    return;
  }

  // Camera follows Clover, clamped to the world.
  const target = Math.max(0, Math.min(7600 - W, c.x - 480));
  g.camX += (target - g.camX) * Math.min(1, dt * 6);
  if (Math.abs(target - g.camX) < 0.5) g.camX = target;
}

function handleClick(click) {
  if (!click) return;
  for (const b of g.uiButtons) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      sfx('click');
      if (b.id === 'play' || b.id === 'again' || b.id === 'retry') {
        g = newGame();
        g.mode = 'play';
        audio.unlock();
      } else if (b.id === 'title') {
        g = newGame();
        g.mode = 'title';
      }
      return;
    }
  }
}

function frame(tNow) {
  requestAnimationFrame(frame);
  if (g.shotId) { draw(ctx, g); return; } // frozen screenshot state
  if (input.wasPressed('pause') && (g.mode === 'play')) g.paused = !g.paused;
  if (input.wasPressed('mute')) {
    g.muted = !g.muted;
    audio.setMuted(g.muted);
  }
  const click = input.takeClick();
  if (click) handleClick(click);
  if (g.mode === 'title' && input.wasPressed('jump')) {
    g.mode = 'play';
    audio.unlock();
  }
  update(DT);
  draw(ctx, g);
}

// ---------------- Self-test autopilot (?selftest=1) ----------------
// Runs the real simulation headlessly with scripted inputs and writes the
// result into <pre id="selftest"> so a headless --dump-dom can read it.
function selfTest() {
  const out = { steps: 0, escaped: false, time: 0, score: 0, lives: 0, corn: 0, dist: 0, log: [] };
  const sim = newGame();
  sim.mode = 'play';
  const fake = createInput();
  const held = new Set(['right']);
  const pressed = new Set();
  const steps = 90 * 60;
  for (let i = 0; i < steps; i++) {
    const c = sim.clover, hz = sim.hazards;
    pressed.clear();
    let wantJump = false, wantRoll = false, slow = false;
    const ovenPhaseAt = (o) => ((o.t % 4.5) + 4.5) % 4.5;
    const knifePhaseAt = (k) => ((k.t % 3.4) + 3.4) % 3.4;
    // Ovens: jump on top only if the flame stays off through the crossing
    // (jump 0.5 s + run across 0.7 s < flame start at phase 3.2).
    // Otherwise creep forward slowly so arrival lines up with a safe phase.
    for (const o of hz.ovens) {
      const d = o.cx - c.x;
      if (d > -40 && d < 260 && c.onGround) {
        if (ovenPhaseAt(o) < 2.0 && d < 150) wantJump = true;
        else if (d < 260) slow = true;
      }
      // Already standing on an oven top: keep running right, never wait.
      if (c.y <= 500 && Math.abs(c.x - o.cx) < 90) slow = false;
    }
    // Apple barrels (solid blocks): jump over / onto them.
    for (const s of [{ x: 3180 }, { x: 4080 }]) {
      const d = s.x - c.x;
      if (d > 0 && d < 130 && c.onGround) wantJump = true;
    }
    // Rolling cider barrel: jump over it.
    const b = hz.barrel;
    if (Math.abs(b.x - c.x) < 150 && c.onGround) wantJump = true;
    // Knives: sweep -> roll under while the blade is down; drop -> creep
    // until the blade is safely hanging, then walk through.
    for (const k of hz.knives) {
      const d = k.x - c.x;
      if (d > 0 && d < 170) {
        const ph = knifePhaseAt(k);
        if (k.kind === 'sweep') {
          if (ph >= 2.5) wantRoll = true;
        } else if (ph >= 1.8) slow = true;
      }
    }
    if (sim.oswald.active && sim.oswald.state === 'chase' && Math.abs(sim.oswald.x - c.x) < 200 && c.pepper > 0 && c.pepperCd <= 0) {
      pressed.add('pepper');
    }
    if (slow) {
      // Creep: hold right 1 frame in 3 (~80 px/s) to time the hazard.
      if (i % 3 === 0) held.add('right'); else held.delete('right');
    } else held.add('right');
    if (wantJump) pressed.add('jump');
    if (wantRoll) pressed.add('down');
    if (!c.onGround && c.vy > 0 && c.glideT > 0) held.add('glide'); else held.delete('glide');
    fake.inject(held, pressed);
    // Swap the live game in, step once, swap back.
    const keep = g; g = sim;
    const saveInput = input; input = fake;
    update(DT);
    input = saveInput; g = keep;
    out.steps = i + 1;
    if (sim.mode === 'escaped') { out.escaped = true; break; }
    if (sim.mode === 'caught') { out.log.push('caught at t=' + sim.time.toFixed(1) + ' lives=0 x=' + Math.floor(c.x)); break; }
    if (i % 600 === 0) out.log.push('t=' + sim.time.toFixed(0) + ' x=' + Math.floor(c.x) + ' lives=' + c.lives + ' C=' + sim.score.C);
  }
  out.time = +sim.time.toFixed(2);
  out.score = sim.final ? sim.final.score : liveScore(sim.score);
  out.lives = sim.clover.lives;
  out.corn = sim.score.C;
  out.dist = fmtDist(sim.clover.x);
  out.rank = sim.final ? sim.final.rank : null;
  out.breakdown = sim.final ? sim.final.breakdown : null;
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = JSON.stringify(out);
  document.body.appendChild(pre);
  return out;
}

// ---------------- Boot ----------------
function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  input = createInput();
  input.attach(canvas);
  audio = createAudio();

  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot && applyShot(g, shot)) {
    // Frozen deterministic state; render loop draws it as-is.
    draw(ctx, g);
    requestAnimationFrame(frame);
    return;
  }
  if (params.get('selftest') === '1') {
    selfTest();
    draw(ctx, g);
    return;
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
