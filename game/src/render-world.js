// World renderer: laboratory blueprint grid, chamber frame, textured rigid bodies,
// joints, force vectors, velocity trails, airflow streams, magnetic fields, and tool ghosts.

import { FIELD, FONT, MONO_FONT, PALETTE } from './config.js';
import { MATERIAL_MAP } from './material-catalog.js';
import { SPAWN_OBJECT_MAP } from './spawn-object-catalog.js';
import { jointEndpoints } from './physics-constraints.js';
import { renderParticleEffects } from './particle-effects.js';

function drawGridAndChamber(ctx) {
  const { leftWall, rightWall, ceilingY, groundY, width, height } = FIELD;
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, width, height);

  // Subtle lab radial glow
  const glow = ctx.createRadialGradient(718, 340, 60, 718, 340, 620);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
  glow.addColorStop(1, 'rgba(11, 15, 23, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(leftWall, ceilingY, rightWall - leftWall, groundY - ceilingY);

  // Minor & major blueprint grid
  ctx.strokeStyle = PALETTE.gridMinor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = leftWall; x <= rightWall; x += 32) {
    ctx.moveTo(x, ceilingY);
    ctx.lineTo(x, groundY);
  }
  for (let y = ceilingY; y <= groundY; y += 32) {
    ctx.moveTo(leftWall, y);
    ctx.lineTo(rightWall, y);
  }
  ctx.stroke();

  ctx.strokeStyle = PALETTE.gridMajor;
  ctx.beginPath();
  for (let x = leftWall; x <= rightWall; x += 128) {
    ctx.moveTo(x, ceilingY);
    ctx.lineTo(x, groundY);
  }
  for (let y = ceilingY; y <= groundY; y += 128) {
    ctx.moveTo(leftWall, y);
    ctx.lineTo(rightWall, y);
  }
  ctx.stroke();

  // Floor with hazard stripe trim
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(leftWall, groundY, rightWall - leftWall, height - groundY);
  ctx.fillStyle = PALETTE.floorTop;
  ctx.fillRect(leftWall, groundY, rightWall - leftWall, 8);

  ctx.save();
  ctx.beginPath();
  ctx.rect(leftWall, groundY + 8, rightWall - leftWall, 10);
  ctx.clip();
  ctx.fillStyle = PALETTE.hazardYellow;
  ctx.fillRect(leftWall, groundY + 8, rightWall - leftWall, 10);
  ctx.fillStyle = PALETTE.hazardDark;
  for (let x = leftWall - 20; x < rightWall + 20; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 8);
    ctx.lineTo(x + 13, groundY + 8);
    ctx.lineTo(x + 5, groundY + 18);
    ctx.lineTo(x - 8, groundY + 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Chamber border walls
  ctx.strokeStyle = '#334463';
  ctx.lineWidth = 2;
  ctx.strokeRect(leftWall, ceilingY, rightWall - leftWall, groundY - ceilingY);
}

