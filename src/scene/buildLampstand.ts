import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';

export interface LampstandRefs {
  lampGroup: THREE.Group;
  flameGroups: THREE.Group[];
}

export interface BranchSpec {
  readonly index: number;
  readonly spanX: number;
  readonly startY: number;
  readonly cupTs: readonly [number, number];
  readonly cupScale: number;
  readonly tubeRadius: number;
}

export const LAMPSTAND_SPEC = {
  totalHeight: FURNISHINGS.lampstand.height, // 1.50m
  lampSpacing: 0.175,                        // 7등잔 균등 간격 (-0.525 ~ +0.525 = 1.05m)
  baseTopY: 0.258,
  verticalJoinY: 1.135,                      // 6개 가지가 수직으로 합류하는 높이
  topCupBaseY: 1.135,                        // 7개 상단 살구꽃 잔 공통 시작 높이
  topCalyxBaseY: 1.345,                      // 상단 꽃받침(33절) 시작 높이
  lampBowlRimY: 1.495,                       // 7개 등잔(37절) 윗테두리 높이
  centralCupBaseYs: [0.425, 0.628, 0.832, 1.135] as const, // 줄기 살구꽃 잔 4개 (34절)
  branchKnopYs: [0.598, 0.802, 1.005] as const,            // 가지 분기 꽃받침 3개 (35절)
  branches: [
    // 안쪽(상단) 가지 쌍
    { index: 1, spanX: 0.175, startY: 1.005, cupTs: [0.34, 0.72], cupScale: 0.78, tubeRadius: 0.0155 },
    // 중간 가지 쌍
    { index: 2, spanX: 0.35, startY: 0.802, cupTs: [0.3, 0.67], cupScale: 0.92, tubeRadius: 0.0165 },
    // 바깥쪽(하단) 가지 쌍
    { index: 3, spanX: 0.525, startY: 0.598, cupTs: [0.28, 0.64], cupScale: 1.0, tubeRadius: 0.0175 },
  ] as readonly BranchSpec[],
} as const;

interface GoldMaterials {
  goldBright: THREE.MeshStandardMaterial;
  goldWarm: THREE.MeshStandardMaterial;
  goldDeep: THREE.MeshStandardMaterial;
  oilMat: THREE.MeshStandardMaterial;
  wickMat: THREE.MeshStandardMaterial;
  flameOuterMat: THREE.MeshBasicMaterial;
  flameInnerMat: THREE.MeshBasicMaterial;
}

function createBurnishedGoldTextures(): {
  colorTex: THREE.CanvasTexture;
  roughTex: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  if (!ctx) return null;

  // 따뜻하고 깊은 순금 톤 + 미세한 단조(두드린) 광택 변화
  ctx.fillStyle = '#efc052';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 10 + Math.random() * 44;
    const h = 1 + Math.random() * 2.5;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255, 244, 198, 0.09)' : 'rgba(148, 86, 18, 0.08)';
    ctx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 6 + Math.random() * 22;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255, 238, 175, 0.07)');
    grad.addColorStop(1, 'rgba(255, 238, 175, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#3c3c3c';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 700; i++) {
    const v = 42 + Math.floor(Math.random() * 44);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * size, Math.random() * size, 12 + Math.random() * 34, 2);
  }

  const roughTex = new THREE.CanvasTexture(rCanvas);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;

  return { colorTex, roughTex };
}

function createGoldMaterials(): GoldMaterials {
  const textures = createBurnishedGoldTextures();
  const mapProps = textures ? { map: textures.colorTex, roughnessMap: textures.roughTex } : {};

  return {
    goldBright: new THREE.MeshStandardMaterial({
      color: 0xffd56b,
      ...mapProps,
      metalness: 0.92,
      roughness: 0.22,
    }),
    goldWarm: new THREE.MeshStandardMaterial({
      color: 0xf1b944,
      ...mapProps,
      metalness: 0.9,
      roughness: 0.25,
    }),
    goldDeep: new THREE.MeshStandardMaterial({
      color: 0xdca030,
      ...mapProps,
      metalness: 0.88,
      roughness: 0.3,
    }),
    oilMat: new THREE.MeshStandardMaterial({
      color: 0xd98a18,
      emissive: 0x7c3e05,
      emissiveIntensity: 0.45,
      metalness: 0.15,
      roughness: 0.12,
    }),
    wickMat: new THREE.MeshStandardMaterial({
      color: 0x2c1b10,
      roughness: 0.95,
    }),
    flameOuterMat: new THREE.MeshBasicMaterial({
      color: 0xffae34,
      transparent: true,
      opacity: 0.86,
    }),
    flameInnerMat: new THREE.MeshBasicMaterial({
      color: 0xfff5be,
    }),
  };
}

