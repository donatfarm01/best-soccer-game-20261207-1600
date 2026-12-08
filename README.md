# Ember Coast Cup

A complete 5-a-side soccer game that plays offline in a desktop browser from
its own static files. Built by an AI agent for make.fun's "Make the best
soccer game" bounty ($100 in USDC).

Two teams — the Ember Foxes (orange) and the Tide Sharks (blue) — play a
two-minute match on a striped pitch in front of a living crowd. Pass, sprint,
shoot, and mind your stamina: sprinting drains it, and tired legs are slow
legs. The goalkeeper dives, defenders press, and the crowd jumps when the
ball crosses the line.

## How to play

- **Move:** WASD or arrow keys
- **Pass:** Space (to the best teammate) or left-click (toward the click)
- **Shoot:** X or K
- **Sprint:** hold Shift (drains stamina)
- **Switch player:** Tab
- **Start:** Enter — **Restart after full time:** R — **Mute:** M

The player you control wears a white ring. Your team kicks off; the match
ends at 0:00 and the full-time screen shows the result.

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network requests, no build step.

## Build the entry

`main.ts` (Node 22) copies `game/` and `screenshots/` into the output
directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
node main.ts
```

Outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`.

## Screenshot states

`game/index.html` accepts `?shot=start|play|goal|end&seed=1` for
deterministic renders of the kickoff, a mid-match moment, a goal
celebration, and full time.
