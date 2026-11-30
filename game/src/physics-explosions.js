// Explosion radial blast impulse, TNT chain detonation, expanding rings, and shake.

import { applyImpulse, wakeBody } from './physics-body.js';

export function detonateAt(world, x, y, options = {}) {
  const radius = options.radius ?? 210;
  const force = options.force ?? 1150;
  const sourceBody = options.sourceBody ?? null;

  if (sourceBody && !sourceBody.exploded) {
    sourceBody.exploded = true;
    sourceBody.dead = true;
    world.broken += 1;
    world.score += sourceBody.scoreValue ?? 75;
  }

  world.rings.push({
    x,
    y,
    radius: 14,
    maxRadius: radius * 1.12,
    alpha: 1.0,
    color: '#fb923c',
    secondaryColor: '#fde047',
  });
  world.rings.push({
    x,
    y,
    radius: 6,
    maxRadius: radius * 0.65,
    alpha: 0.9,
    color: '#ef4444',
    secondaryColor: '#ffffff',
  });

  world.emitParticles(x, y, 'explosion', 26, '#fb923c');
  world.floatTexts.push({ x, y: y - 16, vy: -45, text: 'BOOM!', color: '#fde047', life: 0.9, maxLife: 0.9 });
  world.shake = Math.min(18, world.shake + 11);
  world.emitSound('explosion', 1);

  for (let i = 0; i < world.bodies.length; i += 1) {
    const b = world.bodies[i];
    if (b.dead || b === sourceBody) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius) continue;

    const falloff = Math.pow(1 - dist / radius, 1.15);
    if (b.explosive && !b.exploded && b.fuseTimer === null) {
      b.fuseTimer = 0.05 + (dist / radius) * 0.09;
      continue;
    }

    if (!b.isStatic) {
      const nx = dist > 1e-4 ? dx / dist : 0;
      const ny = dist > 1e-4 ? dy / dist : -1;
      const imp = force * falloff * Math.max(0.65, Math.min(2.6, Math.sqrt(b.mass)));
      wakeBody(b);
      applyImpulse(b, nx * imp, (ny - 0.16) * imp, (world.rng() - 0.5) * 14, (world.rng() - 0.5) * 14);
      b.damage += 210 * falloff;
    }
  }

  for (let i = 0; i < world.joints.length; i += 1) {
    const j = world.joints[i];
    if (j.broken) continue;
    const dist = Math.hypot(j.bodyA.x - x, j.bodyA.y - y);
    if (dist < radius * 0.65 && Number.isFinite(j.breakForce)) {
      j.stress += (1 - dist / (radius * 0.65)) * j.breakForce * 0.95;
      if (j.stress >= j.breakForce) {
        j.broken = true;
        world.emitSound('snap', 0.8, 'steel');
      }
    }
  }
}

export function processExplosions(world, dt) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    const b = world.bodies[i];
    if (b.dead || b.fuseTimer === null) continue;
    b.fuseTimer -= dt;
    if (b.fuseTimer <= 0 && !b.exploded) {
      detonateAt(world, b.x, b.y, { sourceBody: b });
    }
  }
}
