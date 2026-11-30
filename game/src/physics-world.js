// Core 2D physics world: substeps, chamber boundaries, fragile shattering, debris spawning,
// drag spring, safe body/joint eviction limits, and unified scene/challenge API.

import { FIELD, LIMITS, SOLVER_ITERATIONS, SUBSTEPS } from './config.js';
import { MATERIAL_MAP } from './material-catalog.js';
import { SPAWN_OBJECT_MAP } from './spawn-object-catalog.js';
import {
  applyForce,
  bodyKineticEnergy,
  clampMotion,
  createBody,
  pointInBody,
  resetBodyIds,
  updateBodyTransform,
  wakeBody,
} from './physics-body.js';
import { detectCollision, resolveContact } from './physics-collision.js';
import { createJoint, resetJointIds, solveJoint } from './physics-constraints.js';
import { detonateAt, processExplosions } from './physics-explosions.js';
import { stepMagnetismAndWind } from './physics-magnetism.js';
import { stepBuoyancyAndMotors, updateTrails } from './physics-buoyancy.js';

export function createWorld(rng) {
  const wallAnchor = createBody({
    objectId: 'anchor',
    label: 'Chamber Anchor',
    tag: 'wall',
    shape: 'rect',
    width: 10,
    height: 10,
    x: FIELD.width * 0.5,
    y: FIELD.groundY,
    isStatic: true,
    protected: true,
  });

  const world = {
    rng,
    bodies: [],
    joints: [],
    particles: [],
    rings: [],
    floatTexts: [],
    soundEvents: [],
    activeWindZones: [],
    activeMagnetLinks: [],
    tempMagnet: null,
    dragSpring: null,
    wallBody: wallAnchor,
    chamberWalls: [],
    gravityScale: 1,
    timeScale: 1,
    paused: false,
    elapsed: 0,
    score: 0,
    broken: 0,
    ke: 0,
    shake: 0,
    sceneId: 'tower',
    sceneTitle: 'Tower Smash',
    challengeId: null,
    challengeState: null,
    emitParticles(x, y, kind, count, color) {
      for (let i = 0; i < count; i += 1) {
        if (world.particles.length >= LIMITS.maxParticles) world.particles.shift();
        const ang = world.rng() * Math.PI * 2;
        const spd = kind === 'explosion' ? 90 + world.rng() * 340 : 50 + world.rng() * 190;
        world.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'confetti' ? 140 : 40),
          size: kind === 'explosion' ? 5 + world.rng() * 8 : 3 + world.rng() * 4,
          rot: world.rng() * Math.PI * 2,
          vrot: (world.rng() - 0.5) * 14,
          kind,
          color: kind === 'confetti'
            ? ['#38bdf8', '#facc15', '#f472b6', '#22c55e'][i % 4]
            : color,
          life: kind === 'confetti' ? 1.4 + world.rng() * 0.8 : 0.45 + world.rng() * 0.5,
          maxLife: kind === 'confetti' ? 2.2 : 0.95,
          gScale: kind === 'explosion' ? 0.15 : 0.65,
        });
      }
    },
    emitSound(kind, intensity = 0.5, materialId = 'wood') {
      if (world.soundEvents.length < 18) {
        world.soundEvents.push({ kind, intensity, materialId });
      }
    },
  };

  buildChamberWalls(world);
  return world;
}

