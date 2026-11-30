// Rigid body construction, regular/ramp polygon builders, inertia calculation, and transforms.

import { LIMITS } from './config.js';
import { getMaterialById } from './material-catalog.js';

let nextBodyId = 1;

export function resetBodyIds() {
  nextBodyId = 1;
}

function makeRectVerts(w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  return [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
}

function makeRegularPolygonVerts(sides, radius) {
  const verts = [];
  const offset = -Math.PI * 0.5;
  for (let i = 0; i < sides; i += 1) {
    const ang = offset + (Math.PI * 2 * i) / sides;
    verts.push({ x: Math.cos(ang) * radius, y: Math.sin(ang) * radius });
  }
  return verts;
}

function makeRampVerts(w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  return [
    { x: -hw, y: hh },
    { x: hw, y: hh },
    { x: hw, y: -hh },
  ];
}

function computePolygonProps(verts, density, massScale) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  let inertiaNum = 0;
  const n = verts.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = verts[i];
    const p1 = verts[(i + 1) % n];
    const cross = p0.x * p1.y - p1.x * p0.y;
    area2 += cross;
    cx += (p0.x + p1.x) * cross;
    cy += (p0.y + p1.y) * cross;
    inertiaNum += cross * (
      p0.x * p0.x + p0.x * p1.x + p1.x * p1.x +
      p0.y * p0.y + p0.y * p1.y + p1.y * p1.y
    );
  }
  const area = Math.max(24, Math.abs(area2 * 0.5));
  if (Math.abs(area2) > 1e-6) {
    cx /= 3 * area2;
    cy /= 3 * area2;
  } else {
    cx = 0;
    cy = 0;
  }
  const centered = verts.map((v) => ({ x: v.x - cx, y: v.y - cy }));
  const mass = (area / 1000) * density * massScale;
  let inertia = Math.abs(inertiaNum / 12) / 1000 * density * massScale;
  inertia -= mass * (cx * cx + cy * cy);
  if (!Number.isFinite(inertia) || inertia < mass * 28) {
    inertia = mass * 120;
  }
  return { centered, mass, inertia };
}

export function createBody(spec) {
  const mat = getMaterialById(spec.materialId ?? 'wood');
  const rawShape = spec.shape ?? 'rect';
  const isStatic = Boolean(spec.isStatic);
  const density = spec.density ?? mat.density;
  const massScale = spec.massScale ?? 1;

  let width = spec.width ?? spec.w ?? 44;
  let height = spec.height ?? spec.h ?? 44;
  let radius = spec.radius ?? 22;
  let localVertices = null;
  let mass = 1;
  let inertia = 100;

  if (rawShape === 'circle') {
    const area = Math.PI * radius * radius;
    mass = (area / 1000) * density * massScale;
    inertia = 0.5 * mass * radius * radius;
    width = radius * 2;
    height = radius * 2;
  } else {
    let rawVerts;
    if (Array.isArray(spec.verts) && spec.verts.length >= 3) {
      rawVerts = spec.verts;
    } else if (rawShape === 'ramp') {
      rawVerts = makeRampVerts(width, height);
    } else if (rawShape === 'polygon') {
      rawVerts = makeRegularPolygonVerts(spec.sides ?? 3, radius);
    } else {
      rawVerts = makeRectVerts(width, height);
    }
    const props = computePolygonProps(rawVerts, density, massScale);
    localVertices = props.centered;
    mass = props.mass;
    inertia = props.inertia;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let maxR = 0;
    for (let i = 0; i < localVertices.length; i += 1) {
      const v = localVertices[i];
      maxR = Math.max(maxR, Math.hypot(v.x, v.y));
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    }
    width = maxX - minX;
    height = maxY - minY;
    radius = maxR;
  }

  const invMass = isStatic ? 0 : 1 / Math.max(0.05, mass);
  const invInertia = isStatic ? 0 : 1 / Math.max(8, inertia);
  const maxDamage = spec.hp ?? mat.hp * Math.max(0.7, Math.min(2.6, Math.sqrt(mass)));

  const body = {
    id: nextBodyId++,
    objectId: spec.objectId ?? rawShape,
    label: spec.label ?? rawShape,
    tag: spec.tag ?? 'block',
    shape: rawShape === 'circle' ? 'circle' : 'polygon',
    materialId: mat.id,
    isStatic,
    isDebris: Boolean(spec.isDebris),
    protected: Boolean(spec.protected || spec.tag === 'target' || spec.tag === 'flag' || spec.tag === 'vehicle_body'),
    collisionGroup: spec.collisionGroup ?? 0,
    x: spec.x ?? 0,
    y: spec.y ?? 0,
    angle: spec.angle ?? 0,
    vx: spec.vx ?? 0,
    vy: spec.vy ?? 0,
    omega: spec.omega ?? 0,
    fx: 0,
    fy: 0,
    torque: 0,
    width,
    height,
    w: width,
    h: height,
    radius,
    localVertices,
    worldVertices: localVertices ? localVertices.map((v) => ({ x: v.x, y: v.y })) : null,
    aabb: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    mass: isStatic ? Infinity : mass,
    invMass,
    inertia: isStatic ? Infinity : inertia,
    invInertia,
    friction: spec.friction ?? mat.friction,
    restitution: spec.restitution ?? mat.restitution,
    damage: 0,
    maxDamage,
    brittle: mat.brittle,
    magnetic: spec.magnetic ?? mat.magnetic,
    buoyancy: spec.buoyancy ?? mat.buoyancy,
    explosive: spec.explosive ?? mat.explosive,
    scoreValue: spec.scoreValue ?? 30,
    wheelMotor: spec.wheelMotor ?? 0,
    magnetMode: spec.magnetMode ?? null,
    magnetRadius: spec.magnetRadius ?? 250,
    fanRange: spec.fanRange ?? 280,
    fanForce: spec.fanForce ?? 1400,
    isBalloon: Boolean(spec.isBalloon || mat.id === 'balloon'),
    fuseTimer: spec.fuseTimer ?? null,
    exploded: false,
    dead: false,
    sleeping: false,
    sleepTimer: 0,
    trail: [],
    lastTrailTime: 0,
  };

  updateBodyTransform(body);
  return body;
}

