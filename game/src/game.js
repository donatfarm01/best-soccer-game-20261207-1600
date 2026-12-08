// Ember Coast Cup — match state, physics, AI and rules.
// 5-a-side: FOX (orange) attacks to the right, SHK (blue) attacks to the left.
// A two-minute match: kickoff, goals, celebrations, full time.

import {
  CANVAS_W,
  CANVAS_H,
  PITCH,
  GOAL,
  MATCH_SECONDS,
  TEAMS,
  PLAYER_R,
  BALL_R,
  TEAM_SIZE,
  WALK_SPEED,
  SPRINT_MULT,
  STAMINA_MAX,
  STAMINA_DRAIN,
  STAMINA_REGEN,
  BALL_FRICTION,
  BALL_MAX_SPEED,
  PASS_SPEED,
  SHOT_SPEED,
  DRIBBLE_OFFSET,
  FORMATION,
  CELEBRATE_SECONDS,
  KICKOFF_SECONDS,
} from './config.js';
import { mulberry32, range, pick } from './rng.js';

export function goalCenterY() {
  return PITCH.y + PITCH.h / 2;
}
export function goalTop() {
  return goalCenterY() - GOAL.mouth / 2;
}
export function goalBottom() {
  return goalCenterY() + GOAL.mouth / 2;
}
export function pitchCenterX() {
  return PITCH.x + PITCH.w / 2;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function attackDir(teamKey) {
  return teamKey === 'FOX' ? 1 : -1;
}
function ownGoalX(teamKey) {
  return teamKey === 'FOX' ? PITCH.x : PITCH.x + PITCH.w;
}
function oppGoalX(teamKey) {
  return teamKey === 'FOX' ? PITCH.x + PITCH.w : PITCH.x;
}
function formationPos(teamKey, idx) {
  const f = FORMATION[idx];
  const fx = teamKey === 'FOX' ? f.x : 1 - f.x;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.y * PITCH.h };
}

const CROWD_COLORS = ['#f97316', '#0ea5e9', '#f8fafc', '#facc15', '#ef4444', '#a78bfa', '#94a3b8'];

function buildCrowd(rng) {
  const dots = [];
  const push = (x, y) => {
    dots.push({
      x: x + range(rng, -3, 3),
      y: y + range(rng, -3, 3),
      c: pick(rng, CROWD_COLORS),
      ph: rng() * Math.PI * 2,
    });
  };
  for (let y = 16; y < PITCH.y - 14; y += 15) {
    for (let x = 16; x < CANVAS_W - 10; x += 15) push(x, y);
  }
  for (let y = PITCH.y + PITCH.h + 18; y < CANVAS_H - 12; y += 15) {
    for (let x = 16; x < CANVAS_W - 10; x += 15) push(x, y);
  }
  for (let x = 14; x < PITCH.x - 14; x += 15) {
    for (let y = PITCH.y + 10; y < PITCH.y + PITCH.h - 8; y += 15) push(x, y);
  }
  for (let x = PITCH.x + PITCH.w + 18; x < CANVAS_W - 12; x += 15) {
    for (let y = PITCH.y + 10; y < PITCH.y + PITCH.h - 8; y += 15) push(x, y);
  }
  return dots;
}

function makePlayer(teamKey, idx, x, y) {
  return {
    team: teamKey,
    idx,
    num: idx + 1,
    role: FORMATION[idx].role,
    x,
    y,
    vx: 0,
    vy: 0,
    face: teamKey === 'FOX' ? 0 : Math.PI,
    stamina: STAMINA_MAX,
    stealCd: 0,
    aiT: 0,
    homeX: x,
    homeY: y,
  };
}

