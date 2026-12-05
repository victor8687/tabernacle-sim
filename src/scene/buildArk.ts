import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';

export const ARK_SPEC = {
  sizeX: FURNISHINGS.ark.sizeX,   // 0.675m (1.5 규빗, 동-서)
  sizeZ: FURNISHINGS.ark.sizeZ,   // 1.125m (2.5 규빗, 남-북)
  height: FURNISHINGS.ark.height, // 0.675m (1.5 규빗, 속죄소 상단까지)
  mercySeatY: 0.675,              // 속죄소 윗면 높이
  ringY: 0.455,                   // 금고리 및 운반 채 높이
  poleLength: 2.16,               // 긴 변(Z축) 방향으로 양끝까지 넉넉히 뻗은 순금 채
  cherubOffsetZ: 0.265,           // 두 그룹 천사의 무릎 꿇은 중심 위치 (±Z)
  wingPeakY: 1.19,                // 양쪽 날개 끝이 중앙 상단에서 맞닿는 높이
} as const;

interface ArkMaterials {
  goldBright: THREE.MeshStandardMaterial;
  goldWarm: THREE.MeshStandardMaterial;
  goldDeep: THREE.MeshStandardMaterial;
  goldSculpt: THREE.MeshStandardMaterial;
}

function createGoldTextures(): {
  colorTex: THREE.CanvasTexture;
  roughTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f3c54e';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 10 + Math.random() * 45;
    const h = 1 + Math.random() * 2;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255, 248, 208, 0.08)' : 'rgba(148, 86, 14, 0.08)';
    ctx.fillRect(x, y, w, h);
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 700; i++) {
    const v = 50 + Math.floor(Math.random() * 48);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * size, Math.random() * size, 10 + Math.random() * 32, 2);
  }

  const roughTex = new THREE.CanvasTexture(rCanvas);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1200; i++) {
    const v = 108 + Math.floor(Math.random() * 40);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(Math.random() * size, Math.random() * size, 6 + Math.random() * 18, 1.5);
  }
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;

  return { colorTex, roughTex, bumpTex };
}

function createArkMaterials(): ArkMaterials {
  const goldTex = createGoldTextures();
  const goldMapProps = goldTex ? { map: goldTex.colorTex, roughnessMap: goldTex.roughTex } : {};
  const sculptBumpProps = goldTex ? { bumpMap: goldTex.bumpTex, bumpScale: 0.0025 } : {};

  return {
    goldBright: new THREE.MeshStandardMaterial({
      color: 0xffd761,
      ...goldMapProps,
      metalness: 0.91,
      roughness: 0.21,
    }),
    goldWarm: new THREE.MeshStandardMaterial({
      color: 0xf0ba40,
      ...goldMapProps,
      metalness: 0.89,
      roughness: 0.26,
    }),
    goldDeep: new THREE.MeshStandardMaterial({
      color: 0xd19425,
      ...goldMapProps,
      metalness: 0.86,
      roughness: 0.33,
    }),
    // 조각상(천사·날개) 전용 주조 순금 재질: Vertex Color AO로 깃털 골·옷주름 입체 음영 강조
    goldSculpt: new THREE.MeshStandardMaterial({
      color: 0xffd45c,
      ...goldMapProps,
      ...sculptBumpProps,
      vertexColors: true,
      metalness: 0.86,
      roughness: 0.31,
    }),
  };
}

/** AO 값(0.55~1.0)을 따뜻한 고금색~밝은 순금색 RGB로 변환 */
function aoToGoldColor(ao: number): [number, number, number] {
  const c = THREE.MathUtils.clamp(ao, 0.45, 1.08);
  // 어두운 골짜기는 붉은 기가 살짝 도는 깊은 고금색(amber gold)으로 보정
  const r = Math.min(1, c * 1.02);
  const g = Math.min(1, Math.pow(c, 1.15) * 0.98);
  const b = Math.min(1, Math.pow(c, 1.45) * 0.86);
  return [r, g, b];
}

/**
 * 3D 곡선을 따라 가변 반지름·옷주름 단면으로 매끄럽게 훑어 만드는 연속 조각 튜브.
 * 팔, 소매, 흐르는 머리카락 다발 등에 사용.
 */
