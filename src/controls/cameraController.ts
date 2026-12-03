import * as THREE from 'three';
import { COURTYARD, EYE_HEIGHT } from '../config/dimensions.ts';

const LOOK_SENSITIVITY = 0.0042;
const MAX_PITCH = THREE.MathUtils.degToRad(80);
const EDGE_ZONE_PX = 36;
const EDGE_TURN_SPEED = 1.65; // rad/s near left/right viewport edge
const WALK_SPEED = 4.5;
const SPRINT_SPEED = 8.5;

export interface CameraController {
  teleport: (x: number, z: number, lookAtX?: number, lookAtZ?: number) => void;
  update: (delta: number) => void;
}

export function yawForLookAt(fromX: number, fromZ: number, targetX: number, targetZ: number): number {
  return Math.atan2(-(targetX - fromX), -(targetZ - fromZ));
}

export function computeMoveDelta(
  yaw: number,
  forward: number,
  right: number,
  distance: number,
): { dx: number; dz: number } {
  const len = Math.hypot(forward, right);
  if (len === 0) return { dx: 0, dz: 0 };
  const f = forward / len;
  const r = right / len;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return {
    dx: (-sin * f + cos * r) * distance,
    dz: (-cos * f - sin * r) * distance,
  };
}

export function createCameraController(camera: THREE.PerspectiveCamera): CameraController {
  camera.rotation.order = 'YXZ';

  let yaw = 0;
  let pitch = 0;
  let lastPointer: { x: number; y: number } | null = null;
  let edgeDir = 0;
  const keys = new Set<string>();

  const applyRotation = () => {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  };

  const teleport = (x: number, z: number, lookAtX = x - 5, lookAtZ = 0): void => {
    camera.position.set(x, EYE_HEIGHT, z);
    yaw = yawForLookAt(x, z, lookAtX, lookAtZ);
    pitch = 0;
    applyRotation();
  };

  // shortcut: unlocked pointermove + edge-turn avoids browser Pointer Lock prompt; add optional lock if true infinite mouse delta is needed later
  window.addEventListener('pointermove', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('#hud-bar')) {
      lastPointer = null;
      edgeDir = 0;
      return;
    }

    if (lastPointer) {
      const dx = e.clientX - lastPointer.x;
      const dy = e.clientY - lastPointer.y;
      yaw -= dx * LOOK_SENSITIVITY;
      pitch = THREE.MathUtils.clamp(pitch - dy * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH);
      applyRotation();
    }
    lastPointer = { x: e.clientX, y: e.clientY };

    if (e.clientY > 70 && e.clientX < EDGE_ZONE_PX) {
      edgeDir = 1 - e.clientX / EDGE_ZONE_PX;
    } else if (e.clientY > 70 && e.clientX > window.innerWidth - EDGE_ZONE_PX) {
      edgeDir = -((e.clientX - (window.innerWidth - EDGE_ZONE_PX)) / EDGE_ZONE_PX);
    } else {
      edgeDir = 0;
    }
  });

  const resetPointer = () => {
    lastPointer = null;
    edgeDir = 0;
  };
  document.addEventListener('mouseleave', resetPointer);
  window.addEventListener('blur', () => {
    resetPointer();
    keys.clear();
  });

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  // 초기 위치: 동문 앞 1인칭 시점
  teleport(COURTYARD.length / 2 + 2.2, 0, 0, 0);

  const update = (delta: number): void => {
    if (edgeDir !== 0) {
      yaw += edgeDir * EDGE_TURN_SPEED * delta;
      applyRotation();
    }

    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? SPRINT_SPEED : WALK_SPEED) * delta;
    const forward =
      (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const right =
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

    if (forward !== 0 || right !== 0) {
      const { dx, dz } = computeMoveDelta(yaw, forward, right, speed);
      camera.position.x = THREE.MathUtils.clamp(camera.position.x + dx, -34, 38);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z + dz, -24, 24);
    }
    camera.position.y = EYE_HEIGHT;
  };

  return { teleport, update };
}