export function createMatch(seed) {
  const rng = mulberry32(seed);
  const players = [];
  for (const teamKey of ['FOX', 'SHK']) {
    for (let i = 0; i < TEAM_SIZE; i++) {
      const p = formationPos(teamKey, i);
      players.push(makePlayer(teamKey, i, p.x, p.y));
    }
  }
  const match = {
    seed,
    rng,
    players,
    ball: {
      x: pitchCenterX(),
      y: goalCenterY(),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      owner: null,
      passTo: null,
      noTrap: 0,
      trail: [],
    },
    score: { FOX: 0, SHK: 0 },
    clock: MATCH_SECONDS,
    phase: 'title',
    phaseT: 0,
    controlled: null,
    excitement: 0,
    lastGoal: null,
    events: [],
    crowd: buildCrowd(rng),
    switchCd: 0,
    frozen: false,
  };
  resetKickoff(match, 'FOX');
  match.phase = 'title';
  match.phaseT = 0;
  return match;
}

function resetKickoff(match, kickingTeam) {
  for (const p of match.players) {
    const home = formationPos(p.team, p.idx);
    p.x = home.x;
    p.y = home.y;
    p.vx = 0;
    p.vy = 0;
    p.face = p.team === 'FOX' ? 0 : Math.PI;
    p.stealCd = 0;
    p.aiT = 0;
    p.homeX = home.x;
    p.homeY = home.y;
  }
  const st = match.players.find((p) => p.team === kickingTeam && p.role === 'ST');
  const b = match.ball;
  b.x = pitchCenterX();
  b.y = goalCenterY();
  b.z = 0;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
  b.owner = st ?? null;
  b.passTo = null;
  b.noTrap = 0;
  b.trail = [];
  if (st) {
    st.x = pitchCenterX() - (kickingTeam === 'FOX' ? 26 : -26);
    st.y = goalCenterY();
    st.face = kickingTeam === 'FOX' ? 0 : Math.PI;
  }
  match.controlled = match.players.find((p) => p.team === 'FOX' && p.role === 'ST') ?? null;
  match.phase = 'kickoff';
  match.phaseT = 0;
}

export function drainEvents(match) {
  return match.events.splice(0, match.events.length);
}

export function resultText(match) {
  if (match.score.FOX > match.score.SHK) return 'Ember Foxes win the Ember Coast Cup!';
  if (match.score.SHK > match.score.FOX) return 'Tide Sharks take the Ember Coast Cup.';
  return 'Dead level — a draw after two breathless minutes.';
}

export function chooseControlled(match) {
  const ball = match.ball;
  if (ball.owner && ball.owner.team === 'FOX') return ball.owner;
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== 'FOX' || p.role === 'GK') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nextControlled(match) {
  const cands = match.players
    .filter((p) => p.team === 'FOX' && p.role !== 'GK')
    .sort(
      (a, b) =>
        dist(a.x, a.y, match.ball.x, match.ball.y) -
        dist(b.x, b.y, match.ball.x, match.ball.y),
    );
  if (!cands.length) return match.controlled;
  const i = cands.indexOf(match.controlled);
  return cands[(i + 1) % cands.length] ?? cands[0];
}

