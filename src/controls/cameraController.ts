import * as THREE from 'three';
import { COURTYARD, EYE_HEIGHT } from '../config/dimensions.ts';
import { buildWorldColliders, resolveCollisions, type DoorPassableState } from './collision.ts';

const LOOK_SENSITIVITY = 0.0022;
const MAX_PITCH = THREE.MathUtils.degToRad(80);
const MAX_MOUSE_STEP = 120; // Pointer Lock 진입/복귀 시 브라우저 급점프(spike) 방지
const WALK_SPEED = 4.5;
const SPRINT_SPEED = 8.5;
const JUMP_VELOCITY = 6.2;
const GRAVITY = 18;

export interface CameraController {
  teleport: (x: number, z: number, lookAtX?: number, lookAtZ?: number) => void;
  update: (delta: number) => void;
}

export function yawForLookAt(fromX: number, fromZ: number, targetX: number, targetZ: number): number {
  return Math.atan2(-(targetX - fromX), -(targetZ - fromZ));
}

export function applyLookDelta(
  yaw: number,
  pitch: number,
  movementX: number,
  movementY: number,
): { yaw: number; pitch: number } {
  const dx = THREE.MathUtils.clamp(movementX, -MAX_MOUSE_STEP, MAX_MOUSE_STEP);
  const dy = THREE.MathUtils.clamp(movementY, -MAX_MOUSE_STEP, MAX_MOUSE_STEP);
  return {
    yaw: yaw - dx * LOOK_SENSITIVITY,
    pitch: THREE.MathUtils.clamp(pitch - dy * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH),
  };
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

export function stepVertical(
  y: number,
  velocityY: number,
  jumpPressed: boolean,
  delta: number,
): { y: number; velocityY: number } {
  const grounded = y <= EYE_HEIGHT + 1e-4 && velocityY <= 0;
  let nextVel = grounded && jumpPressed ? JUMP_VELOCITY : velocityY;
  let nextY = y + nextVel * delta;
  nextVel -= GRAVITY * delta;

  if (nextY <= EYE_HEIGHT) {
    nextY = EYE_HEIGHT;
    nextVel = 0;
  }
  return { y: nextY, velocityY: nextVel };
}

export function createCameraController(
  camera: THREE.PerspectiveCamera,
  domElement: HTMLElement,
  getDoorsPassable: () => DoorPassableState = () => ({ gate: true, holyDoor: true, innerVeil: true }),
): CameraController {
  camera.rotation.order = 'YXZ';

  let yaw = 0;
  let pitch = 0;
  let velocityY = 0;
  let isLocked = false;
  const keys = new Set<string>();
  const colliders = buildWorldColliders();
  const controlsTip = document.getElementById('controls-tip');

  const applyRotation = () => {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  };

  const syncLockUi = () => {
    isLocked = document.pointerLockElement === domElement;
    document.body.classList.toggle('pointer-locked', isLocked);
    if (controlsTip) {
      controlsTip.textContent = isLocked
        ? '마우스: 시선 · WASD: 걷기 · 문 앞에서 E: 열기/닫기 · 1~4: 이동 · ESC: 커서'
        : '화면 클릭: 게임 시선 모드 · 문 앞에서 E: 열기/닫기 · WASD: 걷기 · 1~4: 빠른 이동';
    }
  };

  const teleport = (x: number, z: number, lookAtX = x - 5, lookAtZ = 0): void => {
    camera.position.set(x, EYE_HEIGHT, z);
    velocityY = 0;
    yaw = yawForLookAt(x, z, lookAtX, lookAtZ);
    pitch = 0;
    applyRotation();
  };

  domElement.addEventListener('click', () => {
    if (document.pointerLockElement !== domElement) {
      Promise.resolve(domElement.requestPointerLock?.()).catch(() => {});
    }
  });

  document.addEventListener('pointerlockchange', syncLockUi);

  document.addEventListener('mousemove', (e) => {
    if (!isLocked) return;
    const next = applyLookDelta(yaw, pitch, e.movementX, e.movementY);
    yaw = next.yaw;
    pitch = next.pitch;
    applyRotation();
  });

  window.addEventListener('blur', () => {
    keys.clear();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  syncLockUi();
  // 초기 위치: 동문 앞 1인칭 시점
  teleport(COURTYARD.length / 2 + 2.2, 0, 0, 0);

  const update = (delta: number): void => {
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? SPRINT_SPEED : WALK_SPEED) * delta;
    const forward =
      (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const right =
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

    if (forward !== 0 || right !== 0) {
      const { dx, dz } = computeMoveDelta(yaw, forward, right, speed);
      const resolved = resolveCollisions(camera.position.x + dx, camera.position.z + dz, colliders, getDoorsPassable());
      camera.position.x = resolved.x;
      camera.position.z = resolved.z;
    }

    const vert = stepVertical(camera.position.y, velocityY, keys.has('Space'), delta);
    camera.position.y = vert.y;
    velocityY = vert.velocityY;
  };

  return { teleport, update };
}
