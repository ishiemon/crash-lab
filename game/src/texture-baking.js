// Boot-time deterministic procedural texture baking (64x64 offscreen tiles)
// for all 8 materials using a fixed seed so textures stay identical every run.

import { MATERIALS } from './material-catalog.js';
import { createRandom } from './random.js';

function bakeMaterialTile(material, rand) {
  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = material.fill;
  ctx.fillRect(0, 0, size, size);

  if (material.id === 'wood') {
    ctx.strokeStyle = 'rgba(72, 34, 10, 0.34)';
    ctx.lineWidth = 1.5;
    for (let y = 4; y < size; y += 7) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 8; x <= size; x += 8) {
        ctx.lineTo(x, y + Math.sin((x + y) * 0.14) * 2 + (rand() - 0.5) * 1.2);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(rand() * size, rand() * size, 12, 2);
    }
    ctx.strokeStyle = 'rgba(72, 34, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(22, 30, 5, 3, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (material.id === 'steel') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 28; i += 1) {
      const y = rand() * size;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(25, 34, 48, 0.45)';
    for (let x = 6; x < size; x += 16) {
      for (let y = 6; y < size; y += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (material.id === 'stone') {
    for (let i = 0; i < 64; i += 1) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(18,22,28,0.22)';
      ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 4, 2 + rand() * 3);
    }
    ctx.strokeStyle = 'rgba(30, 35, 44, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.lineTo(24, 26);
    ctx.lineTo(44, 20);
    ctx.stroke();
  } else if (material.id === 'ice') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.4;
    for (let i = -size; i < size * 2; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - 28, size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
    for (let i = 0; i < 10; i += 1) {
      ctx.fillRect(rand() * size, rand() * size, 4, 4);
    }
  } else if (material.id === 'rubber') {
    ctx.strokeStyle = 'rgba(92, 12, 54, 0.35)';
    ctx.lineWidth = 3;
    for (let i = -size; i < size * 2; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 20, size);
      ctx.stroke();
    }
  } else if (material.id === 'glass') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(22, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, size);
    ctx.lineTo(size, 18);
    ctx.lineTo(size, 30);
    ctx.lineTo(30, size);
    ctx.closePath();
    ctx.fill();
  } else if (material.id === 'tnt') {
    ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
    for (let y = 0; y < size; y += 16) ctx.fillRect(0, y, size, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 24, size, 16);
    ctx.fillStyle = '#18181b';
    for (let x = -16; x < size + 16; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x + 8, 24);
      ctx.lineTo(x + 2, 40);
      ctx.lineTo(x - 6, 40);
      ctx.closePath();
      ctx.fill();
    }
  } else if (material.id === 'balloon') {
    const grad = ctx.createRadialGradient(22, 20, 4, 32, 32, 34);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    grad.addColorStop(1, 'rgba(159, 18, 57, 0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  return off;
}

export function createBakedTextures(ctx) {
  const patterns = {};
  if (typeof document === 'undefined' || !ctx) return patterns;

  const rand = createRandom(1337);
  for (let i = 0; i < MATERIALS.length; i += 1) {
    const mat = MATERIALS[i];
    const tile = bakeMaterialTile(mat, rand);
    if (tile) {
      patterns[mat.id] = ctx.createPattern(tile, 'repeat');
    }
  }
  return patterns;
}