function drawForceFields(ctx, world) {
  // Wind fan streams
  for (let i = 0; i < world.activeWindZones.length; i += 1) {
    const wz = world.activeWindZones[i];
    const angle = Math.atan2(wz.dirY, wz.dirX);
    ctx.save();
    ctx.translate(wz.x, wz.y);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, 0, wz.range, 0);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(10, -wz.halfWidth, wz.range - 10, wz.halfWidth * 2);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.6;
    const phase = (world.elapsed * 220) % 48;
    for (let row = -1; row <= 1; row += 1) {
      const y = row * 24;
      for (let x = 18 + phase; x < wz.range - 20; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 22, y);
        ctx.lineTo(x + 16, y - 4);
        ctx.moveTo(x + 22, y);
        ctx.lineTo(x + 16, y + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Magnet aura rings and links
  for (let i = 0; i < world.bodies.length; i += 1) {
    const b = world.bodies[i];
    if (!b.magnetMode) continue;
    const color = b.magnetMode === 'repel' ? 'rgba(244, 63, 94, 0.35)' : 'rgba(56, 189, 248, 0.35)';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.magnetRadius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.magnetRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (world.tempMagnet && world.tempMagnet.active) {
    const tm = world.tempMagnet;
    ctx.save();
    ctx.strokeStyle = tm.mode === 'repel' ? 'rgba(244, 63, 94, 0.5)' : 'rgba(56, 189, 248, 0.5)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tm.x, tm.y, tm.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < world.activeMagnetLinks.length; i += 1) {
    const link = world.activeMagnetLinks[i];
    ctx.save();
    ctx.strokeStyle = link.mode === 'repel' ? '#fb7185' : '#38bdf8';
    ctx.globalAlpha = 0.25 + link.strength * 0.55;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(link.x1, link.y1);
    ctx.lineTo(link.x2, link.y2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTrailsAndVectors(ctx, world) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    const b = world.bodies[i];
    if (b.trail.length >= 2) {
      ctx.save();
      for (let t = 1; t < b.trail.length; t += 1) {
        const p0 = b.trail[t - 1];
        const p1 = b.trail[t];
        const ratio = t / b.trail.length;
        ctx.strokeStyle = b.materialId === 'tnt' ? '#fb923c' : '#38bdf8';
        ctx.globalAlpha = ratio * 0.65;
        ctx.lineWidth = ratio * 4.5 + 0.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const speed = Math.hypot(b.vx, b.vy);
    if (!b.isStatic && speed > 210) {
      const len = Math.min(62, speed * 0.085);
      const nx = b.vx / speed;
      const ny = b.vy / speed;
      const ex = b.x + nx * len;
      const ey = b.y + ny * len;
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex - nx * 8 + ny * 5, ey - ny * 8 - nx * 5);
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - nx * 8 - ny * 5, ey - ny * 8 + nx * 5);
      ctx.stroke();

      ctx.font = `700 10px ${MONO_FONT}`;
      ctx.fillStyle = '#fde047';
      ctx.fillText(`${Math.round(speed)}px/s`, ex + 6, ey - 4);
      ctx.restore();
    }
  }
}

function traceBodyPath(ctx, body) {
  if (body.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
    return;
  }
  const verts = body.localVertices;
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < verts.length; i += 1) {
    ctx.lineTo(verts[i].x, verts[i].y);
  }
  ctx.closePath();
}

function drawBodyDetails(ctx, body) {
  if (body.tag === 'wheel') {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, body.radius * 0.56, 0, Math.PI * 2);
    ctx.moveTo(-body.radius * 0.65, 0);
    ctx.lineTo(body.radius * 0.65, 0);
    ctx.moveTo(0, -body.radius * 0.65);
    ctx.lineTo(0, body.radius * 0.65);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.tag === 'target') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, body.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, body.radius * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, body.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.materialId === 'tnt') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-15, -8, 30, 16);
    ctx.fillStyle = '#facc15';
    ctx.font = `800 10px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 0, 0);
  } else if (body.tag === 'flag') {
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(2, -body.height * 0.45);
    ctx.lineTo(32, -body.height * 0.28);
    ctx.lineTo(2, -body.height * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(6, -body.height * 0.34, 7, 7);
  } else if (body.tag === 'crate') {
    ctx.strokeStyle = 'rgba(69, 34, 10, 0.55)';
    ctx.lineWidth = 2;
    const hw = body.width * 0.38;
    const hh = body.height * 0.38;
    ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
    ctx.beginPath();
    ctx.moveTo(-hw, -hh);
    ctx.lineTo(hw, hh);
    ctx.moveTo(hw, -hh);
    ctx.lineTo(-hw, hh);
    ctx.stroke();
  } else if (body.tag === 'fan') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(body.width * 0.35, 0);
    ctx.lineTo(-4, -10);
    ctx.lineTo(-4, 10);
    ctx.closePath();
    ctx.fill();
  } else if (body.magnetMode) {
    ctx.fillStyle = body.magnetMode === 'repel' ? '#fb7185' : '#38bdf8';
    ctx.font = `800 11px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(body.magnetMode === 'repel' ? 'N-N' : 'N-S', 0, 0);
  } else if (body.isBalloon) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-body.radius * 0.3, -body.radius * 0.3, body.radius * 0.22, body.radius * 0.34, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, body.radius);
    ctx.lineTo(0, body.radius + 18);
    ctx.stroke();
  } else if (body.tag === 'vehicle_body') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-body.width * 0.42, -3, body.width * 0.84, 6);
  }
}

function drawBodies(ctx, world, patterns) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    const body = world.bodies[i];
    const mat = MATERIAL_MAP[body.materialId] || MATERIAL_MAP.wood;

    // Ground shadow when near floor
    const distGround = FIELD.groundY - body.aabb.maxY;
    if (distGround >= -4 && distGround < 140) {
      const ratio = 1 - Math.max(0, distGround) / 140;
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * ratio})`;
      ctx.beginPath();
      ctx.ellipse(body.x, FIELD.groundY + 2, Math.max(12, (body.aabb.maxX - body.aabb.minX) * 0.48), 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(body.x, body.y);
    ctx.rotate(body.angle);

    // Subtle drop shadow
    ctx.save();
    ctx.translate(3, 4);
    traceBodyPath(ctx, body);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.fill();
    ctx.restore();

    traceBodyPath(ctx, body);
    ctx.fillStyle = patterns[body.materialId] || mat.fill;
    ctx.fill();

    // Damage cracks
    if (body.damage > body.maxDamage * 0.25 && body.maxDamage > 0) {
      const dmgRatio = Math.min(1, body.damage / body.maxDamage);
      ctx.strokeStyle = `rgba(15, 23, 42, ${0.4 + dmgRatio * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-body.width * 0.25, -body.height * 0.2);
      ctx.lineTo(0, 2);
      ctx.lineTo(body.width * 0.24, body.height * 0.22);
      ctx.stroke();
    }

    drawBodyDetails(ctx, body);

    traceBodyPath(ctx, body);
    ctx.strokeStyle = body.isStatic ? '#94a3b8' : mat.stroke;
    ctx.lineWidth = body.isStatic ? 2.4 : 2;
    ctx.stroke();

    ctx.restore();
  }
}

