import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';

export const SHOWBREAD_SPEC = {
  sizeX: FURNISHINGS.tableOfShowbread.sizeX,   // 0.90m (2 규빗)
  sizeZ: FURNISHINGS.tableOfShowbread.sizeZ,   // 0.45m (1 규빗)
  height: FURNISHINGS.tableOfShowbread.height, // 0.675m (1.5 규빗)
  tabletopY: 0.635,                            // 상판 윗면 (상단 금테 턱 4cm 아래)
  apronBottomY: 0.535,                         // 상판 아래 테두리(손바닥 넓이 턱) 하단
  ringY: 0.485,                                // 다리 상단 금고리 높이
  poleLength: 1.66,                            // 양끝으로 넉넉히 뻗은 운반 채 길이
  stackOffsetX: 0.23,                          // 좌우 떡 더미 중심 X
  loavesPerStack: 6,                           // 한 줄당 6덩이 (총 12덩이)
} as const;

interface TableMaterials {
  goldBright: THREE.MeshStandardMaterial;
  goldWarm: THREE.MeshStandardMaterial;
  goldDeep: THREE.MeshStandardMaterial;
  breadMat: THREE.MeshStandardMaterial;
  frankincenseMat: THREE.MeshStandardMaterial;
}

function createGoldTextures(): { colorTex: THREE.CanvasTexture; roughTex: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f2c34e';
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

function createBreadTextures(): { colorTex: THREE.CanvasTexture; bumpTex: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  if (!ctx) return null;

  // 소박하고 담백한 무교병 베이스 색상 (밀가루 묻은 베이지~구운 갈색)
  ctx.fillStyle = '#bfa27e';
  ctx.fillRect(0, 0, size, size);

  // 구워진 얼룩과 고운 밀가루 분진 표현
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 6 + Math.random() * 26;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = Math.random();
    if (tone < 0.42) {
      grad.addColorStop(0, 'rgba(235, 224, 204, 0.24)'); // 밀가루 하이라이트
      grad.addColorStop(1, 'rgba(235, 224, 204, 0)');
    } else if (tone < 0.8) {
      grad.addColorStop(0, 'rgba(130, 94, 58, 0.22)');   // 노릇하게 구운 부분
      grad.addColorStop(1, 'rgba(130, 94, 58, 0)');
    } else {
      grad.addColorStop(0, 'rgba(84, 58, 36, 0.22)');    // 깊은 굽기 반점
      grad.addColorStop(1, 'rgba(84, 58, 36, 0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 미세한 빵 표면 기공/균열 점
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(90, 65, 42, 0.2)' : 'rgba(244, 236, 220, 0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 600; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    const r = 2 + Math.random() * 9;
    bCtx.beginPath();
    bCtx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;

  return { colorTex, bumpTex };
}

function createTableMaterials(): TableMaterials {
  const goldTex = createGoldTextures();
  const goldMapProps = goldTex ? { map: goldTex.colorTex, roughnessMap: goldTex.roughTex } : {};

  const breadTex = createBreadTextures();
  const breadMapProps = breadTex
    ? { map: breadTex.colorTex, bumpMap: breadTex.bumpTex, bumpScale: 0.008 }
    : {};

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
    breadMat: new THREE.MeshStandardMaterial({
      color: 0xcab08e,
      ...breadMapProps,
      roughness: 0.92,
      metalness: 0.02,
    }),
    frankincenseMat: new THREE.MeshStandardMaterial({
      color: 0xf4e8c6,
      roughness: 0.65,
      metalness: 0.05,
    }),
  };
}

/**
 * 손으로 빚어 구운 납작하고 둥근 진설병(무교병) 1덩이 지오메트리.
 * 가장자리가 부드럽게 둥글고 미세한 유기적 굴곡을 가져 실제 빵처럼 보이도록 구성.
 */
export function buildShowbreadLoafGeometry(seed = 0, radius = 0.128, thickness = 0.034): THREE.BufferGeometry {
  const radialSegs = 32;
  const ringSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 단면 프로파일: 바닥 중앙 -> 바깥 둥근 테두리 -> 살짝 볼록한 윗면 중앙
  const profile: Array<[number, number]> = [];
  for (let i = 0; i <= ringSegs; i++) {
    const t = i / ringSegs;
    const angle = -Math.PI / 2 + t * Math.PI; // -PI/2(바닥) -> 0(옆면) -> +PI/2(윗면)
    // 평평한 원반에 둥근 옆구리 형태 부여
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const r = radius * Math.pow(Math.max(0, cosA), 0.42);
    const y = (thickness * 0.5) * (1 + Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.72));
    profile.push([r, y]);
  }

  for (let iy = 0; iy <= ringSegs; iy++) {
    const [baseR, baseY] = profile[iy];
    const v = iy / ringSegs;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;

      // 결정적(시드 기반) 미세 울퉁불퉁함 — 수제 빵 느낌
      const wobbleR =
        1 +
        0.028 * Math.sin(theta * 3 + seed * 1.7) +
        0.018 * Math.cos(theta * 5 - seed * 2.3) +
        0.01 * Math.sin(theta * 7 + seed * 0.9);
      const wobbleY =
        0.0022 * Math.sin(theta * 2 + seed * 1.3) * Math.sin(v * Math.PI) +
        0.0014 * Math.cos(theta * 4 - seed * 2.1);

      const r = baseR * wobbleR;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = Math.max(0, baseY + wobbleY);

      positions.push(x, y, z);
      uvs.push(0.5 + (x / (radius * 2.1)), 0.5 + (z / (radius * 2.1)));
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < ringSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      // 외측 법선 방향 (a -> d -> b, a -> c -> d)
      indices.push(a, d, b, a, c, d);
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
 * 상단 사면을 두르는 조각 타원-아치 문양 금테(출 25:24-25) 띠 생성.
 * 레퍼런스 이미지처럼 윗 테두리·아랫 테두리 레일 사이에 반복되는 음각/양각 타원 장식 배치.
 */
function buildCrownBorderSide(
  length: number,
  bandHeight: number,
  mats: TableMaterials,
  archGeo: THREE.BufferGeometry,
  pillarGeo: THREE.BufferGeometry,
): THREE.Group {
  const side = new THREE.Group();
  const railH = 0.009;
  const wallT = 0.018;

  // 배경 금판 (깊이감 있는 어두운 금색으로 음각 대비 강조)
  const backing = new THREE.Mesh(new THREE.BoxGeometry(length, bandHeight - railH * 1.4, wallT * 0.72), mats.goldDeep);
  side.add(backing);

  // 상단·하단 돌출 금 몰딩 레일
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.012, railH, wallT + 0.008), mats.goldBright);
  topRail.position.y = bandHeight / 2 - railH / 2;
  const botRail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.014, railH, wallT + 0.01), mats.goldBright);
  botRail.position.y = -bandHeight / 2 + railH / 2;
  side.add(topRail, botRail);

  // 반복되는 입체 타원형 아치 장식(외측 +Z 면)
  const pitch = 0.029;
  const count = Math.max(4, Math.floor((length - 0.026) / pitch));
  const startX = -((count - 1) * pitch) / 2;

  for (let i = 0; i < count; i++) {
    const x = startX + i * pitch;
    const arch = new THREE.Mesh(archGeo, mats.goldBright);
    arch.position.set(x, 0, wallT * 0.38);
    side.add(arch);

    if (i < count - 1) {
      const rib = new THREE.Mesh(pillarGeo, mats.goldWarm);
      rib.position.set(x + pitch / 2, 0, wallT * 0.36);
      side.add(rib);
    }
  }

  return side;
}