function buildSweptOrganicTube(
  curve: THREE.Curve<THREE.Vector3>,
  segV: number,
  segU: number,
  radiusFn: (v: number, theta: number) => [number, number],
  aoFn: (v: number, theta: number) => number,
  capEnds = true,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segV, false);
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const center = curve.getPointAt(v);
    const N = frames.normals[iv];
    const B = frames.binormals[iv];

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = u * Math.PI * 2;
      const [rN, rB] = radiusFn(v, theta);
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x = center.x + N.x * (cosT * rN) + B.x * (sinT * rB);
      const y = center.y + N.y * (cosT * rN) + B.y * (sinT * rB);
      const z = center.z + N.z * (cosT * rN) + B.z * (sinT * rB);

      positions.push(x, y, z);
      uvs.push(u * 2, v * 2);
      const [cr, cg, cb] = aoToGoldColor(aoFn(v, theta));
      colors.push(cr, cg, cb);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  if (capEnds) {
    // 시작 캡
    const p0 = curve.getPointAt(0);
    const startCenterIdx = positions.length / 3;
    positions.push(p0.x, p0.y, p0.z);
    uvs.push(0.5, 0);
    const [r0, g0, b0] = aoToGoldColor(aoFn(0, 0));
    colors.push(r0, g0, b0);
    for (let iu = 0; iu < segU; iu++) {
      indices.push(startCenterIdx, iu + 1, iu);
    }
    // 끝 캡
    const p1 = curve.getPointAt(1);
    const endCenterIdx = positions.length / 3;
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 1);
    const [r1, g1, b1] = aoToGoldColor(aoFn(1, 0));
    colors.push(r1, g1, b1);
    const lastRing = segV * stride;
    for (let iu = 0; iu < segU; iu++) {
      indices.push(endCenterIdx, lastRing + iu, lastRing + iu + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 3단 겹쳐진 깃털 부조가 새겨진 연속 입체 조각 날개(Solid Sculpted Feathered Wing).
 * - 막대기나 뾰족한 파편 없이, 어깨에서 속죄소 중앙 아치 꼭대기까지 매끄럽게 이어지는
 *   고전 순금 조각 날개.
 * - 상단 어깨 덮깃(Coverts), 중간 2차 깃털, 하단 13장 부채꼴 1차 장우(Primaries)를
 *   부조(Relief) + 부채꼴 테두리(Scalloped Edge) + 골 음영(Vertex AO)으로 일체 조각.
 */
export function buildSculptedWingGeometry(sideX: -1 | 1): THREE.BufferGeometry {
  const segV = 88; // 아치 길이 방향 고해상도 (깃털 13장 표현)
  const segU = 26; // 앞전(Leading Edge) -> 뒷전(Feathered Trailing Edge)

  // 앞전(상단 아치 골격): 어깨 뒤쪽에서 시작해 속죄소 중앙 위(z ≈ +0.252)까지 높이 아치를 그림
  const leadingCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(sideX * 0.046, 0.245, -0.02),
    new THREE.Vector3(sideX * 0.105, 0.375, -0.045),
    new THREE.Vector3(sideX * 0.088, 0.495, 0.115),
    new THREE.Vector3(sideX * 0.014, 0.515, 0.254),
  );

  // 뒷전(깃털 끝 외곽선): 허리 뒤에서 넉넉히 부채꼴로 펼쳐지다 상단 끝점으로 우아하게 수렴
  const trailingCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(sideX * 0.052, 0.095, -0.105),
    new THREE.Vector3(sideX * 0.158, 0.145, -0.255),
    new THREE.Vector3(sideX * 0.142, 0.335, -0.075),
    new THREE.Vector3(sideX * 0.014, 0.515, 0.254),
  );

  // 먼저 중심 곡면 점들과 깃털 부조 깊이/AO를 샘플링
  const stride = segU + 1;
  const gridCount = (segV + 1) * stride;
  const basePts: THREE.Vector3[] = new Array(gridCount);
  const halfThicks = new Float32Array(gridCount);
  const outerReliefs = new Float32Array(gridCount);
  const innerReliefs = new Float32Array(gridCount);
  const outerAOs = new Float32Array(gridCount);
  const innerAOs = new Float32Array(gridCount);

  const primaryCount = 13;
  const secondaryCount = 11;
  const covertCount = 10;

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const pLead = leadingCurve.getPointAt(v);
    const pTrail = trailingCurve.getPointAt(v);

    // 1차 장우 13장의 부채꼴 끝단 굴곡 (끝부분이 둥글고 자연스럽게 갈라짐)
    const fPrimary = v * primaryCount;
    const pFrac = fPrimary - Math.floor(fPrimary);
    // 깃털 끝은 둥근 아치형, 깃털 사이만 부드럽게 패임
    const tipScallop = Math.sin(pFrac * Math.PI);
    const featherTipMod = 1 - 0.125 * (1 - Math.pow(tipScallop, 0.48)) * Math.sin(v * Math.PI * 0.92);

    // 2차 덮깃 11장 / 상단 어깨 덮깃 10장 위상
    const sFrac = (v * secondaryCount + 0.35) % 1;
    const cFrac = (v * covertCount + 0.15) % 1;
    const primaryArch = Math.pow(Math.sin(pFrac * Math.PI), 0.55);
    const secondaryArch = Math.pow(Math.sin(sFrac * Math.PI), 0.55);
    const covertArch = Math.pow(Math.sin(cFrac * Math.PI), 0.55);

    // 각 깃털 중앙의 미세한 깃대(Quill) 능선
    const primaryQuill = Math.exp(-Math.pow((pFrac - 0.5) / 0.11, 2));
    const secondaryQuill = Math.exp(-Math.pow((sFrac - 0.5) / 0.13, 2));

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const idx = iv * stride + iu;

      // 뒷전으로 갈수록 부채꼴 깃털 윤곽 반영
      const uEffective = u * (1 - (1 - featherTipMod) * Math.pow(u, 2.2));
      const pt = new THREE.Vector3().lerpVectors(pLead, pTrail, uEffective);

      // 날개 전체의 부드러운 3D 캠버(바깥쪽으로 완만히 부풀며 천사를 감싸는 아치)
      const tipFade = Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.96);
      const camber = Math.sin(u * Math.PI) * 0.026 * tipFade;
      pt.x += sideX * camber;
      pt.z -= Math.sin(u * Math.PI) * 0.012 * tipFade;

      basePts[idx] = pt;

      // 날개 단면 두께: 앞전 골격이 가장 두툼하고 뒷전 깃털 끝으로 갈수록 우아하게 얇아짐
      const wingTaper = 0.25 + 0.75 * Math.pow(1 - v, 0.55);
      const chordProfile = Math.sin(Math.pow(u, 0.55) * Math.PI);
      halfThicks[idx] = (0.0028 + 0.011 * chordProfile) * wingTaper;

      // 3단 겹쳐진 깃털 부조 계산 (u: 0~0.34 어깨 덮깃, 0.34~0.64 2차 깃털, 0.64~1.0 1차 장우)
      let relief = 0;
      let ao = 0.96;

      if (u < 0.34) {
        const localU = u / 0.34;
        const stepDrop = Math.pow(localU, 0.65);
        relief = (0.0055 * covertArch + 0.003 * (1 - localU)) * wingTaper;
        // 단차 경계(u ≈ 0.34) 바로 아래에 겹침 그림자
        const tierLip = Math.exp(-Math.pow((u - 0.33) / 0.025, 2));
        relief += 0.0025 * stepDrop * covertArch;
        ao = 0.74 + 0.26 * covertArch - 0.1 * tierLip;
      } else if (u < 0.64) {
        const localU = (u - 0.34) / 0.3;
        const tierShadow = Math.exp(-Math.pow(localU / 0.18, 2));
        relief = (0.006 * secondaryArch + 0.0022 * secondaryQuill) * wingTaper;
        ao = 0.7 + 0.28 * secondaryArch + 0.05 * secondaryQuill - 0.14 * tierShadow;
      } else {
        const localU = (u - 0.64) / 0.36;
        const tierShadow = Math.exp(-Math.pow(localU / 0.16, 2));
        relief = (0.0068 * primaryArch + 0.0026 * primaryQuill) * wingTaper * (1 - 0.35 * localU);
        ao = 0.66 + 0.32 * primaryArch + 0.06 * primaryQuill - 0.14 * tierShadow;
      }

      outerReliefs[idx] = relief;
      innerReliefs[idx] = relief * 0.55; // 안쪽 면에도 부드러운 깃털 결 조각
      outerAOs[idx] = ao;
      innerAOs[idx] = ao * 0.92;
    }
  }

  // 각 격자점의 해석적 법선(바깥쪽 sideX 방향) 계산
  const normals: THREE.Vector3[] = new Array(gridCount);
  const dvVec = new THREE.Vector3();
  const duVec = new THREE.Vector3();
  for (let iv = 0; iv <= segV; iv++) {
    const ivPrev = Math.max(0, iv - 1);
    const ivNext = Math.min(segV, iv + 1);
    for (let iu = 0; iu <= segU; iu++) {
      const iuPrev = Math.max(0, iu - 1);
      const iuNext = Math.min(segU, iu + 1);
      dvVec.subVectors(basePts[ivNext * stride + iu], basePts[ivPrev * stride + iu]);
      duVec.subVectors(basePts[iv * stride + iuNext], basePts[iv * stride + iuPrev]);
      const n = new THREE.Vector3().crossVectors(dvVec, duVec);
      if (n.lengthSq() < 1e-12) {
        n.set(sideX, 0.2, 0);
      }
      n.normalize();
      // 바깥쪽(+sideX)을 향하도록 부호 통일
      if (n.x * sideX < 0) n.negate();
      normals[iv * stride + iu] = n;
    }
  }

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 외측 면(0) + 내측 면(1) 정점 생성
  for (const isOuter of [true, false]) {
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const idx = iv * stride + iu;
        const p = basePts[idx];
        const n = normals[idx];
        const disp = isOuter
          ? halfThicks[idx] + outerReliefs[idx]
          : -(halfThicks[idx] + innerReliefs[idx]);

        positions.push(p.x + n.x * disp, p.y + n.y * disp, p.z + n.z * disp);
        uvs.push(u * 2, v * 3);
        const [cr, cg, cb] = aoToGoldColor(isOuter ? outerAOs[idx] : innerAOs[idx]);
        colors.push(cr, cg, cb);
      }
    }
  }

  // 중앙 샘플 사각형으로 외측 와인딩 방향 자동 판별 (왼/오른쪽 날개 모두 100% 외측 법선 보장)
  const testIv = Math.floor(segV * 0.45);
  const testIu = Math.floor(segU * 0.45);
  const ta = testIv * stride + testIu;
  const tb = ta + 1;
  const tc = (testIv + 1) * stride + testIu;
  const pa = new THREE.Vector3(positions[ta * 3], positions[ta * 3 + 1], positions[ta * 3 + 2]);
  const pb = new THREE.Vector3(positions[tb * 3], positions[tb * 3 + 1], positions[tb * 3 + 2]);
  const pc = new THREE.Vector3(positions[tc * 3], positions[tc * 3 + 1], positions[tc * 3 + 2]);
  const triNormal = new THREE.Vector3().subVectors(pb, pa).cross(new THREE.Vector3().subVectors(pc, pa));
  const outerWindingABC = triNormal.dot(normals[ta]) >= 0;

  const pushQuad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (!flip) {
      indices.push(a, b, d, a, d, c);
    } else {
      indices.push(a, d, b, a, c, d);
    }
  };

  // 외측 면 & 내측 면 삼각형
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      pushQuad(a, b, c, d, !outerWindingABC);

      const ia = gridCount + a;
      const ib = gridCount + b;
      const ic = gridCount + c;
      const id = gridCount + d;
      pushQuad(ia, ib, ic, id, outerWindingABC);
    }
  }

  // 앞전(iu = 0), 뒷전(iu = segU), 뿌리(iv = 0) 테두리 닫기
  for (let iv = 0; iv < segV; iv++) {
    // 앞전
    const o0 = iv * stride;
    const o1 = (iv + 1) * stride;
    const i0 = gridCount + o0;
    const i1 = gridCount + o1;
    pushQuad(o0, o1, i0, i1, !outerWindingABC);

    // 뒷전 (부채꼴 깃털 테두리)
    const to0 = iv * stride + segU;
    const to1 = (iv + 1) * stride + segU;
    const ti0 = gridCount + to0;
    const ti1 = gridCount + to1;
    pushQuad(to0, to1, ti0, ti1, outerWindingABC);
  }
  for (let iu = 0; iu < segU; iu++) {
    const o0 = iu;
    const o1 = iu + 1;
    const i0 = gridCount + o0;
    const i1 = gridCount + o1;
    pushQuad(o0, o1, i0, i1, outerWindingABC);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 무릎 꿇고 경배하는 천사의 옷자락·무릎·허리·상체·어깨·목을
 * 이음새 없는 하나의 연속 조각(Lofted Drapery Sculpture)으로 성형.
 */
export function buildSculptedCherubBodyGeometry(): THREE.BufferGeometry {
  const segV = 42;
  const segU = 40;
  const totalH = 0.305;

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0(속죄소 바닥 옷자락) -> 1(목 윗부분)
    const y = v * totalH;

    // 높이별 중심 Z 이동: 아래는 무릎과 뒤로 접힌 옷자락, 허리에서 뒤로 살짝 꺾였다가 가슴·어깨가 앞으로 숙여짐
    let centerZ = 0;
    let rx = 0.06;
    let rzFront = 0.06;
    let rzBack = 0.06;
    let foldAmp = 0.004;

    if (v < 0.22) {
      // 속죄소 위에 자연스럽게 깔린 황금 옷자락 & 무릎 밑단 (원뿔 받침 없음!)
      const t = v / 0.22;
      centerZ = THREE.MathUtils.lerp(-0.015, 0.012, t);
      rx = THREE.MathUtils.lerp(0.105, 0.078, Math.pow(t, 0.75));
      rzFront = THREE.MathUtils.lerp(0.108, 0.095, t); // 앞쪽 꿇은 무릎 윤곽
      rzBack = THREE.MathUtils.lerp(0.125, 0.088, t);  // 뒤로 자연스럽게 접힌 발·옷자락
      foldAmp = 0.009 * (1 - 0.35 * t);
    } else if (v < 0.48) {
      // 무릎에서 허리(띠)로 이어지는 유려한 옷주름
      const t = (v - 0.22) / 0.26;
      const smooth = t * t * (3 - 2 * t);
      centerZ = THREE.MathUtils.lerp(0.012, -0.02, smooth);
      rx = THREE.MathUtils.lerp(0.078, 0.052, smooth);
      rzFront = THREE.MathUtils.lerp(0.095, 0.048, smooth);
      rzBack = THREE.MathUtils.lerp(0.088, 0.052, smooth);
      foldAmp = 0.0065;
    } else if (v < 0.84) {
      // 허리 띠에서 가슴·넓은 어깨로 앞으로 숙이며 솟아오르는 상체
      const t = (v - 0.48) / 0.36;
      const smooth = t * t * (3 - 2 * t);
      centerZ = THREE.MathUtils.lerp(-0.02, 0.036, smooth);
      rx = THREE.MathUtils.lerp(0.052, 0.076, Math.sin(t * Math.PI * 0.72));
      rzFront = THREE.MathUtils.lerp(0.048, 0.056, Math.sin(t * Math.PI * 0.75));
      rzBack = THREE.MathUtils.lerp(0.052, 0.046, smooth);
      foldAmp = 0.004 * (1 - 0.55 * t);
    } else {
      // 어깨선에서 목선으로 부드럽게 수렴
      const t = (v - 0.84) / 0.16;
      const smooth = t * t * (3 - 2 * t);
      centerZ = THREE.MathUtils.lerp(0.036, 0.052, smooth);
      rx = THREE.MathUtils.lerp(0.074, 0.023, smooth);
      rzFront = THREE.MathUtils.lerp(0.048, 0.023, smooth);
      rzBack = THREE.MathUtils.lerp(0.046, 0.023, smooth);
      foldAmp = 0.0012 * (1 - t);
    }

    // 허리 띠(v ≈ 0.48) 살짝 잘록하게 조임
    const sashDip = 1 - 0.08 * Math.exp(-Math.pow((v - 0.48) / 0.045, 2));
    rx *= sashDip;
    rzFront *= sashDip;
    rzBack *= sashDip;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // 앞쪽(+Z, sinT > 0)과 뒤쪽(-Z, sinT < 0)의 비대칭 단면
      const rz = sinT >= 0 ? rzFront : rzBack;

      // 무릎 두 개가 앞쪽 좌우(theta ≈ 55°, 125°)에서 은은히 드러나도록 쌍봉 윤곽 추가
      const kneeZone = Math.exp(-Math.pow((v - 0.18) / 0.1, 2));
      const kneeBulge =
        kneeZone *
        0.015 *
        Math.max(0, sinT) *
        Math.pow(Math.sin(theta * 2 - Math.PI / 2) * 0.5 + 0.5, 1.4);

      // 흐르는 고전 조각 옷주름(Draperies)
      const drapeWave =
        Math.sin(theta * 7 + v * 4.2) * 0.65 +
        Math.cos(theta * 11 - v * 2.8) * 0.35;
      const foldOffset = drapeWave * foldAmp;

      const x = cosT * (rx + foldOffset);
      const z = centerZ + sinT * (rz + foldOffset + kneeBulge);

      positions.push(x, y, z);
      uvs.push(u * 2, v * 2);

      // 옷주름 골짜기와 허리 띠 아래에 자연스러운 AO 음영
      const creaseAO = 0.88 + 0.12 * drapeWave;
      const sashAO = 1 - 0.16 * Math.exp(-Math.pow((v - 0.48) / 0.035, 2));
      const baseAO = v < 0.06 ? 0.84 + (v / 0.06) * 0.16 : 1.0;
      const [cr, cg, cb] = aoToGoldColor(creaseAO * sashAO * baseAO);
      colors.push(cr, cg, cb);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      // 외측 법선 (a -> d -> b, a -> c -> d)
      indices.push(a, d, b, a, c, d);
    }
  }

  // 바닥면 닫기
  const bottomCenter = positions.length / 3;
  positions.push(0, 0, -0.015);
  uvs.push(0.5, 0.5);
  colors.push(0.7, 0.55, 0.3);
  for (let iu = 0; iu < segU; iu++) {
    indices.push(bottomCenter, iu, iu + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 고전 조각 얼굴 윤곽(이마·코·턱·광대뼈)이 은은히 성형된 천사 두상 지오메트리.
 */
function buildSculptedHeadGeometry(): THREE.BufferGeometry {
  const segPhi = 22;
  const segTheta = 28;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ip = 0; ip <= segPhi; ip++) {
    const v = ip / segPhi; // 0(정수리) -> 1(턱끝)
    const phi = v * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    for (let it = 0; it <= segTheta; it++) {
      const u = it / segTheta;
      const theta = u * Math.PI * 2; // theta = PI/2 -> +Z(얼굴 정면)
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // 기본 계란형 고전 두상 비율 (아래쪽 턱으로 갈수록 갸름해짐)
      let rx = 0.041 * (1 - 0.18 * Math.pow(Math.max(0, -cosP), 1.4));
      let ry = 0.052;
      let rz = 0.046 * (1 - 0.14 * Math.pow(Math.max(0, -cosP), 1.3));

      // 얼굴 정면(+Z: sinT > 0) 미세 조각 윤곽
      const faceMask = Math.pow(Math.max(0, sinT), 3.0);
      const centerLine = Math.exp(-Math.pow(cosT / 0.24, 2));
      // 콧등 & 코끝
      const nose =
        faceMask *
        centerLine *
        Math.exp(-Math.pow((v - 0.56) / 0.1, 2)) *
        0.0085;
      // 눈두덩 & 미간 함몰 (경건한 표정 음영)
      const eyeSocket =
        faceMask *
        Math.exp(-Math.pow((v - 0.47) / 0.065, 2)) *
        Math.exp(-Math.pow((Math.abs(cosT) - 0.34) / 0.18, 2)) *
        0.0042;
      // 턱선
      const chin =
        faceMask *
        centerLine *
        Math.exp(-Math.pow((v - 0.84) / 0.1, 2)) *
        0.0055;

      const x = rx * sinP * cosT;
      const y = ry * cosP;
      const z = rz * sinP * sinT + nose + chin - eyeSocket;

      positions.push(x, y, z);
      uvs.push(u, v);

      const ao = 0.96 - eyeSocket * 32 + nose * 8;
      const [cr, cg, cb] = aoToGoldColor(ao);
      colors.push(cr, cg, cb);
    }
  }

  const stride = segTheta + 1;
  for (let ip = 0; ip < segPhi; ip++) {
    for (let it = 0; it < segTheta; it++) {
      const a = ip * stride + it;
      const b = a + 1;
      const c = (ip + 1) * stride + it;
      const d = c + 1;
      // phi는 위(+Y)에서 아래(-Y)로 증가 → 외측 법선은 (a, b, d, a, d, c)
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 고전 조각 천사의 흐르는 물결 머리카락(여러 갈래 곡선 머릿결 다발).
 */
function buildSculptedHairGroup(mats: ArkMaterials): THREE.Group {
  const hairGroup = new THREE.Group();

  // 좌우 관자놀이~어깨 뒤로 흘러내리는 물결 머리카락 9갈래
  const strandAngles = [-1.3, -1.0, -0.7, -0.35, 0, 0.35, 0.7, 1.0, 1.3];
  for (let i = 0; i < strandAngles.length; i++) {
    const a = strandAngles[i];
    const side = Math.sin(a);
    const back = -Math.cos(a);
    const wave = (i % 2 === 0 ? 1 : -1) * 0.006;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.012, 0.049, back * 0.008 + 0.008),
      new THREE.Vector3(side * 0.044, 0.032, back * 0.042 + 0.004),
      new THREE.Vector3(side * 0.05 + wave, -0.005, back * 0.052),
      new THREE.Vector3(side * 0.044 - wave, -0.048, back * 0.056 - 0.006),
      new THREE.Vector3(side * 0.036, -0.082, back * 0.048 - 0.012),
    ]);

    const strandGeo = buildSweptOrganicTube(
      curve,
      14,
      8,
      (v) => {
        const taper = 0.013 * Math.sin(Math.pow(v, 0.45) * Math.PI * 0.92) + 0.0035;
        return [taper, taper * 0.85];
      },
      (v, theta) => 0.82 + 0.18 * Math.sin(theta * 2 + v * 5),
      true,
    );
    const strand = new THREE.Mesh(strandGeo, mats.goldSculpt);
    strand.castShadow = true;
    hairGroup.add(strand);
  }

  return hairGroup;
}

/**
 * 어깨에서 팔꿈치를 굽혀 가슴 앞 합장한 손까지 하나로 이어지는 연속 조각 소매·팔.
 */
function buildSculptedArm(sideX: -1 | 1, mats: ArkMaterials): THREE.Mesh {
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sideX * 0.062, 0.258, 0.018),
    new THREE.Vector3(sideX * 0.08, 0.22, 0.044),
    new THREE.Vector3(sideX * 0.068, 0.182, 0.082), // 부드럽게 굽힌 팔꿈치
    new THREE.Vector3(sideX * 0.042, 0.205, 0.114), // 전완
    new THREE.Vector3(sideX * 0.014, 0.232, 0.132), // 손목·합장 위치
  ]);

  const armGeo = buildSweptOrganicTube(
    armCurve,
    20,
    12,
    (v, theta) => {
      // 어깨·팔꿈치는 넉넉한 옷소매, 손목 쪽으로 갈수록 단정하게 가늘어짐
      const baseR = v < 0.55
        ? THREE.MathUtils.lerp(0.029, 0.025, v / 0.55)
        : THREE.MathUtils.lerp(0.025, 0.014, (v - 0.55) / 0.45);
      const sleeveFold = 1 + 0.07 * Math.sin(theta * 4 + v * 6) * (1 - 0.6 * v);
      return [baseR * sleeveFold, baseR * 0.92 * sleeveFold];
    },
    (v, theta) => 0.84 + 0.16 * Math.sin(theta * 3 + v * 4),
    true,
  );
  const mesh = new THREE.Mesh(armGeo, mats.goldSculpt);
  mesh.castShadow = true;
  return mesh;
}

