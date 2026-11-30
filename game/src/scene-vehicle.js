// Preset Scene 6: Car Drop — Jointed vehicle with spring suspension, motorized wheels,
// and balloon booster launching off a high ramp into a glass-and-TNT target fort.

import { FIELD } from './config.js';
import { addBody, addJoint, resetWorld, spawnCatalogObject } from './physics-world.js';

export const SCENE_VEHICLE = {
  id: 'vehicle',
  name: 'Car Drop',
  subtitle: 'Jointed stunt car off ski-jump ramp',
};

export function buildVehicleScene(world) {
  resetWorld(world);
  world.sceneId = SCENE_VEHICLE.id;
  world.sceneTitle = SCENE_VEHICLE.name;

  const g = FIELD.groundY;

  // High downward entry track + smoothly connected upward ski-jump kicker ramp
  addBody(world, {
    shape: 'rect', width: 280, height: 20, x: 310, y: 268, angle: 0.28,
    materialId: 'steel', isStatic: true, tag: 'track', label: 'Launch Track', friction: 0.2,
  });
  addBody(world, {
    shape: 'rect', width: 220, height: 20, x: 540, y: 292, angle: -0.24,
    materialId: 'steel', isStatic: true, tag: 'kicker', label: 'Jump Kicker', friction: 0.15,
  });

  // Stunt car positioned cleanly above track surface with initial forward momentum
  const carX = 248;
  const carY = 194;
  const ang = 0.28;
  const cosA = Math.cos(ang);
  const sinA = Math.sin(ang);
  const initVx = 285;
  const initVy = 82;
  const toWorld = (lx, ly) => ({
    x: carX + lx * cosA - ly * sinA,
    y: carY + lx * sinA + ly * cosA,
  });

  const chassis = addBody(world, {
    shape: 'rect', width: 96, height: 18, x: carX, y: carY, angle: ang,
    materialId: 'steel', tag: 'vehicle_body', label: 'Stunt Chassis', collisionGroup: -3,
    vx: initVx, vy: initVy,
  });
  const cabPos = toWorld(-2, -20);
  const rollCage = addBody(world, {
    shape: 'polygon', sides: 3, radius: 20, x: cabPos.x, y: cabPos.y, angle: ang,
    materialId: 'wood', tag: 'cab', label: 'Roll Cage', collisionGroup: -3,
    vx: initVx, vy: initVy,
  });
  const cabAnchor = toWorld(-2, -9);
  addJoint(world, 'weld', chassis, rollCage, {
    worldAnchorA: cabAnchor,
    worldAnchorB: cabAnchor,
    breakForce: 14000,
  });

  // Front and rear driven wheels mounted cleanly beneath chassis
  const rearPos = toWorld(-32, 16);
  const frontPos = toWorld(32, 16);
  const rearW = addBody(world, {
    shape: 'circle', radius: 18, x: rearPos.x, y: rearPos.y,
    materialId: 'rubber', tag: 'wheel', label: 'Rear Wheel', wheelMotor: 22.0, collisionGroup: -3,
    vx: initVx, vy: initVy,
  });
  const frontW = addBody(world, {
    shape: 'circle', radius: 18, x: frontPos.x, y: frontPos.y,
    materialId: 'rubber', tag: 'wheel', label: 'Front Wheel', wheelMotor: 22.0, collisionGroup: -3,
    vx: initVx, vy: initVy,
  });
  addJoint(world, 'pin', chassis, rearW, {
    worldAnchorA: rearPos,
    worldAnchorB: rearPos,
    breakForce: 16000,
  });
  addJoint(world, 'pin', chassis, frontW, {
    worldAnchorA: frontPos,
    worldAnchorB: frontPos,
    breakForce: 16000,
  });

  // Assisting wind fan at jump lip + hovering TNT barrel along the landing arc
  addBody(world, {
    shape: 'rect', width: 34, height: 42, x: 635, y: 420, angle: -0.65,
    materialId: 'steel', isStatic: true, tag: 'fan', label: 'Boost Fan',
    fanRange: 230, fanForce: 1350,
  });
  const skyCrate = addBody(world, {
    shape: 'rect', width: 42, height: 44, x: 788, y: 422,
    materialId: 'tnt', isStatic: false, tag: 'barrel', label: 'Aerial TNT',
    hp: 4, buoyancy: 1.0, massScale: 3.5,
  });
  void skyCrate;

  // Landing zone target fortress on the right
  const tx = 950;
  addBody(world, { shape: 'rect', width: 22, height: 84, x: tx - 52, y: g - 42, materialId: 'wood', tag: 'pillar' });
  addBody(world, { shape: 'rect', width: 22, height: 84, x: tx + 52, y: g - 42, materialId: 'wood', tag: 'pillar' });
  addBody(world, { shape: 'rect', width: 38, height: 46, x: tx, y: g - 23, materialId: 'tnt', tag: 'barrel' });
  addBody(world, { shape: 'rect', width: 140, height: 16, x: tx, y: g - 92, materialId: 'glass', tag: 'plank' });
  spawnCatalogObject(world, 'target', tx, g - 122, { materialId: 'glass' });
  spawnCatalogObject(world, 'flag', 1190, g - 38, { isStatic: true });
}