function movePlayer(p, tx, ty, dt, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  let speed = WALK_SPEED;
  let wantSprint = false;
  if (sprint && p.stamina > 1 && d > 8) {
    speed *= SPRINT_MULT;
    wantSprint = true;
  }
  if (p.stamina < 25) speed *= 0.85;
  if (d > 4) {
    const vx = (dx / d) * speed;
    const vy = (dy / d) * speed;
    const k = Math.min(1, dt * 10);
    p.vx += (vx - p.vx) * k;
    p.vy += (vy - p.vy) * k;
    p.face = Math.atan2(p.vy, p.vx);
  } else {
    p.vx *= Math.max(0, 1 - dt * 8);
    p.vy *= Math.max(0, 1 - dt * 8);
  }
  p.x = clamp(p.x + p.vx * dt, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  if (wantSprint) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
}

function updateBall(match, dt) {
  const b = match.ball;
  if (b.noTrap > 0) b.noTrap -= dt;
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + Math.cos(o.face) * DRIBBLE_OFFSET;
    b.y = o.y + Math.sin(o.face) * DRIBBLE_OFFSET;
    b.z = 0;
    b.vx = o.vx;
    b.vy = o.vy;
    b.vz = 0;
  } else {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const damp = Math.exp(-BALL_FRICTION * dt);
    b.vx *= damp;
    b.vy *= damp;
    if (b.z > 0 || b.vz !== 0) {
      b.vz -= 520 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = Math.abs(b.vz) > 60 ? -b.vz * 0.45 : 0;
      }
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > BALL_MAX_SPEED) {
      b.vx *= BALL_MAX_SPEED / sp;
      b.vy *= BALL_MAX_SPEED / sp;
    }
    // Walls, except the goal mouths (the ball may cross the line there).
    const inMouth = b.y > goalTop() + 4 && b.y < goalBottom() - 4;
    if (b.y < PITCH.y + BALL_R) {
      b.y = PITCH.y + BALL_R;
      b.vy = Math.abs(b.vy) * 0.65;
    }
    if (b.y > PITCH.y + PITCH.h - BALL_R) {
      b.y = PITCH.y + PITCH.h - BALL_R;
      b.vy = -Math.abs(b.vy) * 0.65;
    }
    if (!inMouth) {
      if (b.x < PITCH.x + BALL_R) {
        b.x = PITCH.x + BALL_R;
        b.vx = Math.abs(b.vx) * 0.65;
      }
      if (b.x > PITCH.x + PITCH.w - BALL_R) {
        b.x = PITCH.x + PITCH.w - BALL_R;
        b.vx = -Math.abs(b.vx) * 0.65;
      }
    }
  }
  b.trail.unshift({ x: b.x, y: b.y });
  if (b.trail.length > 7) b.trail.pop();
}

function checkGoal(match) {
  const b = match.ball;
  if (b.owner) return null;
  if (Math.abs(b.y - goalCenterY()) >= GOAL.mouth / 2 - 2) return null;
  if (b.x > PITCH.x + PITCH.w + 2) return 'FOX';
  if (b.x < PITCH.x - 2) return 'SHK';
  return null;
}

function onGoal(match, team) {
  match.score[team] += 1;
  match.lastGoal = { team, clock: match.clock };
  match.phase = 'celebrate';
  match.phaseT = 0;
  match.excitement = 1;
  const b = match.ball;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
  b.z = 0;
  b.x = clamp(b.x, PITCH.x - GOAL.depth + 6, PITCH.x + PITCH.w + GOAL.depth - 6);
  match.events.push({ type: 'goal', team });
}

function kickBall(match, from, tx, ty, speed, target) {
  const b = match.ball;
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  b.owner = null;
  b.passTo = target ?? null;
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = 0;
  b.z = 0;
  b.noTrap = 0.12;
  match.events.push({ type: 'kick' });
}

