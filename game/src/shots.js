// Deterministic screenshot scene stager (?shot=title|collapse|launch|result&seed=N)
// so each required showcase composition reproduces identically on every run.

import { FIELD, STEP } from './config.js';
import { addBody, addJoint, spawnCatalogObject, stepPhysicsWorld } from './physics-world.js';
import { loadPresetScene } from './scene-catalog.js';
import { startChallenge, updateChallenge } from './challenge-manager.js';
import { SCREEN_PLAY, SCREEN_RESULT, SCREEN_TITLE } from './render-hud.js';

function advance(world, seconds, trackChallenge = false) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepPhysicsWorld(world, STEP);
    if (trackChallenge) updateChallenge(world, STEP);
  }
}

export function stageShot(name, world, uiState) {
  uiState.camera = { x: 0, y: 0, zoom: 1 };
  uiState.objectMenuOpen = false;
  uiState.pendingJoint = null;

  if (name === 'collapse') {
    loadPresetScene(world, 'tower');
    // Step forward until wrecking ball impacts tower and TNT shatters the core with active shockwaves
    advance(world, 1.22);
    uiState.screen = SCREEN_PLAY;
    uiState.toolId = 'bomb';
    uiState.materialId = 'tnt';
    uiState.objectId = 'barrel';
    uiState.fps = 60;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'launch') {
    loadPresetScene(world, 'vehicle');
    // Step forward until the stunt car launches off the ski-jump kicker mid-flight into aerial TNT
    advance(world, 2.08);
    uiState.screen = SCREEN_PLAY;
    uiState.toolId = 'fan';
    uiState.materialId = 'steel';
    uiState.objectId = 'wheel';
    uiState.fps = 60;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'result') {
    startChallenge(world, 'target');
    // Let the counterweight catapult launch and knock down both targets naturally
    for (let i = 0; i < Math.round(6.0 / STEP); i += 1) {
      stepPhysicsWorld(world, STEP);
      updateChallenge(world, STEP);
      if (world.challengeState && world.challengeState.status === 'won') {
        advance(world, 0.28, false);
        break;
      }
    }
    uiState.screen = SCREEN_RESULT;
    uiState.toolId = 'spawn';
    uiState.materialId = 'glass';
    uiState.objectId = 'target';
    uiState.fps = 60;
    return { screen: SCREEN_RESULT };
  }

  // Default: 'title' — high-density panoramic lab overview with tower, pendulum,
  // magnet aura, wind fan, floating balloon crate, and rolling ball.
  loadPresetScene(world, 'tower');
  const g = FIELD.groundY;

  addBody(world, {
    shape: 'rect', width: 34, height: 34, x: 460, y: g - 170,
    materialId: 'steel', isStatic: true, tag: 'magnet', label: 'Magnet',
    magnetMode: 'attract', magnetRadius: 210,
  });
  addBody(world, {
    shape: 'rect', width: 34, height: 40, x: 220, y: g - 36, angle: -0.22,
    materialId: 'steel', isStatic: true, tag: 'fan', label: 'Wind Fan',
    fanRange: 250, fanForce: 1350,
  });
  const floatCrate = spawnCatalogObject(world, 'crate', 325, g - 95, { materialId: 'wood' });
  const balloon = addBody(world, {
    shape: 'circle', radius: 19, x: 325, y: g - 205,
    materialId: 'balloon', tag: 'balloon', label: 'Balloon', isBalloon: true,
  });
  addJoint(world, 'rope', balloon, floatCrate, {
    worldAnchorA: { x: 325, y: g - 186 },
    worldAnchorB: { x: 325, y: g - 120 },
    length: 72,
    breakForce: 3000,
  });

  advance(world, 0.36);

  uiState.screen = SCREEN_TITLE;
  uiState.toolId = 'spawn';
  uiState.materialId = 'wood';
  uiState.objectId = 'box';
  uiState.fps = 60;
  return { screen: SCREEN_TITLE };
}