/**
 * 떡 더미 위에 올리는 양손잡이 순금 유향 종지(레 24:7).
 */
export function buildFrankincenseBowl(mats: TableMaterials): THREE.Group {
  const bowlGroup = new THREE.Group();
  bowlGroup.name = 'frankincenseBowl';

  // 받침 굽 + 가는 목 + 넓게 벌어진 순금 종지 본체
  const cupProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.026, 0.007),
    new THREE.Vector2(0.014, 0.015),
    new THREE.Vector2(0.011, 0.025),
    new THREE.Vector2(0.026, 0.036),
    new THREE.Vector2(0.041, 0.056),
    new THREE.Vector2(0.046, 0.072),
    new THREE.Vector2(0.042, 0.074),
    new THREE.Vector2(0.037, 0.068),
    new THREE.Vector2(0.026, 0.046),
    new THREE.Vector2(0.001, 0.038),
  ];
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 28), mats.goldBright);
  cupMesh.castShadow = true;
  bowlGroup.add(cupMesh);

  // 좌우 양손잡이 링 (레퍼런스 이미지의 둥근 귀 모양 손잡이)
  const handleGeo = new THREE.TorusGeometry(0.0145, 0.0032, 10, 20);
  for (const dir of [-1, 1]) {
    const handle = new THREE.Mesh(handleGeo, mats.goldBright);
    handle.position.set(dir * 0.052, 0.061, 0);
    handle.rotation.z = dir * 0.12;
    handle.castShadow = true;
    bowlGroup.add(handle);
  }

  // 정결한 유향(알갱이 수북한 봉우리)
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(0.029, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.frankincenseMat,
  );
  mound.scale.set(1, 0.52, 1);
  mound.position.y = 0.053;
  bowlGroup.add(mound);

  return bowlGroup;
}