/**
 * 가슴 앞에서 경건하게 모은 두 손(기도하는 합장 형태) 조각.
 */
function buildPrayingHands(mats: ArkMaterials): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.222, 0.128),
    new THREE.Vector3(0, 0.244, 0.14),
    new THREE.Vector3(0, 0.268, 0.148),
  ]);
  const geo = buildSweptOrganicTube(
    curve,
    10,
    12,
    (v) => {
      const env = Math.sin(Math.pow(v, 0.6) * Math.PI * 0.96);
      return [0.005 + 0.016 * env, 0.004 + 0.012 * env];
    },
    (v, theta) => 0.86 + 0.14 * Math.cos(theta * 2 + v * 3),
    true,
  );
  const hands = new THREE.Mesh(geo, mats.goldSculpt);
  hands.castShadow = true;
  return hands;
}

/**
 * 속죄소 위 무릎 꿇고 경배하는 순금 그룹 천사 1체(출 25:18-20).
 * 로컬 기준: y = 0 이 속죄소 윗면, 정면은 +Z 방향(속죄소 중앙).
 */
function buildCherubFigure(
  mats: ArkMaterials,
  bodyGeo: THREE.BufferGeometry,
  headGeo: THREE.BufferGeometry,
  leftWingGeo: THREE.BufferGeometry,
  rightWingGeo: THREE.BufferGeometry,
): THREE.Group {
  const cherub = new THREE.Group();
  cherub.name = 'arkCherub';

  // 1. 무릎 꿇은 옷자락~상체~어깨~목 연속 조각 본체
  const body = new THREE.Mesh(bodyGeo, mats.goldSculpt);
  body.castShadow = true;
  body.receiveShadow = true;
  cherub.add(body);

  // 2. 좌우 연속 소매 팔 + 합장한 두 손
  cherub.add(buildSculptedArm(-1, mats));
  cherub.add(buildSculptedArm(1, mats));
  cherub.add(buildPrayingHands(mats));

  // 3. 속죄소를 향해 고개 숙인 조각 두상 + 물결 머릿결
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.332, 0.062);
  headGroup.rotation.x = 0.44; // 얼굴이 속죄소 중앙을 향해 경건히 숙여짐 (출 25:20)

  const headMesh = new THREE.Mesh(headGeo, mats.goldSculpt);
  headMesh.castShadow = true;
  headGroup.add(headMesh);
  headGroup.add(buildSculptedHairGroup(mats));
  cherub.add(headGroup);

  // 4. 3단 깃털 부조가 조각된 좌우 입체 날개
  const leftWing = new THREE.Mesh(leftWingGeo, mats.goldSculpt);
  leftWing.name = 'cherubWing';
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;

  const rightWing = new THREE.Mesh(rightWingGeo, mats.goldSculpt);
  rightWing.name = 'cherubWing';
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;

  cherub.add(leftWing, rightWing);

  return cherub;
}

