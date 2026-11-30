// CRASH LAB configuration: logical 1280x720 canvas, chamber bounds, solver constants, and lab palette.

export const FIELD = {
  width: 1280,
  height: 720,
  leftWall: 164,
  rightWall: 1272,
  ceilingY: 54,
  groundY: 642,
};

export const LAB_BOUNDS = {
  left: FIELD.leftWall,
  right: FIELD.rightWall,
  top: FIELD.ceilingY,
  bottom: FIELD.groundY,
  wallThickness: 40,
};

export const STEP = 1 / 60;
export const SUBSTEPS = 6;
export const SOLVER_ITERATIONS = 8;

export const LIMITS = {
  maxBodies: 180,
  maxJoints: 150,
  maxParticles: 340,
  maxSpeed: 1850,
  maxOmega: 26,
  trailLength: 20,
};

export const PALETTE = {
  backdrop: '#0b0f17',
  sky: '#0f1623',
  panelBg: '#121a28',
  panelAlt: '#1b263b',
  panelBorder: '#293750',
  gridMinor: 'rgba(64, 92, 138, 0.14)',
  gridMajor: 'rgba(88, 132, 198, 0.24)',
  floor: '#192233',
  floorTop: '#2c3b57',
  hazardYellow: '#f59e0b',
  hazardDark: '#171c26',
  jointPin: '#facc15',
  jointWeld: '#fb923c',
  jointRope: '#fde68a',
  jointSpring: '#34d399',
  accentCyan: '#38bdf8',
  accentAmber: '#fbbf24',
  accentGreen: '#22c55e',
  accentRed: '#f43f5e',
  text: '#f1f5f9',
  muted: '#94a3b8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO_FONT = 'ui-monospace, "Cascadia Code", "Fira Code", Consolas, monospace';

export const BEST_KEY = 'crash-lab.best';