function bestPassTarget(match, passer) {
  const dir = attackDir(passer.team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of match.players) {
    if (mate.team !== passer.team || mate === passer) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const forward = (dx * dir) / Math.max(1, d);
    let nearestOpp = Infinity;
    for (const opp of match.players) {
      if (opp.team === passer.team) continue;
      nearestOpp = Math.min(nearestOpp, dist(mate.x, mate.y, opp.x, opp.y));
    }
    const score = forward * 0.9 + (Math.min(nearestOpp, 200) / 200) * 0.5 - d / 1400;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function doPass(match, passer) {
  const target = bestPassTarget(match, passer);
  if (!target) return;
  const lead = 0.22;
  kickBall(match, passer, target.x + target.vx * lead, target.y + target.vy * lead, PASS_SPEED, target);
}

function doShoot(match, shooter) {
  const gx = oppGoalX(shooter.team);
  const cy = goalCenterY();
  const corner = (match.rng() < 0.5 ? -1 : 1) * (GOAL.mouth * 0.32);
  const ty = cy + corner + range(match.rng, -8, 8);
  const b = match.ball;
  const dx = gx - shooter.x;
  const dy = ty - shooter.y;
  const d = Math.hypot(dx, dy) || 1;
  b.owner = null;
  b.passTo = null;
  b.vx = (dx / d) * SHOT_SPEED;
  b.vy = (dy / d) * SHOT_SPEED;
  b.vz = range(match.rng, 130, 230);
  b.z = 0;
  b.noTrap = 0.15;
  match.excitement = Math.max(match.excitement, 0.45);
  match.events.push({ type: 'shoot' });
}

function handleTraps(match) {
  const b = match.ball;
  if (b.owner || b.noTrap > 0) return;
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of match.players) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d >= PLAYER_R + BALL_R + 3) continue;
    if (p.role === 'GK' && speed > 520) {
      // The keeper parries a hard shot away from his own goal.
      const dir = p.team === 'FOX' ? 1 : -1;
      b.vx = dir * 320 + range(match.rng, -60, 60);
      b.vy = (b.y < goalCenterY() ? -1 : 1) * range(match.rng, 120, 260);
      b.vz = range(match.rng, 60, 140);
      b.noTrap = 0.35;
      match.events.push({ type: 'save' });
      return;
    }
    if (speed < 560 || p === b.passTo) {
      b.owner = p;
      b.passTo = null;
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
      b.z = 0;
      return;
    }
    // A fast ball off an outfield player deflects and slows.
    const nx = (b.x - p.x) / (d || 1);
    const ny = (b.y - p.y) / (d || 1);
    const dot = b.vx * nx + b.vy * ny;
    b.vx = (b.vx - 2 * dot * nx) * 0.45;
    b.vy = (b.vy - 2 * dot * ny) * 0.45;
    b.noTrap = 0.15;
    return;
  }
}

function handleTackles(match, dt) {
  const b = match.ball;
  if (!b.owner) return;
  const carrier = b.owner;
  for (const p of match.players) {
    if (p.team === carrier.team) continue;
    p.stealCd = Math.max(0, p.stealCd - dt);
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d < PLAYER_R + BALL_R + 6 && p.stealCd <= 0) {
      p.stealCd = 0.7;
      if (match.rng() < 0.5) {
        b.owner = p;
        b.vx = 0;
        b.vy = 0;
        b.z = 0;
        b.vz = 0;
        match.events.push({ type: 'steal', team: p.team });
      } else {
        const nx = (b.x - p.x) / (d || 1);
        const ny = (b.y - p.y) / (d || 1);
        b.owner = null;
        b.passTo = null;
        b.vx = nx * 200;
        b.vy = ny * 200;
        b.noTrap = 0.2;
      }
      return;
    }
  }
}

function aiTarget(match, p) {
  const b = match.ball;
  const dir = attackDir(p.team);
  const ownGX = ownGoalX(p.team);
  const oppGX = oppGoalX(p.team);
  if (p.role === 'GK') {
    // Track the ball along the goal line; dive out at a loose ball that threatens.
    const tx = ownGX + (p.team === 'FOX' ? 26 : -26);
    let ty = clamp(b.y, goalTop() + 26, goalBottom() - 26);
    if (!b.owner && Math.hypot(b.vx, b.vy) > 300) {
      const headingGoal = (p.team === 'FOX' && b.vx < 0) || (p.team === 'SHK' && b.vx > 0);
      if (headingGoal && Math.abs(b.x - ownGX) < 260) {
        return { x: b.x, y: b.y, sprint: true };
      }
    }
    return { x: tx, y: ty, sprint: false };
  }
  const hasBall = b.owner && b.owner.team === p.team;
  if (hasBall) {
    if (b.owner === p) {
      // Dribble toward goal, sidestepping the nearest defender.
      let nearest = null;
      let nd = Infinity;
      for (const o of match.players) {
        if (o.team === p.team) continue;
        const d = dist(p.x, p.y, o.x, o.y);
        if (d < nd) {
          nd = d;
          nearest = o;
        }
      }
      let tx = oppGX - dir * 60;
      let ty = goalCenterY() + (p.y < goalCenterY() ? -30 : 30);
      if (nearest && nd < 90) {
        ty = p.y + (p.y < nearest.y ? -70 : 70);
        tx = p.x + dir * 120;
      }
      return {
        x: clamp(tx, PITCH.x + 20, PITCH.x + PITCH.w - 20),
        y: clamp(ty, PITCH.y + 20, PITCH.y + PITCH.h - 20),
        sprint: nd < 70,
      };
    }
    // Support: hold a lane ahead of the ball; the striker pushes furthest.
    const home = formationPos(p.team, p.idx);
    const ahead = p.role === 'ST' ? 0.55 : 0.3;
    return {
      x: clamp(home.x + (b.x - home.x) * ahead, PITCH.x + 20, PITCH.x + PITCH.w - 20),
      y: clamp(home.y + (b.y - home.y) * ahead, PITCH.y + 20, PITCH.y + PITCH.h - 20),
      sprint: false,
    };
  }
  // Defending.
  const carrier = b.owner;
  const dBall = dist(p.x, p.y, b.x, b.y);
  let nearest = true;
  for (const mate of match.players) {
    if (mate.team !== p.team || mate.role === 'GK' || mate === p) continue;
    if (dist(mate.x, mate.y, b.x, b.y) < dBall - 6) {
      nearest = false;
      break;
    }
  }
  if (nearest && carrier) {
    return { x: carrier.x, y: carrier.y, sprint: dBall > 120 };
  }
  if (!b.owner && nearest) {
    return { x: b.x, y: b.y, sprint: dBall > 100 };
  }
  // Otherwise hold a goal-side shape.
  const home = formationPos(p.team, p.idx);
  return {
    x: clamp(home.x * 0.6 + b.x * 0.4, PITCH.x + 20, PITCH.x + PITCH.w - 20),
    y: clamp(home.y * 0.6 + b.y * 0.4, PITCH.y + 20, PITCH.y + PITCH.h - 20),
    sprint: false,
  };
}

