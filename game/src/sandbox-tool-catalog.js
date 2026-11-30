// Catalog of 16 interactive sandbox tools with toolbar labels, icons, and keyboard shortcuts.

export const TOOL_SPAWN = { id: 'spawn', label: 'Spawn', shortKey: '1', icon: 'cube', kind: 'mode' };
export const TOOL_DRAG = { id: 'drag', label: 'Drag', shortKey: '2', icon: 'hand', kind: 'mode' };
export const TOOL_PIN = { id: 'pin', label: 'Pin', shortKey: '3', icon: 'pin', kind: 'mode' };
export const TOOL_SPRING = { id: 'spring', label: 'Spring', shortKey: '4', icon: 'spring', kind: 'mode' };
export const TOOL_ROPE = { id: 'rope', label: 'Rope', shortKey: '5', icon: 'rope', kind: 'mode' };
export const TOOL_WELD = { id: 'weld', label: 'Weld', shortKey: '6', icon: 'weld', kind: 'mode' };
export const TOOL_ERASE = { id: 'erase', label: 'Erase', shortKey: '7', icon: 'trash', kind: 'mode' };
export const TOOL_BOMB = { id: 'bomb', label: 'Bomb', shortKey: '8', icon: 'bomb', kind: 'mode' };
export const TOOL_MAGNET = { id: 'magnet', label: 'Magnet', shortKey: '9', icon: 'magnet', kind: 'mode' };
export const TOOL_FAN = { id: 'fan', label: 'Fan', shortKey: 'F', icon: 'fan', kind: 'mode' };
export const TOOL_BALLOON = { id: 'balloon', label: 'Balloon', shortKey: 'B', icon: 'balloon', kind: 'mode' };
export const TOOL_GRAVITY = { id: 'gravity', label: 'Gravity', shortKey: 'G', icon: 'gravity', kind: 'action' };
export const TOOL_SLOWMO = { id: 'slowmo', label: 'Slow-Mo', shortKey: 'T', icon: 'clock', kind: 'action' };
export const TOOL_PAUSE = { id: 'pause', label: 'Pause', shortKey: 'Spc', icon: 'pause', kind: 'action' };
export const TOOL_CLEAR = { id: 'clear', label: 'Clear', shortKey: 'C', icon: 'clear', kind: 'action' };
export const TOOL_CAMERA = { id: 'camera', label: 'Camera', shortKey: 'V', icon: 'camera', kind: 'mode' };

export const SANDBOX_TOOLS = [
  TOOL_SPAWN,
  TOOL_DRAG,
  TOOL_PIN,
  TOOL_SPRING,
  TOOL_ROPE,
  TOOL_WELD,
  TOOL_ERASE,
  TOOL_BOMB,
  TOOL_MAGNET,
  TOOL_FAN,
  TOOL_BALLOON,
  TOOL_GRAVITY,
  TOOL_SLOWMO,
  TOOL_PAUSE,
  TOOL_CLEAR,
  TOOL_CAMERA,
];

export const SANDBOX_TOOL_CATALOG = SANDBOX_TOOLS;
export const TOOL_COUNT = SANDBOX_TOOLS.length;

export function getToolById(id) {
  return SANDBOX_TOOLS.find((t) => t.id === id) ?? TOOL_SPAWN;
}
