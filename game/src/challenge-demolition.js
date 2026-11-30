// Challenge 4: Demolition Score — Reach 900+ demolition score or break 10+ parts within 30s.

import { buildPyramidScene } from './scene-pyramid.js';

export const CHALLENGE_DEMOLITION = {
  id: 'demolition',
  name: 'Demolition Score',
  goalText: 'Score 900+ or break 10+ parts in 30s',
  bonus: 800,
};

export function setupDemolitionChallenge(world) {
  buildPyramidScene(world);
  world.sceneId = 'challenge-demolition';
  world.sceneTitle = CHALLENGE_DEMOLITION.name;

  return {
    targetScore: 900,
    targetBroken: 10,
    timeLimit: 30,
  };
}

export function evaluateDemolitionChallenge(world, state) {
  const won = world.score >= state.targetScore || world.broken >= state.targetBroken;
  const remaining = Math.max(0, Math.ceil(state.timeLimit - world.elapsed));
  return {
    progress: `Score ${world.score}/${state.targetScore} · Broken ${world.broken}/${state.targetBroken} · ${remaining}s`,
    won,
    failed: !won && remaining <= 0,
  };
}
