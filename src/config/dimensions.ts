// 1 규빗 = 0.45m (45cm 표준 일반 규빗). 모든 3D 좌표는 1 unit = 1 meter 기준.
// 좌표계: +X 동쪽(입구), -X 서쪽(지성소), -Z 북쪽(진설병 상/도살 위치), +Z 남쪽(등잔대), +Y 높이
export const CUBIT = 0.45;
export const cubits = (n: number): number => Number((n * CUBIT).toFixed(4));

export const EYE_HEIGHT = 1.65;

export const COURTYARD = {
  lengthCubits: 100,
  widthCubits: 50,
  heightCubits: 5,
  gateWidthCubits: 20,
  length: cubits(100), // 45.0m (X: -22.5 ~ +22.5)
  width: cubits(50),   // 22.5m (Z: -11.25 ~ +11.25)
  height: cubits(5),   // 2.25m
  gateWidth: cubits(20), // 9.0m (Z: -4.5 ~ +4.5)
  pillarSpacing: cubits(5), // 2.25m
} as const;

export const TABERNACLE = {
  totalLengthCubits: 30,
  holyLengthCubits: 20,
  mostHolyLengthCubits: 10,
  widthCubits: 10,
  heightCubits: 10,
  totalLength: cubits(30),     // 13.5m
  holyLength: cubits(20),      // 9.0m
  mostHolyLength: cubits(10),  // 4.5m
  width: cubits(10),           // 4.5m (Z: -2.25 ~ +2.25)
  height: cubits(10),          // 4.5m
  // 서쪽 울타리(-22.5m)에서 10규빗(4.5m) 안쪽에 성막 서쪽 벽 배치
  westX: -COURTYARD.length / 2 + cubits(10), // -18.0m
  veilX: -COURTYARD.length / 2 + cubits(20), // -13.5m (성소/지성소 경계)
  eastX: -COURTYARD.length / 2 + cubits(40), // -4.5m (성막 동쪽 입구)
  holyCenterX: -COURTYARD.length / 2 + cubits(30),     // -9.0m
  mostHolyCenterX: -COURTYARD.length / 2 + cubits(15), // -15.75m
} as const;

export const FURNISHINGS = {
  bronzeAltar: {
    sizeX: cubits(5),  // 2.25m
    sizeZ: cubits(5),  // 2.25m
    height: cubits(3), // 1.35m
    hornHeight: 0.24,
    pos: { x: cubits(25), y: 0, z: 0 }, // +11.25m (동쪽 50×50 구역 중앙)
  },
  laver: {
    // 성경 치수 미기재 → 추정치 (사각 X자 받침 + 원형 대야)
    radius: 0.75,
    height: 0.845,
    pos: { x: cubits(5), y: 0, z: 0 }, // +2.25m (번제단과 회막 문 사이)
  },
  tableOfShowbread: {
    sizeX: cubits(2),    // 0.90m (동-서 길이)
    sizeZ: cubits(1),    // 0.45m (남-북 너비)
    height: cubits(1.5), // 0.675m
    pos: { x: TABERNACLE.holyCenterX, y: 0, z: -cubits(3) }, // 성소 북쪽(-1.35m)
  },
  lampstand: {
    // 성경 치수 미기재(순금 1달란트) → 추정치
    spanX: 1.05,
    height: 1.5,
    pos: { x: TABERNACLE.holyCenterX, y: 0, z: cubits(3) }, // 성소 남쪽(+1.35m)
  },
  incenseAltar: {
    sizeX: cubits(1),  // 0.45m
    sizeZ: cubits(1),  // 0.45m
    height: cubits(2), // 0.90m
    hornHeight: 0.14,
    pos: { x: TABERNACLE.veilX + cubits(3), y: 0, z: 0 }, // -12.15m (휘장 앞 중앙)
  },
  ark: {
    // 2.5 × 1.5 × 1.5 규빗 (긴 변을 남-북 배치, 채는 동-서 방향)
    sizeX: cubits(1.5),  // 0.675m
    sizeZ: cubits(2.5),  // 1.125m
    height: cubits(1.5), // 0.675m
    pos: { x: TABERNACLE.mostHolyCenterX, y: 0, z: 0 }, // -15.75m (지성소 중앙)
  },
} as const;

export const NPCS = [
  // 일반 제사장: 성막 뜰 안 (번제단과 물두멍 사이 남쪽)
  { id: 'priest', role: 'priest' as const, pos: { x: 7.5, y: 0, z: 2.2 }, rotY: 1.95, radius: 0.36 },
  // 대제사장: 성막(성소) 입구 앞 북쪽
  { id: 'high-priest', role: 'high-priest' as const, pos: { x: -1.6, y: 0, z: -1.7 }, rotY: 1.25, radius: 0.36 },
] as const;
