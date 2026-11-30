// Pin, Spring, Rope, and Weld joint creation and impulse constraint solver with break thresholds.

import { localToWorld, wakeBody, worldToLocal } from './physics-body.js';

let nextJointId = 1;

export function resetJointIds() {
  nextJointId = 1;
}

export function createJoint(type, bodyA, bodyB, spec = {}) {
  const anchorA = spec.worldAnchorA ?? { x: bodyA.x, y: bodyA.y };
  const anchorB = spec.worldAnchorB ?? (bodyB ? { x: bodyB.x, y: bodyB.y } : { ...anchorA });

  const localA = spec.localA ?? worldToLocal(bodyA, anchorA.x, anchorA.y);
  const localB = spec.localB ?? (bodyB ? worldToLocal(bodyB, anchorB.x, anchorB.y) : { ...anchorB });
  const initLen = Math.hypot(anchorB.x - anchorA.x, anchorB.y - anchorA.y);

  return {
    id: nextJointId++,
    type: type ?? 'pin',
    bodyA,
    bodyB: bodyB ?? null,
    localA,
    localB,
    length: spec.length ?? Math.max(8, initLen),
    stiffness: spec.stiffness ?? (type === 'spring' ? 180 : 0.85),
    damping: spec.damping ?? (type === 'spring' ? 10 : 0.25),
    breakForce: spec.breakForce ?? 7200,
    referenceAngle: spec.referenceAngle ?? ((bodyB ? bodyB.angle : 0) - bodyA.angle),
    collideConnected: spec.collideConnected ?? (type === 'rope' || type === 'spring'),
    stress: 0,
    broken: false,
  };
}

export function jointEndpoints(joint) {
  const a = localToWorld(joint.bodyA, joint.localA.x, joint.localA.y);
  const b = joint.bodyB
    ? localToWorld(joint.bodyB, joint.localB.x, joint.localB.y)
    : { x: joint.localB.x, y: joint.localB.y };
  return { a, b };
}

function applyPointImpulse(bodyA, bodyB, ra, rb, ix, iy) {
  if (!bodyA.isStatic) {
    bodyA.vx -= ix * bodyA.invMass;
    bodyA.vy -= iy * bodyA.invMass;
    bodyA.omega -= (ra.x * iy - ra.y * ix) * bodyA.invInertia;
  }
  if (bodyB && !bodyB.isStatic) {
    bodyB.vx += ix * bodyB.invMass;
    bodyB.vy += iy * bodyB.invMass;
    bodyB.omega += (rb.x * iy - rb.y * ix) * bodyB.invInertia;
  }
}

export function solveJoint(joint, dt) {
  if (joint.broken || joint.bodyA.dead || (joint.bodyB && joint.bodyB.dead)) {
    joint.broken = true;
    return false;
  }

  const bodyA = joint.bodyA;
  const bodyB = joint.bodyB;
  const { a: pa, b: pb } = jointEndpoints(joint);
  const ra = { x: pa.x - bodyA.x, y: pa.y - bodyA.y };
  const rb = bodyB ? { x: pb.x - bodyB.x, y: pb.y - bodyB.y } : { x: 0, y: 0 };

  const invMassA = bodyA.isStatic ? 0 : bodyA.invMass;
  const invMassB = bodyB && !bodyB.isStatic ? bodyB.invMass : 0;
  const invInA = bodyA.isStatic ? 0 : bodyA.invInertia;
  const invInB = bodyB && !bodyB.isStatic ? bodyB.invInertia : 0;
  if (invMassA + invMassB + invInA + invInB === 0) return false;

  const vax = bodyA.vx - bodyA.omega * ra.y;
  const vay = bodyA.vy + bodyA.omega * ra.x;
  const vbx = bodyB ? bodyB.vx - bodyB.omega * rb.y : 0;
  const vby = bodyB ? bodyB.vy + bodyB.omega * rb.x : 0;

  let loadMag = 0;

  if (joint.type === 'pin' || joint.type === 'weld') {
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const rvx = vbx - vax;
    const rvy = vby - vay;
    const beta = 0.2 / Math.max(dt, 1 / 240);

    const k11 = invMassA + invMassB + invInA * ra.y * ra.y + invInB * rb.y * rb.y;
    const k12 = -invInA * ra.x * ra.y - invInB * rb.x * rb.y;
    const k22 = invMassA + invMassB + invInA * ra.x * ra.x + invInB * rb.x * rb.x;
    const det = k11 * k22 - k12 * k12;

    if (det > 1e-8) {
      const targetVx = rvx + beta * dx;
      const targetVy = rvy + beta * dy;
      const invDet = 1 / det;
      const ix = -(k22 * targetVx - k12 * targetVy) * invDet;
      const iy = -(k11 * targetVy - k12 * targetVx) * invDet;
      applyPointImpulse(bodyA, bodyB, ra, rb, ix, iy);
      loadMag += Math.hypot(ix, iy) * 14 + Math.hypot(dx, dy) * 35;
    }

    if (joint.type === 'weld') {
      const curDiff = (bodyB ? bodyB.angle : 0) - bodyA.angle - joint.referenceAngle;
      const relOmega = (bodyB ? bodyB.omega : 0) - bodyA.omega;
      const invRot = invInA + invInB;
      if (invRot > 1e-9) {
        const angBias = 0.22 * curDiff / Math.max(dt, 1 / 240);
        const angImpulse = -(relOmega + angBias) / invRot;
        if (!bodyA.isStatic) bodyA.omega -= angImpulse * invInA;
        if (bodyB && !bodyB.isStatic) bodyB.omega += angImpulse * invInB;
        loadMag += Math.abs(angImpulse) * 0.12;
      }
    }
  } else if (joint.type === 'rope') {
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const dist = Math.hypot(dx, dy);
    if (dist > joint.length && dist > 1e-5) {
      const nx = dx / dist;
      const ny = dy / dist;
      const rvx = vbx - vax;
      const rvy = vby - vay;
      const relVel = rvx * nx + rvy * ny;
      const stretch = dist - joint.length;
      const raCrossN = ra.x * ny - ra.y * nx;
      const rbCrossN = rb.x * ny - rb.y * nx;
      const denom = invMassA + invMassB + raCrossN * raCrossN * invInA + rbCrossN * rbCrossN * invInB;
      if (denom > 1e-8) {
        const bias = -(0.28 / Math.max(dt, 1 / 240)) * stretch;
        const lambda = -(relVel - bias) / denom;
        if (lambda < 0) {
          const ix = lambda * nx;
          const iy = lambda * ny;
          applyPointImpulse(bodyA, bodyB, ra, rb, ix, iy);
          loadMag = Math.abs(lambda) * 14 + stretch * 45;
        }
      }
    }
  } else if (joint.type === 'spring') {
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1e-5) {
      const nx = dx / dist;
      const ny = dy / dist;
      const stretch = dist - joint.length;
      const rvx = vbx - vax;
      const rvy = vby - vay;
      const relVel = rvx * nx + rvy * ny;
      const force = joint.stiffness * stretch + joint.damping * relVel;
      const imp = Math.max(-55, Math.min(55, force * dt));
      const ix = -imp * nx;
      const iy = -imp * ny;
      wakeBody(bodyA);
      if (bodyB) wakeBody(bodyB);
      applyPointImpulse(bodyA, bodyB, ra, rb, ix, iy);
      loadMag = Math.abs(force);
    }
  }

  joint.stress = joint.stress * 0.86 + loadMag * 0.14;
  if (joint.stress > joint.breakForce) {
    joint.broken = true;
    return true;
  }
  return false;
}
