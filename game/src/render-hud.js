// Top live HUD (Bodies, Joints, KE, FPS, Score, Broken + catalog counts),
// Title screen overlay with content inventory, and Challenge RESULT banner.

import { FIELD, FONT, MONO_FONT, PALETTE } from './config.js';
import { SANDBOX_TOOLS } from './sandbox-tool-catalog.js';
import { MATERIALS } from './material-catalog.js';
import { SPAWN_OBJECTS } from './spawn-object-catalog.js';
import { PRESET_SCENES } from './scene-catalog.js';
import { CHALLENGES } from './challenge-manager.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RESULT = 'result';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawMetricPill(ctx, x, y, w, label, value, color) {
  roundRect(ctx, x, y, w, 34, 7);
  ctx.fillStyle = 'rgba(24, 32, 48, 0.95)';
  ctx.fill();
  ctx.strokeStyle = '#2d3c57';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `700 9px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(label, x + 8, y + 12);

  ctx.font = `800 13px ${MONO_FONT}`;
  ctx.fillStyle = color;
  ctx.fillText(String(value), x + 8, y + 27);
}

export function renderHud(ctx, world, uiState) {
  const hits = [];
  ctx.save();

  // Top HUD bar (y: 0..50)
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fillRect(0, 0, FIELD.width, 50);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 50);
  ctx.lineTo(FIELD.width, 50);
  ctx.stroke();

  // Title & active scene badge
  ctx.font = `900 17px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CRASH LAB', 14, 23);

  ctx.font = `700 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentCyan;
  ctx.fillText(world.sceneTitle.toUpperCase(), 14, 39);

  // Catalog real-count badge matching title screen numbers
  const countBadge = `${SANDBOX_TOOLS.length}T · ${MATERIALS.length}M · ${SPAWN_OBJECTS.length}O · ${PRESET_SCENES.length}S · ${CHALLENGES.length}C`;
  roundRect(ctx, 168, 10, 210, 30, 6);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.stroke();
  ctx.font = `700 10px ${MONO_FONT}`;
  ctx.fillStyle = '#bae6fd';
  ctx.textAlign = 'center';
  ctx.fillText(countBadge, 273, 29);
  ctx.textAlign = 'left';

  // Challenge progress strip when active
  if (world.challengeState && world.challengeState.status === 'active') {
    roundRect(ctx, 388, 10, 224, 30, 6);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.accentAmber;
    ctx.stroke();
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = '#fde047';
    ctx.fillText(world.challengeState.progress, 398, 29);
  } else {
    roundRect(ctx, 388, 10, 224, 30, 6);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.stroke();
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = world.paused ? '#fde047' : (world.gravityScale < 0 ? '#f472b6' : '#cbd5e1');
    const modeNote = world.paused
      ? 'PAUSED — Edit Freely'
      : (world.gravityScale < 0 ? 'INVERTED GRAVITY' : (world.timeScale < 1 ? 'SLOW-MO 0.3x' : 'SANDBOX LIVE'));
    ctx.fillText(modeNote, 398, 29);
  }

  // Live numeric metrics: Bodies / Joints / KE / FPS / Score / Broken
  const mx = 624;
  drawMetricPill(ctx, mx, 8, 92, 'BODIES', world.bodies.length, '#e2e8f0');
  drawMetricPill(ctx, mx + 98, 8, 92, 'JOINTS', world.joints.length, '#7dd3fc');
  drawMetricPill(ctx, mx + 196, 8, 104, 'KE', world.ke, '#fde047');
  drawMetricPill(ctx, mx + 306, 8, 76, 'FPS', Math.round(uiState.fps || 60), '#86efac');
  drawMetricPill(ctx, mx + 388, 8, 114, 'SCORE', world.score, '#fb923c');
  drawMetricPill(ctx, mx + 508, 8, 134, 'BROKEN', world.broken, '#f472b6');

  // Title screen overlay card (compact top-center card leaving lab panorama clearly visible)
  if (uiState.screen === SCREEN_TITLE) {
    const cx = 365;
    const cy = 66;
    const cw = 720;
    const ch = 224;

    roundRect(ctx, cx, cy, cw, ch, 14);
    ctx.fillStyle = 'rgba(11, 16, 26, 0.88)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.accentCyan;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = `900 32px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('CRASH LAB', cx + 24, cy + 44);

    ctx.font = `700 14px ${FONT}`;
    ctx.fillStyle = PALETTE.accentCyan;
    ctx.fillText('Build it. Break it. Launch it.', cx + 220, cy + 42);

    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('2D Physics Sandbox — Custom rigid-body solver, destructible materials, joints, TNT, magnets & wind.', cx + 24, cy + 68);

    // 5 live content-count boxes
    const stats = [
      { label: 'TOOLS', count: SANDBOX_TOOLS.length, color: '#38bdf8' },
      { label: 'MATERIALS', count: MATERIALS.length, color: '#f472b6' },
      { label: 'OBJECTS', count: SPAWN_OBJECTS.length, color: '#fb923c' },
      { label: 'SCENES', count: PRESET_SCENES.length, color: '#22c55e' },
      { label: 'CHALLENGES', count: CHALLENGES.length, color: '#facc15' },
    ];
    for (let i = 0; i < stats.length; i += 1) {
      const s = stats[i];
      const bx = cx + 24 + i * 136;
      const by = cy + 84;
      roundRect(ctx, bx, by, 126, 56, 8);
      ctx.fillStyle = 'rgba(24, 33, 50, 0.95)';
      ctx.fill();
      ctx.strokeStyle = '#324361';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `900 24px ${MONO_FONT}`;
      ctx.fillStyle = s.color;
      ctx.fillText(String(s.count), bx + 14, by + 32);
      ctx.font = `700 10px ${MONO_FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(s.label, bx + 14, by + 48);
    }

    // Play & quick scene buttons
    roundRect(ctx, cx + 24, cy + 156, 178, 46, 8);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.font = `800 15px ${FONT}`;
    ctx.fillStyle = '#082f49';
    ctx.textAlign = 'center';
    ctx.fillText('▶ PLAY SANDBOX', cx + 113, cy + 184);
    hits.push({ kind: 'playStart', x: cx + 24, y: cy + 156, w: 178, h: 46 });

    roundRect(ctx, cx + 214, cy + 156, 168, 46, 8);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.accentAmber;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = `800 13px ${FONT}`;
    ctx.fillStyle = '#fde047';
    ctx.fillText('★ TRY CHALLENGE', cx + 298, cy + 184);
    hits.push({ kind: 'startFirstChallenge', x: cx + 214, y: cy + 156, w: 168, h: 46 });

    ctx.textAlign = 'left';
    ctx.font = `600 11px ${MONO_FONT}`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Click/Drag to Build · Space Pause · G Gravity', cx + 398, cy + 174);
    ctx.fillText('1-8 Material · R Rotate · Right-Click Erase', cx + 398, cy + 194);
  }

  // Challenge RESULT banner
  if (uiState.screen === SCREEN_RESULT && world.challengeState && world.challengeState.result) {
    const res = world.challengeState.result;
    const won = res.status === 'won';
    const rx = 435;
    const ry = 138;
    const rw = 560;
    const rh = 250;

    roundRect(ctx, rx, ry, rw, rh, 14);
    ctx.fillStyle = 'rgba(10, 15, 25, 0.94)';
    ctx.fill();
    ctx.strokeStyle = won ? PALETTE.accentGreen : PALETTE.accentRed;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 13px ${MONO_FONT}`;
    ctx.fillStyle = won ? '#86efac' : '#fca5a5';
    ctx.fillText(won ? 'CHALLENGE COMPLETE · RESULT' : 'CHALLENGE FAILED · RESULT', rx + rw * 0.5, ry + 34);

    ctx.font = `900 28px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(res.challengeName, rx + rw * 0.5, ry + 70);

    // Score breakdown boxes
    const cards = [
      { label: 'FINAL SCORE', val: res.finalScore, color: '#fb923c' },
      { label: 'TIME BONUS', val: `+${res.bonus}`, color: '#facc15' },
      { label: 'BROKEN', val: res.broken, color: '#f472b6' },
      { label: 'TIME', val: `${res.elapsed}s`, color: '#38bdf8' },
    ];
    for (let i = 0; i < cards.length; i += 1) {
      const c = cards[i];
      const bx = rx + 26 + i * 130;
      const by = ry + 94;
      roundRect(ctx, bx, by, 118, 66, 8);
      ctx.fillStyle = 'rgba(25, 34, 52, 0.95)';
      ctx.fill();
      ctx.strokeStyle = '#334463';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `900 22px ${MONO_FONT}`;
      ctx.fillStyle = c.color;
      ctx.fillText(String(c.val), bx + 59, by + 35);
      ctx.font = `700 10px ${MONO_FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(c.label, bx + 59, by + 54);
    }

    // Action buttons
    roundRect(ctx, rx + 36, ry + 182, 152, 42, 8);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.font = `800 13px ${FONT}`;
    ctx.fillStyle = '#052e16';
    ctx.fillText('NEXT CHALLENGE ▶', rx + 112, ry + 208);
    hits.push({ kind: 'nextChallenge', x: rx + 36, y: ry + 182, w: 152, h: 42 });

    roundRect(ctx, rx + 204, ry + 182, 152, 42, 8);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('↻ RETRY', rx + 280, ry + 208);
    hits.push({ kind: 'retryChallenge', x: rx + 204, y: ry + 182, w: 152, h: 42 });

    roundRect(ctx, rx + 372, ry + 182, 152, 42, 8);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.fillStyle = '#082f49';
    ctx.fillText('FREE SANDBOX', rx + 448, ry + 208);
    hits.push({ kind: 'freePlay', x: rx + 372, y: ry + 182, w: 152, h: 42 });

    ctx.textAlign = 'left';
  }

  ctx.restore();
  return hits;
}