function aiDecide(match, p, dt) {
  p.aiT -= dt;
  if (p.aiT > 0) return;
  p.aiT = 0.22;
  const b = match.ball;
  if (b.owner !== p) return;
  const gx = oppGoalX(p.team);
  const dGoal = dist(p.x, p.y, gx, goalCenterY());
  const angle = Math.abs(Math.atan2(goalCenterY() - p.y, gx - p.x) - p.face);
  let nearestD = Infinity;
  for (const o of match.players) {
    if (o.team === p.team) continue;
    nearestD = Math.min(nearestD, dist(p.x, p.y, o.x, o.y));
  }
  if (dGoal < 300 && angle < 0.9) {
    doShoot(match, p);
    return;
  }
  if (nearestD < 48) doPass(match, p);
}

function idlePlayers(match, dt) {
  for (const p of match.players) movePlayer(p, p.homeX, p.homeY, dt, false);
  updateBall(match, dt);
}

export function update(match, input, dt) {
  match.phaseT += dt;
  if (match.excitement > 0) match.excitement = Math.max(0, match.excitement - 0.1 * dt);
  if (match.switchCd > 0) match.switchCd -= dt;

  if (match.phase === 'title') {
    if (input.wasPressed('Enter') || input.takeClick()) {
      resetKickoff(match, 'FOX');
      match.events.push({ type: 'whistle' });
    }
    idlePlayers(match, dt);
    return match;
  }
  if (match.phase === 'kickoff') {
    idlePlayers(match, dt);
    if (match.phaseT >= KICKOFF_SECONDS) {
      match.phase = 'play';
      match.phaseT = 0;
    }
    return match;
  }
  if (match.phase === 'celebrate') {
    updateBall(match, dt);
    if (match.phaseT >= CELEBRATE_SECONDS) {
      const conceded = match.lastGoal && match.lastGoal.team === 'FOX' ? 'SHK' : 'FOX';
      resetKickoff(match, conceded);
    }
    return match;
  }
  if (match.phase === 'fulltime') {
    return match;
  }

  // --- play ---
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.phaseT = 0;
    match.events.push({ type: 'whistle-long' });
    return match;
  }

  if (input.wasPressed('Tab') && match.switchCd <= 0) {
    match.switchCd = 0.3;
    match.controlled = nextControlled(match);
  }
  const prevOwnerTeam = match.ball.owner ? match.ball.owner.team : null;
  const c = match.controlled;

  if (c) {
    const ax = input.axis();
    movePlayer(c, c.x + ax.x * 60, c.y + ax.y * 60, dt, input.sprint());
    if (match.ball.owner === c) {
      if (input.wasPressed('Space')) doPass(match, c);
      else if (input.wasPressed('KeyX') || input.wasPressed('KeyK')) doShoot(match, c);
      const click = input.takeClick();
      if (click && match.ball.owner === c) {
        kickBall(match, c, click.x, click.y, PASS_SPEED, null);
      }
    }
  }

  for (const p of match.players) {
    if (p === c) continue;
    const t = aiTarget(match, p);
    movePlayer(p, t.x, t.y, dt, t.sprint);
    aiDecide(match, p, dt);
  }

  handleTackles(match, dt);
  updateBall(match, dt);
  handleTraps(match);
  const scorer = checkGoal(match);
  if (scorer) onGoal(match, scorer);

  const nowOwnerTeam = match.ball.owner ? match.ball.owner.team : null;
  if (nowOwnerTeam !== prevOwnerTeam) match.controlled = chooseControlled(match);
  if (!match.controlled) match.controlled = chooseControlled(match);
  return match;
}

