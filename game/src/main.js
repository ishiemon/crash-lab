// CRASH LAB entry point: catalogs imported first so the dossier outline leads with
// tools (16), materials (8), and spawn objects (20), followed by the physics engine,
// 6 preset scenes, 4 challenges, renderers, WebAudio synth, input controller, and loop.

import { SANDBOX_TOOLS } from './sandbox-tool-catalog.js';
import { MATERIALS } from './material-catalog.js';
import { SPAWN_OBJECTS } from './spawn-object-catalog.js';

import { createPhysicsWorld, stepPhysicsWorld } from './physics-world.js';
import { loadPresetScene, PRESET_SCENES } from './scene-catalog.js';
import { CHALLENGES, startChallenge, updateChallenge } from './challenge-manager.js';

import { createBakedTextures } from './texture-baking.js';
import { renderWorld } from './render-world.js';
import { renderToolbar } from './render-toolbar.js';
import { renderHud, SCREEN_PLAY, SCREEN_RESULT, SCREEN_TITLE } from './render-hud.js';

import { createAudioSynth } from './audio-synth.js';
import { createInputController } from './input-tools.js';
import { stageShot } from './shots.js';
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const world = createPhysicsWorld(createRandom(seed));
const patterns = createBakedTextures(ctx);
const audio = createAudioSynth();

const uiState = {
  screen: SCREEN_TITLE,
  toolId: SANDBOX_TOOLS[0].id,
  materialId: MATERIALS[0].id,
  objectId: SPAWN_OBJECTS[0].id,
  objectMenuOpen: false,
  spawnAngle: 0,
  camera: { x: 0, y: 0, zoom: 1 },
  pointerScreen: null,
  pointerWorld: null,
  pendingJoint: null,
  fps: 60,
  presetCount: PRESET_SCENES.length,
  challengeCount: CHALLENGES.length,
};

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function drawFrame() {
  renderWorld(ctx, world, patterns, uiState);
  const barHits = renderToolbar(ctx, world, uiState);
  const hudHits = renderHud(ctx, world, uiState);
  return barHits.concat(hudHits);
}

function runShot(name) {
  stageShot(name, world, uiState);
  let painted = 0;
  function paint() {
    drawFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runInteractive() {
  loadPresetScene(world, PRESET_SCENES[0].id);
  const input = createInputController(canvas, world, uiState, audio);

  let accumulator = 0;
  let last = performance.now();
  let fpsFrames = 0;
  let fpsTimer = 0;

  statusEl.textContent = `CRASH LAB ready. ${SANDBOX_TOOLS.length} tools, ${MATERIALS.length} materials, ${SPAWN_OBJECTS.length} objects.`;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && uiState.screen === SCREEN_PLAY) {
      world.paused = true;
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    fpsFrames += 1;
    fpsTimer += dt;
    if (fpsTimer >= 0.4) {
      uiState.fps = Math.round(fpsFrames / fpsTimer);
      fpsFrames = 0;
      fpsTimer = 0;
    }

    accumulator += dt;
    while (accumulator >= STEP) {
      stepPhysicsWorld(world, STEP);
      if (world.challengeState && world.challengeState.status === 'active') {
        updateChallenge(world, STEP);
        if (world.challengeState.status === 'won' || world.challengeState.status === 'failed') {
          uiState.screen = SCREEN_RESULT;
        }
      }
      accumulator -= STEP;
    }

    audio.flushWorldSounds(world);
    const hits = drawFrame();
    input.setHitTargets(hits);
  }

  // Expose lightweight hooks for automated testing or challenge shortcuts
  window.__crashLab = {
    world,
    uiState,
    startChallenge,
    loadPresetScene,
    getCounts: () => ({
      tools: SANDBOX_TOOLS.length,
      materials: MATERIALS.length,
      objects: SPAWN_OBJECTS.length,
      scenes: PRESET_SCENES.length,
      challenges: CHALLENGES.length,
    }),
  };
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runInteractive();
