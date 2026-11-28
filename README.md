[![Baste & Bolt: Thanksgiving Escape](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/Junior-Coding-ID/turkey-run-game-v4/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/Junior-Coding-ID/turkey-run-game-v4/reward.svg)](https://make.fun/c/turkey-run-game-01)

# Baste & Bolt: Thanksgiving Escape

> “Dodge the knife. Duck the oven. Bolt for the woods.”

A 2D side-view multi-tier action-stealth platformer. Clover the turkey has 90 seconds to run 240 m from the farmyard, through the barn and pantry, across the roasting kitchen, and out the backdoor — while Oswald the farmer hunts him with a lantern, carving knives sweep, and four ovens breathe fire at 450°F.

## How to play

- **Run** to the backdoor at the far right (240 m). Touch a checkpoint to bank the zone and gain +1 pepper charge.
- **Jump** onto haystacks, the fence loft, the pantry beam, and the kitchen counters — the upper route dodges the ground hazards but crosses the oven flames.
- **Tuck-roll** (S / ↓) under the sweeping carving knives: a rolling turkey is only 36 px tall and clears the blade by 8 px.
- **Glide** (hold Shift in the air) to stretch a jump and float down safely.
- **Duck-hide** (hold S / ↓ while stopped behind a pumpkin, the haystack, or a table cover) to break Oswald's line of sight.
- **Pepper-pop** (F) to stun Oswald for 1.8 s — or drop a hanging copper pot on him for a 2.4 s stun.
- You have **3 plumes** (lives). A hit costs one plume, 1.4 s of invulnerability, and a 120 px knockback. Lose all three, or run out of time, and you are caught.

## Controls

| Key | Action |
| --- | --- |
| ← / → or A / D | Move |
| ↑ / W / Space | Jump |
| Shift (hold, in air) | Glide (max 0.90 s) |
| S / ↓ | Tuck-roll (0.35 s) / hold to duck-hide |
| F or X | Pepper-pop (4 charges, +1 per checkpoint) |
| P | Pause · M | Mute |

Mouse: click PLAY / RETRY / PLAY AGAIN / TITLE.

## Score (max 4,000)

`S = 300Z + 100C + 100Td + 100To + E × (700 + 200L + B(t))`

- **Z** — zones finished (max 3 × 300 = 900)
- **C** — corn collected (max 9 × 100 = 900)
- **Td** — hazards dodged, once per hazard (max 3 × 100 = 300)
- **To** — tricks on Oswald, once per zone (max 3 × 100 = 300)
- **E** — escape bonus 700, **L** — 200 per plume left (max 600)
- **B(t)** — time bonus `max(0, 300 − 10 × max(0, ⌈t⌉ − 45))` (max 300)

Ranks: **S** ≥ 3,400 · **A** ≥ 2,700 · **B** ≥ 1,900 · **C** < 1,900.

Example perfect run: 900 + 900 + 300 + 300 + 700 + 600 + 250 (50 s) = **3,950 — Rank S**.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
node main.ts         # builds /output (or $MAKEFUN_OUTPUT_DIR) + dossier.json
```

100% offline: no network requests, no external assets — all art is procedural Canvas, all sound is synthesised WebAudio. Keyboard + mouse only.

## License

MIT — see [LICENSE](LICENSE).
