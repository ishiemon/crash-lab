// Registry and loader for all 6 preset laboratory scenes.
// Array length drives the scene count displayed on the title screen and HUD.

import { buildTowerScene, SCENE_TOWER } from './scene-tower.js';
import { buildBridgeScene, SCENE_BRIDGE } from './scene-bridge.js';
import { buildPyramidScene, SCENE_PYRAMID } from './scene-pyramid.js';
import { buildCatapultScene, SCENE_CATAPULT } from './scene-catapult.js';
import { buildDominoScene, SCENE_DOMINO } from './scene-domino.js';
import { buildVehicleScene, SCENE_VEHICLE } from './scene-vehicle.js';

export const PRESET_SCENES = [
  { ...SCENE_TOWER, build: buildTowerScene },
  { ...SCENE_BRIDGE, build: buildBridgeScene },
  { ...SCENE_PYRAMID, build: buildPyramidScene },
  { ...SCENE_CATAPULT, build: buildCatapultScene },
  { ...SCENE_DOMINO, build: buildDominoScene },
  { ...SCENE_VEHICLE, build: buildVehicleScene },
];

export const PRESET_SCENE_MAP = Object.fromEntries(PRESET_SCENES.map((s) => [s.id, s]));

export function loadPresetScene(world, sceneId) {
  const entry = PRESET_SCENE_MAP[sceneId] || PRESET_SCENES[0];
  world.challengeId = null;
  world.challengeState = null;
  entry.build(world);
  world.sceneId = entry.id;
  world.sceneTitle = entry.name;
  return entry;
}
