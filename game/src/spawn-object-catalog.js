// Data-driven catalog of 20 spawnable objects (1 top-level declaration per object).

export const OBJ_BOX = { id: 'box', label: 'Box', shape: 'rect', width: 44, height: 44, defaultMaterial: 'wood', tag: 'block', scoreValue: 25 };
export const OBJ_PLANK = { id: 'plank', label: 'Plank', shape: 'rect', width: 112, height: 18, defaultMaterial: 'wood', tag: 'plank', scoreValue: 35 };
export const OBJ_BEAM = { id: 'beam', label: 'Beam', shape: 'rect', width: 156, height: 20, defaultMaterial: 'steel', tag: 'beam', scoreValue: 50 };
export const OBJ_CRATE = { id: 'crate', label: 'Crate', shape: 'rect', width: 52, height: 52, defaultMaterial: 'wood', tag: 'crate', scoreValue: 40 };
export const OBJ_BALL = { id: 'ball', label: 'Ball', shape: 'circle', radius: 20, defaultMaterial: 'wood', tag: 'ball', scoreValue: 25 };
export const OBJ_BOUNCY_BALL = { id: 'bouncyBall', label: 'Bouncy Ball', shape: 'circle', radius: 18, defaultMaterial: 'rubber', tag: 'ball', scoreValue: 30 };
export const OBJ_BOWLING_BALL = { id: 'bowlingBall', label: 'Bowling Ball', shape: 'circle', radius: 24, defaultMaterial: 'stone', tag: 'heavy', scoreValue: 45 };
export const OBJ_TRIANGLE = { id: 'triangle', label: 'Triangle', shape: 'polygon', sides: 3, radius: 28, defaultMaterial: 'stone', tag: 'wedge', scoreValue: 30 };
export const OBJ_PENTAGON = { id: 'pentagon', label: 'Pentagon', shape: 'polygon', sides: 5, radius: 26, defaultMaterial: 'ice', tag: 'poly', scoreValue: 35 };
export const OBJ_WHEEL = { id: 'wheel', label: 'Wheel', shape: 'circle', radius: 22, defaultMaterial: 'rubber', tag: 'wheel', scoreValue: 40 };
export const OBJ_DOMINO = { id: 'domino', label: 'Domino', shape: 'rect', width: 14, height: 64, defaultMaterial: 'stone', tag: 'domino', scoreValue: 30 };
export const OBJ_BARREL = { id: 'barrel', label: 'TNT Barrel', shape: 'rect', width: 34, height: 48, defaultMaterial: 'tnt', tag: 'barrel', scoreValue: 65 };
export const OBJ_GEAR = { id: 'gear', label: 'Gear', shape: 'circle', radius: 26, defaultMaterial: 'steel', tag: 'wheel', scoreValue: 55 };
export const OBJ_TARGET = { id: 'target', label: 'Target', shape: 'circle', radius: 21, defaultMaterial: 'glass', tag: 'target', scoreValue: 150 };
export const OBJ_BASKET = { id: 'basket', label: 'Basket', shape: 'compound', width: 88, height: 58, defaultMaterial: 'wood', isStatic: true, tag: 'basket', scoreValue: 80 };
export const OBJ_FLAG = { id: 'flag', label: 'Goal Flag', shape: 'rect', width: 14, height: 68, defaultMaterial: 'steel', isStatic: true, tag: 'flag', scoreValue: 100 };
export const OBJ_SPRINGBOARD = { id: 'springboard', label: 'Springboard', shape: 'rect', width: 118, height: 16, defaultMaterial: 'rubber', autoPin: 'spring', tag: 'springboard', scoreValue: 60 };
export const OBJ_SEESAW = { id: 'seesaw', label: 'Seesaw', shape: 'rect', width: 164, height: 16, defaultMaterial: 'wood', autoPin: 'center', tag: 'seesaw', scoreValue: 60 };
export const OBJ_RAMP = { id: 'ramp', label: 'Ramp', shape: 'ramp', width: 128, height: 52, defaultMaterial: 'steel', isStatic: true, tag: 'ramp', scoreValue: 45 };
export const OBJ_WRECKING_BALL = { id: 'wreckingBall', label: 'Wrecking Ball', shape: 'circle', radius: 32, defaultMaterial: 'steel', tag: 'heavy', scoreValue: 90 };

export const SPAWN_OBJECTS = [
  OBJ_BOX,
  OBJ_PLANK,
  OBJ_BEAM,
  OBJ_CRATE,
  OBJ_BALL,
  OBJ_BOUNCY_BALL,
  OBJ_BOWLING_BALL,
  OBJ_TRIANGLE,
  OBJ_PENTAGON,
  OBJ_WHEEL,
  OBJ_DOMINO,
  OBJ_BARREL,
  OBJ_GEAR,
  OBJ_TARGET,
  OBJ_BASKET,
  OBJ_FLAG,
  OBJ_SPRINGBOARD,
  OBJ_SEESAW,
  OBJ_RAMP,
  OBJ_WRECKING_BALL,
];

export const SPAWN_OBJECT_CATALOG = SPAWN_OBJECTS;
export const SPAWN_OBJECT_MAP = Object.fromEntries(SPAWN_OBJECTS.map((o) => [o.id, o]));
export const SPAWN_OBJECT_COUNT = SPAWN_OBJECTS.length;

export function getSpawnObjectById(id) {
  return SPAWN_OBJECT_MAP[id] ?? OBJ_BOX;
}
