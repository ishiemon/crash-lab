// Broad-phase AABB, SAT polygon/circle narrow-phase collision detection, and contact impulse solver.

import { wakeBody } from './physics-body.js';

function aabbOverlap(a, b) {
  return (
    a.aabb.maxX >= b.aabb.minX &&
    a.aabb.minX <= b.aabb.maxX &&
    a.aabb.maxY >= b.aabb.minY &&
    a.aabb.minY <= b.aabb.maxY
  );
}

function circleVsCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rSum = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= rSum * rSum) return null;
  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-6 ? dx / dist : 1;
  const ny = dist > 1e-6 ? dy / dist : 0;
  const depth = rSum - dist;
  return {
    a,
    b,
    nx,
    ny,
    contacts: [{ x: a.x + nx * (a.radius - depth * 0.5), y: a.y + ny * (a.radius - depth * 0.5), depth }],
  };
}

function circleVsPolygon(circle, poly, flip) {
  const verts = poly.worldVertices;
  const n = verts.length;
  let bestDist = -Infinity;
  let bestNx = 0;
  let bestNy = 0;

  for (let i = 0; i < n; i += 1) {
    const v0 = verts[i];
    const v1 = verts[(i + 1) % n];
    const ex = v1.x - v0.x;
    const ey = v1.y - v0.y;
    const len = Math.hypot(ex, ey);
    if (len < 1e-6) continue;
    let nx = ey / len;
    let ny = -ex / len;
    const midX = (v0.x + v1.x) * 0.5 - poly.x;
    const midY = (v0.y + v1.y) * 0.5 - poly.y;
    if (nx * midX + ny * midY < 0) {
      nx = -nx;
      ny = -ny;
    }
    const dist = (circle.x - v0.x) * nx + (circle.y - v0.y) * ny;
    if (dist > circle.radius) return null;
    if (dist > bestDist) {
      bestDist = dist;
      bestNx = nx;
      bestNy = ny;
    }
  }

  let closestX = circle.x;
  let closestY = circle.y;
  let minDistSq = Infinity;
  let nx = bestNx;
  let ny = bestNy;
  let depth = circle.radius - bestDist;

  if (bestDist >= 0) {
    for (let i = 0; i < n; i += 1) {
      const v0 = verts[i];
      const v1 = verts[(i + 1) % n];
      const ex = v1.x - v0.x;
      const ey = v1.y - v0.y;
      const lenSq = ex * ex + ey * ey;
      const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((circle.x - v0.x) * ex + (circle.y - v0.y) * ey) / lenSq)) : 0;
      const px = v0.x + ex * t;
      const py = v0.y + ey * t;
      const dx = circle.x - px;
      const dy = circle.y - py;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDistSq) {
        minDistSq = dSq;
        closestX = px;
        closestY = py;
      }
    }
    if (minDistSq >= circle.radius * circle.radius) return null;
    const d = Math.sqrt(minDistSq);
    if (d > 1e-6) {
      nx = (circle.x - closestX) / d;
      ny = (circle.y - closestY) / d;
    }
    depth = circle.radius - d;
  } else {
    closestX = circle.x - nx * circle.radius;
    closestY = circle.y - ny * circle.radius;
  }

  return {
    a: flip ? poly : circle,
    b: flip ? circle : poly,
    nx: flip ? nx : -nx,
    ny: flip ? ny : -ny,
    contacts: [{ x: closestX, y: closestY, depth }],
  };
}

function getEdgeNormals(poly) {
  const verts = poly.worldVertices;
  const n = verts.length;
  const normals = [];
  for (let i = 0; i < n; i += 1) {
    const v0 = verts[i];
    const v1 = verts[(i + 1) % n];
    const ex = v1.x - v0.x;
    const ey = v1.y - v0.y;
    const len = Math.hypot(ex, ey);
    if (len < 1e-6) continue;
    let nx = ey / len;
    let ny = -ex / len;
    const midX = (v0.x + v1.x) * 0.5 - poly.x;
    const midY = (v0.y + v1.y) * 0.5 - poly.y;
    if (nx * midX + ny * midY < 0) {
      nx = -nx;
      ny = -ny;
    }
    normals.push({ nx, ny, index: i });
  }
  return normals;
}

function projectPoly(verts, nx, ny) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < verts.length; i += 1) {
    const p = verts[i].x * nx + verts[i].y * ny;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return { min, max };
}