function drawJoints(ctx, world) {
  for (let i = 0; i < world.joints.length; i += 1) {
    const j = world.joints[i];
    const { a, b } = jointEndpoints(j);
    const stressRatio = j.breakForce > 0 ? Math.min(1, j.stress / j.breakForce) : 0;
    const isHot = stressRatio > 0.6;

    ctx.save();
    if (j.type === 'pin') {
      ctx.fillStyle = isHot ? PALETTE.accentRed : PALETTE.jointPin;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (j.type === 'weld') {
      ctx.strokeStyle = isHot ? PALETTE.accentRed : PALETTE.jointWeld;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x - 6, a.y - 6);
      ctx.lineTo(a.x + 6, a.y + 6);
      ctx.moveTo(a.x + 6, a.y - 6);
      ctx.lineTo(a.x - 6, a.y + 6);
      ctx.stroke();
    } else if (j.type === 'rope') {
      ctx.strokeStyle = isHot ? PALETTE.accentRed : PALETTE.jointRope;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2);
      ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (j.type === 'spring') {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const px = -ny;
      const py = nx;
      const coils = 8;
      ctx.strokeStyle = isHot ? PALETTE.accentRed : PALETTE.jointSpring;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      for (let c = 1; c < coils; c += 1) {
        const t = c / coils;
        const side = (c % 2 === 0 ? 1 : -1) * 7;
        ctx.lineTo(a.x + dx * t + px * side, a.y + dy * t + py * side);
      }
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Live drag spring tether
  if (world.dragSpring && world.dragSpring.body) {
    const ds = world.dragSpring;
    const b = ds.body;
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    const wx = b.x + ds.localX * cos - ds.localY * sin;
    const wy = b.y + ds.localX * sin + ds.localY * cos;
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(ds.targetX, ds.targetY);
    ctx.stroke();
    ctx.restore();
  }
}

function drawToolPreview(ctx, uiState) {
  if (!uiState || !uiState.pointerWorld) return;
  const { x, y } = uiState.pointerWorld;
  if (x < FIELD.leftWall || x > FIELD.rightWall || y < FIELD.ceilingY || y > FIELD.groundY) return;

  if (uiState.pendingJoint) {
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(uiState.pendingJoint.worldX, uiState.pendingJoint.worldY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (uiState.toolId === 'spawn') {
    const obj = SPAWN_OBJECT_MAP[uiState.objectId] || SPAWN_OBJECT_MAP.box;
    const mat = MATERIAL_MAP[uiState.materialId] || MATERIAL_MAP.wood;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(uiState.spawnAngle || 0);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = mat.fill;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    if (obj.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, obj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const w = obj.width || 48;
      const h = obj.height || 48;
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
    }
    ctx.restore();
  }
}

export function renderWorld(ctx, world, patterns, uiState) {
  ctx.save();
  if (world.shake > 0.2) {
    const sx = (Math.sin(world.elapsed * 95) * world.shake) * 0.6;
    const sy = (Math.cos(world.elapsed * 113) * world.shake) * 0.6;
    ctx.translate(sx, sy);
  }

  const cam = uiState.camera || { x: 0, y: 0, zoom: 1 };
  if (cam.zoom !== 1 || cam.x !== 0 || cam.y !== 0) {
    ctx.translate(FIELD.width * 0.5, FIELD.height * 0.5);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-FIELD.width * 0.5 + cam.x, -FIELD.height * 0.5 + cam.y);
  }

  drawGridAndChamber(ctx);
  drawForceFields(ctx, world);
  drawTrailsAndVectors(ctx, world);
  drawBodies(ctx, world, patterns);
  drawJoints(ctx, world);
  renderParticleEffects(ctx, world);
  drawToolPreview(ctx, uiState);

  // Subtle key guide watermark at bottom-right of lab chamber
  ctx.save();
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.textAlign = 'right';
  ctx.fillText('R/Wheel: Rotate · Right-Click: Erase · Space: Pause · G: Gravity · X: Detonate TNT · 1-8: Material', FIELD.rightWall - 12, FIELD.groundY - 12);
  ctx.restore();

  ctx.restore();
}
