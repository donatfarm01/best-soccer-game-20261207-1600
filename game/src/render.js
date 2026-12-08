// Ember Coast Cup — canvas rendering: arena, crowd, pitch, players, ball,
// scoreboard, and the title / goal / full-time overlays.

import { CANVAS_W, CANVAS_H, PITCH, GOAL, TEAMS, PLAYER_R, BALL_R } from './config.js';
import { goalCenterY, goalTop, goalBottom, resultText } from './game.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawCrowd(ctx, match, t) {
  for (const d of match.crowd) {
    const jump =
      match.excitement > 0.05 ? Math.abs(Math.sin(t * 5 + d.ph)) * 7 * match.excitement : 0;
    const sway = Math.sin(t * 1.1 + d.x * 0.01) * 0.4;
    ctx.fillStyle = d.c;
    ctx.fillRect(d.x - 2.5, d.y - 2.5 - jump + sway, 5, 5);
  }
}

function drawPitch(ctx) {
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and center circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, goalCenterY(), 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, goalCenterY(), 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal boxes, penalty spots, corner arcs — both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 130), goalCenterY() - 130, 130, 260);
    ctx.strokeRect(Math.min(x0, x0 + dir * 56), goalCenterY() - 85, 56, 170);
    ctx.beginPath();
    ctx.arc(x0 + dir * 92, goalCenterY(), 4, 0, Math.PI * 2);
    ctx.fill();
    const cy0 = side === 0 ? PITCH.y : PITCH.y + PITCH.h;
    const cy1 = side === 0 ? PITCH.y + PITCH.h : PITCH.y;
    ctx.beginPath();
    ctx.arc(PITCH.x, cy0, 12, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w, cy0, 12, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x, cy1, 12, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w, cy1, 12, Math.PI, (Math.PI * 3) / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const lineX = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    const gx = lineX + dir * GOAL.depth;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(lineX, gx), goalTop(), GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const x = lineX + (dir * GOAL.depth * i) / 5;
      ctx.beginPath();
      ctx.moveTo(x, goalTop());
      ctx.lineTo(x, goalBottom());
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const y = goalTop() + (GOAL.mouth * i) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.min(lineX, gx), y);
      ctx.lineTo(Math.max(lineX, gx), y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    for (const y of [goalTop(), goalBottom()]) {
      ctx.beginPath();
      ctx.arc(lineX, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayers(ctx, match) {
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const team = TEAMS[p.team];
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_R * 0.75, PLAYER_R * 0.9, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = team.dark;
    ctx.stroke();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 4), p.y + Math.sin(p.face) * (PLAYER_R + 4));
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    if (p.role !== 'GK') {
      const w = 26;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 4, w, 4);
      ctx.fillStyle = p.stamina > 50 ? '#4ade80' : p.stamina > 25 ? '#facc15' : '#ef4444';
      ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 4, (w * p.stamina) / 100, 4);
    }
    if (match.controlled === p) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER_R - 16);
      ctx.lineTo(p.x - 6, p.y - PLAYER_R - 7);
      ctx.lineTo(p.x + 6, p.y - PLAYER_R - 7);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText('YOU', p.x, p.y - PLAYER_R - 22);
    }
  }
}

function drawBall(ctx, match) {
  const b = match.ball;
  for (let i = b.trail.length - 1; i >= 1; i--) {
    const tp = b.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${0.1 * (1 - i / b.trail.length)})`;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, BALL_R * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const lift = b.z * 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, BALL_R * (1 - Math.min(0.4, b.z / 400)), BALL_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#94a3b8';
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - lift - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const w = 360;
  const h = 52;
  const x = (CANVAS_W - w) / 2;
  const y = 14;
  ctx.fillStyle = 'rgba(8, 14, 26, 0.85)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.FOX.color;
  ctx.fillText('FOX', x + 55, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(match.score.FOX), x + 118, y + h / 2);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText(formatClock(match.clock), x + w / 2, y + h / 2);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(match.score.SHK), x + w - 118, y + h / 2);
  ctx.fillStyle = TEAMS.SHK.color;
  ctx.fillText('SHK', x + w - 55, y + h / 2);
}

function bannerText(ctx, text, color, size, y) {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(text, CANVAS_W / 2, y);
}

function drawBanners(ctx, match, t) {
  if (match.phase === 'title') {
    ctx.fillStyle = 'rgba(5, 10, 20, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const pw = 660;
    const ph = 330;
    const x = (CANVAS_W - pw) / 2;
    const y = (CANVAS_H - ph) / 2;
    ctx.fillStyle = 'rgba(8, 14, 26, 0.92)';
    roundRect(ctx, x, y, pw, ph, 16);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('EMBER COAST CUP', CANVAS_W / 2, y + 76);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Ember Foxes vs Tide Sharks — a 5-a-side soccer game', CANVAS_W / 2, y + 120);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    const lines = [
      'Move: WASD / arrows   •   Pass: Space or click   •   Shoot: X',
      'Sprint: Shift (drains stamina)   •   Switch player: Tab',
      'Two minutes on the clock. First to the final whistle wins.',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, CANVAS_W / 2, y + 166 + i * 26));
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO KICK OFF', CANVAS_W / 2, y + 272);
    ctx.globalAlpha = 1;
  } else if (match.phase === 'kickoff') {
    const a = match.phaseT < 0.7 ? 1 : Math.max(0, 1 - (match.phaseT - 0.7) / 0.4);
    ctx.globalAlpha = a;
    bannerText(ctx, 'KICK OFF', '#ffffff', 64, 250);
    ctx.globalAlpha = 1;
  } else if (match.phase === 'celebrate') {
    const pop = 1 + 0.12 * Math.sin(Math.min(match.phaseT * 6, Math.PI));
    ctx.save();
    ctx.translate(CANVAS_W / 2, 250);
    ctx.scale(pop, pop);
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillStyle = match.lastGoal ? TEAMS[match.lastGoal.team].color : '#ffffff';
    ctx.fillText('GOAL!', 0, 0);
    ctx.restore();
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    const scorer = match.lastGoal ? TEAMS[match.lastGoal.team].name : '';
    ctx.fillText(`${scorer} score — ${match.score.FOX} : ${match.score.SHK}`, CANVAS_W / 2, 310);
  } else if (match.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(5, 10, 20, 0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const pw = 620;
    const ph = 300;
    const x = (CANVAS_W - pw) / 2;
    const y = (CANVAS_H - ph) / 2;
    ctx.fillStyle = 'rgba(8, 14, 26, 0.94)';
    roundRect(ctx, x, y, pw, ph, 16);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('FULL TIME', CANVAS_W / 2, y + 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(`FOX ${match.score.FOX} — ${match.score.SHK} SHK`, CANVAS_W / 2, y + 140);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(resultText(match), CANVAS_W / 2, y + 190);
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 4);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', CANVAS_W / 2, y + 244);
    ctx.globalAlpha = 1;
  }
}

export function draw(ctx, match, t) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, match, t);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, match);
  drawBall(ctx, match);
  drawScoreboard(ctx, match);
  drawBanners(ctx, match, t);
}
