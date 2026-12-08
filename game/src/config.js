// Ember Coast Cup — configuration: pitch, teams, physics, match rules.
// All numbers are world units; the canvas is 1280x720 and the pitch sits inside it.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const PITCH = { x: 110, y: 120, w: 1060, h: 480 };
export const GOAL = { depth: 36, mouth: 150 };
export const MATCH_SECONDS = 120;

export const TEAMS = {
  FOX: {
    key: 'FOX',
    name: 'Ember Foxes',
    short: 'FOX',
    color: '#f97316',
    dark: '#9a3412',
    light: '#fdba74',
    trim: '#fff7ed',
  },
  SHK: {
    key: 'SHK',
    name: 'Tide Sharks',
    short: 'SHK',
    color: '#0ea5e9',
    dark: '#075985',
    light: '#7dd3fc',
    trim: '#f0f9ff',
  },
};

export const PLAYER_R = 13;
export const BALL_R = 8;
export const TEAM_SIZE = 5;

// Base speeds (world units per second). Sprint multiplies by SPRINT_MULT and drains stamina.
export const WALK_SPEED = 235;
export const SPRINT_MULT = 1.42;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 26; // per second while sprinting
export const STAMINA_REGEN = 14; // per second while not sprinting

// Ball physics.
export const BALL_FRICTION = 1.15; // exponential damping per second on the ground
export const BALL_MAX_SPEED = 900;
export const PASS_SPEED = 540;
export const SHOT_SPEED = 780;
export const DRIBBLE_OFFSET = 20;

// Formation spots, as fractions of the pitch measured from the team's own goal (x)
// and across the pitch (y). Index 0 is the goalkeeper. FOX attacks to the right.
export const FORMATION = [
  { x: 0.05, y: 0.5, role: 'GK' },
  { x: 0.24, y: 0.24, role: 'DF' },
  { x: 0.24, y: 0.76, role: 'DF' },
  { x: 0.44, y: 0.5, role: 'MF' },
  { x: 0.6, y: 0.5, role: 'ST' },
];

export const CELEBRATE_SECONDS = 2.6;
export const KICKOFF_SECONDS = 1.1;
