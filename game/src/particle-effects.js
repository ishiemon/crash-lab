// Particle emitters, shockwave rings, floating callouts, simulation updates, and Canvas renderer.

import { LIMITS, MONO_FONT } from './config.js';
import { getMaterialById } from './material-catalog.js';

function pushParticle(world, p) {
  if (world.particles.length >= LIMITS.maxParticles) {
    world.particles.shift();
  }
  world.particles.push(p);
}

export function spawnDebrisParticles(world, x, y, materialId, count = 12) {
  const mat = getMaterialById(materialId);
  for (let i = 0; i < count; i += 1) {
    const ang = world.rng() * Math.PI * 2;
    const spd = 70 + world.rng() * 240;
    pushParticle(world, {
      kind: 'debris',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 60,
      size: 3 + world.rng() * 5,
      rot: world.rng() * Math.PI * 2,
      omega: (world.rng() - 0.5) * 14,
      color: i % 3 === 0 ? mat.accent : mat.fill,
      life: 0.5 + world.rng() * 0.55,
      maxLife: 1.05,
      gravityScale: 0.7,
    });
  }
}

export function spawnExplosionParticles(world, x, y, radius = 180) {
  const fireCount = 26;
  for (let i = 0; i < fireCount; i += 1) {
    const ang = world.rng() * Math.PI * 2;
    const spd = (0.25 + world.rng() * 0.95) * radius * 2.2;
    const isSmoke = i % 3 === 0;
    pushParticle(world, {
      kind: 'explosion',
      x: x + Math.cos(ang) * 8,
      y: y + Math.sin(ang) * 8,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (isSmoke ? 45 : 20),
      size: isSmoke ? 12 + world.rng() * 14 : 7 + world.rng() * 11,
      rot: 0,
      omega: 0,
      color: isSmoke ? '#475569' : (i % 2 === 0 ? '#fb923c' : '#fde047'),
      life: isSmoke ? 0.75 + world.rng() * 0.5 : 0.32 + world.rng() * 0.3,
      maxLife: isSmoke ? 1.25 : 0.62,
      gravityScale: isSmoke ? -0.15 : 0.15,
    });
  }
}

export function spawnSparkParticles(world, x, y, color = '#fde047', count = 8) {
  for (let i = 0; i < count; i += 1) {
    const ang = world.rng() * Math.PI * 2;
    const spd = 80 + world.rng() * 180;
    pushParticle(world, {
      kind: 'spark',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 2.5 + world.rng() * 2,
      rot: 0,
      omega: 0,
      color,
      life: 0.22 + world.rng() * 0.22,
      maxLife: 0.44,
      gravityScale: 0.3,
    });
  }
}

export function spawnConfettiParticles(world, x, y, count = 36) {
  const colors = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a78bfa', '#f87171'];
  for (let i = 0; i < count; i += 1) {
    const ang = world.rng() * Math.PI * 2;
    const spd = 90 + world.rng() * 240;
    pushParticle(world, {
      kind: 'confetti',
      x: x + (world.rng() - 0.5) * 180,
      y: y + (world.rng() - 0.5) * 60,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 120,
      size: 4 + world.rng() * 3,
      rot: world.rng() * Math.PI * 2,
      omega: (world.rng() - 0.5) * 12,
      color: colors[i % colors.length],
      life: 1.4 + world.rng() * 0.9,
      maxLife: 2.3,
      gravityScale: 0.28,
    });
  }
}

export function spawnFloatingText(world, x, y, text, color = '#fde047') {
  world.floatTexts.push({
    x,
    y,
    vy: -42,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
  });
}

export function updateEffects(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.vy += 980 * p.gravityScale * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.omega * dt;
  }

  for (let i = world.rings.length - 1; i >= 0; i -= 1) {
    const sw = world.rings[i];
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 11);
    sw.alpha -= dt * 2.2;
    if (sw.alpha <= 0.02) {
      world.rings.splice(i, 1);
    }
  }

  for (let i = world.floatTexts.length - 1; i >= 0; i -= 1) {
    const pop = world.floatTexts[i];
    pop.life -= dt;
    pop.y += pop.vy * dt;
    if (pop.life <= 0) {
      world.floatTexts.splice(i, 1);
    }
  }

  world.shake = Math.max(0, world.shake - dt * 28);
}

export function renderParticleEffects(ctx, world) {
  for (let i = 0; i < world.rings.length; i += 1) {
    const r = world.rings[i];
    const alpha = Math.max(0, Math.min(1, r.alpha));
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4.5 * alpha + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = r.secondaryColor || '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < world.particles.length; i += 1) {
    const p = world.particles[i];
    const ratio = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.min(1, ratio * 1.3);
    ctx.fillStyle = p.color;
    if (p.kind === 'explosion') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * ratio + 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
    } else {
      ctx.fillRect(-p.size * 0.6, -p.size * 0.6, p.size * 1.2, p.size * 1.2);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-p.size * 0.6, -p.size * 0.6, p.size * 1.2, p.size * 1.2);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.font = `800 14px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < world.floatTexts.length; i += 1) {
    const ft = world.floatTexts[i];
    const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#090d16';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}
