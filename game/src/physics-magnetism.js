// Magnetic force fields (attract/repel) and directional wind fan zones with live visualization data.

import { applyForce, wakeBody } from './physics-body.js';

export const MAGNET_RADIUS = 250;
export const FAN_RANGE = 290;
export const FAN_HALF_WIDTH = 44;

export function stepMagnetismAndWind(world, dt, recordVisuals = true) {
  const bodies = world.bodies;
  if (recordVisuals) {
    world.activeWindZones = [];
    world.activeMagnetLinks = [];
  }

  for (let i = 0; i < bodies.length; i += 1) {
    const emitter = bodies[i];
    if (emitter.dead) continue;

    if (emitter.magnetMode) {
      const sign = emitter.magnetMode === 'repel' ? -1 : 1;
      const rad = emitter.magnetRadius ?? MAGNET_RADIUS;
      for (let k = 0; k < bodies.length; k += 1) {
        const target = bodies[k];
        if (target.dead || target.isStatic || target.id === emitter.id) continue;
        const dx = emitter.x - target.x;
        const dy = emitter.y - target.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 18 || dist > rad) continue;
        const magFactor = target.materialId === 'steel' ? 2.6 : 0.35 + target.magnetic * 2.0;
        const falloff = 1 - dist / rad;
        const forceMag = sign * 2600 * magFactor * falloff * Math.min(2.2, target.mass);
        wakeBody(target);
        applyForce(target, (dx / dist) * forceMag, (dy / dist) * forceMag);
        if (recordVisuals && world.activeMagnetLinks.length < 24) {
          world.activeMagnetLinks.push({
            x1: emitter.x,
            y1: emitter.y,
            x2: target.x,
            y2: target.y,
            mode: emitter.magnetMode,
            strength: falloff,
          });
        }
      }
    } else if (emitter.tag === 'fan') {
      const angle = emitter.angle !== 0 ? emitter.angle : emitter.fanAngle;
      const dirX = Math.cos(angle);
      const dirY = Math.sin(angle);
      const perpX = -dirY;
      const perpY = dirX;
      const fanRange = emitter.fanRange ?? FAN_RANGE;

      if (recordVisuals) {
        world.activeWindZones.push({
          x: emitter.x,
          y: emitter.y,
          dirX,
          dirY,
          range: fanRange,
          halfWidth: FAN_HALF_WIDTH,
        });
      }

      if (world.rng() < dt * 20) {
        const offset = (world.rng() - 0.5) * FAN_HALF_WIDTH * 1.5;
        world.emitParticles(
          emitter.x + dirX * 26 + perpX * offset,
          emitter.y + dirY * 26 + perpY * offset,
          'wind',
          1,
          '#5eead4',
        );
      }

      for (let k = 0; k < bodies.length; k += 1) {
        const target = bodies[k];
        if (target.dead || target.isStatic || target.id === emitter.id) continue;
        const rx = target.x - emitter.x;
        const ry = target.y - emitter.y;
        const along = rx * dirX + ry * dirY;
        const across = rx * perpX + ry * perpY;
        if (along < 12 || along > fanRange || Math.abs(across) > FAN_HALF_WIDTH + target.radius * 0.5) {
          continue;
        }
        const falloff = 1 - along / fanRange;
        const areaBoost = Math.max(0.7, Math.min(2.6, (target.width + target.height) / 60));
        const power = (emitter.fanForce ?? 1600) * falloff * areaBoost;
        wakeBody(target);
        applyForce(target, dirX * power, dirY * power);
      }
    }
  }
}
