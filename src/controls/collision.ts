import * as THREE from 'three';
import { COURTYARD, FURNISHINGS, NPCS, TABERNACLE } from '../config/dimensions.ts';

export const PLAYER_RADIUS = 0.35;

export type Collider =
  | { kind: 'box'; minX: number; maxX: number; minZ: number; maxZ: number }
  | { kind: 'circle'; x: number; z: number; radius: number };

const box = (cx: number, cz: number, halfX: number, halfZ: number): Collider => ({
  kind: 'box',
  minX: cx - halfX,
  maxX: cx + halfX,
  minZ: cz - halfZ,
  maxZ: cz + halfZ,
});

export function buildWorldColliders(): Collider[] {
  const halfL = COURTYARD.length / 2;
  const halfW = COURTYARD.width / 2;
  const gateHalf = COURTYARD.gateWidth / 2;
  const wallHalfT = 0.06;

  const tHalfW = TABERNACLE.width / 2;
  const boardT = 0.14;
  const tCenterX = (TABERNACLE.westX + TABERNACLE.eastX) / 2;
  const tHalfL = TABERNACLE.totalLength / 2;

  const wingLen = (COURTYARD.width - COURTYARD.gateWidth) / 2;
  const wingCenterZ = gateHalf + wingLen / 2;

  const { bronzeAltar, laver, tableOfShowbread, lampstand, incenseAltar, ark } = FURNISHINGS;

  return [
    // 1. 뜰 외곽 세마포 울타리 (북, 남, 서, 동쪽 양 날개)
    box(0, -halfW, halfL, wallHalfT),
    box(0, halfW, halfL, wallHalfT),
    box(-halfL, 0, wallHalfT, halfW),
    box(halfL, -wingCenterZ, wallHalfT, wingLen / 2),
    box(halfL, wingCenterZ, wallHalfT, wingLen / 2),

    // 2. 성막 외벽 (북, 남, 서) + 입구/지성소 휘장 양측 (중앙 통로 개방)
    box(tCenterX, -(tHalfW + boardT / 2), tHalfL, boardT / 2),
    box(tCenterX, tHalfW + boardT / 2, tHalfL, boardT / 2),
    box(TABERNACLE.westX - boardT / 2, 0, boardT / 2, tHalfW + boardT),
    box(TABERNACLE.eastX, -(0.8 + (tHalfW - 0.8) / 2), 0.06, (tHalfW - 0.8) / 2),
    box(TABERNACLE.eastX, 0.8 + (tHalfW - 0.8) / 2, 0.06, (tHalfW - 0.8) / 2),
    box(TABERNACLE.veilX, -(0.7 + (tHalfW - 0.7) / 2), 0.06, (tHalfW - 0.7) / 2),
    box(TABERNACLE.veilX, 0.7 + (tHalfW - 0.7) / 2, 0.06, (tHalfW - 0.7) / 2),

    // 3. 성막 6대 기구
    box(bronzeAltar.pos.x, bronzeAltar.pos.z, 1.24, 1.24), // 2.48m 하단 받침대 기준
    { kind: 'circle', x: laver.pos.x, z: laver.pos.z, radius: laver.radius + 0.01 },
    box(tableOfShowbread.pos.x, tableOfShowbread.pos.z, tableOfShowbread.sizeX / 2, tableOfShowbread.sizeZ / 2),
    box(lampstand.pos.x, lampstand.pos.z, lampstand.spanX / 2, 0.34),
    box(incenseAltar.pos.x, incenseAltar.pos.z, incenseAltar.sizeX / 2, incenseAltar.sizeZ / 2),
    box(ark.pos.x, ark.pos.z, ark.sizeX / 2 + 0.03, ark.sizeZ / 2 + 0.03),

    // 4. 성막 내 NPC
    ...NPCS.map((npc): Collider => ({ kind: 'circle', x: npc.pos.x, z: npc.pos.z, radius: npc.radius })),
  ];
}

export interface DoorPassableState {
  gate: boolean;
  holyDoor: boolean;
  innerVeil: boolean;
}