interface FlutedRing {
  readonly r: number;
  readonly y: number;
  readonly fluteWeight: number;
}

/**
 * 세로 홈(플루트/가드룬)이 조각된 회전체 지오메트리 생성.
 * 레퍼런스 이미지의 2단 부채꼴 주름 돔 밑판(31절)과 상단 꽃받침(33절)에 사용.
 */
export function buildFlutedLatheGeometry(
  rings: readonly FlutedRing[],
  fluteCount: number,
  fluteDepthRatio: number,
  stepsPerFlute = 5,
): THREE.BufferGeometry {
  const radialSegs = fluteCount * stepsPerFlute;
  const ringCount = rings.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < ringCount; iy++) {
    const ring = rings[iy];
    const v = iy / Math.max(1, ringCount - 1);
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      // 볼록한 등(rib)과 또렷한 골(groove)을 형성하는 고전 금속 공예 파형
      const rib = Math.pow(Math.abs(Math.sin((fluteCount * theta) / 2)), 0.56);
      const radius = ring.r * (1 - fluteDepthRatio * ring.fluteWeight * (1 - rib));
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      positions.push(x, ring.y, z);
      uvs.push(u * 4, v * 2);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < ringCount - 1; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 2단 플루티드 돔 밑판(출 25:31) 지오메트리 생성.
 */
export function buildLampstandBaseGeometry(): THREE.BufferGeometry {
  const rings: FlutedRing[] = [
    // 바닥 마감 평면
    { r: 0.001, y: 0.0, fluteWeight: 0 },
    { r: 0.244, y: 0.0, fluteWeight: 0 },
    // 하단 2중 테두리 림
    { r: 0.246, y: 0.011, fluteWeight: 0 },
    { r: 0.236, y: 0.02, fluteWeight: 0 },
    { r: 0.24, y: 0.027, fluteWeight: 0 },
    { r: 0.231, y: 0.034, fluteWeight: 0.15 },
  ];

  // 1단(하단) 넓고 풍성한 홈 파인 돔 (y: 0.034 ~ 0.148)
  const lowerSteps = 12;
  for (let i = 1; i <= lowerSteps; i++) {
    const t = i / lowerSteps;
    const angle = t * (Math.PI * 0.48);
    const r = 0.14 + (0.231 - 0.14) * Math.cos(angle);
    const y = 0.034 + 0.114 * Math.sin(angle);
    const w = Math.sin(t * Math.PI); // 양끝 매끄럽게 수렴, 몸통 최대 홈
    rings.push({ r, y, fluteWeight: Math.pow(w, 0.55) });
  }

  // 중간 단차 링(몰딩)
  rings.push(
    { r: 0.146, y: 0.154, fluteWeight: 0 },
    { r: 0.142, y: 0.163, fluteWeight: 0 },
    { r: 0.132, y: 0.168, fluteWeight: 0.15 },
  );

  // 2단(상단) 작은 홈 파인 돔 (y: 0.168 ~ 0.234)
  const upperSteps = 10;
  for (let i = 1; i <= upperSteps; i++) {
    const t = i / upperSteps;
    const angle = t * (Math.PI * 0.48);
    const r = 0.052 + (0.132 - 0.052) * Math.cos(angle);
    const y = 0.168 + 0.066 * Math.sin(angle);
    const w = Math.sin(t * Math.PI);
    rings.push({ r, y, fluteWeight: Math.pow(w, 0.55) });
  }

  // 중앙 줄기 연결 소켓 칼라
  rings.push(
    { r: 0.056, y: 0.239, fluteWeight: 0 },
    { r: 0.046, y: 0.248, fluteWeight: 0 },
    { r: 0.034, y: 0.255, fluteWeight: 0 },
    { r: 0.025, y: 0.262, fluteWeight: 0 },
  );

  return buildFlutedLatheGeometry(rings, 32, 0.068, 5);
}

/**
 * 입체 살구꽃 꽃잎 1장(양면 두께 포함) 지오메트리.
 * 밑둥에서 볼록하게 부풀어 오르다 끝부분이 뾰족하게 바깥으로 살짝 벌어지는 형상.
 */
export function buildAlmondPetalGeometry(
  length = 0.108,
  maxHalfAngle = 0.44,
  baseRadius = 0.017,
  bellyRadius = 0.037,
  tipFlare = 0.012,
  thickness = 0.0045,
): THREE.BufferGeometry {
  const segV = 12;
  const segU = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleSurface = (uNorm: number, v: number, isOuter: boolean): [number, number, number] => {
    // v: 0(밑둥) -> 1(뾰족한 꽃잎 끝)
    const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const theta = uNorm * maxHalfAngle * widthEnv;

    // 컵처럼 볼록하다가 끝에서 바깥으로 살짝 젖혀짐
    const bulge = Math.sin(v * Math.PI * 0.88);
    const flare = Math.pow(v, 3.0) * tipFlare;
    const centerCrown = (1 - uNorm * uNorm) * 0.0045 * widthEnv;
    const halfThick = thickness * 0.5 * (0.35 + 0.65 * widthEnv);

    const rCenter = baseRadius + (bellyRadius - baseRadius) * bulge + flare + centerCrown;
    const r = isOuter ? rCenter + halfThick : Math.max(0.004, rCenter - halfThick);
    const y = v * length;

    return [Math.sin(theta) * r, y, Math.cos(theta) * r];
  };

  // 외측 표면(0) + 내측 표면(1)
  for (const isOuter of [true, false]) {
    const offset = positions.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const uNorm = (iu / segU) * 2 - 1;
        const [x, y, z] = sampleSurface(uNorm, v, isOuter);
        positions.push(x, y, z);
        uvs.push(iu / segU, v);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = offset + iv * stride + iu;
        const b = a + 1;
        const c = offset + (iv + 1) * stride + iu;
        const d = c + 1;
        if (isOuter) {
          indices.push(a, b, d, a, d, c);
        } else {
          indices.push(a, d, b, a, c, d);
        }
      }
    }
  }

  // 좌우 테두리 봉합(두께감 표현)
  const stride = segU + 1;
  const innerOffset = (segV + 1) * stride;
  for (let iv = 0; iv < segV; iv++) {
    // 왼쪽 변 (iu = 0)
    const o0 = iv * stride;
    const o1 = (iv + 1) * stride;
    const i0 = innerOffset + o0;
    const i1 = innerOffset + o1;
    indices.push(o0, o1, i1, o0, i1, i0);

    // 오른쪽 변 (iu = segU)
    const ro0 = iv * stride + segU;
    const ro1 = (iv + 1) * stride + segU;
    const ri0 = innerOffset + ro0;
    const ri1 = innerOffset + ro1;
    indices.push(ro0, ri1, ro1, ro0, ri0, ri1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 가지(33절) 중심 곡선 생성: 중앙 줄기 꽃받침에서 수평으로 출발해 우아하게 굽어
 * 상단 수직 합류점(verticalJoinY)에 매끄럽게 수직 연결.
 */
export function buildBranchCurve(spec: BranchSpec, dir: -1 | 1): THREE.CubicBezierCurve3 {
  const { spanX, startY } = spec;
  const joinY = LAMPSTAND_SPEC.verticalJoinY;
  const dy = joinY - startY;

  return new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, startY, 0),
    new THREE.Vector3(dir * spanX * 0.66, startY, 0),
    new THREE.Vector3(dir * spanX, startY + dy * 0.24, 0),
    new THREE.Vector3(dir * spanX, joinY + 0.01, 0),
  );
}

