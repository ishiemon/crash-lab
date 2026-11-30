// Buoyancy for helium balloons, wheel motor drives, drag damping, and velocity trail recording.

import { LIMITS } from './config.js';
import { applyForce, wakeBody } from './physics-body.js';

export function stepBuoyancyAndMotors(world, dt) {
  const gravY = 980 * (world.gravityScale ?? 1);
  const bodies = world.bodies;

  for (let i = 0; i < bodies.length; i += 1) {
    const b = bodies[i];
    if (b.dead || b.isStatic) continue;

    if (b.buoyancy > 0 || b.isBalloon) {
      const boost = b.buoyancy > 0 ? b.buoyancy : 2.3;
      const liftY = gravY !== 0 ? -gravY * boost : -420 * boost;
      applyForce(b, 0, b.mass * liftY);
      b.omega -= b.angle * 1.4 * dt;
    }

    if (b.wheelMotor !== 0) {
      wakeBody(b);
      const diff = b.wheelMotor - b.omega;
      b.omega += Math.max(-18 * dt, Math.min(18 * dt, diff * 8 * dt));
    }

    const linDamp = b.isBalloon ? 0.991 : 0.9985;
    const angDamp = b.isBalloon ? 0.96 : 0.994;
    b.vx *= Math.pow(linDamp, dt * 60);
    b.vy *= Math.pow(linDamp, dt * 60);
    b.omega *= Math.pow(angDamp, dt * 60);
  }
}

export function updateTrails(world) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    const b = world.bodies[i];
    if (b.dead || b.isStatic || b.isDebris) continue;
    const spd = Math.hypot(b.vx, b.vy);
    if (spd > 130) {
      if (world.elapsed - b.lastTrailTime >= 0.024) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > LIMITS.trailLength) b.trail.shift();
        b.lastTrailTime = world.elapsed;
      }
    } else if (b.trail.length > 0 && world.elapsed - b.lastTrailTime > 0.18) {
      b.trail.shift();
    }
  }
}
