// Catalog of 8 distinct physical materials (Wood, Steel, Stone, Ice, Rubber, Glass, TNT, Balloon).

export const MAT_WOOD = {
  id: 'wood',
  label: 'Wood',
  density: 0.72,
  friction: 0.56,
  restitution: 0.22,
  hp: 165,
  brittle: false,
  magnetic: 0.05,
  buoyancy: 0,
  explosive: false,
  fill: '#b97a45',
  stroke: '#593315',
  accent: '#e3a96d',
  soundType: 'wood',
};

export const MAT_STEEL = {
  id: 'steel',
  label: 'Steel',
  density: 2.85,
  friction: 0.34,
  restitution: 0.38,
  hp: 950,
  brittle: false,
  magnetic: 1.0,
  buoyancy: 0,
  explosive: false,
  fill: '#74879c',
  stroke: '#263342',
  accent: '#bfd0e2',
  soundType: 'steel',
};

export const MAT_STONE = {
  id: 'stone',
  label: 'Stone',
  density: 2.15,
  friction: 0.72,
  restitution: 0.14,
  hp: 340,
  brittle: true,
  magnetic: 0,
  buoyancy: 0,
  explosive: false,
  fill: '#7e838c',
  stroke: '#353940',
  accent: '#aeb4be',
  soundType: 'stone',
};

export const MAT_ICE = {
  id: 'ice',
  label: 'Ice',
  density: 0.92,
  friction: 0.04,
  restitution: 0.25,
  hp: 82,
  brittle: true,
  magnetic: 0,
  buoyancy: 0,
  explosive: false,
  fill: '#8be2fa',
  stroke: '#1c789c',
  accent: '#e0f8ff',
  soundType: 'glass',
};

export const MAT_RUBBER = {
  id: 'rubber',
  label: 'Rubber',
  density: 1.05,
  friction: 0.92,
  restitution: 0.88,
  hp: 520,
  brittle: false,
  magnetic: 0,
  buoyancy: 0,
  explosive: false,
  fill: '#e6496b',
  stroke: '#631227',
  accent: '#ff8da5',
  soundType: 'rubber',
};

export const MAT_GLASS = {
  id: 'glass',
  label: 'Glass',
  density: 1.25,
  friction: 0.18,
  restitution: 0.2,
  hp: 42,
  brittle: true,
  magnetic: 0,
  buoyancy: 0,
  explosive: false,
  fill: '#9ef2ea',
  stroke: '#1b6d6b',
  accent: '#ebfffe',
  soundType: 'glass',
};

export const MAT_TNT = {
  id: 'tnt',
  label: 'TNT',
  density: 0.95,
  friction: 0.55,
  restitution: 0.18,
  hp: 46,
  brittle: true,
  magnetic: 0.1,
  buoyancy: 0,
  explosive: true,
  fill: '#dc2626',
  stroke: '#580a0a',
  accent: '#fde047',
  soundType: 'wood',
};

export const MAT_BALLOON = {
  id: 'balloon',
  label: 'Balloon',
  density: 0.16,
  friction: 0.35,
  restitution: 0.65,
  hp: 26,
  brittle: true,
  magnetic: 0,
  buoyancy: 2.35,
  explosive: false,
  fill: '#f472b6',
  stroke: '#831843',
  accent: '#fbcfe8',
  soundType: 'rubber',
};

export const MATERIALS = [
  MAT_WOOD,
  MAT_STEEL,
  MAT_STONE,
  MAT_ICE,
  MAT_RUBBER,
  MAT_GLASS,
  MAT_TNT,
  MAT_BALLOON,
];

export const MATERIAL_CATALOG = MATERIALS;
export const MATERIAL_MAP = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));
export const MATERIAL_COUNT = MATERIALS.length;

export function getMaterialById(id) {
  return MATERIAL_MAP[id] ?? MAT_WOOD;
}