function buildChamberWalls(world) {
  const t = 48;
  const w = FIELD.rightWall - FIELD.leftWall;
  const h = FIELD.groundY - FIELD.ceilingY;
  world.chamberWalls = [
    createBody({
      tag: 'wall', label: 'Floor', shape: 'rect', width: w + t * 2, height: t,
      x: (FIELD.leftWall + FIELD.rightWall) * 0.5, y: FIELD.groundY + t * 0.5,
      materialId: 'steel', isStatic: true, friction: 0.72, restitution: 0.15, protected: true,
    }),
    createBody({
      tag: 'wall', label: 'Ceiling', shape: 'rect', width: w + t * 2, height: t,
      x: (FIELD.leftWall + FIELD.rightWall) * 0.5, y: FIELD.ceilingY - t * 0.5,
      materialId: 'steel', isStatic: true, friction: 0.4, restitution: 0.2, protected: true,
    }),
    createBody({
      tag: 'wall', label: 'Left Wall', shape: 'rect', width: t, height: h + t * 2,
      x: FIELD.leftWall - t * 0.5, y: (FIELD.ceilingY + FIELD.groundY) * 0.5,
      materialId: 'steel', isStatic: true, friction: 0.4, restitution: 0.25, protected: true,
    }),
    createBody({
      tag: 'wall', label: 'Right Wall', shape: 'rect', width: t, height: h + t * 2,
      x: FIELD.rightWall + t * 0.5, y: (FIELD.ceilingY + FIELD.groundY) * 0.5,
      materialId: 'steel', isStatic: true, friction: 0.4, restitution: 0.25, protected: true,
    }),
  ];
}

export function resetWorld(world) {
  resetBodyIds();
  resetJointIds();
  world.bodies = [];
  world.joints = [];
  world.particles = [];
  world.rings = [];
  world.floatTexts = [];
  world.soundEvents = [];
  world.activeWindZones = [];
  world.activeMagnetLinks = [];
  world.dragSpring = null;
  world.gravityScale = 1;
  world.timeScale = 1;
  world.paused = false;
  world.elapsed = 0;
  world.score = 0;
  world.broken = 0;
  world.ke = 0;
  world.shake = 0;
  buildChamberWalls(world);
}

function evictExcessBodies(world) {
  while (world.bodies.length >= LIMITS.maxBodies) {
    let idx = world.bodies.findIndex((b) => !b.isStatic && !b.protected && b.isDebris);
    if (idx === -1) idx = world.bodies.findIndex((b) => !b.isStatic && !b.protected);
    if (idx === -1) idx = world.bodies.findIndex((b) => !b.isStatic);
    if (idx === -1) break;
    const removed = world.bodies[idx];
    world.bodies.splice(idx, 1);
    pruneJointsForBody(world, removed.id);
  }
}

function pruneJointsForBody(world, bodyId) {
  for (let i = world.joints.length - 1; i >= 0; i -= 1) {
    const j = world.joints[i];
    if (j.bodyA.id === bodyId || (j.bodyB && j.bodyB.id === bodyId)) {
      world.joints.splice(i, 1);
    }
  }
}

export function addBody(world, spec) {
  evictExcessBodies(world);
  const body = createBody(spec);
  world.bodies.push(body);
  return body;
}

export function addJoint(world, type, bodyA, bodyB, opts = {}) {
  if (world.joints.length >= LIMITS.maxJoints) {
    world.joints.shift();
  }
  const actualB = bodyB === world.wallBody ? null : bodyB;
  const joint = createJoint(type, bodyA, actualB, opts);
  world.joints.push(joint);
  return joint;
}

export function removeBody(world, body) {
  const idx = world.bodies.indexOf(body);
  if (idx === -1) return false;
  world.bodies.splice(idx, 1);
  pruneJointsForBody(world, body.id);
  return true;
}

export function removeJoint(world, joint) {
  const idx = world.joints.indexOf(joint);
  if (idx === -1) return false;
  world.joints.splice(idx, 1);
  return true;
}

export function findBodyAt(world, wx, wy) {
  for (let i = world.bodies.length - 1; i >= 0; i -= 1) {
    const b = world.bodies[i];
    if (pointInBody(b, wx, wy)) return b;
  }
  return null;
}