/**
 * 중앙 뒤쪽 순금 전제 병 / 주전자(출 25:29).
 * 우아한 곡선 몸체, 어깨 장식 띠, 좁은 목과 주둥이, S자 스크롤 손잡이.
 */
export function buildGoldenPitcher(mats: TableMaterials): THREE.Group {
  const pitcher = new THREE.Group();
  pitcher.name = 'goldenPitcher';

  // 주전자 본체 회전체 (높이 ~0.245m)
  const bodyProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.036, 0.011),
    new THREE.Vector2(0.024, 0.022),
    new THREE.Vector2(0.017, 0.044),
    new THREE.Vector2(0.026, 0.078),
    new THREE.Vector2(0.043, 0.124),
    new THREE.Vector2(0.05, 0.152),
    new THREE.Vector2(0.048, 0.168),
    new THREE.Vector2(0.033, 0.184),
    new THREE.Vector2(0.021, 0.2),
    new THREE.Vector2(0.02, 0.222),
    new THREE.Vector2(0.028, 0.24),
    new THREE.Vector2(0.032, 0.248),
    new THREE.Vector2(0.026, 0.248),
    new THREE.Vector2(0.017, 0.222),
    new THREE.Vector2(0.015, 0.195),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 30), mats.goldWarm);
  body.castShadow = true;
  pitcher.add(body);

  // 어깨 중앙 양각 장식 띠
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.0042, 10, 28), mats.goldBright);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.156;
  pitcher.add(collar);

  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0032, 8, 22), mats.goldBright);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = 0.204;
  pitcher.add(neckRing);

  // 오른쪽(+X)으로 뻗은 주둥이(Spout)
  const spoutCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.016, 0.232, 0),
    new THREE.Vector3(0.042, 0.244, 0),
    new THREE.Vector3(0.058, 0.236, 0),
  );
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 12, 0.0085, 10, false), mats.goldBright);
  spout.scale.set(1, 0.82, 0.72);
  spout.castShadow = true;
  pitcher.add(spout);

  // 왼쪽(-X)의 우아한 S자 스크롤 손잡이
  const handleCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.023, 0.242, 0),
    new THREE.Vector3(-0.072, 0.278, 0),
    new THREE.Vector3(-0.088, 0.192, 0),
    new THREE.Vector3(-0.047, 0.154, 0),
  );
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 22, 0.0052, 10, false), mats.goldBright);
  handle.castShadow = true;
  pitcher.add(handle);

  // 손잡이 상단 작은 장식 돌기
  const thumbRest = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 8), mats.goldBright);
  thumbRest.position.set(-0.055, 0.252, 0);
  pitcher.add(thumbRest);

  return pitcher;
}

/**
 * 중앙 앞쪽 순금 잔 / 컵(출 25:29).
 */
export function buildGoldenCup(mats: TableMaterials): THREE.Group {
  const cup = new THREE.Group();
  cup.name = 'goldenCup';

  const profile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.021, 0.007),
    new THREE.Vector2(0.018, 0.013),
    new THREE.Vector2(0.023, 0.036),
    new THREE.Vector2(0.031, 0.068),
    new THREE.Vector2(0.035, 0.084),
    new THREE.Vector2(0.032, 0.088),
    new THREE.Vector2(0.028, 0.085),
    new THREE.Vector2(0.024, 0.062),
    new THREE.Vector2(0.016, 0.02),
    new THREE.Vector2(0.001, 0.016),
  ];
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), mats.goldBright);
  mesh.castShadow = true;
  cup.add(mesh);

  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.0335, 0.0024, 8, 24), mats.goldWarm);
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 0.085;
  cup.add(rimBand);

  return cup;
}

/**
 * 출애굽기 25:23-30 · 레위기 24:5-9 진설병 상(떡상) 빌더.
 * - 2×1×1.5 규빗 (0.90×0.45×0.675m)
 * - 사면 타원 아치 조각 금테(상단 턱) + 하단 에이프런 몰딩 + 4개의 사각 금 다리
 * - 4개 금고리와 2개 순금 운반 채
 * - 좌우 6개씩 2줄로 쌓은 12덩이 무교병 + 각 더미 위 양손잡이 유향 종지 2개
 * - 중앙 순금 전제 병(주전자)과 순금 잔
 */