/**
 * 속죄소 바로 아래 사면을 두르는 세밀한 조각 장식 띠(금테).
 */
function buildArkMoldingBand(
  width: number,
  depth: number,
  y: number,
  mats: ArkMaterials,
): THREE.Group {
  const band = new THREE.Group();
  band.position.y = y;

  const beadGeo = new THREE.BoxGeometry(0.011, 0.02, 0.009);
  const pitch = 0.022;

  const countZ = Math.floor((depth - 0.02) / pitch);
  const startZ = -((countZ - 1) * pitch) / 2;
  for (const sx of [-1, 1]) {
    for (let i = 0; i < countZ; i++) {
      const b = new THREE.Mesh(beadGeo, mats.goldBright);
      b.position.set(sx * (width / 2 + 0.002), 0, startZ + i * pitch);
      b.rotation.y = Math.PI / 2;
      band.add(b);
    }
  }

  const countX = Math.floor((width - 0.02) / pitch);
  const startX = -((countX - 1) * pitch) / 2;
  for (const sz of [-1, 1]) {
    for (let i = 0; i < countX; i++) {
      const b = new THREE.Mesh(beadGeo, mats.goldBright);
      b.position.set(startX + i * pitch, 0, sz * (depth / 2 + 0.002));
      band.add(b);
    }
  }

  return band;
}