export function spawnCatalogObject(world, objectId, x, y, opts = {}) {
  const def = SPAWN_OBJECT_MAP[objectId] || SPAWN_OBJECT_MAP.box;
  const materialId = opts.materialId ?? def.defaultMaterial;
  const isStatic = opts.isStatic ?? Boolean(def.isStatic);
  const angle = opts.angle ?? 0;

  if (def.id === 'basket') {
    const group = -(100 + world.bodies.length);
    const base = addBody(world, {
      objectId: 'basket', label: 'Basket Base', tag: 'basket', shape: 'rect',
      width: 84, height: 12, x, y: y + 20, angle, materialId, isStatic, protected: true, collisionGroup: group,
    });
    const leftW = addBody(world, {
      objectId: 'basket', label: 'Basket Wall', tag: 'basket', shape: 'rect',
      width: 12, height: 52, x: x - 36, y: y - 4, angle, materialId, isStatic, protected: true, collisionGroup: group,
    });
    const rightW = addBody(world, {
      objectId: 'basket', label: 'Basket Wall', tag: 'basket', shape: 'rect',
      width: 12, height: 52, x: x + 36, y: y - 4, angle, materialId, isStatic, protected: true, collisionGroup: group,
    });
    if (!isStatic) {
      addJoint(world, 'weld', base, leftW, { worldAnchorA: { x: x - 36, y: y + 16 }, breakForce: 9000 });
      addJoint(world, 'weld', base, rightW, { worldAnchorA: { x: x + 36, y: y + 16 }, breakForce: 9000 });
    }
    return base;
  }

  const body = addBody(world, {
    objectId: def.id,
    label: def.label,
    tag: opts.tag ?? def.tag,
    shape: def.shape,
    width: def.width,
    height: def.height,
    radius: def.radius,
    sides: def.sides,
    x,
    y,
    angle,
    materialId,
    isStatic,
    scoreValue: def.scoreValue,
    wheelMotor: def.id === 'wheel' ? (opts.wheelMotor ?? 0) : 0,
  });

  if (def.autoPin === 'center' && !isStatic) {
    addJoint(world, 'pin', body, null, { worldAnchorA: { x, y }, worldAnchorB: { x, y }, breakForce: 8500 });
  } else if (def.autoPin === 'spring' && !isStatic) {
    addJoint(world, 'pin', body, null, { worldAnchorA: { x: x - 44, y }, worldAnchorB: { x: x - 44, y }, breakForce: 8500 });
    addJoint(world, 'spring', body, null, {
      worldAnchorA: { x: x + 40, y }, worldAnchorB: { x: x + 40, y: y + 36 },
      length: 36, stiffness: 280, damping: 14, breakForce: 8500,
    });
  }
  return body;
}

function shatterBody(world, body, cx, cy) {
  if (body.dead || body.isStatic) return;
  if (body.explosive && !body.exploded) {
    detonateAt(world, body.x, body.y, { sourceBody: body });
    return;
  }
  body.dead = true;
  world.broken += 1;
  const pts = body.scoreValue ?? 35;
  world.score += pts;
  world.floatTexts.push({ x: body.x, y: body.y - 10, vy: -38, text: `+${pts}`, color: '#fbbf24', life: 0.85, maxLife: 0.85 });

  const mat = MATERIAL_MAP[body.materialId] || MATERIAL_MAP.wood;
  world.emitParticles(cx ?? body.x, cy ?? body.y, 'debris', 12, mat.accent);
  world.emitSound('break', 0.8, body.materialId);

  if (!body.isDebris && world.bodies.length < LIMITS.maxBodies - 12 && !body.isBalloon) {
    const count = body.width * body.height > 1500 ? 3 : 2;
    const sz = Math.max(8, Math.min(16, Math.min(body.width, body.height) * 0.42));
    for (let s = 0; s < count; s += 1) {
      const ang = (Math.PI * 2 * s) / count + world.rng() * 0.5;
      world.bodies.push(createBody({
        objectId: 'shard', label: 'Debris', tag: 'debris', shape: 'polygon', sides: 3, radius: sz,
        x: body.x + Math.cos(ang) * 8, y: body.y + Math.sin(ang) * 8,
        vx: body.vx * 0.7 + Math.cos(ang) * (75 + world.rng() * 95),
        vy: body.vy * 0.7 + Math.sin(ang) * (75 + world.rng() * 95) - 35,
        omega: (world.rng() - 0.5) * 14,
        materialId: body.materialId, isDebris: true, hp: 22,
      }));
    }
  }
}