export function buildTableOfShowbread(): THREE.Group {
  const cfg = FURNISHINGS.tableOfShowbread;
  const { sizeX, sizeZ, height, tabletopY, apronBottomY, ringY, poleLength, stackOffsetX, loavesPerStack } =
    SHOWBREAD_SPEC;
  const mats = createTableMaterials();

  const tableGroup = new THREE.Group();
  tableGroup.name = 'tableOfShowbread';
  tableGroup.position.set(cfg.pos.x, 0, cfg.pos.z);

  // 1. 오목하게 감싸인 순금 상판 표면 + 하부 지지판
  const deckThickness = 0.032;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(sizeX - 0.024, deckThickness, sizeZ - 0.024),
    mats.goldBright,
  );
  deck.position.y = tabletopY - deckThickness / 2;
  deck.castShadow = true;
  deck.receiveShadow = true;
  tableGroup.add(deck);

  // 2. 상단 타원 아치 조각 금테(턱) — y: 0.612 ~ 0.675 (상판 위로 4cm 돌출)
  const crownBandH = height - 0.612; // 0.063m
  const crownCenterY = 0.612 + crownBandH / 2;

  // 타원 아치 1개 공유 지오메트리
  const archGeo = new THREE.TorusGeometry(0.0115, 0.0032, 8, 14);
  archGeo.scale(0.84, 1.55, 0.7);
  const pillarGeo = new THREE.BoxGeometry(0.0042, crownBandH - 0.018, 0.005);

  const frontCrown = buildCrownBorderSide(sizeX, crownBandH, mats, archGeo, pillarGeo);
  frontCrown.position.set(0, crownCenterY, sizeZ / 2 - 0.009);
  tableGroup.add(frontCrown);

  const backCrown = buildCrownBorderSide(sizeX, crownBandH, mats, archGeo, pillarGeo);
  backCrown.position.set(0, crownCenterY, -(sizeZ / 2 - 0.009));
  backCrown.rotation.y = Math.PI;
  tableGroup.add(backCrown);

  const rightCrown = buildCrownBorderSide(sizeZ, crownBandH, mats, archGeo, pillarGeo);
  rightCrown.position.set(sizeX / 2 - 0.009, crownCenterY, 0);
  rightCrown.rotation.y = Math.PI / 2;
  tableGroup.add(rightCrown);

  const leftCrown = buildCrownBorderSide(sizeZ, crownBandH, mats, archGeo, pillarGeo);
  leftCrown.position.set(-(sizeX / 2 - 0.009), crownCenterY, 0);
  leftCrown.rotation.y = -Math.PI / 2;
  tableGroup.add(leftCrown);

  // 네 모서리 기둥 마감
  const cornerPostGeo = new THREE.BoxGeometry(0.024, crownBandH + 0.004, 0.024);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(cornerPostGeo, mats.goldBright);
      post.position.set(sx * (sizeX / 2 - 0.006), crownCenterY, sz * (sizeZ / 2 - 0.006));
      tableGroup.add(post);
    }
  }

  // 3. 손바닥 넓이만한 하단 에이프런(턱, 출 25:25) + 하단 단차 금 몰딩
  const apronH = 0.612 - apronBottomY; // 0.077m
  const apron = new THREE.Mesh(new THREE.BoxGeometry(sizeX - 0.022, apronH, sizeZ - 0.022), mats.goldWarm);
  apron.position.y = apronBottomY + apronH / 2;
  apron.castShadow = true;
  apron.receiveShadow = true;
  tableGroup.add(apron);

  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 0.004, 0.015, sizeZ + 0.004), mats.goldBright);
  lowerTrim.position.y = apronBottomY + 0.0075;
  lowerTrim.castShadow = true;
  tableGroup.add(lowerTrim);

  // 4. 네 모서리 사각 금 다리 (약간 아래로 가늘어지는 단정한 형태)
  const legH = apronBottomY;
  const legProfile = new THREE.CylinderGeometry(0.032, 0.026, legH, 4);
  legProfile.rotateY(Math.PI / 4);
  const footGeo = new THREE.BoxGeometry(0.044, 0.016, 0.044);
  const legOffsetX = sizeX / 2 - 0.048;
  const legOffsetZ = sizeZ / 2 - 0.046;

  // 5. 네 다리 상단 금고리 4개 + 고정 러그 (출 25:26-27)
  const ringGeo = new THREE.TorusGeometry(0.024, 0.0052, 12, 24);
  ringGeo.rotateY(Math.PI / 2); // 채(X축 방향)가 고리 구멍을 통과하도록 정렬
  const lugGeo = new THREE.BoxGeometry(0.016, 0.018, 0.022);
  const poleOffsetZ = sizeZ / 2 + 0.014;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legProfile, mats.goldWarm);
      leg.position.set(sx * legOffsetX, legH / 2, sz * legOffsetZ);
      leg.castShadow = true;
      leg.receiveShadow = true;
      tableGroup.add(leg);

      const foot = new THREE.Mesh(footGeo, mats.goldBright);
      foot.position.set(sx * legOffsetX, 0.008, sz * legOffsetZ);
      tableGroup.add(foot);

      const lug = new THREE.Mesh(lugGeo, mats.goldDeep);
      lug.position.set(sx * legOffsetX, ringY, sz * (legOffsetZ + 0.022));
      tableGroup.add(lug);

      const ring = new THREE.Mesh(ringGeo, mats.goldBright);
      ring.name = 'goldRing';
      ring.position.set(sx * legOffsetX, ringY, sz * poleOffsetZ);
      ring.castShadow = true;
      tableGroup.add(ring);
    }
  }

  // 6. 순금 입힌 운반 채 2개 (출 25:28) — X축 방향으로 양쪽 고리를 통과
  const poleRadius = 0.0135;
  const poleGeo = new THREE.CylinderGeometry(poleRadius, poleRadius, poleLength, 16);
  poleGeo.rotateZ(Math.PI / 2);
  const poleCapGeo = new THREE.SphereGeometry(poleRadius, 12, 10);

  for (const sz of [-1, 1]) {
    const poleGroup = new THREE.Group();
    poleGroup.name = 'carryingPole';
    poleGroup.position.set(0, ringY, sz * poleOffsetZ);

    const rod = new THREE.Mesh(poleGeo, mats.goldBright);
    rod.castShadow = true;
    poleGroup.add(rod);

    for (const endDir of [-1, 1]) {
      const cap = new THREE.Mesh(poleCapGeo, mats.goldWarm);
      cap.position.x = endDir * (poleLength / 2);
      poleGroup.add(cap);
    }
    tableGroup.add(poleGroup);
  }

  // 7. 진설병 12덩이 (좌우 2줄 × 각 6덩이) + 각 더미 위 순금 유향 종지 2개
  const loafGeos = [
    buildShowbreadLoafGeometry(1, 0.132, 0.034),
    buildShowbreadLoafGeometry(2, 0.128, 0.033),
    buildShowbreadLoafGeometry(3, 0.13, 0.034),
  ];

  for (const sideDir of [-1, 1]) {
    const stackX = sideDir * stackOffsetX;
    let curY = tabletopY;

    for (let i = 0; i < loavesPerStack; i++) {
      const loafGeo = loafGeos[(i + (sideDir > 0 ? 1 : 0)) % loafGeos.length];
      const loaf = new THREE.Mesh(loafGeo, mats.breadMat);
      loaf.name = 'showbreadLoaf';
      // 손으로 쌓은 듯 미세한 수평 편차와 회전 변화
      const jitterX = Math.sin((i + 1) * 2.1 * sideDir) * 0.004;
      const jitterZ = Math.cos((i + 1) * 1.7 * sideDir) * 0.004;
      loaf.position.set(stackX + jitterX, curY, jitterZ);
      loaf.rotation.y = i * 1.05 + (sideDir > 0 ? 0.6 : 0);
      loaf.castShadow = true;
      loaf.receiveShadow = true;
      tableGroup.add(loaf);
      curY += 0.0315; // 다음 덩이가 자연스럽게 맞닿아 쌓임
    }

    // 떡 더미 맨 위에 정결한 유향 종지(양손잡이 순금 그릇) 배치
    const bowl = buildFrankincenseBowl(mats);
    bowl.position.set(stackX, curY + 0.001, 0);
    tableGroup.add(bowl);
  }

  // 8. 중앙 뒤쪽 순금 주전자(병) + 앞쪽(+Z, 성소 통로 방향) 순금 잔
  const pitcher = buildGoldenPitcher(mats);
  pitcher.position.set(0, tabletopY, -0.055);
  pitcher.rotation.y = 0.22; // 통로에서 볼 때 주둥이와 S자 손잡이가 멋지게 드러나는 각도
  tableGroup.add(pitcher);

  const cup = buildGoldenCup(mats);
  cup.position.set(0.012, tabletopY, 0.095);
  tableGroup.add(cup);

  // 성소 북쪽 떡상 상단의 금빛과 빵 질감을 은은하게 비추는 근거리 보조광
  const tableGlow = new THREE.PointLight(0xffdca0, 0.9, 4.2, 1.8);
  tableGlow.position.set(0, height + 0.62, 0.35);
  tableGroup.add(tableGlow);

  return tableGroup;
}