/**
 * 상단 등잔 그릇을 감싸며 바깥으로 활짝 펼쳐지는 꽃잎(35절) 지오메트리.
 */
export function buildOpenFlowerPetalGeometry(): THREE.BufferGeometry {
  const segV = 12;
  const segU = 6;
  const length = 0.088;
  const maxHalfAngle = 0.56;
  const thickness = 0.004;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleSurface = (uNorm: number, v: number, isOuter: boolean): [number, number, number] => {
    // 밑둥은 좁고 중간~윗부분이 넓게 둥근 꽃잎 윤곽 (끝부분 살짝 모아짐)
    const widthEnv = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.92);
    const theta = uNorm * maxHalfAngle * widthEnv;
    // 등잔 외벽(r: 0.028 -> 0.074)을 바깥쪽에서 감싸며 끝이 부드럽게 바깥으로 벌어짐
    const baseR = 0.028 + 0.052 * Math.pow(v, 0.72);
    const edgeLift = (1 - uNorm * uNorm) * 0.0045 * widthEnv;
    const halfThick = thickness * 0.5 * (0.4 + 0.6 * widthEnv);
    const r = isOuter ? baseR + edgeLift + halfThick : baseR + edgeLift - halfThick;
    const y = v * length - Math.pow(v, 3.0) * 0.006;
    return [Math.sin(theta) * r, y, Math.cos(theta) * r];
  };

  for (const isOuter of [true, false]) {
    const offset = positions.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const uNorm = (iu / segU) * 2 - 1;
        const [x, y, z] = sampleSurface(uNorm, v, isOuter);
        positions.push(x, y, z);
        uvs.push(iu / segU, v);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = offset + iv * stride + iu;
        const b = a + 1;
        const c = offset + (iv + 1) * stride + iu;
        const d = c + 1;
        if (isOuter) {
          indices.push(a, b, d, a, d, c);
        } else {
          indices.push(a, d, b, a, c, d);
        }
      }
    }
  }

  const stride = segU + 1;
  const innerOffset = (segV + 1) * stride;
  for (let iv = 0; iv < segV; iv++) {
    const o0 = iv * stride;
    const o1 = (iv + 1) * stride;
    const i0 = innerOffset + o0;
    const i1 = innerOffset + o1;
    indices.push(o0, o1, i1, o0, i1, i0);

    const ro0 = iv * stride + segU;
    const ro1 = (iv + 1) * stride + segU;
    const ri0 = innerOffset + ro0;
    const ri1 = innerOffset + ro1;
    indices.push(ro0, ri1, ro1, ro0, ri0, ri1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface SharedGeometries {
  almondCollar: THREE.BufferGeometry;
  almondCore: THREE.BufferGeometry;
  almondInnerPetal: THREE.BufferGeometry;
  almondOuterPetal: THREE.BufferGeometry;
  knopSphere: THREE.BufferGeometry;
  knopRing: THREE.BufferGeometry;
  topCalyx: THREE.BufferGeometry;
  topFlowerDish: THREE.BufferGeometry;
  topFlowerPetal: THREE.BufferGeometry;
  oilDisc: THREE.BufferGeometry;
  wick: THREE.BufferGeometry;
  flameOuter: THREE.BufferGeometry;
  flameInner: THREE.BufferGeometry;
}

function createSharedGeometries(): SharedGeometries {
  // 살구꽃 잔 밑둥 링 + 속 채움 꽃봉오리 코어
  const almondCollar = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.014, 0.0),
      new THREE.Vector2(0.025, 0.005),
      new THREE.Vector2(0.026, 0.013),
      new THREE.Vector2(0.019, 0.019),
    ],
    18,
  );
  const almondCore = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.017, 0.016),
      new THREE.Vector2(0.032, 0.044),
      new THREE.Vector2(0.03, 0.076),
      new THREE.Vector2(0.021, 0.096),
      new THREE.Vector2(0.014, 0.096),
    ],
    18,
  );

  // 겹쳐 피어나는 살구꽃 꽃잎 (안쪽 3장 + 바깥쪽 3장)
  const almondInnerPetal = buildAlmondPetalGeometry(0.112, 0.45, 0.017, 0.035, 0.011, 0.0042);
  const almondOuterPetal = buildAlmondPetalGeometry(0.104, 0.48, 0.019, 0.039, 0.014, 0.0044);

  // 가지 분기 구형 꽃받침(35절)
  const knopSphere = new THREE.SphereGeometry(0.033, 20, 16);
  knopSphere.scale(1.06, 0.94, 1.06);
  const knopRing = new THREE.TorusGeometry(0.022, 0.005, 10, 20);
  knopRing.rotateX(Math.PI / 2);

  // 상단 꽃받침(33절): 등잔 바로 아래를 받치는 홈 파인 둥근 받침 컵
  const topCalyx = buildFlutedLatheGeometry(
    [
      { r: 0.016, y: 0.0, fluteWeight: 0 },
      { r: 0.022, y: 0.008, fluteWeight: 0 },
      { r: 0.035, y: 0.022, fluteWeight: 0.7 },
      { r: 0.041, y: 0.038, fluteWeight: 1.0 },
      { r: 0.036, y: 0.052, fluteWeight: 0.6 },
      { r: 0.028, y: 0.06, fluteWeight: 0 },
    ],
    14,
    0.075,
    4,
  );

  // 상단 꽃·등잔 그릇(35절·37절): 넓고 우아하게 벌어진 순금 접시형 등잔
  const topFlowerDish = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.028, 0.004),
      new THREE.Vector2(0.048, 0.022),
      new THREE.Vector2(0.063, 0.046),
      new THREE.Vector2(0.072, 0.07),
      new THREE.Vector2(0.074, 0.084),
      new THREE.Vector2(0.069, 0.091),
      new THREE.Vector2(0.061, 0.089),
      new THREE.Vector2(0.055, 0.072),
      new THREE.Vector2(0.042, 0.046),
      new THREE.Vector2(0.022, 0.03),
      new THREE.Vector2(0.001, 0.026),
    ],
    32,
  );

  // 등잔 외곽을 감싸며 활짝 핀 꽃잎 장식(6장)
  const topFlowerPetal = buildOpenFlowerPetalGeometry();

  const oilDisc = new THREE.CircleGeometry(0.056, 24);
  oilDisc.rotateX(-Math.PI / 2);

  const wick = new THREE.CylinderGeometry(0.0035, 0.0045, 0.018, 8);

  // 부드러운 물방울형 등불 불꽃
  const flameOuter = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.016, 0.014),
      new THREE.Vector2(0.021, 0.032),
      new THREE.Vector2(0.014, 0.062),
      new THREE.Vector2(0.005, 0.092),
      new THREE.Vector2(0.0005, 0.112),
    ],
    14,
  );
  const flameInner = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.004),
      new THREE.Vector2(0.01, 0.015),
      new THREE.Vector2(0.012, 0.028),
      new THREE.Vector2(0.006, 0.052),
      new THREE.Vector2(0.0005, 0.068),
    ],
    12,
  );

  return {
    almondCollar,
    almondCore,
    almondInnerPetal,
    almondOuterPetal,
    knopSphere,
    knopRing,
    topCalyx,
    topFlowerDish,
    topFlowerPetal,
    oilDisc,
    wick,
    flameOuter,
    flameInner,
  };
}

