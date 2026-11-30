// Preset Scene 3: Pyramid Demolition — Five-level stone, wood, and glass pyramid
// packed with TNT cores and struck by an incoming steel demolition sphere.

import { FIELD } from './config.js';
import { addBody, resetWorld, spawnCatalogObject } from './physics-world.js';

export const SCENE_PYRAMID = {
  id: 'pyramid',
  name: 'Pyramid Demolition',
  subtitle: '5-level TNT pyramid chain reaction',
};

export function buildPyramidScene(world) {
  resetWorld(world);
  world.sceneId = SCENE_PYRAMID.id;
  world.sceneTitle = SCENE_PYRAMID.name;

  const g = FIELD.groundY;
  const cx = 780;
  const rows = 5;
  const blockW = 54;
  const blockH = 44;
  const gap = 8;

  for (let row = 0; row < rows; row += 1) {
    const count = rows - row;
    const totalW = count * blockW + (count - 1) * gap;
    const startX = cx - totalW * 0.5 + blockW * 0.5;
    const y = g - row * (blockH + 14) - blockH * 0.5;

    for (let col = 0; col < count; col += 1) {
      const x = startX + col * (blockW + gap);
      let materialId = 'stone';
      if (row === 1 && col === 1) materialId = 'tnt';
      else if (row === 2 && (col === 1 || col === 2)) materialId = 'tnt';
      else if (row === 3) materialId = col === 0 ? 'glass' : 'wood';
      else if (row === 4) materialId = 'glass';
      else if ((row + col) % 2 === 1) materialId = 'wood';

      addBody(world, {
        shape: 'rect',
        width: blockW - 4,
        height: blockH,
        x,
        y,
        materialId,
        tag: materialId === 'tnt' ? 'barrel' : 'block',
        label: materialId === 'tnt' ? 'TNT Core' : 'Pyramid Block',
      });
    }

    // Horizontal lintel plank above lower tiers
    if (row < rows - 1) {
      const plankW = totalW - 12;
      addBody(world, {
        shape: 'rect',
        width: plankW,
        height: 14,
        x: cx,
        y: y - blockH * 0.5 - 7,
        materialId: 'wood',
        tag: 'plank',
        label: 'Lintel',
      });
    }
  }

  // Top target crown
  const topY = g - rows * (blockH + 14) - 18;
  spawnCatalogObject(world, 'target', cx, topY, { materialId: 'glass' });

  // Inclined chute and heavy steel demolition sphere from the left
  addBody(world, {
    shape: 'ramp', width: 195, height: 64, x: 350, y: 280,
    materialId: 'steel', isStatic: true, tag: 'ramp', label: 'Drop Chute', angle: 0.22, friction: 0.05,
  });
  addBody(world, {
    shape: 'circle', radius: 32, x: 290, y: 165,
    materialId: 'steel', tag: 'heavy', label: 'Demolition Ball', massScale: 2.6,
    vx: 195, vy: 20,
  });
}
