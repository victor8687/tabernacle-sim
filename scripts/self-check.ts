import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CUBIT, COURTYARD, EYE_HEIGHT, FURNISHINGS, NPCS, TABERNACLE } from '../src/config/dimensions.ts';
import { applyLookDelta, computeMoveDelta, stepVertical, yawForLookAt } from '../src/controls/cameraController.ts';
import { buildWorldColliders, PLAYER_RADIUS, resolveCollisions } from '../src/controls/collision.ts';
import { buildCurvedHornGeometry } from '../src/scene/buildBronzeAltar.ts';
import { bowlOuterY, scaleGeometryUV } from '../src/scene/buildBronzeLaver.ts';
import { stepGateProgress } from '../src/scene/buildCourtyard.ts';
import { BREASTPLATE_GEM_COLORS } from '../src/scene/buildPriestVestments.ts';

// 1. 1규빗 = 0.45m 치수 검증
assert.equal(CUBIT, 0.45);
assert.equal(COURTYARD.length, 45);
assert.equal(COURTYARD.width, 22.5);
assert.equal(COURTYARD.height, 2.25);
assert.equal(COURTYARD.gateWidth, 9);

assert.equal(TABERNACLE.totalLength, 13.5);
assert.equal(TABERNACLE.holyLength + TABERNACLE.mostHolyLength, TABERNACLE.totalLength);
assert.equal(TABERNACLE.width, 4.5);
assert.equal(TABERNACLE.height, 4.5);

assert.equal(FURNISHINGS.bronzeAltar.sizeX, 2.25);
assert.equal(FURNISHINGS.bronzeAltar.sizeZ, 2.25);
assert.equal(FURNISHINGS.bronzeAltar.height, 1.35);

assert.equal(FURNISHINGS.tableOfShowbread.sizeX, 0.9);
assert.equal(FURNISHINGS.tableOfShowbread.sizeZ, 0.45);
assert.equal(FURNISHINGS.tableOfShowbread.height, 0.675);

assert.equal(FURNISHINGS.incenseAltar.sizeX, 0.45);
assert.equal(FURNISHINGS.incenseAltar.height, 0.9);

assert.equal(FURNISHINGS.ark.sizeZ, 1.125);
assert.equal(FURNISHINGS.ark.sizeX, 0.675);
assert.equal(FURNISHINGS.ark.height, 0.675);

// 2. 공간 배치 불변조건 (동=+X, 서=-X, 북=-Z, 남=+Z)
assert.ok(TABERNACLE.westX > -COURTYARD.length / 2, '성막은 서쪽 울타리 안쪽에 위치');
assert.ok(FURNISHINGS.bronzeAltar.pos.x > FURNISHINGS.laver.pos.x, '번제단이 물두멍보다 동쪽');
assert.ok(FURNISHINGS.laver.pos.x > TABERNACLE.eastX, '물두멍이 성막 입구보다 동쪽');
assert.ok(FURNISHINGS.tableOfShowbread.pos.z < 0, '진설병 상은 성소 북쪽(-Z)');
assert.ok(FURNISHINGS.lampstand.pos.z > 0, '등잔대는 성소 남쪽(+Z)');
assert.ok(
  FURNISHINGS.incenseAltar.pos.x > TABERNACLE.veilX &&
    FURNISHINGS.incenseAltar.pos.x < TABERNACLE.eastX,
  '분향단은 성소 내부 휘장 앞',
);
assert.ok(
  FURNISHINGS.ark.pos.x > TABERNACLE.westX && FURNISHINGS.ark.pos.x < TABERNACLE.veilX,
  '언약궤는 지성소 내부',
);

// 3. 1인칭 시선 방향 및 이동 벡터 검증
const westYaw = yawForLookAt(24.7, 0, 0, 0);
assert.ok(Math.abs(westYaw - Math.PI / 2) < 1e-6, '동문에서 원점을 바라보면 서쪽(-X) 시선');

const stepForward = computeMoveDelta(westYaw, 1, 0, 2);
assert.ok(Math.abs(stepForward.dx - -2) < 1e-6 && Math.abs(stepForward.dz) < 1e-6, '서쪽을 보고 전진하면 -X 이동');

const stepRight = computeMoveDelta(westYaw, 0, 1, 2);
assert.ok(Math.abs(stepRight.dx) < 1e-6 && Math.abs(stepRight.dz - -2) < 1e-6, '서쪽을 보고 오른쪽 이동 시 북쪽(-Z)');

const stepDiag = computeMoveDelta(westYaw, 1, 1, 2);
assert.ok(Math.abs(Math.hypot(stepDiag.dx, stepDiag.dz) - 2) < 1e-6, '대각선 이동 속도 정규화');

const lookedRight = applyLookDelta(0, 0, 50, 0);
assert.ok(lookedRight.yaw < 0, '마우스 오른쪽 이동 시 우회전(yaw 감소)');
const clampedSpike = applyLookDelta(0, 0, 1000, -1000);
assert.ok(Math.abs(clampedSpike.yaw) < 0.35 && clampedSpike.pitch > 0, '포인터 락 급점프(spike) 제한');
const clampedPitch = applyLookDelta(0, 1.35, 0, -120);
assert.ok(clampedPitch.pitch <= (80 * Math.PI) / 180 + 1e-6, '상하 시선 80도 제한');

