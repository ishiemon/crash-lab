// Preset Scene 1: Tower Smash — A 4-tier wood, stone, glass, and TNT tower
// facing a suspended heavy steel wrecking ball on a rope pendulum.

import { FIELD } from './config.js';
import { addBody, addJoint, resetWorld, spawnCatalogObject } from './physics-world.js';

export const SCENE_TOWER = {
  id: 'tower',
  name: 'Tower Smash',
  subtitle: 'Wrecking ball vs 4-tier TNT tower',
};

export function buildTowerScene(world) {
  resetWorld(world);
  world.sceneId = SCENE_TOWER.id;
  world.sceneTitle = SCENE_TOWER.name;

  const g = FIELD.groundY;
  const cx = 840;

  // Multi-tier tower with alternating stone/wood pillars, glass windows, and TNT cores
  const tierHeights = [80, 74, 70, 64];
  let curY = g;

  for (let tier = 0; tier < 4; tier += 1) {
    const h = tierHeights[tier];
    const span = 148 - tier * 18;
    const pillarY = curY - h * 0.5;

    addBody(world, {
      shape: 'rect', width: 24, height: h, x: cx - span * 0.5, y: pillarY,
      materialId: tier === 0 ? 'stone' : 'wood', tag: 'pillar', label: 'Pillar',
    });
    addBody(world, {
      shape: 'rect', width: 24, height: h, x: cx + span * 0.5, y: pillarY,
      materialId: tier === 0 ? 'stone' : 'wood', tag: 'pillar', label: 'Pillar',
    });

    if (tier === 0 || tier === 2) {
      addBody(world, {
        shape: 'rect', width: 38, height: 42, x: cx, y: curY - 21,
        materialId: 'tnt', tag: 'barrel', label: 'TNT Barrel',
      });
    } else {
      addBody(world, {
        shape: 'rect', width: 28, height: h - 6, x: cx, y: pillarY,
        materialId: 'glass', tag: 'glass_panel', label: 'Glass Core',
      });
    }

    // Side glass braces
    if (tier < 2) {
      addBody(world, {
        shape: 'rect', width: 18, height: h - 8, x: cx - span * 0.5 - 32, y: pillarY + 4,
        materialId: 'glass', tag: 'brace', label: 'Glass Brace',
      });
    }

    const deckY = curY - h - 9;
    addBody(world, {
      shape: 'rect', width: span + 44, height: 18, x: cx, y: deckY,
      materialId: tier === 3 ? 'wood' : 'wood', tag: 'plank', label: 'Floor Deck',
    });
    curY = deckY - 9;
  }

  // Crown roof and target on top
  spawnCatalogObject(world, 'triangle', cx, curY - 22, { materialId: 'wood' });
  spawnCatalogObject(world, 'target', cx + 48, curY - 18, { materialId: 'glass' });

  // Secondary side crate stack with target and balloon counterweight
  spawnCatalogObject(world, 'crate', cx + 170, g - 27, { materialId: 'wood' });
  spawnCatalogObject(world, 'crate', cx + 170, g - 81, { materialId: 'glass' });
  spawnCatalogObject(world, 'target', cx + 170, g - 130, { materialId: 'glass' });

  // Wrecking ball crane anchor & rope pendulum pulled back to the left
  const anchor = addBody(world, {
    shape: 'rect', width: 30, height: 30, x: 585, y: 120,
    materialId: 'steel', isStatic: true, tag: 'anchor', label: 'Crane Pivot',
  });
  const wreckingBall = addBody(world, {
    shape: 'circle', radius: 34, x: 350, y: 235,
    materialId: 'steel', tag: 'heavy', label: 'Wrecking Ball', massScale: 2.4,
    vx: 45,
  });
  addJoint(world, 'rope', anchor, wreckingBall, {
    worldAnchorA: { x: 585, y: 120 },
    worldAnchorB: { x: 350, y: 235 },
    length: Math.hypot(585 - 350, 235 - 120),
    breakForce: 14500,
  });
}