function handleImpact(world, a, b, impulse, cx, cy) {
  if (impulse < 32) return;
  if (impulse > 55) {
    const matId = !a.isStatic ? a.materialId : b.materialId;
    world.emitSound('impact', Math.min(1, impulse / 420), matId);
  }
  if (impulse > 130) {
    world.emitParticles(cx, cy, 'spark', Math.min(5, Math.floor(impulse / 120)), '#fef08a');
  }

  const list = [a, b];
  for (let i = 0; i < 2; i += 1) {
    const body = list[i];
    if (body.dead || body.isStatic) continue;
    if (body.materialId === 'rubber' || body.tag === 'vehicle_body' || body.tag === 'wheel') continue;
    if (body.isBalloon && impulse > 45) {
      shatterBody(world, body, cx, cy);
      continue;
    }
    if (body.explosive && impulse > 145) {
      shatterBody(world, body, cx, cy);
      continue;
    }
    const scale = body.brittle ? 0.34 : 0.1;
    const dmg = Math.max(0, impulse - 140) * scale;
    if (dmg > 0) {
      body.damage += dmg;
      if (body.damage >= body.maxDamage) {
        shatterBody(world, body, cx, cy);
      }
    }
  }
}

function areJointConnected(world, aId, bId) {
  for (let i = 0; i < world.joints.length; i += 1) {
    const j = world.joints[i];
    if (j.broken || j.collideConnected) continue;
    const ja = j.bodyA.id;
    const jb = j.bodyB ? j.bodyB.id : -1;
    if ((ja === aId && jb === bId) || (ja === bId && jb === aId)) return true;
  }
  return false;
}

function clampToChamber(body) {
  if (body.isStatic) return;
  const r = Math.min(body.radius, 36);
  if (body.x < FIELD.leftWall - 40) { body.x = FIELD.leftWall + r; body.vx = Math.abs(body.vx) * 0.25; }
  if (body.x > FIELD.rightWall + 40) { body.x = FIELD.rightWall - r; body.vx = -Math.abs(body.vx) * 0.25; }
  if (body.y < FIELD.ceilingY - 40) { body.y = FIELD.ceilingY + r; body.vy = Math.abs(body.vy) * 0.25; }
  if (body.y > FIELD.groundY + 40) { body.y = FIELD.groundY - r; body.vy = -Math.abs(body.vy) * 0.25; }
}

function updateVisualEffects(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) { world.particles.splice(i, 1); continue; }
    p.vy += 980 * p.gScale * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;
  }
  for (let i = world.rings.length - 1; i >= 0; i -= 1) {
    const r = world.rings[i];
    r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 11);
    r.alpha -= dt * 2.2;
    if (r.alpha <= 0.02) world.rings.splice(i, 1);
  }
  for (let i = world.floatTexts.length - 1; i >= 0; i -= 1) {
    const ft = world.floatTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    if (ft.life <= 0) world.floatTexts.splice(i, 1);
  }
  world.shake = Math.max(0, world.shake - dt * 28);
}