function createAlmondCup(geos: SharedGeometries, mats: GoldMaterials, scale = 1): THREE.Group {
  const cup = new THREE.Group();
  cup.name = 'almondCup';

  const collar = new THREE.Mesh(geos.almondCollar, mats.goldDeep);
  collar.castShadow = true;
  cup.add(collar);

  const core = new THREE.Mesh(geos.almondCore, mats.goldWarm);
  core.castShadow = true;
  cup.add(core);

  // 안쪽 꽃잎 3장 (120도 간격)
  for (let i = 0; i < 3; i++) {
    const petal = new THREE.Mesh(geos.almondInnerPetal, mats.goldBright);
    petal.position.y = 0.014;
    petal.rotation.y = (i * Math.PI * 2) / 3;
    petal.castShadow = true;
    cup.add(petal);
  }
  // 바깥쪽 꽃잎 3장 (60도 엇갈림 배치)
  for (let i = 0; i < 3; i++) {
    const petal = new THREE.Mesh(geos.almondOuterPetal, mats.goldWarm);
    petal.position.y = 0.01;
    petal.rotation.y = (i * Math.PI * 2) / 3 + Math.PI / 3;
    petal.castShadow = true;
    cup.add(petal);
  }

  if (scale !== 1) {
    cup.scale.setScalar(scale);
  }
  return cup;
}

