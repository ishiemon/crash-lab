// Challenge 1: Knock the Target — Knock or shatter all glass targets off their pedestals.

import { FIELD } from './config.js';
import { addBody, addJoint, resetWorld, spawnCatalogObject } from './physics-world.js';

export const CHALLENGE_TARGET = {
  id: 'target',
  name: 'Knock the Target',
  goalText: 'Knock or shatter both targets',
  bonus: 500,
};

export function setupTargetChallenge(world) {
  resetWorld(world);
  world.sceneId = 'challenge-target';
  world.sceneTitle = CHALLENGE_TARGET.name;

  const g = FIELD.groundY;

  // Catapult ready on left
  const fulcrum = addBody(world, {
    shape: 'polygon', sides: 3, radius: 26, x: 355, y: g - 24,
    materialId: 'stone', isStatic: true, tag: 'fulcrum',
  });
  const arm = addBody(world, {
    shape: 'rect', width: 240, height: 18, x: 355, y: g - 52, angle: -0.15,
    materialId: 'steel', tag: 'plank',
  });
  addJoint(world, 'pin', fulcrum, arm, {
    worldAnchorA: { x: 355, y: g - 52 },
    worldAnchorB: { x: 355, y: g - 52 },
    breakForce: 9000,
  });
  addBody(world, {
    shape: 'circle', radius: 20, x: 455, y: g - 88,
    materialId: 'steel', tag: 'projectile',
  });
  addBody(world, {
    shape: 'circle', radius: 34, x: 250, y: 215,
    materialId: 'steel', tag: 'heavy', massScale: 3.3, vy: 120,
  });

  // Two target pedestals on the right
  addBody(world, { shape: 'rect', width: 26, height: 110, x: 890, y: g - 55, materialId: 'wood', tag: 'pillar' });
  addBody(world, { shape: 'rect', width: 26, height: 150, x: 1030, y: g - 75, materialId: 'wood', tag: 'pillar' });
  addBody(world, { shape: 'rect', width: 38, height: 42, x: 960, y: g - 21, materialId: 'tnt', tag: 'barrel' });
  const t1 = spawnCatalogObject(world, 'target', 890, g - 132, { materialId: 'glass' });
  const t2 = spawnCatalogObject(world, 'target', 1030, g - 172, { materialId: 'glass' });

  return {
    targetIds: [t1.id, t2.id],
    initialYs: { [t1.id]: t1.y, [t2.id]: t2.y },
    timeLimit: 45,
  };
}

export function evaluateTargetChallenge(world, state) {
  let downCount = 0;
  for (let i = 0; i < state.targetIds.length; i += 1) {
    const id = state.targetIds[i];
    const body = world.bodies.find((b) => b.id === id);
    if (!body || body.dead || body.y > state.initialYs[id] + 48 || Math.abs(body.vx) > 90) {
      downCount += 1;
    }
  }
  return {
    progress: `${downCount}/${state.targetIds.length} targets down`,
    won: downCount >= state.targetIds.length,
    failed: false,
  };
}