function findSupportVertex(verts, nx, ny) {
  let best = Infinity;
  let bestIdx = 0;
  for (let i = 0; i < verts.length; i += 1) {
    const p = verts[i].x * nx + verts[i].y * ny;
    if (p < best) {
      best = p;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function clipSegmentToLine(points, nx, ny, offset) {
  const out = [];
  if (points.length < 2) return out;
  const p0 = points[0];
  const p1 = points[1];
  const d0 = p0.x * nx + p0.y * ny - offset;
  const d1 = p1.x * nx + p1.y * ny - offset;
  if (d0 <= 0) out.push(p0);
  if (d1 <= 0) out.push(p1);
  if (d0 * d1 < 0) {
    const t = d0 / (d0 - d1);
    out.push({ x: p0.x + t * (p1.x - p0.x), y: p0.y + t * (p1.y - p0.y) });
  }
  return out;
}

function polygonVsPolygon(a, b) {
  const normalsA = getEdgeNormals(a);
  const normalsB = getEdgeNormals(b);
  let minOverlap = Infinity;
  let bestAxis = null;
  let refIsA = true;
  let refEdgeIdx = 0;

  for (let i = 0; i < normalsA.length; i += 1) {
    const axis = normalsA[i];
    const pA = projectPoly(a.worldVertices, axis.nx, axis.ny);
    const pB = projectPoly(b.worldVertices, axis.nx, axis.ny);
    const overlap = Math.min(pA.max, pB.max) - Math.max(pA.min, pB.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = axis;
      refIsA = true;
      refEdgeIdx = axis.index;
    }
  }

  for (let i = 0; i < normalsB.length; i += 1) {
    const axis = normalsB[i];
    const pA = projectPoly(a.worldVertices, axis.nx, axis.ny);
    const pB = projectPoly(b.worldVertices, axis.nx, axis.ny);
    const overlap = Math.min(pA.max, pB.max) - Math.max(pA.min, pB.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = axis;
      refIsA = false;
      refEdgeIdx = axis.index;
    }
  }

  if (!bestAxis) return null;

  const refPoly = refIsA ? a : b;
  const incPoly = refIsA ? b : a;
  const refSign = refIsA ? 1 : -1;
  const rVerts = refPoly.worldVertices;
  const iVerts = incPoly.worldVertices;

  const rv0 = rVerts[refEdgeIdx];
  const rv1 = rVerts[(refEdgeIdx + 1) % rVerts.length];
  let refEx = rv1.x - rv0.x;
  let refEy = rv1.y - rv0.y;
  const refLen = Math.hypot(refEx, refEy);
  refEx /= refLen;
  refEy /= refLen;

  let refNx = refEy;
  let refNy = -refEx;
  const rMidX = (rv0.x + rv1.x) * 0.5 - refPoly.x;
  const rMidY = (rv0.y + rv1.y) * 0.5 - refPoly.y;
  if (refNx * rMidX + refNy * rMidY < 0) {
    refNx = -refNx;
    refNy = -refNy;
  }

  const incIdx = findSupportVertex(iVerts, refNx, refNy);
  const prevIdx = (incIdx - 1 + iVerts.length) % iVerts.length;
  const nextIdx = (incIdx + 1) % iVerts.length;
  const vInc = iVerts[incIdx];
  const vPrev = iVerts[prevIdx];
  const vNext = iVerts[nextIdx];
  const dPrev = (vInc.x - vPrev.x) * refNx + (vInc.y - vPrev.y) * refNy;
  const dNext = (vNext.x - vInc.x) * refNx + (vNext.y - vInc.y) * refNy;

  let clipPts = Math.abs(dPrev) < Math.abs(dNext)
    ? [{ x: vPrev.x, y: vPrev.y }, { x: vInc.x, y: vInc.y }]
    : [{ x: vInc.x, y: vInc.y }, { x: vNext.x, y: vNext.y }];

  clipPts = clipSegmentToLine(clipPts, -refEx, -refEy, rv0.x * -refEx + rv0.y * -refEy);
  if (clipPts.length < 2) return null;
  clipPts = clipSegmentToLine(clipPts, refEx, refEy, rv1.x * refEx + rv1.y * refEy);
  if (clipPts.length === 0) return null;

  const refFaceOffset = rv0.x * refNx + rv0.y * refNy;
  const contacts = [];
  for (let i = 0; i < clipPts.length; i += 1) {
    const pt = clipPts[i];
    const sep = pt.x * refNx + pt.y * refNy - refFaceOffset;
    if (sep <= 0.5) {
      contacts.push({ x: pt.x, y: pt.y, depth: Math.max(0.05, -sep) });
    }
  }
  if (contacts.length === 0) {
    contacts.push({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, depth: minOverlap });
  }

  return { a, b, nx: refSign * refNx, ny: refSign * refNy, contacts };
}

export function detectCollision(a, b) {
  if (a.isStatic && b.isStatic) return null;
  if (a.sleeping && b.sleeping) return null;
  if (a.sleeping && b.isStatic) return null;
  if (b.sleeping && a.isStatic) return null;
  if (a.collisionGroup < 0 && a.collisionGroup === b.collisionGroup) return null;
  if (!aabbOverlap(a, b)) return null;

  if (a.shape === 'circle' && b.shape === 'circle') return circleVsCircle(a, b);
  if (a.shape === 'circle' && b.shape === 'polygon') return circleVsPolygon(a, b, false);
  if (a.shape === 'polygon' && b.shape === 'circle') return circleVsPolygon(b, a, true);
  return polygonVsPolygon(a, b);
}

export function resolveContact(manifold) {
  const { a, b, nx, ny, contacts } = manifold;
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum <= 0) return { maxImpulse: 0, x: a.x, y: a.y };

  const restitution = Math.max(a.restitution, b.restitution);
  const friction = Math.sqrt(a.friction * b.friction);
  const count = contacts.length;
  let maxImpulse = 0;
  let impactX = contacts[0].x;
  let impactY = contacts[0].y;

  let maxDepth = 0;
  for (let i = 0; i < count; i += 1) {
    if (contacts[i].depth > maxDepth) maxDepth = contacts[i].depth;
  }
  const slop = 0.35;
  const percent = 0.3;
  const corrMag = Math.max(0, maxDepth - slop) / invMassSum * percent;
  if (corrMag > 0) {
    const cx = corrMag * nx;
    const cy = corrMag * ny;
    if (!a.isStatic) { a.x -= cx * a.invMass; a.y -= cy * a.invMass; }
    if (!b.isStatic) { b.x += cx * b.invMass; b.y += cy * b.invMass; }
  }

  for (let i = 0; i < count; i += 1) {
    const c = contacts[i];
    const rax = c.x - a.x;
    const ray = c.y - a.y;
    const rbx = c.x - b.x;
    const rby = c.y - b.y;

    const vax = a.vx - a.omega * ray;
    const vay = a.vy + a.omega * rax;
    const vbx = b.vx - b.omega * rby;
    const vby = b.vy + b.omega * rbx;
    const rvx = vbx - vax;
    const rvy = vby - vay;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal > 0) continue;

    const raCrossN = rax * ny - ray * nx;
    const rbCrossN = rbx * ny - rby * nx;
    const denom = invMassSum + raCrossN * raCrossN * a.invInertia + rbCrossN * rbCrossN * b.invInertia;
    if (denom <= 1e-8) continue;

    const e = Math.abs(velAlongNormal) < 42 ? 0 : restitution;
    let j = -(1 + e) * velAlongNormal / denom / count;
    if (j <= 0) continue;

    if (j * count > maxImpulse) {
      maxImpulse = j * count;
      impactX = c.x;
      impactY = c.y;
    }

    if (j > 8) {
      if (!a.isStatic) wakeBody(a);
      if (!b.isStatic) wakeBody(b);
    }

    const impX = j * nx;
    const impY = j * ny;
    if (!a.isStatic) {
      a.vx -= impX * a.invMass;
      a.vy -= impY * a.invMass;
      a.omega -= (rax * impY - ray * impX) * a.invInertia;
    }
    if (!b.isStatic) {
      b.vx += impX * b.invMass;
      b.vy += impY * b.invMass;
      b.omega += (rbx * impY - rby * impX) * b.invInertia;
    }

    const nvax = a.vx - a.omega * ray;
    const nvay = a.vy + a.omega * rax;
    const nvbx = b.vx - b.omega * rby;
    const nvby = b.vy + b.omega * rbx;
    const nrvx = nvbx - nvax;
    const nrvy = nvby - nvay;

    let tx = nrvx - (nrvx * nx + nrvy * ny) * nx;
    let ty = nrvy - (nrvx * nx + nrvy * ny) * ny;
    const tLen = Math.hypot(tx, ty);
    if (tLen > 1e-5) {
      tx /= tLen;
      ty /= tLen;
      const raCrossT = rax * ty - ray * tx;
      const rbCrossT = rbx * ty - rby * tx;
      const tDenom = invMassSum + raCrossT * raCrossT * a.invInertia + rbCrossT * rbCrossT * b.invInertia;
      let jt = -(nrvx * tx + nrvy * ty) / tDenom / count;
      const maxFriction = j * friction;
      if (Math.abs(jt) > maxFriction) jt = Math.sign(jt) * maxFriction;
      const fImpX = jt * tx;
      const fImpY = jt * ty;
      if (!a.isStatic) {
        a.vx -= fImpX * a.invMass;
        a.vy -= fImpY * a.invMass;
        a.omega -= (rax * fImpY - ray * fImpX) * a.invInertia;
      }
      if (!b.isStatic) {
        b.vx += fImpX * b.invMass;
        b.vy += fImpY * b.invMass;
        b.omega += (rbx * fImpY - rby * fImpX) * b.invInertia;
      }
    }
  }

  return { maxImpulse, x: impactX, y: impactY };
}