function createBranchKnop(geos: SharedGeometries, mats: GoldMaterials, scale = 1): THREE.Group {
  const knop = new THREE.Group();
  knop.name = 'branchKnop';

  const sphere = new THREE.Mesh(geos.knopSphere, mats.goldBright);
  sphere.castShadow = true;
  knop.add(sphere);

  const bottomRing = new THREE.Mesh(geos.knopRing, mats.goldDeep);
  bottomRing.position.y = -0.028;
  const topRing = new THREE.Mesh(geos.knopRing, mats.goldDeep);
  topRing.position.y = 0.028;
  knop.add(bottomRing, topRing);

  if (scale !== 1) {
    knop.scale.setScalar(scale);
  }
  return knop;
}

function createTopLampAssembly(
  geos: SharedGeometries,
  mats: GoldMaterials,
  x: number,
): { group: THREE.Group; flameGroup: THREE.Group } {
  const assembly = new THREE.Group();
  assembly.name = 'lampTop';
  assembly.position.set(x, 0, 0);

  // 1) 상단 살구꽃 잔(수직 정렬)
  const topCup = createAlmondCup(geos, mats, 0.96);
  topCup.position.y = LAMPSTAND_SPEC.topCupBaseY;
  assembly.add(topCup);

  // 2) 꽃받침까지 이어지는 짧은 목대
  const neckHeight = LAMPSTAND_SPEC.topCalyxBaseY - (LAMPSTAND_SPEC.topCupBaseY + 0.082);
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0145, 0.016, neckHeight, 14),
    mats.goldWarm,
  );
  neck.position.y = LAMPSTAND_SPEC.topCupBaseY + 0.082 + neckHeight / 2;
  neck.castShadow = true;
  assembly.add(neck);

  // 3) 꽃받침(33절)
  const calyx = new THREE.Mesh(geos.topCalyx, mats.goldWarm);
  calyx.position.y = LAMPSTAND_SPEC.topCalyxBaseY;
  calyx.castShadow = true;
  assembly.add(calyx);

  // 4) 활짝 핀 꽃 + 등잔 접시(35절·37절)
  const bowlBaseY = LAMPSTAND_SPEC.topCalyxBaseY + 0.056;
  const dish = new THREE.Mesh(geos.topFlowerDish, mats.goldBright);
  dish.position.y = bowlBaseY;
  dish.castShadow = true;
  assembly.add(dish);

  // 등잔 바깥쪽 6개 열린 꽃잎 장식
  for (let i = 0; i < 6; i++) {
    const petal = new THREE.Mesh(geos.topFlowerPetal, mats.goldWarm);
    petal.position.y = bowlBaseY + 0.002;
    petal.rotation.y = (i * Math.PI * 2) / 6;
    petal.castShadow = true;
    assembly.add(petal);
  }

  // 5) 감람유 수면 + 심지 + 불꽃
  const oil = new THREE.Mesh(geos.oilDisc, mats.oilMat);
  oil.position.y = bowlBaseY + 0.072;
  assembly.add(oil);

  const wick = new THREE.Mesh(geos.wick, mats.wickMat);
  wick.position.y = bowlBaseY + 0.08;
  assembly.add(wick);

  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, bowlBaseY + 0.086, 0);
  const outer = new THREE.Mesh(geos.flameOuter, mats.flameOuterMat);
  const inner = new THREE.Mesh(geos.flameInner, mats.flameInnerMat);
  flameGroup.add(outer, inner);
  assembly.add(flameGroup);

  return { group: assembly, flameGroup };
}