// 동문 닫힘/열림 상태별 동적 충돌체 (열림 시 양옆으로 접힌 휘장만 충돌 유지)
const GATE_CLOSED_COLLIDER: Collider = box(COURTYARD.length / 2 + 0.06, 0, 0.08, COURTYARD.gateWidth / 2);
const GATE_OPEN_COLLIDERS: Collider[] = [
  box(COURTYARD.length / 2 + 0.06, -(2.61 + (4.5 - 2.61) / 2), 0.1, (4.5 - 2.61) / 2),
  box(COURTYARD.length / 2 + 0.06, 2.61 + (4.5 - 2.61) / 2, 0.1, (4.5 - 2.61) / 2),
];

// 성소 문 / 지성소 휘장 닫힘 시 중앙 통로 차단 충돌체
const HOLY_DOOR_CLOSED_COLLIDER: Collider = box(TABERNACLE.eastX, 0, 0.08, 0.82);
const INNER_VEIL_CLOSED_COLLIDER: Collider = box(TABERNACLE.veilX, 0, 0.08, 0.72);

function pushOutOfCollider(px: number, pz: number, r: number, col: Collider): { x: number; z: number } {
  if (col.kind === 'circle') {
    const dx = px - col.x;
    const dz = pz - col.z;
    const minDist = r + col.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) return { x: px, z: pz };
    if (distSq < 1e-10) return { x: col.x + minDist, z: col.z };
    const dist = Math.sqrt(distSq);
    const scale = minDist / dist;
    return { x: col.x + dx * scale, z: col.z + dz * scale };
  }

  const cx = THREE.MathUtils.clamp(px, col.minX, col.maxX);
  const cz = THREE.MathUtils.clamp(pz, col.minZ, col.maxZ);
  const dx = px - cx;
  const dz = pz - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= r * r) return { x: px, z: pz };

  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const push = r - dist;
    return { x: px + (dx / dist) * push, z: pz + (dz / dist) * push };
  }

  // 중심이 박스 내부에 들어온 경우 가장 가까운 면으로 밀어냄
  const toMinX = px - col.minX;
  const toMaxX = col.maxX - px;
  const toMinZ = pz - col.minZ;
  const toMaxZ = col.maxZ - pz;
  const minPen = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
  if (minPen === toMinX) return { x: col.minX - r, z: pz };
  if (minPen === toMaxX) return { x: col.maxX + r, z: pz };
  if (minPen === toMinZ) return { x: px, z: col.minZ - r };
  return { x: px, z: col.maxZ + r };
}

export function resolveCollisions(
  x: number,
  z: number,
  colliders: readonly Collider[],
  doorsPassable: boolean | DoorPassableState,
): { x: number; z: number } {
  let px = THREE.MathUtils.clamp(x, -34, 38);
  let pz = THREE.MathUtils.clamp(z, -24, 24);
  const state: DoorPassableState =
    typeof doorsPassable === 'boolean'
      ? { gate: doorsPassable, holyDoor: doorsPassable, innerVeil: doorsPassable }
      : doorsPassable;

  const dynamicColliders: Collider[] = state.gate ? [...GATE_OPEN_COLLIDERS] : [GATE_CLOSED_COLLIDER];
  if (!state.holyDoor) dynamicColliders.push(HOLY_DOOR_CLOSED_COLLIDER);
  if (!state.innerVeil) dynamicColliders.push(INNER_VEIL_CLOSED_COLLIDER);

  // 모서리 교차 지점에서도 매끄럽게 미끄러지도록 2회 반복 해소
  for (let pass = 0; pass < 2; pass++) {
    for (const col of colliders) {
      ({ x: px, z: pz } = pushOutOfCollider(px, pz, PLAYER_RADIUS, col));
    }
    for (const col of dynamicColliders) {
      ({ x: px, z: pz } = pushOutOfCollider(px, pz, PLAYER_RADIUS, col));
    }
  }
  return { x: px, z: pz };
}
