import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';

export interface SmokePuff {
  sprite: THREE.Sprite;
  phase: number;
  speed: number;
  baseScale: number;
  swayAmp: number;
  swayFreq: number;
}

export interface IncenseAltarRefs {
  incenseGroup: THREE.Group;
  smokePuffs: SmokePuff[];
}

export const INCENSE_ALTAR_SPEC = {
  sizeX: FURNISHINGS.incenseAltar.sizeX,       // 0.45m (1 규빗)
  sizeZ: FURNISHINGS.incenseAltar.sizeZ,       // 0.45m (1 규빗)
  height: FURNISHINGS.incenseAltar.height,     // 0.90m (2 규빗)
  hornHeight: FURNISHINGS.incenseAltar.hornHeight, // 0.14m
  topSurfaceY: 0.875,                          // 상단 금테 안쪽 순금 상판 높이
  crownBottomY: 0.812,                         // 상단 타원 아치 금테 시작 높이
  ringY: 0.752,                                // 금테 바로 아래 금고리 높이
  poleLength: 1.38,                            // 양끝으로 넉넉히 뻗은 순금 채 길이
  smokeOriginY: 0.975,                         // 향로에서 연기가 피어오르는 시작 높이
  smokeMaxRise: 0.68,                          // 연기가 올라가는 최대 높이
} as const;

interface IncenseMaterials {
  goldBright: THREE.MeshStandardMaterial;
  goldWarm: THREE.MeshStandardMaterial;
  goldDeep: THREE.MeshStandardMaterial;
  charcoalMat: THREE.MeshStandardMaterial;
  emberMat: THREE.MeshStandardMaterial;
  smokeTex: THREE.CanvasTexture | null;
}

function createGoldTextures(): { colorTex: THREE.CanvasTexture; roughTex: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f2c44d';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 12 + Math.random() * 48;
    const h = 1 + Math.random() * 2;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255, 246, 200, 0.08)' : 'rgba(155, 92, 16, 0.08)';
    ctx.fillRect(x, y, w, h);
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#3a3a3a';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const v = 38 + Math.floor(Math.random() * 45);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * size, Math.random() * size, 12 + Math.random() * 34, 2);
  }

  const roughTex = new THREE.CanvasTexture(rCanvas);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
  return { colorTex, roughTex };
}

function createSmokeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  // 겹쳐진 부드러운 연기 덩어리(경계선 없이 은은한 실크 질감)
  const blobs: Array<[number, number, number, number]> = [
    [64, 64, 52, 0.42],
    [52, 54, 36, 0.3],
    [76, 68, 34, 0.28],
    [60, 76, 30, 0.25],
  ];
  for (const [cx, cy, r, alpha] of blobs) {
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grad.addColorStop(0, `rgba(244, 240, 234, ${alpha})`);
    grad.addColorStop(0.55, `rgba(224, 218, 210, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(220, 214, 206, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIncenseMaterials(): IncenseMaterials {
  const goldTex = createGoldTextures();
  const goldMapProps = goldTex ? { map: goldTex.colorTex, roughnessMap: goldTex.roughTex } : {};

  return {
    goldBright: new THREE.MeshStandardMaterial({
      color: 0xffd55e,
      ...goldMapProps,
      metalness: 0.91,
      roughness: 0.21,
    }),
    goldWarm: new THREE.MeshStandardMaterial({
      color: 0xeeb83f,
      ...goldMapProps,
      metalness: 0.89,
      roughness: 0.26,
    }),
    goldDeep: new THREE.MeshStandardMaterial({
      color: 0xcf9324,
      ...goldMapProps,
      metalness: 0.86,
      roughness: 0.34,
    }),
    charcoalMat: new THREE.MeshStandardMaterial({
      color: 0x3b2c25,
      roughness: 0.94,
      metalness: 0.05,
    }),
    emberMat: new THREE.MeshStandardMaterial({
      color: 0x5c2612,
      emissive: 0xe65a17,
      emissiveIntensity: 0.85,
      roughness: 0.82,
    }),
    smokeTex: createSmokeTexture(),
  };
}

/**
 * 분향단 네 모서리의 바깥쪽 대각선으로 부드럽게 휘어 오른 사각 뿔(출 30:2) 지오메트리.
 * 로컬 +X/+Z 대각선 방향(dirX = +1, dirZ = +1 기준)으로 휘어지며 회전으로 4모서리 배치.
 */
export function buildIncenseHornGeometry(height = INCENSE_ALTAR_SPEC.hornHeight): THREE.BufferGeometry {
  const segs = 12;
  const baseHalf = 0.026;
  const tipHalf = 0.0022;
  const curveOut = 0.042; // 뿔 끝이 바깥쪽 대각선으로 휘어 나가는 거리

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 4개 모서리 단면 정점(사각 뿔) — 시계/반시계 외측 법선 일관 유지
  const cornerDirs: Array<[number, number]> = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];

  for (let iy = 0; iy <= segs; iy++) {
    const t = iy / segs;
    const y = t * height;
    // 아래는 곧게 솟다가 상단으로 갈수록 우아하게 바깥(+X, +Z)으로 휘어짐
    const bend = Math.pow(t, 1.85) * curveOut;
    const cx = bend * Math.SQRT1_2;
    const cz = bend * Math.SQRT1_2;
    const half = THREE.MathUtils.lerp(baseHalf, tipHalf, Math.pow(t, 0.88));

    for (let ic = 0; ic <= 4; ic++) {
      const [dx, dz] = cornerDirs[ic % 4];
      positions.push(cx + dx * half, y, cz + dz * half);
      uvs.push(ic / 4, t);
    }
  }

  const stride = 5;
  for (let iy = 0; iy < segs; iy++) {
    for (let ic = 0; ic < 4; ic++) {
      const a = iy * stride + ic;
      const b = a + 1;
      const c = (iy + 1) * stride + ic;
      const d = c + 1;
      // 외측 법선 방향 (a -> d -> b, a -> c -> d)
      indices.push(a, d, b, a, c, d);
    }
  }

  // 꼭대기 캡 마감 (+Y 법선)
  const topStart = segs * stride;
  indices.push(topStart, topStart + 2, topStart + 1, topStart, topStart + 3, topStart + 2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 상단 사면을 두르는 타원 아치 조각 금테(출 30:3) 1면 생성.
 */
function buildCrownSide(
  length: number,
  bandHeight: number,
  mats: IncenseMaterials,
  archGeo: THREE.BufferGeometry,
  pillarGeo: THREE.BufferGeometry,
): THREE.Group {
  const side = new THREE.Group();
  const railH = 0.0095;
  const wallT = 0.018;

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(length, bandHeight - railH * 1.4, wallT * 0.72),
    mats.goldDeep,
  );
  side.add(backing);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.014, railH, wallT + 0.01), mats.goldBright);
  topRail.position.y = bandHeight / 2 - railH / 2;
  const botRail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.016, railH, wallT + 0.012), mats.goldBright);
  botRail.position.y = -bandHeight / 2 + railH / 2;
  side.add(topRail, botRail);

  const pitch = 0.028;
  const count = Math.max(6, Math.floor((length - 0.024) / pitch));
  const startX = -((count - 1) * pitch) / 2;

  for (let i = 0; i < count; i++) {
    const x = startX + i * pitch;
    const arch = new THREE.Mesh(archGeo, mats.goldBright);
    arch.position.set(x, 0, wallT * 0.39);
    side.add(arch);

    if (i < count - 1) {
      const rib = new THREE.Mesh(pillarGeo, mats.goldWarm);
      rib.position.set(x + pitch / 2, 0, wallT * 0.37);
      side.add(rib);
    }
  }

  return side;
}

/**
 * 분향단 중앙의 양손잡이 순금 향로(화로 종지)와 타오르는 숯불·향.
 */
function buildGoldenCenser(mats: IncenseMaterials): THREE.Group {
  const censer = new THREE.Group();
  censer.name = 'goldenCenser';

  // 받침 굽 + 가는 목 + 둥글고 깊은 순금 향로 그릇 (높이 ~0.105m)
  const profile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.044, 0.01),
    new THREE.Vector2(0.026, 0.02),
    new THREE.Vector2(0.019, 0.032),
    new THREE.Vector2(0.024, 0.038),
    new THREE.Vector2(0.048, 0.054),
    new THREE.Vector2(0.07, 0.078),
    new THREE.Vector2(0.078, 0.098),
    new THREE.Vector2(0.074, 0.104),
    new THREE.Vector2(0.066, 0.1),
    new THREE.Vector2(0.056, 0.076),
    new THREE.Vector2(0.032, 0.056),
    new THREE.Vector2(0.001, 0.05),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), mats.goldBright);
  bowl.castShadow = true;
  censer.add(bowl);

  // 목 장식 링
  const stemRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 8, 22), mats.goldWarm);
  stemRing.rotation.x = Math.PI / 2;
  stemRing.position.y = 0.035;
  censer.add(stemRing);

  // 좌우 양손잡이 둥근 금고리 (레퍼런스 이미지의 두 귀 모양 손잡이)
  const handleGeo = new THREE.TorusGeometry(0.023, 0.0046, 10, 24);
  for (const dir of [-1, 1]) {
    const handle = new THREE.Mesh(handleGeo, mats.goldBright);
    handle.position.set(0, 0.09, dir * 0.088);
    handle.rotation.y = Math.PI / 2;
    handle.rotation.x = dir * 0.08;
    handle.castShadow = true;
    censer.add(handle);
  }

  // 내부 은은히 달궈진 숯불 바닥
  const emberBed = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.emberMat,
  );
  emberBed.scale.set(1, 0.36, 1);
  emberBed.position.y = 0.078;
  censer.add(emberBed);

  // 위에 얹힌 울퉁불퉁한 숯과 향 덩어리
  const coalGeo = new THREE.DodecahedronGeometry(0.014, 0);
  const coalOffsets: Array<[number, number, number, number]> = [
    [0.0, 0.096, 0.0, 1.15],
    [0.024, 0.092, 0.015, 0.95],
    [-0.022, 0.093, 0.018, 0.9],
    [0.016, 0.091, -0.024, 1.0],
    [-0.025, 0.091, -0.016, 0.88],
    [0.038, 0.087, -0.005, 0.78],
    [-0.036, 0.088, 0.004, 0.8],
    [0.004, 0.09, 0.034, 0.75],
    [-0.006, 0.09, -0.034, 0.82],
  ];
  for (let i = 0; i < coalOffsets.length; i++) {
    const [cx, cy, cz, sc] = coalOffsets[i];
    const coal = new THREE.Mesh(coalGeo, i % 3 === 0 ? mats.emberMat : mats.charcoalMat);
    coal.position.set(cx, cy, cz);
    coal.scale.set(sc * 1.1, sc * 0.7, sc);
    coal.rotation.set(i * 0.9, i * 1.3, i * 0.6);
    censer.add(coal);
  }

  return censer;
}

/**
 * 피어오르는 향 연기(SmokePuff[])의 프레임 갱신 유틸.
 */
export function updateIncenseSmoke(puffs: readonly SmokePuff[], elapsed: number): void {
  const { smokeOriginY, smokeMaxRise } = INCENSE_ALTAR_SPEC;
  for (const puff of puffs) {
    const progress = (elapsed * puff.speed + puff.phase) % 1;
    const y = smokeOriginY + progress * smokeMaxRise;
    // 위로 올라갈수록 부드럽게 S자 곡선으로 퍼짐
    const sway = Math.sin(progress * Math.PI * 2.4 + elapsed * puff.swayFreq + puff.phase * 6.28);
    const swayZ = Math.cos(progress * Math.PI * 1.9 + elapsed * (puff.swayFreq * 0.8) + puff.phase * 4.5);
    const drift = puff.swayAmp * Math.pow(progress, 1.15);

    puff.sprite.position.set(sway * drift, y, swayZ * drift);

    const size = puff.baseScale * (0.45 + progress * 1.65);
    puff.sprite.scale.set(size, size * 1.15, 1);

    // 시작·끝 투명도 부드럽게 페이드 인/아웃
    const fadeIn = Math.min(1, progress / 0.16);
    const fadeOut = Math.pow(1 - progress, 1.35);
    (puff.sprite.material as THREE.SpriteMaterial).opacity = 0.24 * fadeIn * fadeOut;
  }
}

/**
 * 출애굽기 30:1-10 분향단(Altar of Incense) 빌더.
 * - 1×1×2 규빗 (0.45×0.45×0.90m), 성소 내부 지성소 휘장 앞 중앙 배치
 * - 4면 액자형 오목 패널 순금 몸체 + 하단 받침 몰딩
 * - 상단 4면 타원 아치 조각 금테(출 30:3) + 네 모서리 휘어진 뿔 4개(출 30:2)
 * - 상단 금테 아래 금고리 4개와 양옆으로 뻗은 순금 채 2개(출 30:4-5)
 * - 중앙 양손잡이 순금 향로 + 숯불 + 피어오르는 향 연기
 */
export function buildIncenseAltar(): IncenseAltarRefs {
  const cfg = FURNISHINGS.incenseAltar;
  const { sizeX, sizeZ, height, topSurfaceY, crownBottomY, ringY, poleLength } = INCENSE_ALTAR_SPEC;
  const mats = createIncenseMaterials();

  const incenseGroup = new THREE.Group();
  incenseGroup.name = 'incenseAltar';
  incenseGroup.position.set(cfg.pos.x, 0, cfg.pos.z);

  // 1. 하단 받침 몰딩 (y: 0 ~ 0.026)
  const plinthH = 0.026;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 0.02, plinthH, sizeZ + 0.02), mats.goldWarm);
  plinth.position.y = plinthH / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  incenseGroup.add(plinth);

  // 2. 4면 액자형 오목 패널 순금 기둥 (y: 0.026 ~ 0.786)
  const bodyBottomY = plinthH;
  const bodyTopY = 0.786;
  const bodyH = bodyTopY - bodyBottomY;
  const bodyCenterY = bodyBottomY + bodyH / 2;

  // 안쪽 오목 반사 패널 코어
  const innerCore = new THREE.Mesh(new THREE.BoxGeometry(sizeX - 0.024, bodyH, sizeZ - 0.024), mats.goldBright);
  innerCore.position.y = bodyCenterY;
  innerCore.castShadow = true;
  innerCore.receiveShadow = true;
  incenseGroup.add(innerCore);

  // 4개 모서리 돌출 수직 기둥(액자 세로 프레임)
  const stileW = 0.048;
  const stileGeo = new THREE.BoxGeometry(stileW, bodyH, stileW);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stile = new THREE.Mesh(stileGeo, mats.goldWarm);
      stile.position.set(sx * (sizeX / 2 - stileW / 2), bodyCenterY, sz * (sizeZ / 2 - stileW / 2));
      stile.castShadow = true;
      incenseGroup.add(stile);
    }
  }

  // 사면 상·하 가로 프레임 레일(액자 가로 테두리)
  const railH = 0.042;
  const railSpanX = sizeX - stileW * 2 + 0.004;
  const railSpanZ = sizeZ - stileW * 2 + 0.004;
  const railDepth = 0.02;
  const xRailGeo = new THREE.BoxGeometry(railSpanX, railH, railDepth);
  const zRailGeo = new THREE.BoxGeometry(railDepth, railH, railSpanZ);
  for (const yPos of [bodyBottomY + railH / 2, bodyTopY - railH / 2]) {
    for (const sz of [-1, 1]) {
      const r = new THREE.Mesh(xRailGeo, mats.goldWarm);
      r.position.set(0, yPos, sz * (sizeZ / 2 - railDepth / 2));
      incenseGroup.add(r);
    }
    for (const sx of [-1, 1]) {
      const r = new THREE.Mesh(zRailGeo, mats.goldWarm);
      r.position.set(sx * (sizeX / 2 - railDepth / 2), yPos, 0);
      incenseGroup.add(r);
    }
  }

  // 3. 상단 금테 아래 단차 몰딩 + 순금 상판(y: 0.786 ~ 0.875)
  const stepMolding = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 0.018, 0.026, sizeZ + 0.018), mats.goldBright);
  stepMolding.position.y = bodyTopY + 0.013;
  stepMolding.castShadow = true;
  incenseGroup.add(stepMolding);

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(sizeX - 0.012, 0.064, sizeZ - 0.012), mats.goldBright);
  topDeck.position.y = topSurfaceY - 0.032;
  topDeck.receiveShadow = true;
  incenseGroup.add(topDeck);

  // 4. 사면 타원 아치 조각 금테(출 30:3, y: 0.812 ~ 0.900)
  const crownW = sizeX + 0.028; // 상단 턱이 몸체보다 살짝 넓게 돌출
  const crownH = height - crownBottomY; // 0.088m
  const crownCenterY = crownBottomY + crownH / 2;

  const archGeo = new THREE.TorusGeometry(0.011, 0.0032, 8, 14);
  archGeo.scale(0.82, 1.95, 0.72);
  const pillarGeo = new THREE.BoxGeometry(0.0042, crownH - 0.02, 0.005);

  const crownOffsets: Array<[number, number, number]> = [
    [0, crownW / 2 - 0.009, 0],
    [0, -(crownW / 2 - 0.009), Math.PI],
    [crownW / 2 - 0.009, 0, Math.PI / 2],
    [-(crownW / 2 - 0.009), 0, -Math.PI / 2],
  ];
  for (const [ox, oz, rotY] of crownOffsets) {
    const side = buildCrownSide(crownW, crownH, mats, archGeo, pillarGeo);
    side.position.set(ox, crownCenterY, oz);
    side.rotation.y = rotY;
    incenseGroup.add(side);
  }

  const cornerCapGeo = new THREE.BoxGeometry(0.024, crownH + 0.004, 0.024);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cap = new THREE.Mesh(cornerCapGeo, mats.goldBright);
      cap.position.set(sx * (crownW / 2 - 0.006), crownCenterY, sz * (crownW / 2 - 0.006));
      incenseGroup.add(cap);
    }
  }

  // 5. 네 모서리 바깥으로 휘어 솟은 순금 뿔 4개 (출 30:2)
  const hornGeo = buildIncenseHornGeometry();
  const hornOffset = sizeX / 2 - 0.024;
  // 기본 뿔은 (+X, +Z) 방향으로 휨 → 각 모서리에 맞게 Y축 회전
  const hornConfigs: Array<[number, number, number]> = [
    [1, 1, 0],
    [1, -1, Math.PI / 2],
    [-1, -1, Math.PI],
    [-1, 1, -Math.PI / 2],
  ];
  for (const [sx, sz, rotY] of hornConfigs) {
    const horn = new THREE.Mesh(hornGeo, mats.goldBright);
    horn.name = 'incenseHorn';
    horn.position.set(sx * hornOffset, topSurfaceY - 0.004, sz * hornOffset);
    horn.rotation.y = rotY;
    horn.castShadow = true;
    incenseGroup.add(horn);
  }

  // 6. 금테 아래 양쪽(동·서 면) 금고리 4개 + 남-북(Z축) 방향 순금 운반 채 2개 (출 30:4-5)
  // 성소 동쪽 입구에서 휘장 쪽(-X)으로 바라볼 때 정면에 2개 고리와 채가 한눈에 보이도록 배치
  const ringGeo = new THREE.TorusGeometry(0.023, 0.005, 12, 24);
  const lugGeo = new THREE.BoxGeometry(0.014, 0.016, 0.014);
  const poleOffsetX = sizeX / 2 + 0.026;
  const ringSpreadZ = sizeZ / 2 - 0.068;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lug = new THREE.Mesh(lugGeo, mats.goldDeep);
      lug.position.set(sx * (sizeX / 2 + 0.002), ringY, sz * ringSpreadZ);
      incenseGroup.add(lug);

      const ring = new THREE.Mesh(ringGeo, mats.goldBright);
      ring.name = 'incenseGoldRing';
      ring.position.set(sx * poleOffsetX, ringY, sz * ringSpreadZ);
      ring.castShadow = true;
      incenseGroup.add(ring);
    }
  }

  const poleRadius = 0.013;
  const poleGeo = new THREE.CylinderGeometry(poleRadius, poleRadius, poleLength, 16);
  poleGeo.rotateX(Math.PI / 2); // Z축 방향
  const capGeo = new THREE.SphereGeometry(poleRadius, 12, 10);

  for (const sx of [-1, 1]) {
    const poleGroup = new THREE.Group();
    poleGroup.name = 'incenseCarryingPole';
    poleGroup.position.set(sx * poleOffsetX, ringY, 0);

    const rod = new THREE.Mesh(poleGeo, mats.goldBright);
    rod.castShadow = true;
    poleGroup.add(rod);

    for (const endDir of [-1, 1]) {
      const cap = new THREE.Mesh(capGeo, mats.goldWarm);
      cap.position.z = endDir * (poleLength / 2);
      poleGroup.add(cap);
    }
    incenseGroup.add(poleGroup);
  }

  // 7. 중앙 양손잡이 순금 향로와 숯불
  const censer = buildGoldenCenser(mats);
  censer.position.set(0, topSurfaceY, 0);
  incenseGroup.add(censer);

  // 8. 피어오르는 향 연기 기둥 (14개 부드러운 반투명 연기 스프라이트)
  const smokePuffs: SmokePuff[] = [];
  const puffCount = 14;
  for (let i = 0; i < puffCount; i++) {
    const spriteMat = new THREE.SpriteMaterial({
      ...(mats.smokeTex ? { map: mats.smokeTex } : {}),
      color: 0xf4f0e8,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.name = 'incenseSmokePuff';
    incenseGroup.add(sprite);

    smokePuffs.push({
      sprite,
      phase: i / puffCount,
      speed: 0.16 + (i % 3) * 0.015,
      baseScale: 0.11 + (i % 4) * 0.02,
      swayAmp: 0.055 + (i % 3) * 0.018,
      swayFreq: 0.85 + (i % 4) * 0.18,
    });
  }
  updateIncenseSmoke(smokePuffs, 0);

  // 분향단 상단 금빛과 숯불·향 연기를 은은히 비추는 근거리 포인트 라이트
  const altarGlow = new THREE.PointLight(0xffcb78, 0.95, 4.0, 1.8);
  altarGlow.position.set(0.32, height + 0.52, 0);
  incenseGroup.add(altarGlow);

  return { incenseGroup, smokePuffs };
}
