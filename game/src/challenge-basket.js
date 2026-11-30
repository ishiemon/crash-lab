// Challenge 2: Launch to Basket — Launch a test ball into the elevated catch basket.

import { FIELD } from './config.js';
import { addBody, resetWorld, spawnCatalogObject } from './physics-world.js';

export const CHALLENGE_BASKET = {
  id: 'basket',
  name: 'Launch to Basket',
  goalText: 'Land the ball inside the basket',
  bonus: 650,
};

export function setupBasketChallenge(world) {
  resetWorld(world);
  world.sceneId = 'challenge-basket';
  world.sceneTitle = CHALLENGE_BASKET.name;

  const g = FIELD.groundY;

  // Smooth launch chute + upward kicker + wind fan guiding ball into the basket
  addBody(world, {
    shape: 'rect', width: 260, height: 18, x: 320, y: 340, angle: 0.32,
    materialId: 'steel', isStatic: true, tag: 'ramp', friction: 0.02,
  });
  addBody(world, {
    shape: 'rect', width: 200, height: 18, x: 525, y: 365, angle: -0.28,
    materialId: 'steel', isStatic: true, tag: 'kicker', restitution: 0.35, friction: 0.02,
  });

  // Upward-right wind fan mid-air to arc the ball cleanly into the basket
  addBody(world, {
    shape: 'rect', width: 32, height: 40, x: 645, y: 425, angle: -0.62,
    materialId: 'steel', isStatic: true, tag: 'fan',
    fanRange: 380, fanForce: 2050,
  });

  const ball = addBody(world, {
    shape: 'circle', radius: 19, x: 225, y: 270,
    materialId: 'rubber', tag: 'basket_ball', label: 'Test Ball', vx: 435, friction: 0.02, restitution: 0.16,
  });

  // Catch basket positioned along the ball's landing arc
  const basketBase = spawnCatalogObject(world, 'basket', 1070, g - 52, {
    materialId: 'steel',
    isStatic: true,
    restitution: 0.05,
  });

  return {
    ballId: ball.id,
    basketX: basketBase.x,
    basketY: basketBase.y - 22,
    holdTimer: 0,
    timeLimit: 45,
  };
}

export function evaluateBasketChallenge(world, state, dt) {
  const ball = world.bodies.find((b) => b.id === state.ballId);
  if (!ball) {
    return { progress: 'Ball lost — place or retry', won: false, failed: false };
  }
  const inside = Math.abs(ball.x - state.basketX) < 42 && Math.abs(ball.y - state.basketY) < 36;
  if (inside) {
    state.holdTimer += dt;
  } else {
    state.holdTimer = Math.max(0, state.holdTimer - dt * 2);
  }
  const pct = Math.min(100, Math.round((state.holdTimer / 0.45) * 100));
  return {
    progress: inside ? `Ball in basket (${pct}%)` : 'Guide ball into basket',
    won: state.holdTimer >= 0.45,
    failed: false,
  };
}
