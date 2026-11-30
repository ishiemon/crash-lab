// Mouse, wheel, and keyboard input controller mapping UI clicks, sandbox tool
// placement/dragging/jointing, camera pan/zoom, and keyboard shortcuts.

import { FIELD } from './config.js';
import { MATERIALS } from './material-catalog.js';
import { SANDBOX_TOOLS } from './sandbox-tool-catalog.js';
import { SPAWN_OBJECTS } from './spawn-object-catalog.js';
import { worldToLocal } from './physics-body.js';
import { detonateAt } from './physics-explosions.js';
import { addBody, addJoint, findBodyAt, removeBody, removeJoint, resetWorld, spawnCatalogObject } from './physics-world.js';
import { loadPresetScene, PRESET_SCENES } from './scene-catalog.js';
import { CHALLENGES, startChallenge } from './challenge-manager.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render-hud.js';

export function createInputController(canvas, world, uiState, audio) {
  let hitTargets = [];
  let panning = false;
  let panLast = { x: 0, y: 0 };

  function toLogicalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / Math.max(1, rect.width);
    const scaleY = FIELD.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function screenToWorld(sx, sy) {
    const cam = uiState.camera;
    return {
      x: (sx - FIELD.width * 0.5) / cam.zoom + FIELD.width * 0.5 - cam.x,
      y: (sy - FIELD.height * 0.5) / cam.zoom + FIELD.height * 0.5 - cam.y,
    };
  }

  function cycleObject(delta) {
    const idx = SPAWN_OBJECTS.findIndex((o) => o.id === uiState.objectId);
    const next = (idx + delta + SPAWN_OBJECTS.length) % SPAWN_OBJECTS.length;
    uiState.objectId = SPAWN_OBJECTS[next].id;
  }

  function activateToolAction(toolId) {
    uiState.pendingJoint = null;
    if (toolId === 'gravity') {
      world.gravityScale *= -1;
      for (let i = 0; i < world.bodies.length; i += 1) {
        world.bodies[i].sleeping = false;
      }
      return;
    }
    if (toolId === 'slowmo') {
      world.timeScale = world.timeScale < 1 ? 1 : 0.3;
      return;
    }
    if (toolId === 'pause') {
      world.paused = !world.paused;
      return;
    }
    if (toolId === 'clear') {
      resetWorld(world);
      world.sceneId = 'sandbox';
      world.sceneTitle = 'Free Sandbox';
      world.challengeId = null;
      world.challengeState = null;
      uiState.screen = SCREEN_PLAY;
      return;
    }
    uiState.toolId = toolId;
  }

  function handleUiHit(hit) {
    audio.playUiClick();
    if (hit.kind === 'playStart') {
      uiState.screen = SCREEN_PLAY;
      return;
    }
    if (hit.kind === 'startFirstChallenge') {
      uiState.screen = SCREEN_PLAY;
      startChallenge(world, CHALLENGES[0].id);
      return;
    }
    if (hit.kind === 'tool') {
      activateToolAction(hit.id);
      return;
    }
    if (hit.kind === 'toggleObjectMenu') {
      uiState.objectMenuOpen = !uiState.objectMenuOpen;
      return;
    }
    if (hit.kind === 'prevObject') {
      cycleObject(-1);
      uiState.toolId = 'spawn';
      return;
    }
    if (hit.kind === 'nextObject') {
      cycleObject(1);
      uiState.toolId = 'spawn';
      return;
    }
    if (hit.kind === 'selectObject') {
      uiState.objectId = hit.id;
      uiState.objectMenuOpen = false;
      uiState.toolId = 'spawn';
      return;
    }
    if (hit.kind === 'material') {
      uiState.materialId = hit.id;
      return;
    }
    if (hit.kind === 'scene') {
      uiState.screen = SCREEN_PLAY;
      uiState.objectMenuOpen = false;
      loadPresetScene(world, hit.id);
      return;
    }
    if (hit.kind === 'challenge') {
      uiState.screen = SCREEN_PLAY;
      uiState.objectMenuOpen = false;
      startChallenge(world, hit.id);
      return;
    }
    if (hit.kind === 'nextChallenge') {
      const idx = CHALLENGES.findIndex((c) => c.id === world.challengeId);
      const next = CHALLENGES[(idx + 1) % CHALLENGES.length];
      uiState.screen = SCREEN_PLAY;
      startChallenge(world, next.id);
      return;
    }
    if (hit.kind === 'retryChallenge') {
      uiState.screen = SCREEN_PLAY;
      startChallenge(world, world.challengeId || CHALLENGES[0].id);
      return;
    }
    if (hit.kind === 'freePlay') {
      world.challengeId = null;
      world.challengeState = null;
      uiState.screen = SCREEN_PLAY;
    }
  }

  function findNearbyJoint(wx, wy) {
    let best = null;
    let bestDist = 18;
    for (let i = 0; i < world.joints.length; i += 1) {
      const j = world.joints[i];
      const d = Math.hypot(j.bodyA.x - wx, j.bodyA.y - wy);
      if (d < bestDist) {
        bestDist = d;
        best = j;
      }
    }
    return best;
  }

  function eraseAt(wx, wy) {
    const body = findBodyAt(world, wx, wy);
    if (body && body !== world.wallBody) {
      removeBody(world, body);
      return;
    }
    const joint = findNearbyJoint(wx, wy);
    if (joint) removeJoint(world, joint);
  }

  function handleCanvasToolDown(wx, wy, button) {
    if (button === 2) {
      eraseAt(wx, wy);
      return;
    }
    const tool = uiState.toolId;
    if (tool === 'camera') {
      panning = true;
      return;
    }
    if (tool === 'erase') {
      eraseAt(wx, wy);
      return;
    }
    if (tool === 'spawn') {
      const cx = Math.max(FIELD.leftWall + 24, Math.min(FIELD.rightWall - 24, wx));
      const cy = Math.max(FIELD.ceilingY + 24, Math.min(FIELD.groundY - 24, wy));
      spawnCatalogObject(world, uiState.objectId, cx, cy, {
        materialId: uiState.materialId,
        angle: uiState.spawnAngle,
      });
      return;
    }
    if (tool === 'drag') {
      const body = findBodyAt(world, wx, wy);
      if (body && !body.isStatic) {
        const local = worldToLocal(body, { x: wx, y: wy });
        world.dragSpring = { body, localX: local.x, localY: local.y, targetX: wx, targetY: wy };
      }
      return;
    }
    if (tool === 'bomb') {
      const body = findBodyAt(world, wx, wy);
      if (body && body.materialId === 'tnt') {
        detonateAt(world, body.x, body.y, { sourceBody: body });
      } else {
        detonateAt(world, wx, wy, { radius: 220, force: 1650 });
      }
      return;
    }
    if (tool === 'magnet') {
      const existing = findBodyAt(world, wx, wy);
      if (existing && existing.magnetMode) {
        existing.magnetMode = existing.magnetMode === 'attract' ? 'repel' : 'attract';
      } else {
        addBody(world, {
          shape: 'rect', width: 34, height: 34, x: wx, y: wy,
          materialId: 'steel', isStatic: true, tag: 'magnet', label: 'Magnet',
          magnetMode: 'attract', magnetRadius: 260,
        });
      }
      return;
    }
    if (tool === 'fan') {
      addBody(world, {
        shape: 'rect', width: 34, height: 40, x: wx, y: wy, angle: uiState.spawnAngle,
        materialId: 'steel', isStatic: true, tag: 'fan', label: 'Wind Fan',
        fanRange: 290, fanForce: 1500,
      });
      return;
    }
    if (tool === 'balloon') {
      const target = findBodyAt(world, wx, wy);
      const balloon = addBody(world, {
        shape: 'circle', radius: 19, x: wx, y: wy - 44,
        materialId: 'balloon', tag: 'balloon', label: 'Balloon', isBalloon: true,
      });
      if (target && !target.isStatic) {
        addJoint(world, 'rope', balloon, target, {
          worldAnchorA: { x: balloon.x, y: balloon.y + 16 },
          worldAnchorB: { x: wx, y: wy },
          length: 56,
          breakForce: 1800,
        });
      }
      return;
    }
    if (tool === 'pin' || tool === 'spring' || tool === 'rope' || tool === 'weld') {
      const hitBody = findBodyAt(world, wx, wy) || world.wallBody;
      if (!uiState.pendingJoint) {
        uiState.pendingJoint = { body: hitBody, worldX: wx, worldY: wy };
      } else {
        const first = uiState.pendingJoint;
        const secondBody = hitBody === first.body ? world.wallBody : hitBody;
        addJoint(world, tool, first.body, secondBody, {
          worldAnchorA: { x: first.worldX, y: first.worldY },
          worldAnchorB: { x: wx, y: wy },
        });
        uiState.pendingJoint = null;
      }
    }
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    const logical = toLogicalCoords(e.clientX, e.clientY);
    panLast = logical;

    // Check UI buttons from top-most order
    for (let i = hitTargets.length - 1; i >= 0; i -= 1) {
      const h = hitTargets[i];
      if (logical.x >= h.x && logical.x <= h.x + h.w && logical.y >= h.y && logical.y <= h.y + h.h) {
        handleUiHit(h);
        return;
      }
    }

    if (uiState.screen === SCREEN_TITLE) {
      uiState.screen = SCREEN_PLAY;
    }
    uiState.objectMenuOpen = false;
    const wp = screenToWorld(logical.x, logical.y);
    handleCanvasToolDown(wp.x, wp.y, e.button);
  });

  canvas.addEventListener('pointermove', (e) => {
    const logical = toLogicalCoords(e.clientX, e.clientY);
    uiState.pointerScreen = logical;
    const wp = screenToWorld(logical.x, logical.y);
    uiState.pointerWorld = wp;

    if (panning) {
      uiState.camera.x += (logical.x - panLast.x) / uiState.camera.zoom;
      uiState.camera.y += (logical.y - panLast.y) / uiState.camera.zoom;
      panLast = logical;
    }
    if (world.dragSpring) {
      world.dragSpring.targetX = wp.x;
      world.dragSpring.targetY = wp.y;
    }
    if (e.buttons === 1 && uiState.toolId === 'erase') {
      eraseAt(wp.x, wp.y);
    }
  });

  window.addEventListener('pointerup', () => {
    panning = false;
    world.dragSpring = null;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (uiState.toolId === 'camera' || e.ctrlKey) {
      const factor = e.deltaY > 0 ? 0.92 : 1.08;
      uiState.camera.zoom = Math.max(0.6, Math.min(2.0, uiState.camera.zoom * factor));
    } else {
      uiState.spawnAngle += (e.deltaY > 0 ? 1 : -1) * 0.2;
    }
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ') {
      e.preventDefault();
      if (uiState.screen === SCREEN_TITLE) uiState.screen = SCREEN_PLAY;
      else activateToolAction('pause');
      return;
    }
    if (k === 'r') {
      uiState.spawnAngle += Math.PI / 12;
      return;
    }
    if (k === 'tab') {
      e.preventDefault();
      cycleObject(1);
      uiState.toolId = 'spawn';
      return;
    }
    if (k === 'x') {
      for (let i = 0; i < world.bodies.length; i += 1) {
        const b = world.bodies[i];
        if (b.materialId === 'tnt' && !b.exploded) b.fuseTimer = 0.02 + i * 0.015;
      }
      return;
    }
    if (k === '[') {
      uiState.camera.zoom = Math.max(0.6, uiState.camera.zoom - 0.1);
      return;
    }
    if (k === ']') {
      uiState.camera.zoom = Math.min(2.0, uiState.camera.zoom + 0.1);
      return;
    }
    if (k === '0') {
      uiState.camera = { x: 0, y: 0, zoom: 1 };
      return;
    }

    const numIdx = Number.parseInt(k, 10) - 1;
    if (numIdx >= 0 && numIdx < MATERIALS.length) {
      uiState.materialId = MATERIALS[numIdx].id;
      return;
    }

    for (let i = 0; i < SANDBOX_TOOLS.length; i += 1) {
      const t = SANDBOX_TOOLS[i];
      if (t.shortKey.toLowerCase() === k) {
        activateToolAction(t.id);
        return;
      }
    }

    // Scene quick keys F1-F6 or Alt+1..6 not needed, keep clean
    if (k === 'p') {
      const idx = PRESET_SCENES.findIndex((s) => s.id === world.sceneId);
      const next = PRESET_SCENES[(idx + 1) % PRESET_SCENES.length];
      uiState.screen = SCREEN_PLAY;
      loadPresetScene(world, next.id);
    }
  });

  return {
    setHitTargets(nextHits) {
      hitTargets = nextHits;
    },
  };
}
