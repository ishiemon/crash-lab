// Preset Scene 2: Bridge Test — Multi-span pinned & welded bridge with overhead
// suspension cables challenged by a motorized steel test truck.

import { FIELD } from './config.js';
import { addBody, addJoint, resetWorld, spawnCatalogObject } from './physics-world.js';

export const SCENE_BRIDGE = {
  id: 'bridge',
  name: 'Bridge Test',
  subtitle: 'Truss bridge under heavy truck load',
};

export function buildBridgeScene(world) {
  resetWorld(world);
  world.sceneId = SCENE_BRIDGE.id;
  world.sceneTitle = SCENE_BRIDGE.name;

  const g = FIELD.groundY;
  const deckY = g - 160;

  // Left and right stone abutments
  const leftBank = addBody(world, {
    shape: 'rect', width: 220, height: 160, x: 280, y: g - 80,
    materialId: 'stone', isStatic: true, tag: 'abutment', label: 'Left Abutment',
  });
  const rightBank = addBody(world, {
    shape: 'rect', width: 230, height: 160, x: 1150, y: g - 80,
    materialId: 'stone', isStatic: true, tag: 'abutment', label: 'Right Abutment',
  });

  // Overhead suspension tower anchor
  const towerAnchor = addBody(world, {
    shape: 'rect', width: 32, height: 32, x: 710, y: 205,
    materialId: 'steel', isStatic: true, tag: 'anchor', label: 'Pylon Anchor',
  });

  // 5-segment bridge deck spanning x=390 to x=1035
  const segCount = 5;
  const segLen = 129;
  const startX = 390;
  const segments = [];
  for (let i = 0; i < segCount; i += 1) {
    const sx = startX + (i + 0.5) * segLen;
    const seg = addBody(world, {
      shape: 'rect', width: segLen + 8, height: 18, x: sx, y: deckY + 9,
      materialId: i === 2 ? 'steel' : 'wood', tag: 'bridge_deck', label: 'Bridge Deck',
      friction: 0.78,
    });
    segments.push(seg);
  }

  // Pin left end to leftBank, right end to rightBank, and segments together
  addJoint(world, 'pin', leftBank, segments[0], {
    worldAnchorA: { x: startX, y: deckY + 9 },
    worldAnchorB: { x: startX, y: deckY + 9 },
    breakForce: 8200,
  });
  for (let i = 0; i < segCount - 1; i += 1) {
    const jx = startX + (i + 1) * segLen;
    addJoint(world, 'pin', segments[i], segments[i + 1], {
      worldAnchorA: { x: jx, y: deckY + 9 },
      worldAnchorB: { x: jx, y: deckY + 9 },
      breakForce: 6800,
    });
    addJoint(world, 'spring', segments[i], segments[i + 1], {
      worldAnchorA: { x: jx - 24, y: deckY + 9 },
      worldAnchorB: { x: jx + 24, y: deckY + 9 },
      stiffness: 780,
      damping: 38,
      length: 48,
      breakForce: 7000,
    });
  }
  addJoint(world, 'pin', segments[segCount - 1], rightBank, {
    worldAnchorA: { x: startX + segCount * segLen, y: deckY + 9 },
    worldAnchorB: { x: startX + segCount * segLen, y: deckY + 9 },
    breakForce: 8200,
  });

  // Suspension ropes from pylon anchor to middle segments
  for (let i = 1; i <= 3; i += 1) {
    const seg = segments[i];
    addJoint(world, 'rope', towerAnchor, seg, {
      worldAnchorA: { x: 710, y: 205 },
      worldAnchorB: { x: seg.x, y: deckY + 5 },
      length: Math.hypot(seg.x - 710, deckY + 5 - 205) + 2,
      breakForce: 4800,
    });
  }

  // Motorized test truck on left abutment
  const chassis = addBody(world, {
    shape: 'rect', width: 108, height: 26, x: 265, y: deckY - 38,
    materialId: 'steel', tag: 'vehicle_body', label: 'Test Truck', collisionGroup: -2,
  });
  const cargo = addBody(world, {
    shape: 'rect', width: 44, height: 34, x: 252, y: deckY - 68,
    materialId: 'stone', tag: 'cargo', label: 'Ballast', collisionGroup: -2,
  });
  addJoint(world, 'weld', chassis, cargo, {
    worldAnchorA: { x: 252, y: deckY - 51 },
    worldAnchorB: { x: 252, y: deckY - 51 },
    breakForce: 3600,
  });

  const rearWheel = addBody(world, {
    shape: 'circle', radius: 20, x: 230, y: deckY - 20,
    materialId: 'rubber', tag: 'wheel', label: 'Drive Wheel', wheelMotor: 7.2, collisionGroup: -2,
  });
  const frontWheel = addBody(world, {
    shape: 'circle', radius: 20, x: 300, y: deckY - 20,
    materialId: 'rubber', tag: 'wheel', label: 'Drive Wheel', wheelMotor: 7.2, collisionGroup: -2,
  });
  addJoint(world, 'pin', chassis, rearWheel, {
    worldAnchorA: { x: 230, y: deckY - 20 },
    worldAnchorB: { x: 230, y: deckY - 20 },
    breakForce: 6000,
  });
  addJoint(world, 'pin', chassis, frontWheel, {
    worldAnchorA: { x: 300, y: deckY - 20 },
    worldAnchorB: { x: 300, y: deckY - 20 },
    breakForce: 6000,
  });

  // Goal flag on right abutment
  spawnCatalogObject(world, 'flag', 1145, deckY - 38, { isStatic: true });
}