// Deterministic screenshot states: fixed shapes of a real match, rendered
// from the game's own code, so each shot is reproducible from ?shot=&seed=.
export function applyShot(match, shot) {
  const cy = goalCenterY();
  const at = (team, idx, fx, fy) => {
    const p = match.players.find((q) => q.team === team && q.idx === idx);
    p.x = PITCH.x + fx * PITCH.w;
    p.y = PITCH.y + fy * PITCH.h;
    p.vx = 0;
    p.vy = 0;
    p.face = team === 'FOX' ? 0 : Math.PI;
  };
  if (shot === 'start') {
    resetKickoff(match, 'FOX');
    match.phase = 'title';
    match.phaseT = 0.8;
    match.clock = MATCH_SECONDS;
    match.score = { FOX: 0, SHK: 0 };
  } else if (shot === 'play') {
    resetKickoff(match, 'FOX');
    match.phase = 'play';
    match.phaseT = 0;
    match.clock = 67;
    match.score = { FOX: 0, SHK: 0 };
    at('FOX', 0, 0.05, 0.5);
    at('FOX', 1, 0.3, 0.28);
    at('FOX', 2, 0.28, 0.74);
    at('FOX', 3, 0.46, 0.42);
    at('FOX', 4, 0.56, 0.55);
    at('SHK', 0, 0.95, 0.5);
    at('SHK', 1, 0.72, 0.3);
    at('SHK', 2, 0.7, 0.72);
    at('SHK', 3, 0.58, 0.38);
    at('SHK', 4, 0.62, 0.62);
    const mf = match.players.find((q) => q.team === 'FOX' && q.idx === 3);
    match.ball.owner = mf;
    match.ball.x = mf.x + 20;
    match.ball.y = mf.y;
    match.ball.z = 0;
    match.controlled = mf;
    match.excitement = 0.35;
  } else if (shot === 'goal') {
    resetKickoff(match, 'FOX');
    match.phase = 'celebrate';
    match.phaseT = 0.9;
    match.clock = 84;
    match.score = { FOX: 1, SHK: 0 };
    match.lastGoal = { team: 'FOX', clock: 84 };
    match.excitement = 1;
    const st = match.players.find((q) => q.team === 'FOX' && q.idx === 4);
    st.x = PITCH.x + PITCH.w - 120;
    st.y = cy - 40;
    st.face = 0;
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w + GOAL.depth - 8;
    match.ball.y = cy + 10;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.vz = 0;
    match.controlled = st;
  } else if (shot === 'end') {
    resetKickoff(match, 'FOX');
    match.phase = 'fulltime';
    match.phaseT = 1.5;
    match.clock = 0;
    match.score = { FOX: 2, SHK: 1 };
    match.excitement = 0.2;
  }
  match.frozen = true;
}
