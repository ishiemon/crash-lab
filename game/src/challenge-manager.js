// Challenge coordinator managing all 4 playable challenges, live progress,
// completion bonuses, confetti bursts, and RESULT banner data.

import { CHALLENGE_TARGET, evaluateTargetChallenge, setupTargetChallenge } from './challenge-target.js';
import { CHALLENGE_BASKET, evaluateBasketChallenge, setupBasketChallenge } from './challenge-basket.js';
import { CHALLENGE_BRIDGE, evaluateBridgeChallenge, setupBridgeChallenge } from './challenge-bridge.js';
import { CHALLENGE_DEMOLITION, evaluateDemolitionChallenge, setupDemolitionChallenge } from './challenge-demolition.js';
import { FIELD } from './config.js';

export const CHALLENGES = [
  { ...CHALLENGE_TARGET, setup: setupTargetChallenge, evaluate: evaluateTargetChallenge },
  { ...CHALLENGE_BASKET, setup: setupBasketChallenge, evaluate: evaluateBasketChallenge },
  { ...CHALLENGE_BRIDGE, setup: setupBridgeChallenge, evaluate: evaluateBridgeChallenge },
  { ...CHALLENGE_DEMOLITION, setup: setupDemolitionChallenge, evaluate: evaluateDemolitionChallenge },
];

export const CHALLENGE_MAP = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));

export function startChallenge(world, challengeId) {
  const def = CHALLENGE_MAP[challengeId] || CHALLENGES[0];
  const inner = def.setup(world);
  world.challengeId = def.id;
  world.challengeState = {
    id: def.id,
    name: def.name,
    goalText: def.goalText,
    bonus: def.bonus,
    progress: def.goalText,
    status: 'active',
    result: null,
    inner,
  };
  return world.challengeState;
}

export function updateChallenge(world, dt) {
  const cs = world.challengeState;
  if (!cs || cs.status !== 'active') return;
  const def = CHALLENGE_MAP[cs.id];
  if (!def) return;

  const evalRes = def.evaluate(world, cs.inner, dt);
  cs.progress = evalRes.progress;

  if (evalRes.won) {
    cs.status = 'won';
    const timeBonus = Math.max(50, Math.round((cs.inner.timeLimit - world.elapsed) * 15));
    const totalBonus = def.bonus + timeBonus;
    world.score += totalBonus;
    cs.result = {
      status: 'won',
      challengeName: def.name,
      finalScore: world.score,
      bonus: totalBonus,
      broken: world.broken,
      elapsed: Number(world.elapsed.toFixed(1)),
      bodies: world.bodies.length,
    };
    world.emitParticles(FIELD.width * 0.56, 220, 'confetti', 48, '#facc15');
    world.emitSound('success', 1);
  } else if (evalRes.failed) {
    cs.status = 'failed';
    cs.result = {
      status: 'failed',
      challengeName: def.name,
      finalScore: world.score,
      bonus: 0,
      broken: world.broken,
      elapsed: Number(world.elapsed.toFixed(1)),
      bodies: world.bodies.length,
    };
  }
}