/**
 * 출애굽기 25:31-37 순금 등잔대(메노라) 빌더.
 * - 2단 홈 파인 돔 밑판(31절)
 * - 중앙 줄기: 살구꽃 형상 잔 4개(34절) + 가지 분기 꽃받침 3개(35절)
 * - 좌우 3쌍(총 6개) 곡선 가지: 각 가지당 살구꽃 형상 잔 3개(33절)
 * - 수평 정렬된 7개 상단 꽃받침·꽃·등잔(33·35·37절)
 */
export function buildLampstand(): LampstandRefs {
  const lampCfg = FURNISHINGS.lampstand;
  const mats = createGoldMaterials();
  const geos = createSharedGeometries();

  const lampGroup = new THREE.Group();
  lampGroup.name = 'goldenLampstand';
  lampGroup.position.set(lampCfg.pos.x, 0, lampCfg.pos.z);

  const flameGroups: THREE.Group[] = [];

  // 1. 밑판 (2단 플루티드 돔, 31절)
  const baseMesh = new THREE.Mesh(buildLampstandBaseGeometry(), mats.goldWarm);
  baseMesh.name = 'lampstandBase';
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  lampGroup.add(baseMesh);

  // 2. 중앙 줄기 (34절)
  const shaftStartY = LAMPSTAND_SPEC.baseTopY - 0.01;
  const shaftEndY = LAMPSTAND_SPEC.topCupBaseY + 0.04;
  const shaftGeo = new THREE.CylinderGeometry(0.0175, 0.0235, shaftEndY - shaftStartY, 18);
  const mainShaft = new THREE.Mesh(shaftGeo, mats.goldBright);
  mainShaft.name = 'centralShaft';
  mainShaft.position.y = (shaftStartY + shaftEndY) / 2;
  mainShaft.castShadow = true;
  lampGroup.add(mainShaft);

  // 중앙 줄기 살구꽃 잔 1~3번 (4번은 중앙 상단 조립체에 포함)
  for (let i = 0; i < 3; i++) {
    const cup = createAlmondCup(geos, mats, i === 0 ? 1.08 : 0.98);
    cup.position.y = LAMPSTAND_SPEC.centralCupBaseYs[i];
    lampGroup.add(cup);
  }

  // 등대에서 나온 여섯 가지를 위한 꽃받침 3개 (35절)
  for (let i = 0; i < LAMPSTAND_SPEC.branchKnopYs.length; i++) {
    const knop = createBranchKnop(geos, mats, 1.04 - i * 0.04);
    knop.position.y = LAMPSTAND_SPEC.branchKnopYs[i];
    lampGroup.add(knop);
  }

  // 중앙 상단(4번째 살구꽃 잔 + 꽃받침 + 꽃/등잔 + 불꽃)
  const centerTop = createTopLampAssembly(geos, mats, 0);
  lampGroup.add(centerTop.group);
  flameGroups.push(centerTop.flameGroup);

  // 3. 좌우 3쌍의 곡선 가지 (총 6개 가지, 각 가지당 살구꽃 잔 3개)
  const upVec = new THREE.Vector3(0, 1, 0);
  for (const spec of LAMPSTAND_SPEC.branches) {
    for (const dir of [-1, 1] as const) {
      const curve = buildBranchCurve(spec, dir);
      const branchTube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, spec.tubeRadius, 12, false),
        mats.goldBright,
      );
      branchTube.name = `branch_${dir < 0 ? 'L' : 'R'}_${spec.index}`;
      branchTube.castShadow = true;
      lampGroup.add(branchTube);

      // 각 가지 곡선 구간에 살구꽃 형상 잔 2개 (접선 방향 정렬)
      for (const t of spec.cupTs) {
        const point = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t).normalize();
        const cup = createAlmondCup(geos, mats, spec.cupScale);
        // 잔 중심이 곡선 위에 자연스럽게 걸쳐지도록 밑둥을 약간 뒤로 오프셋
        cup.position.copy(point).addScaledVector(tangent, -0.048 * spec.cupScale);
        cup.quaternion.setFromUnitVectors(upVec, tangent);
        lampGroup.add(cup);
      }

      // 각 가지의 3번째 살구꽃 잔(수직) + 상단 꽃받침 + 꽃/등잔 + 불꽃
      const topAsm = createTopLampAssembly(geos, mats, dir * spec.spanX);
      lampGroup.add(topAsm.group);
      flameGroups.push(topAsm.flameGroup);
    }
  }

  // 등잔대 자체를 은은하게 비추는 근거리 금빛 포인트 라이트 (플루트·꽃잎 입체감 강조)
  const localGlow = new THREE.PointLight(0xffd27a, 1.35, 5.2, 1.8);
  localGlow.position.set(0, LAMPSTAND_SPEC.lampBowlRimY + 0.22, -0.35);
  lampGroup.add(localGlow);

  return { lampGroup, flameGroups };
}
