import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CUBIT, COURTYARD, EYE_HEIGHT, FURNISHINGS, NPCS, TABERNACLE } from '../src/config/dimensions.ts';
import { applyLookDelta, computeMoveDelta, stepVertical, yawForLookAt } from '../src/controls/cameraController.ts';
import { buildWorldColliders, PLAYER_RADIUS, resolveCollisions } from '../src/controls/collision.ts';
import {
  buildArk,
  buildSculptedCherubBodyGeometry,
  buildSculptedWingGeometry,
} from '../src/scene/buildArk.ts';
import { buildCurvedHornGeometry } from '../src/scene/buildBronzeAltar.ts';
import { bowlOuterY, scaleGeometryUV } from '../src/scene/buildBronzeLaver.ts';
import { isInGateAutoOpenZone, stepGateProgress } from '../src/scene/buildCourtyard.ts';
import {
  buildIncenseAltar,
  buildIncenseHornGeometry,
  updateIncenseSmoke,
} from '../src/scene/buildIncenseAltar.ts';
import {
  buildAlmondPetalGeometry,
  buildLampstand,
  buildLampstandBaseGeometry,
  buildOpenFlowerPetalGeometry,
} from '../src/scene/buildLampstand.ts';
import { buildShowbreadLoafGeometry, buildTableOfShowbread } from '../src/scene/buildTableOfShowbread.ts';
import { buildNpc } from '../src/scene/buildNpc.ts';
import { BREASTPLATE_GEM_COLORS, buildPleatedRobeGeometry } from '../src/scene/buildPriestVestments.ts';
import {
  buildDrapedCanopyGeometry,
  buildTabernacle,
  isNearHolyDoorZone,
  isNearInnerVeilZone,
} from '../src/scene/buildTabernacle.ts';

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

// 6. 동문 휘장 개폐 진행도 및 근접 자동 개방 구역 검증
assert.ok(stepGateProgress(0, true, 0.4) > 0, '열기 명령 시 진행도 증가');
assert.equal(stepGateProgress(0.95, true, 0.4), 1, '열림 최대치 1 고정');
assert.equal(stepGateProgress(0.05, false, 0.4), 0, '닫힘 최소치 0 고정');
assert.equal(isInGateAutoOpenZone(COURTYARD.length / 2 + 4.8, 0), false, '초기 스폰 위치(4.8m)에서는 자동 열림 대기');
assert.equal(isInGateAutoOpenZone(COURTYARD.length / 2 + 2.0, 0), true, '동문 근접(2.0m) 시 자동 열림 구역 진입');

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

const holyDoorClosedHit = resolveCollisions(TABERNACLE.eastX + 0.1, 0, colliders, {
  gate: true,
  holyDoor: false,
  innerVeil: false,
});
assert.ok(holyDoorClosedHit.x > TABERNACLE.eastX + 0.3, '닫힌 성소 문 통과 차단');

const holyDoorPass = resolveCollisions(TABERNACLE.eastX, 0, colliders, {
  gate: true,
  holyDoor: true,
  innerVeil: false,
});
assert.equal(holyDoorPass.x, TABERNACLE.eastX, '열린 성소 중앙 입구 자유 통과');

const veilClosedHit = resolveCollisions(TABERNACLE.veilX + 0.1, 0, colliders, {
  gate: true,
  holyDoor: true,
  innerVeil: false,
});
assert.ok(veilClosedHit.x > TABERNACLE.veilX + 0.3, '닫힌 지성소 휘장 통과 차단');

const veilDoorPass = resolveCollisions(TABERNACLE.veilX, 0, colliders, {
  gate: true,
  holyDoor: true,
  innerVeil: true,
});
assert.equal(veilDoorPass.x, TABERNACLE.veilX, '열린 지성소 휘장 중앙 자유 통과');

const arkHit = resolveCollisions(FURNISHINGS.ark.pos.x + 0.2, 0, colliders, true);
assert.ok(arkHit.x > FURNISHINGS.ark.pos.x + FURNISHINGS.ark.sizeX / 2 + PLAYER_RADIUS - 1e-4, '언약궤 통과 차단');

assert.equal(NPCS.length, 2, '제사장·대제사장 NPC 2명 배치');
assert.equal(BREASTPLATE_GEM_COLORS.length, 12, '대제사장 판결 흉패 보석 12개');
for (const npc of NPCS) {
  assert.ok(Math.abs(npc.pos.x) < COURTYARD.length / 2 && Math.abs(npc.pos.z) < COURTYARD.width / 2, 'NPC는 성막 뜰 내부에 배치');
  const npcHit = resolveCollisions(npc.pos.x + 0.1, npc.pos.z, colliders, true);
  assert.ok(Math.hypot(npcHit.x - npc.pos.x, npcHit.z - npc.pos.z) >= npc.radius + PLAYER_RADIUS - 1e-4, 'NPC 통과 차단');
}

