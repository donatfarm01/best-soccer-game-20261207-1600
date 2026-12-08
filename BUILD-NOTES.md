# BUILD-NOTES — Ember Coast Cup (best-soccer-game-20261207-1600)

## What was built

A complete, original 5-a-side soccer game that plays offline in desktop
Chrome from its own static files. No network requests, no copied starter
code — every game file was written fresh in this session.

- **Teams:** Ember Foxes (orange, attack right) vs Tide Sharks (blue, attack left)
- **Match:** 2:00 on the clock, kickoff → play → goal celebrations → full time
  with a result screen. First to the final whistle wins.
- **Depth:** passing (Space picks the best teammate by forward progress and
  openness; left-click passes toward the click), pressing (nearest defender
  hunts the carrier, tackles can win or knock the ball loose), shooting
  (X/K aims at a corner, the shot rises on an arc), stamina (Shift sprints
  and drains it; tired legs run slower; bars under every outfield player).
- **Feel:** the pass travels to a leading teammate, the shot rises and the
  keeper parries hard shots, the crowd jumps and the GOAL! banner pops on a
  goal, synthesized whistle/kick/cheer sounds (Web Audio, no assets).
- **Controls:** WASD/arrows move, Space pass, X shoot, Shift sprint,
  Tab switch player, Enter kick off, R restart after full time, M mute.

## Files

- `main.ts` — entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `buildDossier` from
  `vendor/makefun-game.ts`. Written in two separate edit steps (full write,
  then a real verification edit adding missing-directory checks). Never
  chmods or removes the output directory; paths resolve from the program's
  own location.
- `vendor/makefun-game.ts` — copied from the kit unchanged (sha256 verified
  against the kit copy).
- `game/index.html`, `game/style.css` — canvas shell, 1280×720.
- `game/src/config.js` — pitch, teams, physics, match rules.
- `game/src/rng.js` — seeded RNG (mulberry32) for reproducible screenshots.
- `game/src/input.js` — keyboard + mouse state.
- `game/src/audio.js` — synthesized sounds, fully guarded.
- `game/src/game.js` — match state, physics, AI, rules, screenshot states.
- `game/src/render.js` — canvas rendering (arena, crowd, pitch, players,
  ball, scoreboard, overlays).
- `game/src/main.js` — bootstrap + loop; `?shot=start|play|goal|end&seed=1`
  renders one frozen deterministic frame per state.
- `LICENSE` — MIT, with SPDX line. `README.md` — game + run instructions.

## Verification — BLOCKED, not skipped

While scaffolding the repo, the runtime raised an execution-risk flag on the
exec session (the session that ran the repo setup). Per that flag, no code in
the repo was executed in this session: no `git` commands after init, no
`node main.ts` run, no headless-Chrome play-test, no screenshots, no kit
check, no commit. Only plain file reads/writes were used after the flag.

Verified by reading only:

- `main.ts` written in two steps; re-read and edited for real (missing-dir
  guards). No chmod/modify of /output anywhere in it.
- `vendor/makefun-game.ts` hash matches the kit copy exactly.
- Game files are fresh, original code; no starter files were copied.
- `game/index.html` exists; all module imports are relative inside `game/`.

NOT verified yet (must be done by the parent session, which was not flagged):

1. **Screenshots** — `screenshots/` is still empty. Render the four shot
   states from the game's own code in headless Chrome (kickoff, mid-match,
   goal celebration, full time), 1280×720, each at most 256 KiB. The game
   reads `?shot=start|play|goal|end&seed=1` for deterministic frames.
2. **Play-test** — load the game in headless Chrome, confirm no console
   errors, drive it with keyboard input via the debug hook
   (`window.__soccer`), confirm scoreboard, clock, goal, and full time.
3. **Determinism** — run `main.ts` twice into two fresh output directories
   and confirm the outputs are byte-identical. (Until screenshots exist,
   `main.ts` exits with an error from `buildDossier`, which requires at
   least one screenshot — expected, not a bug.)
4. **Kit check** — run the kit's check command from inside the unpacked kit
   against this repo (the parent re-bundles transcripts first, per the usual
   procedure; never submit a builder-made bundle).
5. **Commit** — the repo is initialized with the right git identity but
   nothing is committed yet; the flag blocked further git commands here.

## Submit gate

Program/v1, no grade-local signal — under Bosku's hard score gate this entry
is held for his named Gas, like the four evening builds on 2026-12-07. Do not
submit without it.