export function stepWorld(world, dt) {
  if (world.paused) {
    updateVisualEffects(world, dt * 0.25);
    return;
  }

  const scaledDt = Math.min(0.05, dt) * world.timeScale;
  const subDt = scaledDt / SUBSTEPS;
  const gravY = 980 * world.gravityScale;

  const framePairImpacts = new Map();

  for (let sub = 0; sub < SUBSTEPS; sub += 1) {
    stepBuoyancyAndMotors(world, subDt);
    stepMagnetismAndWind(world, subDt);

    if (world.dragSpring && world.dragSpring.body && !world.dragSpring.body.dead) {
      const ds = world.dragSpring;
      const b = ds.body;
      wakeBody(b);
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      const wx = b.x + ds.localX * cos - ds.localY * sin;
      const wy = b.y + ds.localX * sin + ds.localY * cos;
      const fx = (ds.targetX - wx) * 140 - b.vx * 10;
      const fy = (ds.targetY - wy) * 140 - b.vy * 10;
      applyForce(b, fx * b.mass, fy * b.mass, wx, wy);
    }

    for (let i = 0; i < world.bodies.length; i += 1) {
      const b = world.bodies[i];
      if (b.dead || b.isStatic || b.sleeping) { b.fx = 0; b.fy = 0; b.torque = 0; continue; }
      b.vx += (b.fx * b.invMass) * subDt;
      b.vy += (gravY + b.fy * b.invMass) * subDt;
      b.omega += b.torque * b.invInertia * subDt;
      b.fx = 0;
      b.fy = 0;
      b.torque = 0;
      clampMotion(b);
    }

    const manifolds = [];
    const allBodies = world.chamberWalls.concat(world.bodies);
    for (let i = 0; i < allBodies.length; i += 1) {
      const a = allBodies[i];
      if (a.dead) continue;
      for (let k = i + 1; k < allBodies.length; k += 1) {
        const b = allBodies[k];
        if (b.dead) continue;
        if (areJointConnected(world, a.id, b.id)) continue;
        const m = detectCollision(a, b);
        if (m) manifolds.push(m);
      }
    }

    for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
      for (let i = 0; i < manifolds.length; i += 1) {
        const m = manifolds[i];
        const res = resolveContact(m);
        if (iter === 0 && res.maxImpulse > 0) {
          const key = m.a.id < m.b.id ? `${m.a.id}:${m.b.id}` : `${m.b.id}:${m.a.id}`;
          const prev = framePairImpacts.get(key);
          if (!prev || res.maxImpulse > prev.maxImpulse) {
            framePairImpacts.set(key, { a: m.a, b: m.b, maxImpulse: res.maxImpulse, x: res.x, y: res.y });
          }
        }
      }
      for (let i = 0; i < world.joints.length; i += 1) {
        const snapped = solveJoint(world.joints[i], subDt);
        if (snapped) {
          const j = world.joints[i];
          world.emitParticles(j.bodyA.x, j.bodyA.y, 'spark', 8, '#fb7185');
          world.emitSound('snap', 0.8, 'steel');
        }
      }
    }

    for (let i = 0; i < world.bodies.length; i += 1) {
      const b = world.bodies[i];
      if (b.dead || b.isStatic) continue;
      if (!b.sleeping) {
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.angle += b.omega * subDt;
      }
      clampMotion(b);
      clampToChamber(b);
      updateBodyTransform(b);

      const spdSq = b.vx * b.vx + b.vy * b.vy;
      if (spdSq < 32 && Math.abs(b.omega) < 0.08 && !b.isBalloon && b.wheelMotor === 0) {
        b.sleepTimer += subDt;
        if (b.sleepTimer > 1.8) b.sleeping = true;
      } else {
        b.sleepTimer = 0;
        b.sleeping = false;
      }
    }
  }

  framePairImpacts.forEach((entry) => {
    handleImpact(world, entry.a, entry.b, entry.maxImpulse, entry.x, entry.y);
  });

  for (let i = world.bodies.length - 1; i >= 0; i -= 1) {
    if (world.bodies[i].dead) {
      const id = world.bodies[i].id;
      world.bodies.splice(i, 1);
      pruneJointsForBody(world, id);
    }
  }
  for (let i = world.joints.length - 1; i >= 0; i -= 1) {
    if (world.joints[i].broken) world.joints.splice(i, 1);
  }

  world.elapsed += scaledDt;
  processExplosions(world, scaledDt);
  updateTrails(world);
  updateVisualEffects(world, dt);

  let keSum = 0;
  for (let i = 0; i < world.bodies.length; i += 1) {
    keSum += bodyKineticEnergy(world.bodies[i]);
  }
  world.ke = Math.round(keSum);
}

export const createPhysicsWorld = createWorld;
export const stepPhysicsWorld = stepWorld;