// 8. 금 등잔대(출 25:31-37) 절차적 지오메트리 및 성경 구성 개수 검증
const lampBaseGeo = buildLampstandBaseGeometry();
lampBaseGeo.computeBoundingBox();
assert.ok(lampBaseGeo.attributes.position.count > 0 && (lampBaseGeo.index?.count ?? 0) > 0, '등잔대 플루티드 밑판 생성');
assert.ok(lampBaseGeo.boundingBox!.max.y > 0.24 && lampBaseGeo.boundingBox!.max.y < 0.28, '등잔대 2단 밑판 높이 범위');

// 밑판 외측 노멀이 바깥을 향하는지 검증 (x > 0.15, y ~ 0.08 영역에서 nx > 0)
const basePos = lampBaseGeo.attributes.position;
const baseNorm = lampBaseGeo.attributes.normal;
let outwardSamples = 0;
let outwardPositive = 0;
for (let i = 0; i < basePos.count; i++) {
  const x = basePos.getX(i);
  const y = basePos.getY(i);
  const z = basePos.getZ(i);
  if (y > 0.05 && y < 0.13 && Math.hypot(x, z) > 0.14) {
    outwardSamples++;
    if (x * baseNorm.getX(i) + z * baseNorm.getZ(i) > 0) outwardPositive++;
  }
}
assert.ok(outwardSamples > 50 && outwardPositive === outwardSamples, '등잔대 플루티드 밑판 외벽 노멀 바깥 방향 정렬');

const petalGeo = buildAlmondPetalGeometry();
const openPetalGeo = buildOpenFlowerPetalGeometry();
assert.ok(petalGeo.attributes.position.count > 0 && openPetalGeo.attributes.position.count > 0, '살구꽃·상단꽃 꽃잎 지오메트리 생성');

const { lampGroup, flameGroups } = buildLampstand();
assert.equal(flameGroups.length, 7, '금 등잔대 상단 등불 7개');
let almondCupCount = 0;
let branchKnopCount = 0;
let lampTopCount = 0;
lampGroup.traverse((obj) => {
  if (obj.name === 'almondCup') almondCupCount++;
  if (obj.name === 'branchKnop') branchKnopCount++;
  if (obj.name === 'lampTop') lampTopCount++;
});
assert.equal(almondCupCount, 22, '살구꽃 형상 잔 총 22개 (줄기 4 + 가지 6×3)');
assert.equal(branchKnopCount, 3, '가지 분기 꽃받침 3개 (출 25:35)');
assert.equal(lampTopCount, 7, '수평 정렬 상단 등잔 조립체 7개');

// 9. 진설병 상(떡상, 출 25:23-30 · 레 24:5-9) 절차적 지오메트리 및 구성 개수 검증
const loafGeo = buildShowbreadLoafGeometry(1);
loafGeo.computeBoundingBox();
assert.ok(loafGeo.attributes.position.count > 0 && (loafGeo.index?.count ?? 0) > 0, '진설병 떡 지오메트리 생성');
assert.ok(loafGeo.boundingBox!.max.y > 0.025 && loafGeo.boundingBox!.max.y < 0.045, '진설병 떡 1덩이 두께 범위');

const showbreadTable = buildTableOfShowbread();
let loafCount = 0;
let bowlCount = 0;
let ringCount = 0;
let poleCount = 0;
let pitcherCount = 0;
let cupCount = 0;
showbreadTable.traverse((obj) => {
  if (obj.name === 'showbreadLoaf') loafCount++;
  if (obj.name === 'frankincenseBowl') bowlCount++;
  if (obj.name === 'goldRing') ringCount++;
  if (obj.name === 'carryingPole') poleCount++;
  if (obj.name === 'goldenPitcher') pitcherCount++;
  if (obj.name === 'goldenCup') cupCount++;
});
assert.equal(loafCount, 12, '진설병 떡 총 12덩이 (2줄 × 6덩이)');
assert.equal(bowlCount, 2, '각 떡 더미 위 순금 유향 종지 2개');
assert.equal(ringCount, 4, '네 다리 상단 금고리 4개');
assert.equal(poleCount, 2, '운반용 순금 채 2개');
assert.equal(pitcherCount, 1, '중앙 순금 전제 병(주전자) 1개');
assert.equal(cupCount, 1, '중앙 앞쪽 순금 잔 1개');

