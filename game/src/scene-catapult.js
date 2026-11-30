// Preset Scene 4: Catapult Launch — Counterweight lever catapult launching
// an explosive projectile toward a fortified target tower and catch basket.

import { FIELD } from './config.js';
import { addBody, addJoint, resetWorld, spawnCatalogObject } from './physics-world.js';

export const SCENE_CATAPULT = {
  id: 'catapult',
  name: 'Catapult Launch',
  subtitle: 'Counterweight lever launch into target fort',
};

export function buildCatapultScene(world) {
  resetWorld(world);
  world.sceneId = SCENE_CATAPULT.id;
  world.sceneTitle = SCENE_CATAPULT.name;

  const g = FIELD.groundY;

  // Trebuchet-style catapult: counterweight drops on right arm, hurling projectile from left arm toward right fort
  const fulcrum = addBody(world, {
    shape: 'polygon', sides: 3, radius: 28, x: 360, y: g - 26,
    materialId: 'stone', isStatic: true, tag: 'fulcrum', label: 'Fulcrum',
  });
  const arm = addBody(world, {
    shape: 'rect', width: 250, height: 18, x: 340, y: g - 60, angle: 0.22,
    materialId: 'steel', tag: 'plank', label: 'Catapult Arm',
  });
  addJoint(world, 'pin', fulcrum, arm, {
    worldAnchorA: { x: 360, y: g - 56 },
    worldAnchorB: { x: 360, y: g - 56 },
    breakForce: 12000,
  });

  // Stopper on the counterweight side so the arm arrests cleanly after swinging clockwise
  addBody(world, {
    shape: 'rect', width: 32, height: 22, x: 455, y: g - 11,
    materialId: 'rubber', isStatic: true, tag: 'stopper', label: 'Bumper',
  });

  // Projectile sitting on the left tip, hurled right-and-up when counterweight slams down
  addBody(world, {
    shape: 'circle', radius: 20, x: 242, y: g - 112,
    materialId: 'rubber', tag: 'projectile', label: 'Launch Shell', massScale: 0.75,
  });

  // Heavy counterweight dropping onto the right tip
  addBody(world, {
    shape: 'circle', radius: 34, x: 448, y: 205,
    materialId: 'steel', tag: 'heavy', label: 'Counterweight', massScale: 3.6,
    vy: 155,
  });

  // Right-side fortress with glass windows, TNT, target, and elevated basket
  const fx = 940;
  addBody(world, { shape: 'rect', width: 24, height: 92, x: fx - 64, y: g - 46, materialId: 'wood', tag: 'pillar' });
  addBody(world, { shape: 'rect', width: 24, height: 92, x: fx + 64, y: g - 46, materialId: 'wood', tag: 'pillar' });
  addBody(world, { shape: 'rect', width: 38, height: 46, x: fx, y: g - 23, materialId: 'tnt', tag: 'barrel' });
  addBody(world, { shape: 'rect', width: 170, height: 16, x: fx, y: g - 100, materialId: 'wood', tag: 'plank' });
  addBody(world, { shape: 'rect', width: 20, height: 76, x: fx - 44, y: g - 146, materialId: 'glass', tag: 'glass' });
  addBody(world, { shape: 'rect', width: 20, height: 76, x: fx + 44, y: g - 146, materialId: 'glass', tag: 'glass' });
  addBody(world, { shape: 'rect', width: 120, height: 16, x: fx, y: g - 192, materialId: 'wood', tag: 'plank' });
  spawnCatalogObject(world, 'target', fx, g - 222, { materialId: 'glass' });

  // Elevated catch basket behind fort
  spawnCatalogObject(world, 'basket', 1140, g - 130, { materialId: 'steel', isStatic: true });
}
