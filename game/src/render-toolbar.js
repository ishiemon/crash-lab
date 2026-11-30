// Left sandbox toolbar (all 16 tools), object picker drawer (20 catalog items),
// and bottom material (8), preset scene (6), and challenge (4) control bars.

import { FIELD, FONT, MONO_FONT, PALETTE } from './config.js';
import { SANDBOX_TOOLS } from './sandbox-tool-catalog.js';
import { MATERIALS } from './material-catalog.js';
import { SPAWN_OBJECTS } from './spawn-object-catalog.js';
import { PRESET_SCENES } from './scene-catalog.js';
import { CHALLENGES } from './challenge-manager.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawToolGlyph(ctx, icon, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.7;

  if (icon === 'cube') {
    ctx.strokeRect(-6, -6, 12, 12);
  } else if (icon === 'hand') {
    ctx.beginPath();
    ctx.arc(0, 1, 5, 0, Math.PI * 2);
    ctx.moveTo(0, -7);
    ctx.lineTo(0, -2);
    ctx.stroke();
  } else if (icon === 'pin') {
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'spring') {
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(0, 5);
    ctx.lineTo(4, -5);
    ctx.lineTo(7, 0);
    ctx.stroke();
  } else if (icon === 'rope') {
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.quadraticCurveTo(0, 7, 7, -4);
    ctx.stroke();
  } else if (icon === 'weld') {
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(5, 5);
    ctx.moveTo(5, -5);
    ctx.lineTo(-5, 5);
    ctx.stroke();
  } else if (icon === 'trash') {
    ctx.strokeRect(-5, -4, 10, 10);
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.lineTo(7, -4);
    ctx.stroke();
  } else if (icon === 'bomb') {
    ctx.beginPath();
    ctx.arc(0, 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.lineTo(6, -7);
    ctx.stroke();
  } else if (icon === 'magnet') {
    ctx.beginPath();
    ctx.arc(0, 1, 5.5, Math.PI, 0);
    ctx.moveTo(-5.5, 1);
    ctx.lineTo(-5.5, 6);
    ctx.moveTo(5.5, 1);
    ctx.lineTo(5.5, 6);
    ctx.stroke();
  } else if (icon === 'fan') {
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(6, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.stroke();
  } else if (icon === 'balloon') {
    ctx.beginPath();
    ctx.arc(0, -2, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 3.5);
    ctx.lineTo(0, 8);
    ctx.stroke();
  } else if (icon === 'gravity') {
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.moveTo(-4, 3);
    ctx.lineTo(0, 7);
    ctx.lineTo(4, 3);
    ctx.stroke();
  } else if (icon === 'clock') {
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -4);
    ctx.moveTo(0, 0);
    ctx.lineTo(3, 2);
    ctx.stroke();
  } else if (icon === 'pause') {
    ctx.fillRect(-4.5, -5, 3, 10);
    ctx.fillRect(1.5, -5, 3, 10);
  } else if (icon === 'clear') {
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0.5, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeRect(-6, -4, 12, 8);
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderToolbar(ctx, world, uiState) {
  const hits = [];

  // Left vertical toolbar (x: 0..164, y: 50..650)
  ctx.save();
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fillRect(0, 50, 164, FIELD.height - 118);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(164, 50);
  ctx.lineTo(164, FIELD.height - 68);
  ctx.stroke();

  ctx.font = `800 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`TOOLS (${SANDBOX_TOOLS.length})`, 10, 66);

  const cols = 2;
  const btnW = 73;
  const btnH = 44;
  const gap = 5;
  const startX = 7;
  const startY = 74;

  for (let i = 0; i < SANDBOX_TOOLS.length; i += 1) {
    const tool = SANDBOX_TOOLS[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (btnW + gap);
    const y = startY + row * (btnH + gap);

    let active = uiState.toolId === tool.id;
    if (tool.id === 'gravity' && world.gravityScale < 0) active = true;
    if (tool.id === 'slowmo' && world.timeScale < 1) active = true;
    if (tool.id === 'pause' && world.paused) active = true;

    roundRect(ctx, x, y, btnW, btnH, 7);
    ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.24)' : 'rgba(26, 35, 52, 0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.accentCyan : '#2c3a54';
    ctx.lineWidth = active ? 1.8 : 1;
    ctx.stroke();

    drawToolGlyph(ctx, tool.icon, x + 15, y + 17, active ? '#7dd3fc' : '#cbd5e1');

    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = active ? '#ffffff' : PALETTE.text;
    ctx.fillText(tool.label, x + 26, y + 20);

    ctx.font = `600 9px ${MONO_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`[${tool.shortKey}]`, x + 26, y + 34);

    hits.push({ kind: 'tool', id: tool.id, x, y, w: btnW, h: btnH });
  }

  // Spawn Object Selector card below tools
  const objCardY = startY + 8 * (btnH + gap) + 6;
  const currentObj = SPAWN_OBJECTS.find((o) => o.id === uiState.objectId) || SPAWN_OBJECTS[0];
  ctx.font = `800 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`OBJECTS (${SPAWN_OBJECTS.length})`, 10, objCardY + 10);

  roundRect(ctx, 7, objCardY + 16, 150, 44, 7);
  ctx.fillStyle = uiState.objectMenuOpen ? 'rgba(245, 158, 11, 0.2)' : 'rgba(26, 35, 52, 0.92)';
  ctx.fill();
  ctx.strokeStyle = uiState.objectMenuOpen ? PALETTE.accentAmber : '#334463';
  ctx.stroke();

  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(currentObj.label, 16, objCardY + 35);
  ctx.font = `600 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.accentAmber;
  ctx.fillText(uiState.objectMenuOpen ? 'Close Grid ▲' : 'Pick / Tab ▼', 16, objCardY + 51);
  hits.push({ kind: 'toggleObjectMenu', x: 7, y: objCardY + 16, w: 150, h: 44 });

  // Quick cycle arrows for Spawn Objects
  roundRect(ctx, 7, objCardY + 66, 72, 26, 6);
  ctx.fillStyle = '#1b2436';
  ctx.fill();
  ctx.strokeStyle = '#334463';
  ctx.stroke();
  ctx.font = `700 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText('◀ Prev', 43, objCardY + 83);
  hits.push({ kind: 'prevObject', x: 7, y: objCardY + 66, w: 72, h: 26 });

  roundRect(ctx, 85, objCardY + 66, 72, 26, 6);
  ctx.fillStyle = '#1b2436';
  ctx.fill();
  ctx.strokeStyle = '#334463';
  ctx.stroke();
  ctx.fillText('Next ▶', 121, objCardY + 83);
  hits.push({ kind: 'nextObject', x: 85, y: objCardY + 66, w: 72, h: 26 });
  ctx.textAlign = 'left';

  // Optional expanded 20-object catalog popover
  if (uiState.objectMenuOpen) {
    const px = 172;
    const py = 62;
    const pw = 420;
    const ph = 310;
    roundRect(ctx, px, py, pw, ph, 10);
    ctx.fillStyle = 'rgba(13, 18, 28, 0.96)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.accentAmber;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `800 12px ${MONO_FONT}`;
    ctx.fillStyle = PALETTE.accentAmber;
    ctx.fillText(`SPAWN CATALOG — ${SPAWN_OBJECTS.length} OBJECTS`, px + 14, py + 24);

    const oCols = 4;
    const ow = 94;
    const oh = 46;
    for (let i = 0; i < SPAWN_OBJECTS.length; i += 1) {
      const obj = SPAWN_OBJECTS[i];
      const ox = px + 12 + (i % oCols) * (ow + 6);
      const oy = py + 38 + Math.floor(i / oCols) * (oh + 6);
      const selected = obj.id === uiState.objectId;
      roundRect(ctx, ox, oy, ow, oh, 6);
      ctx.fillStyle = selected ? 'rgba(56, 189, 248, 0.25)' : 'rgba(28, 38, 56, 0.9)';
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.accentCyan : '#32425e';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = `700 11px ${FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(obj.label, ox + 8, oy + 20);
      ctx.font = `600 9px ${MONO_FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(obj.defaultMaterial.toUpperCase(), ox + 8, oy + 36);
      hits.push({ kind: 'selectObject', id: obj.id, x: ox, y: oy, w: ow, h: oh });
    }
  }

  // Bottom bar (y: 652..720): Materials (8) | Scenes (6) | Challenges (4)
  const barY = FIELD.height - 68;
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fillRect(0, barY, FIELD.width, 68);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.beginPath();
  ctx.moveTo(0, barY);
  ctx.lineTo(FIELD.width, barY);
  ctx.stroke();

  // Materials section
  ctx.font = `800 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`MATERIALS (${MATERIALS.length})`, 10, barY + 15);
  for (let i = 0; i < MATERIALS.length; i += 1) {
    const mat = MATERIALS[i];
    const x = 10 + i * 56;
    const y = barY + 21;
    const active = uiState.materialId === mat.id;
    roundRect(ctx, x, y, 52, 40, 6);
    ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.22)' : 'rgba(26, 35, 52, 0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.accentCyan : '#2c3a54';
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();

    ctx.fillStyle = mat.fill;
    ctx.fillRect(x + 6, y + 6, 40, 10);
    ctx.strokeStyle = mat.stroke;
    ctx.strokeRect(x + 6, y + 6, 40, 10);

    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(mat.label, x + 26, y + 31);
    hits.push({ kind: 'material', id: mat.id, x, y, w: 52, h: 40 });
  }
  ctx.textAlign = 'left';

  // Scenes section
  const sceneStartX = 468;
  ctx.font = `800 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`PRESET SCENES (${PRESET_SCENES.length})`, sceneStartX, barY + 15);
  const sceneShort = ['Tower', 'Bridge', 'Pyramid', 'Catapult', 'Domino', 'Car Drop'];
  for (let i = 0; i < PRESET_SCENES.length; i += 1) {
    const sc = PRESET_SCENES[i];
    const x = sceneStartX + i * 74;
    const y = barY + 21;
    const active = world.sceneId === sc.id;
    roundRect(ctx, x, y, 70, 40, 6);
    ctx.fillStyle = active ? 'rgba(34, 197, 94, 0.22)' : 'rgba(26, 35, 52, 0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.accentGreen : '#2c3a54';
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();

    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = active ? '#86efac' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(sceneShort[i] || sc.name, x + 35, y + 25);
    hits.push({ kind: 'scene', id: sc.id, x, y, w: 70, h: 40 });
  }
  ctx.textAlign = 'left';

  // Challenges section
  const chalStartX = 924;
  ctx.font = `800 10px ${MONO_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`CHALLENGES (${CHALLENGES.length})`, chalStartX, barY + 15);
  const chalShort = ['Target', 'Basket', 'Bridge', 'Demo'];
  for (let i = 0; i < CHALLENGES.length; i += 1) {
    const ch = CHALLENGES[i];
    const x = chalStartX + i * 87;
    const y = barY + 21;
    const active = world.challengeId === ch.id;
    roundRect(ctx, x, y, 83, 40, 6);
    ctx.fillStyle = active ? 'rgba(245, 158, 11, 0.24)' : 'rgba(26, 35, 52, 0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.accentAmber : '#2c3a54';
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();

    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = active ? '#fde047' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(chalShort[i] || ch.name, x + 41.5, y + 25);
    hits.push({ kind: 'challenge', id: ch.id, x, y, w: 83, h: 40 });
  }
  ctx.textAlign = 'left';

  ctx.restore();
  return hits;
}
