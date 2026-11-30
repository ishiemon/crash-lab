// Preset Scene 5: Domino Run — Elevated ball starter triggering 18 cascading dominoes,
// a mid-run seesaw relay, TNT finale, target knock, and finish flag.

import { FIELD } from './config.js';
import { addBody, resetWorld, spawnCatalogObject } from './physics-world.js';

export const SCENE_DOMINO = {
  id: 'domino',
  name: 'Domino Run',
  subtitle: '18-tile cascade into TNT & Goal Flag',
};

export function buildDominoScene(world) {
  resetWorld(world);
  world.sceneId = SCENE_DOMINO.id;
  world.sceneTitle = SCENE_DOMINO.name;

  const g = FIELD.groundY;

  // Elevated starter shelf and ramp
  addBody(world, {
    shape: 'rect', width: 180, height: 18, x: 265, y: g - 140, angle: 0.24,
    materialId: 'steel', isStatic: true, tag: 'ramp', label: 'Starter Chute', friction: 0.04,
  });
  addBody(world, {
    shape: 'circle', radius: 22, x: 205, y: g - 185,
    materialId: 'steel', tag: 'starter_ball', label: 'Trigger Ball', vx: 145,
  });

  // Elevated shelf with upper dominoes
  addBody(world, {
    shape: 'rect', width: 260, height: 16, x: 460, y: g - 92,
    materialId: 'stone', isStatic: true, tag: 'shelf', label: 'Upper Track',
  });
  for (let i = 0; i < 6; i += 1) {
    addBody(world, {
      shape: 'rect', width: 14, height: 64, x: 370 + i * 34, y: g - 132,
      materialId: i % 2 === 0 ? 'wood' : 'ice', tag: 'domino', label: 'Domino',
    });
  }

  // Trigger ball sitting on edge of upper track to fall onto lower dominoes
  addBody(world, {
    shape: 'circle', radius: 18, x: 575, y: g - 118,
    materialId: 'rubber', tag: 'relay_ball', label: 'Relay Ball',
  });

  // Ground-level domino cascade (12 tiles)
  for (let i = 0; i < 12; i += 1) {
    addBody(world, {
      shape: 'rect', width: 14, height: 68, x: 615 + i * 36, y: g - 34,
      materialId: i === 11 ? 'steel' : (i % 3 === 0 ? 'stone' : 'wood'),
      tag: 'domino', label: 'Domino',
    });
  }

  // Finale platform: TNT barrel, glass target, and finish flag
  addBody(world, {
    shape: 'rect', width: 38, height: 48, x: 1060, y: g - 24,
    materialId: 'tnt', tag: 'barrel', label: 'Finale TNT',
  });
  spawnCatalogObject(world, 'target', 1120, g - 24, { materialId: 'glass' });
  spawnCatalogObject(world, 'flag', 1190, g - 38, { isStatic: true });
}