/**
 * 출애굽기 25:10-22 언약궤와 속죄소(Ark of the Covenant) 빌더.
 * - 2.5 × 1.5 × 1.5 규빗 (sizeZ 1.125m × sizeX 0.675m × height 0.675m, 지성소 중앙)
 * - 사면 오목 패널 순금 궤 + 다단 처마형 금테(Cornice) + 조각 장식 띠 + 속죄소 뚜껑
 * - 긴 변(2.5규빗) 양옆의 금고리 4개와 양끝으로 길게 뻗은 순금 운반 채 2개
 * - 연속 옷주름 조각 천사 2체 + 3단 깃털 부조가 새겨진 아치형 입체 날개 4장
 */
export function buildArk(): THREE.Group {
  const cfg = FURNISHINGS.ark;
  const { sizeX, sizeZ, mercySeatY, ringY, poleLength, cherubOffsetZ } = ARK_SPEC;
  const mats = createArkMaterials();

  const arkGroup = new THREE.Group();
  arkGroup.name = 'arkOfTheCovenant';
  arkGroup.position.set(cfg.pos.x, 0, cfg.pos.z);

  // 1. 하단 받침 테두리 (y: 0 ~ 0.022)
  const baseTrimH = 0.022;
  const baseTrim = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX + 0.016, baseTrimH, sizeZ + 0.016),
    mats.goldWarm,
  );
  baseTrim.position.y = baseTrimH / 2;
  baseTrim.castShadow = true;
  baseTrim.receiveShadow = true;
  arkGroup.add(baseTrim);

  // 2. 사면 오목 패널 순금 궤 몸체 (y: 0.022 ~ 0.555)
  const chestBottomY = baseTrimH;
  const chestTopY = 0.555;
  const chestH = chestTopY - chestBottomY;
  const chestCenterY = chestBottomY + chestH / 2;

  const chestCore = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.02, chestH, sizeZ - 0.02),
    mats.goldBright,
  );
  chestCore.position.y = chestCenterY;
  chestCore.castShadow = true;
  chestCore.receiveShadow = true;
  arkGroup.add(chestCore);

  const stileW = 0.036;
  const stileGeo = new THREE.BoxGeometry(stileW, chestH, stileW);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stile = new THREE.Mesh(stileGeo, mats.goldWarm);
      stile.position.set(sx * (sizeX / 2 - stileW / 2), chestCenterY, sz * (sizeZ / 2 - stileW / 2));
      stile.castShadow = true;
      arkGroup.add(stile);
    }
  }

  const railH = 0.032;
  const railD = 0.018;
  const xRailGeo = new THREE.BoxGeometry(sizeX - stileW * 2 + 0.004, railH, railD);
  const zRailGeo = new THREE.BoxGeometry(railD, railH, sizeZ - stileW * 2 + 0.004);
  for (const yPos of [chestBottomY + railH / 2, chestTopY - railH / 2]) {
    for (const sz of [-1, 1]) {
      const r = new THREE.Mesh(xRailGeo, mats.goldWarm);
      r.position.set(0, yPos, sz * (sizeZ / 2 - railD / 2));
      arkGroup.add(r);
    }
    for (const sx of [-1, 1]) {
      const r = new THREE.Mesh(zRailGeo, mats.goldWarm);
      r.position.set(sx * (sizeX / 2 - railD / 2), yPos, 0);
      arkGroup.add(r);
    }
  }

  // 3. 상단 다단 금테(처마형 Cornice + 조각 띠) 및 속죄소 덮개 (y: 0.555 ~ 0.675)
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 0.012, 0.038, sizeZ + 0.012), mats.goldWarm);
  frieze.position.y = 0.574;
  frieze.castShadow = true;
  arkGroup.add(frieze);

  const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 0.044, 0.014, sizeZ + 0.044), mats.goldBright);
  corniceLower.position.y = 0.6;
  const corniceLip = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 0.068, 0.016, sizeZ + 0.068), mats.goldBright);
  corniceLip.position.y = 0.614;
  corniceLip.castShadow = true;
  arkGroup.add(corniceLower, corniceLip);

  const dentilBaseW = sizeX + 0.014;
  const dentilBaseD = sizeZ + 0.014;
  const dentilCore = new THREE.Mesh(
    new THREE.BoxGeometry(dentilBaseW, 0.026, dentilBaseD),
    mats.goldDeep,
  );
  dentilCore.position.y = 0.635;
  arkGroup.add(dentilCore);
  arkGroup.add(buildArkMoldingBand(dentilBaseW, dentilBaseD, 0.635, mats));

  const mercySeat = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.01, 0.027, sizeZ - 0.01),
    mats.goldBright,
  );
  mercySeat.name = 'mercySeat';
  mercySeat.position.y = mercySeatY - 0.0135;
  mercySeat.castShadow = true;
  mercySeat.receiveShadow = true;
  arkGroup.add(mercySeat);

  const seatRim = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.042, 0.006, sizeZ - 0.042),
    mats.goldWarm,
  );
  seatRim.position.y = mercySeatY - 0.002;
  arkGroup.add(seatRim);

  // 4. 긴 변(2.5규빗, 동/서 면)의 금고리 4개와 Z축(남-북) 순금 운반 채 2개 (출 25:12-15)
  const ringGeo = new THREE.TorusGeometry(0.028, 0.0062, 12, 24);
  const lugGeo = new THREE.BoxGeometry(0.016, 0.022, 0.018);
  const poleOffsetX = sizeX / 2 + 0.032;
  const ringOffsetZ = sizeZ / 2 - 0.115;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lug = new THREE.Mesh(lugGeo, mats.goldDeep);
      lug.position.set(sx * (sizeX / 2 + 0.004), ringY, sz * ringOffsetZ);
      arkGroup.add(lug);

      const ring = new THREE.Mesh(ringGeo, mats.goldBright);
      ring.name = 'arkGoldRing';
      ring.position.set(sx * poleOffsetX, ringY, sz * ringOffsetZ);
      ring.castShadow = true;
      arkGroup.add(ring);
    }
  }

  const poleRadius = 0.016;
  const poleGeo = new THREE.CylinderGeometry(poleRadius, poleRadius, poleLength, 16);
  poleGeo.rotateX(Math.PI / 2);
  const poleCapGeo = new THREE.SphereGeometry(poleRadius, 12, 10);

  for (const sx of [-1, 1]) {
    const poleGroup = new THREE.Group();
    poleGroup.name = 'arkCarryingPole';
    poleGroup.position.set(sx * poleOffsetX, ringY, 0);

    const rod = new THREE.Mesh(poleGeo, mats.goldBright);
    rod.castShadow = true;
    poleGroup.add(rod);

    for (const endDir of [-1, 1]) {
      const cap = new THREE.Mesh(poleCapGeo, mats.goldWarm);
      cap.position.z = endDir * (poleLength / 2);
      poleGroup.add(cap);
    }
    arkGroup.add(poleGroup);
  }

  // 5. 속죄소 양끝에 마주 보며 무릎 꿇은 두 조각 순금 그룹 천사 (출 25:18-20)
  const bodyGeo = buildSculptedCherubBodyGeometry();
  const headGeo = buildSculptedHeadGeometry();
  const leftWingGeo = buildSculptedWingGeometry(-1);
  const rightWingGeo = buildSculptedWingGeometry(1);

  const northCherub = buildCherubFigure(mats, bodyGeo, headGeo, leftWingGeo, rightWingGeo);
  northCherub.position.set(0, mercySeatY, -cherubOffsetZ);
  arkGroup.add(northCherub);

  const southCherub = buildCherubFigure(mats, bodyGeo, headGeo, leftWingGeo, rightWingGeo);
  southCherub.position.set(0, mercySeatY, cherubOffsetZ);
  southCherub.rotation.y = Math.PI;
  arkGroup.add(southCherub);

  // 속죄소 위 날개 아치와 조각 부조를 따뜻하게 비추는 근거리 포인트 라이트
  const mercyGlow = new THREE.PointLight(0xffe194, 1.35, 4.6, 1.7);
  mercyGlow.position.set(0.32, mercySeatY + 0.45, 0);
  arkGroup.add(mercyGlow);

  return arkGroup;
}