// 10. 분향단(출 30:1-10) 뿔 지오메트리, 구성 개수 및 향 연기 애니메이션 검증
const incHornGeo = buildIncenseHornGeometry();
incHornGeo.computeBoundingBox();
assert.ok(incHornGeo.attributes.position.count > 0 && (incHornGeo.index?.count ?? 0) > 0, '분향단 뿔 지오메트리 생성');
assert.ok(incHornGeo.boundingBox!.max.y > 0.13 && incHornGeo.boundingBox!.max.y < 0.15, '분향단 뿔 높이 ~0.14m');

const { incenseGroup, smokePuffs } = buildIncenseAltar();
let incHornCount = 0;
let incRingCount = 0;
let incPoleCount = 0;
let censerCount = 0;
incenseGroup.traverse((obj) => {
  if (obj.name === 'incenseHorn') incHornCount++;
  if (obj.name === 'incenseGoldRing') incRingCount++;
  if (obj.name === 'incenseCarryingPole') incPoleCount++;
  if (obj.name === 'goldenCenser') censerCount++;
});
assert.equal(incHornCount, 4, '분향단 네 모서리 뿔 4개 (출 30:2)');
assert.equal(incRingCount, 4, '분향단 금고리 4개 (출 30:4)');
assert.equal(incPoleCount, 2, '분향단 운반 채 2개 (출 30:5)');
assert.equal(censerCount, 1, '분향단 중앙 양손잡이 순금 향로 1개');
assert.ok(smokePuffs.length >= 10, '분향단 향 연기 스프라이트 생성');
const y0 = smokePuffs[0].sprite.position.y;
updateIncenseSmoke(smokePuffs, 1.0);
assert.notEqual(smokePuffs[0].sprite.position.y, y0, '향 연기 시간 경과에 따른 상승 동작');

// 11. 언약궤와 속죄소(출 25:10-22) 연속 조각 그룹 천사·부조 날개 지오메트리 및 구성 개수 검증
const cherubBodyGeo = buildSculptedCherubBodyGeometry();
const leftWingGeo = buildSculptedWingGeometry(-1);
const rightWingGeo = buildSculptedWingGeometry(1);
assert.ok(
  cherubBodyGeo.attributes.position.count > 1000 && cherubBodyGeo.attributes.color.count === cherubBodyGeo.attributes.position.count,
  '그룹 천사 연속 옷주름 조각 본체 및 AO 정점 색상 생성',
);
assert.ok(
  leftWingGeo.attributes.position.count > 3000 && rightWingGeo.attributes.position.count > 3000,
  '3단 깃털 부조 입체 날개 좌/우 생성',
);
leftWingGeo.computeBoundingBox();
rightWingGeo.computeBoundingBox();
assert.ok(leftWingGeo.boundingBox!.max.y > 0.48 && rightWingGeo.boundingBox!.max.y > 0.48, '날개 아치 높이 ~0.51m 이상');
assert.ok(leftWingGeo.boundingBox!.max.z > 0.23 && rightWingGeo.boundingBox!.max.z > 0.23, '날개 끝이 속죄소 중앙 상단까지 뻗음');

const arkObj = buildArk();
let cherubCount = 0;
let wingCount = 0;
let arkRingCount = 0;
let arkPoleCount = 0;
let mercySeatCount = 0;
arkObj.traverse((obj) => {
  if (obj.name === 'arkCherub') cherubCount++;
  if (obj.name === 'cherubWing') wingCount++;
  if (obj.name === 'arkGoldRing') arkRingCount++;
  if (obj.name === 'arkCarryingPole') arkPoleCount++;
  if (obj.name === 'mercySeat') mercySeatCount++;
});
assert.equal(mercySeatCount, 1, '언약궤 상단 속죄소 1개 (출 25:17)');
assert.equal(cherubCount, 2, '마주 보는 두 그룹 천사 2체 (출 25:18)');
assert.equal(wingCount, 4, '두 그룹의 높이 편 날개 총 4장 (출 25:20)');
assert.equal(arkRingCount, 4, '언약궤 금고리 4개 (출 25:12)');
assert.equal(arkPoleCount, 2, '언약궤 운반용 순금 채 2개 (출 25:13)');

// 12. 제사장 및 대제사장 예복(출 28장) 주름 지오메트리 및 구성 요소 검증
const pleatedGeo = buildPleatedRobeGeometry(0.9, 0.2, 0.15, 0.28, 0.22);
assert.ok(
  pleatedGeo.attributes.position.count > 500 && pleatedGeo.attributes.color.count === pleatedGeo.attributes.position.count,
  '제사장 의복 세로 주름 지오메트리 및 AO 생성',
);

