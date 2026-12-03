import assert from 'node:assert/strict';
import { CUBIT, COURTYARD, TABERNACLE, FURNISHINGS } from '../src/config/dimensions.ts';
import { computeMoveDelta, yawForLookAt } from '../src/controls/cameraController.ts';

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

console.log('self-check passed: dimensions, layout, and first-person movement OK');