export function updateBodyTransform(body) {
  if (body.shape === 'circle') {
    const r = body.radius;
    body.aabb.minX = body.x - r;
    body.aabb.maxX = body.x + r;
    body.aabb.minY = body.y - r;
    body.aabb.maxY = body.y + r;
    return;
  }
  const cos = Math.cos(body.angle);
  const sin = Math.sin(body.angle);
  const lv = body.localVertices;
  const wv = body.worldVertices;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < lv.length; i += 1) {
    const p = lv[i];
    const wx = body.x + p.x * cos - p.y * sin;
    const wy = body.y + p.x * sin + p.y * cos;
    wv[i].x = wx;
    wv[i].y = wy;
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy;
    if (wy > maxY) maxY = wy;
  }
  body.aabb.minX = minX;
  body.aabb.minY = minY;
  body.aabb.maxX = maxX;
  body.aabb.maxY = maxY;
}

export function wakeBody(body) {
  body.sleeping = false;
  body.sleepTimer = 0;
}

export function applyImpulse(body, ix, iy, rx = 0, ry = 0) {
  if (body.isStatic) return;
  wakeBody(body);
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  body.omega += (rx * iy - ry * ix) * body.invInertia;
}

export function applyForce(body, fx, fy, px = body.x, py = body.y) {
  if (body.isStatic) return;
  wakeBody(body);
  body.fx += fx;
  body.fy += fy;
  body.torque += (px - body.x) * fy - (py - body.y) * fx;
}

export function clampMotion(body) {
  if (body.isStatic) return;
  if (!Number.isFinite(body.x) || !Number.isFinite(body.y) || !Number.isFinite(body.angle)) {
    body.x = 640;
    body.y = 320;
    body.angle = 0;
    body.vx = 0;
    body.vy = 0;
    body.omega = 0;
    return;
  }
  if (!Number.isFinite(body.vx)) body.vx = 0;
  if (!Number.isFinite(body.vy)) body.vy = 0;
  if (!Number.isFinite(body.omega)) body.omega = 0;
  const speed = Math.hypot(body.vx, body.vy);
  if (speed > LIMITS.maxSpeed) {
    const s = LIMITS.maxSpeed / speed;
    body.vx *= s;
    body.vy *= s;
  }
  if (Math.abs(body.omega) > LIMITS.maxOmega) {
    body.omega = Math.sign(body.omega) * LIMITS.maxOmega;
  }
}

export function pointInBody(body, px, py) {
  if (px < body.aabb.minX || px > body.aabb.maxX || py < body.aabb.minY || py > body.aabb.maxY) {
    return false;
  }
  if (body.shape === 'circle') {
    const dx = px - body.x;
    const dy = py - body.y;
    return dx * dx + dy * dy <= body.radius * body.radius;
  }
  const verts = body.worldVertices;
  let sign = 0;
  for (let i = 0; i < verts.length; i += 1) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    if (Math.abs(cross) < 1e-6) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

export function worldToLocal(body, pointOrX, maybeY) {
  const wx = typeof pointOrX === 'object' ? pointOrX.x : pointOrX;
  const wy = typeof pointOrX === 'object' ? pointOrX.y : maybeY;
  const dx = wx - body.x;
  const dy = wy - body.y;
  const cos = Math.cos(body.angle);
  const sin = Math.sin(body.angle);
  return {
    x: dx * cos + dy * sin,
    y: -dx * sin + dy * cos,
  };
}

export function localToWorld(body, lx, ly) {
  const cos = Math.cos(body.angle);
  const sin = Math.sin(body.angle);
  return {
    x: body.x + lx * cos - ly * sin,
    y: body.y + lx * sin + ly * cos,
  };
}

export function bodyKineticEnergy(body) {
  if (body.isStatic) return 0;
  return 0.5 * body.mass * (body.vx * body.vx + body.vy * body.vy) * 0.001 +
    0.5 * body.inertia * (body.omega * body.omega) * 0.001;
}