// 점프 및 중력 착지 검증
const jumped = stepVertical(EYE_HEIGHT, 0, true, 0.05);
assert.ok(jumped.y > EYE_HEIGHT && jumped.velocityY > 0, '지면에서 Space 입력 시 상승');
const midAirJump = stepVertical(jumped.y, -1, true, 0.05);
assert.ok(midAirJump.velocityY < -1, '공중에서는 이중 점프 불가');
let sim = jumped;
for (let i = 0; i < 40; i++) sim = stepVertical(sim.y, sim.velocityY, false, 0.03);
assert.equal(sim.y, EYE_HEIGHT, '중력으로 원래 눈높이에 착지');
assert.equal(sim.velocityY, 0, '착지 후 수직 속도 초기화');

// 4. 번제단 곡선 뿔 절차적 지오메트리 검증
const hornGeo = buildCurvedHornGeometry();
hornGeo.computeBoundingBox();
const hornBox = hornGeo.boundingBox!;
assert.ok(hornGeo.attributes.position.count > 0 && (hornGeo.index?.count ?? 0) > 0, '뿔 지오메트리 정점/인덱스 생성');
assert.ok(hornBox.max.y > 0.3 && hornBox.max.y < 0.45, '뿔 높이 ~0.37m 범위');

// 5. 물두멍 대야 곡면 단조 증가 및 회전체 UV 스케일 유틸 검증
assert.ok(bowlOuterY(0) < bowlOuterY(0.4) && bowlOuterY(0.4) < bowlOuterY(0.72), '물두멍 대야 외벽 곡면 단조 증가');
const uvTestGeo = new THREE.LatheGeometry([new THREE.Vector2(0.2, 0), new THREE.Vector2(0.5, 1)], 8);
const origU = uvTestGeo.attributes.uv.getX(1);
scaleGeometryUV(uvTestGeo, 3.0, 2.0);
assert.ok(Math.abs(uvTestGeo.attributes.uv.getX(1) - origU * 3.0) < 1e-6, 'UV 스케일 배율 반영');

// 6. 동문 휘장 개폐 진행도 검증
assert.ok(stepGateProgress(0, true, 0.4) > 0, '열기 명령 시 진행도 증가');
assert.equal(stepGateProgress(0.95, true, 0.4), 1, '열림 최대치 1 고정');
assert.equal(stepGateProgress(0.05, false, 0.4), 0, '닫힘 최소치 0 고정');

// 7. 기구·벽·출입구 충돌 판정 검증
const colliders = buildWorldColliders();
const altarHit = resolveCollisions(FURNISHINGS.bronzeAltar.pos.x + 1.0, 0, colliders, true);
assert.ok(altarHit.x >= FURNISHINGS.bronzeAltar.pos.x + 1.24 + PLAYER_RADIUS - 1e-4, '번제단 통과 차단');

const laverHit = resolveCollisions(FURNISHINGS.laver.pos.x + 0.4, 0, colliders, true);
assert.ok(laverHit.x >= FURNISHINGS.laver.pos.x + FURNISHINGS.laver.radius + PLAYER_RADIUS - 1e-4, '물두멍 통과 차단');

const closedGateHit = resolveCollisions(COURTYARD.length / 2 + 0.2, 0, colliders, false);
assert.ok(closedGateHit.x > COURTYARD.length / 2 + 0.4, '닫힌 동문 통과 차단');

const openGatePass = resolveCollisions(COURTYARD.length / 2, 0, colliders, true);
assert.equal(openGatePass.x, COURTYARD.length / 2, '열린 동문 중앙 자유 통과');

const holyDoorPass = resolveCollisions(TABERNACLE.eastX, 0, colliders, true);
assert.equal(holyDoorPass.x, TABERNACLE.eastX, '성소 중앙 입구 자유 통과');

const veilDoorPass = resolveCollisions(TABERNACLE.veilX, 0, colliders, true);
assert.equal(veilDoorPass.x, TABERNACLE.veilX, '지성소 휘장 중앙 자유 통과');

const arkHit = resolveCollisions(FURNISHINGS.ark.pos.x + 0.2, 0, colliders, true);
assert.ok(arkHit.x > FURNISHINGS.ark.pos.x + FURNISHINGS.ark.sizeX / 2 + PLAYER_RADIUS - 1e-4, '언약궤 통과 차단');

assert.equal(NPCS.length, 2, '제사장·대제사장 NPC 2명 배치');
assert.equal(BREASTPLATE_GEM_COLORS.length, 12, '대제사장 판결 흉패 보석 12개');
for (const npc of NPCS) {
  assert.ok(Math.abs(npc.pos.x) < COURTYARD.length / 2 && Math.abs(npc.pos.z) < COURTYARD.width / 2, 'NPC는 성막 뜰 내부에 배치');
  const npcHit = resolveCollisions(npc.pos.x + 0.1, npc.pos.z, colliders, true);
  assert.ok(Math.hypot(npcHit.x - npc.pos.x, npcHit.z - npc.pos.z) >= npc.radius + PLAYER_RADIUS - 1e-4, 'NPC 통과 차단');
}

console.log('self-check passed: dimensions, layout, altar horn, laver UV, gate, collisions, and movement OK');