const priestNpc = buildNpc('test-priest', 'priest');
let hasLinenTunic = false;
let hasRedSash = false;
priestNpc.traverse((obj) => {
  if (obj.name === 'priestLinenTunic') hasLinenTunic = true;
  if (obj.name === 'priestRedSash') hasRedSash = true;
});
assert.ok(hasLinenTunic && hasRedSash, '일반 제사장 흰 세마포 속옷 및 붉은 허리띠 장착');

const highPriestNpc = buildNpc('test-high-priest', 'high-priest');
let gemCount = 0;
let bellCount = 0;
let pomCount = 0;
let onyxCount = 0;
let hasMitre = false;
let hasGoldPlate = false;
let hasEphod = false;
highPriestNpc.traverse((obj) => {
  if (obj.name === 'breastplateGem') gemCount++;
  if (obj.name === 'goldBell') bellCount++;
  if (obj.name === 'pomegranate') pomCount++;
  if (obj.name === 'shoulderOnyx') onyxCount++;
  if (obj.name === 'highPriestMitre') hasMitre = true;
  if (obj.name === 'holyGoldPlate') hasGoldPlate = true;
  if (obj.name === 'ephodFront') hasEphod = true;
});
assert.equal(gemCount, 12, '대제사장 흉패 12보석 배치');
assert.equal(bellCount, 14, '대제사장 청색 겉옷 밑단 금방울 14개');
assert.equal(pomCount, 14, '대제사장 청색 겉옷 밑단 석류 14개');
assert.equal(onyxCount, 2, '대제사장 양 어깨 견대 호마노 보석 2개');
assert.ok(hasMitre && hasGoldPlate && hasEphod, '대제사장 관·순금패·브로케이드 에봇 장착');

// 13. 성막 외부 4겹 덮개, 동쪽 입구 금기둥 및 장막 줄·말뚝 검증
const testCanopy = buildDrapedCanopyGeometry(-5, -8, [
  { z: -2.4, y: 1.0 },
  { z: -2.3, y: 4.5 },
  { z: 0, y: 4.65 },
  { z: 2.3, y: 4.5 },
  { z: 2.4, y: 1.0 },
]);
assert.ok(testCanopy.attributes.position.count > 0 && (testCanopy.index?.count ?? 0) > 0, '성막 지붕 덮개 곡면 생성');

const tabernacleRefs = buildTabernacle();
const tabernacleObj = tabernacleRefs.group;
assert.equal(tabernacleRefs.isHolyDoorPassable(), false, '성소 문 기본 상태 닫힘');
assert.equal(tabernacleRefs.isInnerVeilPassable(), false, '지성소 휘장 기본 상태 닫힘');
tabernacleRefs.toggleHolyDoor();
tabernacleRefs.toggleInnerVeil();
tabernacleRefs.updateDoors(0.6);
assert.equal(tabernacleRefs.isHolyDoorPassable(), true, 'E 키로 성소 문 개방 후 통과 가능');
assert.equal(tabernacleRefs.isInnerVeilPassable(), true, 'E 키로 지성소 휘장 개방 후 통과 가능');
assert.equal(isNearHolyDoorZone(TABERNACLE.eastX + 2.0, 0), true, '성소 문 앞 E 상호작용 구역 인식');
assert.equal(isNearInnerVeilZone(TABERNACLE.veilX + 1.5, 0), true, '지성소 휘장 앞 E 상호작용 구역 인식');
const coveringNames = new Set<string>();
let entrancePillarCount = 0;
let stakeCount = 0;
let ropeCount = 0;
tabernacleObj.traverse((obj) => {
  if (obj.name.startsWith('covering-')) coveringNames.add(obj.name);
  if (obj.name === 'entrancePillar') entrancePillarCount++;
  if (obj.name === 'tentStake') stakeCount++;
  if (obj.name === 'tentGuyRope') ropeCount++;
});
assert.equal(coveringNames.size, 4, '성막 4겹 외부 덮개(내부앙장·염소털·붉은 숫양·해달 가죽) 배치');
assert.equal(entrancePillarCount, 4, '동쪽 성막 입구 금기둥 4개 (중앙 통로 개방)');
assert.ok(stakeCount >= 14 && stakeCount === ropeCount, '장막 줄 및 청동 말뚝 쌍 배치');

console.log('self-check passed: dimensions, layout, altar horn, laver UV, lampstand, showbread, incense altar, ark, vestments, tabernacle exterior, gate, collisions, and movement OK');
