// Challenge 3: Bridge Holds — Drive the heavy truck safely across the bridge to the goal flag.

import { buildBridgeScene } from './scene-bridge.js';

export const CHALLENGE_BRIDGE = {
  id: 'bridge',
  name: 'Bridge Holds',
  goalText: 'Cross the bridge to x >= 1040',
  bonus: 700,
};

export function setupBridgeChallenge(world) {
  buildBridgeScene(world);
  world.sceneId = 'challenge-bridge';
  world.sceneTitle = CHALLENGE_BRIDGE.name;

  const truck = world.bodies.find((b) => b.tag === 'vehicle_body');
  return {
    truckId: truck ? truck.id : null,
    goalX: 1040,
    timeLimit: 40,
  };
}

export function evaluateBridgeChallenge(world, state) {
  const truck = world.bodies.find((b) => b.id === state.truckId);
  if (!truck) {
    return { progress: 'Vehicle destroyed', won: false, failed: true };
  }
  const distPct = Math.max(0, Math.min(100, Math.round(((truck.x - 265) / (state.goalX - 265)) * 100)));
  const crashed = truck.y > 590 || truck.dead;
  return {
    progress: crashed ? 'Bridge collapsed!' : `Crossing: ${distPct}%`,
    won: !crashed && truck.x >= state.goalX,
    failed: crashed,
  };
}
