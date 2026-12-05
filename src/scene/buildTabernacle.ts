import * as THREE from 'three';
import { TABERNACLE } from '../config/dimensions.ts';
import { stepGateProgress } from './buildCourtyard.ts';

export interface TabernacleRefs {
  group: THREE.Group;
  toggleHolyDoor: () => boolean;
  isHolyDoorOpen: () => boolean;
  isHolyDoorPassable: () => boolean;
  toggleInnerVeil: () => boolean;
  isInnerVeilOpen: () => boolean;
  isInnerVeilPassable: () => boolean;
  updateDoors: (delta: number) => void;
}

export function isNearHolyDoorZone(x: number, z: number): boolean {
  return Math.abs(x - TABERNACLE.eastX) < 3.6 && Math.abs(z) < TABERNACLE.width / 2 + 0.5;
}

export function isNearInnerVeilZone(x: number, z: number): boolean {
  return Math.abs(x - TABERNACLE.veilX) < 3.2 && Math.abs(z) < TABERNACLE.width / 2 + 0.3;
}

interface CanopyPoint {
  readonly z: number;
  readonly y: number;
}

/**
 * X축 구간(xStart ~ xEnd)을 따라 단면 프로파일(z, y)을 매끄럽게 훑으며
 * 천/가죽 특유의 미세한 처짐과 주름을 부여한 지붕·외벽 덮개 지오메트리.
 */
export function buildDrapedCanopyGeometry(
  xStart: number,
  xEnd: number,
  profile: readonly CanopyPoint[],
  segX = 24,
  rippleAmp = 0.018,
  uvRepeatX = 2,
  uvRepeatS = 2,
): THREE.BufferGeometry {
  const segS = profile.length - 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 단면 호 길이(v 좌표용)
  const arcLens: number[] = [0];
  for (let i = 1; i < profile.length; i++) {
    const dz = profile[i].z - profile[i - 1].z;
    const dy = profile[i].y - profile[i - 1].y;
    arcLens.push(arcLens[i - 1] + Math.hypot(dz, dy));
  }
  const totalArc = Math.max(1e-5, arcLens[arcLens.length - 1]);

  for (let ix = 0; ix <= segX; ix++) {
    const u = ix / segX;
    const x = THREE.MathUtils.lerp(xStart, xEnd, u);

    for (let is = 0; is <= segS; is++) {
      const sNorm = arcLens[is] / totalArc;
      const pt = profile[is];
      // 경사면·측면 자락에 자연스러운 천/가죽 물결 주름
      const edgeWeight = Math.abs(sNorm - 0.5) * 2; // 중앙 0 -> 양끝 자락 1
      const wave =
        Math.sin(u * Math.PI * 7 + sNorm * 4) * 0.6 +
        Math.cos(u * Math.PI * 13 - sNorm * 6) * 0.4;
      const ripple = rippleAmp * wave * (0.25 + 0.75 * edgeWeight);

      const zSign = pt.z === 0 ? 0 : Math.sign(pt.z);
      const z = pt.z + zSign * ripple * 0.7;
      const y = pt.y + ripple * 0.45;

      positions.push(x, y, z);
      uvs.push(u * uvRepeatX, sNorm * uvRepeatS);
    }
  }

  const stride = segS + 1;
  for (let ix = 0; ix < segX; ix++) {
    for (let is = 0; is < segS; is++) {
      const a = ix * stride + is;
      const b = a + 1;
      const c = (ix + 1) * stride + is;
      const d = c + 1;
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
 * 1겹 내부앙장 텍스처 (청·자·홍색실과 가늘게 꼰 베실 + 그룹 날개 & 지그재그 문양).
 */
function makeInnerCurtainTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 미백색 세마포 바탕
  ctx.fillStyle = '#f2ead4';
  ctx.fillRect(0, 0, size, size);

  // 청·자·홍색 지그재그(쉐브론) 직조 띠
  const bandH = 64;
  const colors = ['#a8201e', '#1a3f7d', '#5c2266', '#c93a24'];
  for (let row = 0; row < size / bandH; row++) {
    const y0 = row * bandH;
    ctx.strokeStyle = colors[row % colors.length];
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let x = -32; x <= size + 32; x += 32) {
      const y = y0 + (Math.floor(x / 32) % 2 === 0 ? 12 : bandH - 12);
      if (x === -32) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 금색·청색 보조 지그재그
    ctx.strokeStyle = row % 2 === 0 ? '#1e4e94' : '#d6a034';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = -32; x <= size + 32; x += 32) {
      const y = y0 + (Math.floor(x / 32) % 2 === 0 ? 24 : bandH - 24);
      if (x === -32) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 간격마다 수놓은 그룹(날개) 문양
    for (let col = 0; col < 4; col++) {
      const cx = 64 + col * 128 + (row % 2 === 0 ? 0 : 32);
      const cy = y0 + bandH / 2;
      ctx.strokeStyle = row % 2 === 0 ? '#183d78' : '#7b2236';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy + 4);
      ctx.quadraticCurveTo(cx - 10, cy - 16, cx, cy);
      ctx.quadraticCurveTo(cx + 10, cy - 16, cx + 26, cy + 4);
      ctx.stroke();
      ctx.fillStyle = '#dfb044';
      ctx.beginPath();
      ctx.arc(cx, cy - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 세로 베실 직조 결 + 이음매 금 갈고리선
  ctx.fillStyle = 'rgba(255, 250, 235, 0.16)';
  for (let x = 0; x < size; x += 8) {
    ctx.fillRect(x, 0, 2, size);
  }
  ctx.strokeStyle = '#d49d2a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 2겹 외부앙장(염소털) 텍스처 — 레퍼런스 이미지의 거친 크림/갈색 양모 직조 + 붉은 갈색 이음선.
 */
function makeGoatHairTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 미백색~연한 베이지 양모 바탕 + 측면 갈색 자연 양모 그라데이션
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#a3896b');
  grad.addColorStop(0.18, '#e3ddd2');
  grad.addColorStop(0.5, '#eae6dc');
  grad.addColorStop(0.82, '#e1dbd0');
  grad.addColorStop(1, '#9d8366');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 거친 염소털 씨실·날실 직조 노이즈
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 6 + Math.random() * 20;
    const h = 1.5 + Math.random() * 2.5;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120, 98, 74, 0.14)' : 'rgba(255, 252, 246, 0.18)';
    ctx.fillRect(x, y, w, h);
  }

  // 레퍼런스 이미지의 앙장 폭 연결 붉은 갈색 바느질(갈고리 이음) 선
  for (const sx of [128, 256, 384]) {
    ctx.strokeStyle = '#923522';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, size);
    ctx.stroke();

    ctx.strokeStyle = '#d49a6a';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, size);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 3겹 내부덮개(붉은 물들인 숫양의 가죽) 텍스처.
 */
function makeRedRamLeatherTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#9f2318';
  ctx.fillRect(0, 0, size, size);

  // 천연 가죽 염색 얼룩 및 결
  for (let i = 0; i < 550; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 42;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = Math.random() > 0.45;
    grad.addColorStop(0, dark ? 'rgba(85, 14, 10, 0.16)' : 'rgba(198, 62, 42, 0.14)');
    grad.addColorStop(1, 'rgba(140, 28, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 가죽 패치 이음선
  ctx.strokeStyle = 'rgba(72, 14, 10, 0.35)';
  ctx.lineWidth = 3;
  for (let pos = 128; pos < size; pos += 128) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 4겹 외부덮개(해달의 가죽) 텍스처 — 레퍼런스 이미지의 흑갈색·회갈색·크림빛 얼룩 천연 가죽.
 */
function makeTachashHideTexture(): { colorTex: THREE.CanvasTexture; bumpTex: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');
  if (!ctx) return null;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // 짙은 흑갈색 가죽 바탕
  ctx.fillStyle = '#2d241c';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // 레퍼런스 이미지의 자연스러운 얼룩(크림·황갈·짙은 고동색 모피/가죽 패턴)
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 8 + Math.random() * 34;
    const ry = 6 + Math.random() * 24;
    const rot = Math.random() * Math.PI;
    const roll = Math.random();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    if (roll < 0.34) {
      ctx.fillStyle = 'rgba(214, 198, 168, 0.42)'; // 밝은 크림/베이지 얼룩
    } else if (roll < 0.65) {
      ctx.fillStyle = 'rgba(130, 102, 72, 0.45)';  // 중간 갈색
    } else {
      ctx.fillStyle = 'rgba(26, 20, 16, 0.55)';    // 깊은 흑갈색 반점
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(rot);
    const v = 90 + Math.floor(Math.random() * 85);
    bCtx.fillStyle = `rgba(${v},${v},${v},0.4)`;
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx * 0.7, ry * 0.7, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  // 거친 털·가죽 잔결
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(235, 224, 200, 0.18)' : 'rgba(18, 14, 10, 0.24)';
    ctx.fillRect(x, y, 4 + Math.random() * 8, 1.5);
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;

  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;

  return { colorTex, bumpTex };
}

/**
 * 동쪽 성막 입구(회막 문) 수놓은 휘장 — 레퍼런스 이미지의 6잎 꽃별 원형 기하학 태피스트리.
 */
function makeEntranceTapestryTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 짙은 홍·자·청 배경 격자
  ctx.fillStyle = '#3c1420';
  ctx.fillRect(0, 0, size, size);

  const cell = 128;
  const bgPalette = ['#9c1e1d', '#1d3a70', '#5a1e60', '#7e1a24'];
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const cx = gx * cell + cell / 2;
      const cy = gy * cell + cell / 2;
      ctx.fillStyle = bgPalette[(gx + gy) % bgPalette.length];
      ctx.fillRect(gx * cell + 3, gy * cell + 3, cell - 6, cell - 6);

      // 원형 금·미색 테두리
      ctx.strokeStyle = '#e5b84b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
      ctx.stroke();

      // 6잎 꽃별 로제트 문양 (레퍼런스 정면 휘장 특징)
      for (let p = 0; p < 6; p++) {
        const a = (p * Math.PI) / 3;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillStyle = p % 2 === 0 ? '#f4ebd4' : '#e6c25b';
        ctx.beginPath();
        ctx.ellipse(cell * 0.21, 0, cell * 0.19, cell * 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 중심 붉은·금색 핵
      ctx.fillStyle = '#b4221e';
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5d268';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 세로 직조 주름감
  ctx.fillStyle = 'rgba(255, 245, 220, 0.1)';
  for (let x = 0; x < size; x += 16) {
    ctx.fillRect(x, 0, 3, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/**
 * 지성소 내부 휘장 텍스처 — 업로드된 정통 붉은 마름모·세 그룹(천사) 휘장 이미지 로드.
 */
function loadInnerVeilTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const loader = new THREE.TextureLoader();
  const tex = loader.load('./textures/inner-veil.jpg');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * 전체 휘장(너비 w × 높이 h)의 절반 자락을 바깥 끝(pivotZ = ±halfW) 기준으로 생성.
 * scale.z로 좌우 폭을 접고 scale.x로 주름 깊이를 키워 부드럽게 양개형 개폐 애니메이션 구현.
 */
function buildPartingCurtainHalf(
  pivotZ: number,
  innerZ: number,
  totalW: number,
  totalH: number,
  mat: THREE.Material,
  uRepeatX = 1,
  vRepeatY = 1,
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(0, 0, pivotZ);

  const halfW = totalW / 2;
  const span = Math.abs(innerZ - pivotZ);
  const segZ = 18;
  const segY = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const ty = iy / segY;
    const y = ty * totalH;
    const v = ty * vRepeatY;

    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ;
      const worldZ = THREE.MathUtils.lerp(pivotZ, innerZ, tz);
      const localZ = worldZ - pivotZ;
      // 성소(+X)에서 서쪽(-X)을 볼 때 왼쪽(+Z)이 u=0, 오른쪽(-Z)이 u=1
      const u = ((halfW - worldZ) / totalW) * uRepeatX;
      const waveX = Math.sin(tz * Math.PI * 7) * 0.026 * (0.3 + 0.7 * Math.sin(ty * Math.PI * 0.9));
      positions.push(waveX, y, localZ);
      uvs.push(u, v);
    }
  }

  const stride = segZ + 1;
  // pivotZ > innerZ (+Z쪽 자락)이면 iz 증가 방향이 -Z이므로 와인딩을 맞춰 +X 법선 유지
  const flipWinding = innerZ < pivotZ;
  for (let iy = 0; iy < segY; iy++) {
    for (let iz = 0; iz < segZ; iz++) {
      const a = iy * stride + iz;
      const b = a + 1;
      const c = (iy + 1) * stride + iz;
      const d = c + 1;
      if (!flipWinding) {
        indices.push(a, d, b, a, c, d);
      } else {
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // 미세한 오프셋으로 양쪽 자락 중앙 겹침 Z-fighting 방지
  mesh.position.x = pivotZ > 0 ? 0.004 : -0.004;
  // span 사용 보장
  mesh.userData.span = span;
  pivot.add(mesh);

  return pivot;
}

/**
 * 동쪽 입구의 화려한 사각 플루티드 금기둥 + 청동(놋) 계단식 받침 + 기둥머리(출 26:37).
 */
function buildEntrancePillar(
  height: number,
  goldMat: THREE.Material,
  goldBrightMat: THREE.Material,
  bronzeMat: THREE.Material,
): THREE.Group {
  const pillar = new THREE.Group();
  pillar.name = 'entrancePillar';

  // 계단식 놋받침 (출 26:37)
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), bronzeMat);
  base1.position.y = 0.05;
  base1.castShadow = true;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.19), bronzeMat);
  base2.position.y = 0.16;
  base2.castShadow = true;
  pillar.add(base1, base2);

  // 사각 황금 기둥 본체 + 입체 패널 몰딩
  const shaftH = height - 0.44;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.145, shaftH, 0.145), goldMat);
  shaft.position.y = 0.22 + shaftH / 2;
  shaft.castShadow = true;
  pillar.add(shaft);

  // 기둥 앞면·옆면 중앙 세로 홈 강조 장식 띠
  for (const offset of [-0.042, 0.042]) {
    const fluteFront = new THREE.Mesh(new THREE.BoxGeometry(0.016, shaftH - 0.16, 0.158), goldBrightMat);
    fluteFront.position.set(offset, 0.22 + shaftH / 2, 0);
    pillar.add(fluteFront);
  }

  // 화려한 기둥머리(연꽃/종려잎 스타일 단차 금 캐피털) + 금 갈고리
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.19), goldBrightMat);
  capLower.position.y = height - 0.18;
  const capUpper = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.23), goldBrightMat);
  capUpper.position.y = height - 0.08;
  capUpper.castShadow = true;
  pillar.add(capLower, capUpper);

  return pillar;
}

/**
 * 천막 외피 가장자리에서 땅에 박힌 청동 말뚝까지 팽팽히 연결되는 장막 줄과 말뚝.
 */
function addTentGuyRopeAndStake(
  parent: THREE.Group,
  anchorPos: THREE.Vector3,
  stakePos: THREE.Vector3,
  ropeMat: THREE.Material,
  stakeMat: THREE.Material,
): void {
  const dir = new THREE.Vector3().subVectors(stakePos, anchorPos);
  const len = dir.length();
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 6), ropeMat);
  rope.name = 'tentGuyRope';
  rope.position.copy(anchorPos).addScaledVector(dir, 0.5);
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  rope.castShadow = true;
  parent.add(rope);

  const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.01, 0.3, 8), stakeMat);
  stake.name = 'tentStake';
  stake.position.set(stakePos.x, 0.1, stakePos.z);
  // 바깥쪽으로 살짝 기울여 단단히 박힌 말뚝 각도
  const tiltAxis = new THREE.Vector3(0, 1, 0).cross(dir.clone().setY(0).normalize());
  if (tiltAxis.lengthSq() > 1e-6) {
    stake.quaternion.setFromAxisAngle(tiltAxis.normalize(), -0.35);
  }
  stake.castShadow = true;
  parent.add(stake);
}

export function buildTabernacle(): TabernacleRefs {
  const group = new THREE.Group();
  group.name = 'tabernacle';

  const w = TABERNACLE.width;       // 4.5m (Z: -2.25 ~ +2.25)
  const h = TABERNACLE.height;      // 4.5m (Y)
  const halfW = w / 2;              // 2.25m
  const boardThick = 0.14;

  const goldBoardMat = new THREE.MeshStandardMaterial({
    color: 0xe2b346,
    roughness: 0.3,
    metalness: 0.86,
  });
  const goldBrightMat = new THREE.MeshStandardMaterial({
    color: 0xf4ca5a,
    roughness: 0.22,
    metalness: 0.9,
  });
  const silverBaseMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae2,
    roughness: 0.26,
    metalness: 0.88,
  });
  const bronzeSocketMat = new THREE.MeshStandardMaterial({
    color: 0xa6694a,
    roughness: 0.36,
    metalness: 0.84,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xb89668,
    roughness: 0.9,
  });

  // 1. 바닥 구획 (성소 vs 지성소)
  const holyFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(TABERNACLE.holyLength, w),
    new THREE.MeshStandardMaterial({ color: 0xb68d5c, roughness: 0.9 }),
  );
  holyFloor.rotation.x = -Math.PI / 2;
  holyFloor.position.set(TABERNACLE.holyCenterX, 0.02, 0);
  holyFloor.receiveShadow = true;
  group.add(holyFloor);

  const mostHolyFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(TABERNACLE.mostHolyLength, w),
    new THREE.MeshStandardMaterial({ color: 0x9b7245, roughness: 0.88 }),
  );
  mostHolyFloor.rotation.x = -Math.PI / 2;
  mostHolyFloor.position.set(TABERNACLE.mostHolyCenterX, 0.025, 0);
  mostHolyFloor.receiveShadow = true;
  group.add(mostHolyFloor);

  // 2. 성소·지성소 금 널판 벽체 + 수직 널판 이음선 + 수평 금 띠(횡목) + 은받침
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'tabernacle-walls';

  const centerX = (TABERNACLE.westX + TABERNACLE.eastX) / 2; // -11.25m
  for (const dir of [-1, 1]) {
    const wallZ = dir * (halfW + boardThick / 2);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(TABERNACLE.totalLength, h, boardThick), goldBoardMat);
    wall.position.set(centerX, h / 2, wallZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wallsGroup.add(wall);

    // 2단 계단식 은받침 (출 26:19)
    const silverBase = new THREE.Mesh(
      new THREE.BoxGeometry(TABERNACLE.totalLength + 0.08, 0.24, boardThick + 0.1),
      silverBaseMat,
    );
    silverBase.position.set(centerX, 0.12, wallZ);
    wallsGroup.add(silverBase);

    // 20개 널판 세로 경계 몰딩 (1.5규빗 = 0.675m 간격)
    const seamGeo = new THREE.BoxGeometry(0.026, h - 0.24, boardThick + 0.03);
    for (let i = 0; i <= 20; i++) {
      const bx = TABERNACLE.westX + i * 0.675;
      const seam = new THREE.Mesh(seamGeo, goldBrightMat);
      seam.position.set(bx, 0.24 + (h - 0.24) / 2, wallZ);
      wallsGroup.add(seam);
    }

    // 외부 수평 금 띠(횡목, 출 26:26-29)
    for (const barY of [0.95, 2.25, 3.55]) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(TABERNACLE.totalLength + 0.06, 0.08, 0.07),
        goldBrightMat,
      );
      bar.position.set(centerX, barY, dir * (halfW + boardThick + 0.025));
      wallsGroup.add(bar);
    }
  }

  // 서쪽 벽체 + 은받침
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(boardThick, h, w + boardThick * 2), goldBoardMat);
  westWall.position.set(TABERNACLE.westX - boardThick / 2, h / 2, 0);
  westWall.castShadow = true;
  wallsGroup.add(westWall);

  const westBase = new THREE.Mesh(new THREE.BoxGeometry(boardThick + 0.1, 0.24, w + boardThick * 2 + 0.08), silverBaseMat);
  westBase.position.set(TABERNACLE.westX - boardThick / 2, 0.12, 0);
  wallsGroup.add(westBase);

  group.add(wallsGroup);

  // 3. 동쪽 성막 입구(성소 문): 4개 화려한 사각 금기둥 + 놋받침 + 양개형 수놓은 휘장 (기본 닫힘 → E 키로 개방)
  const entranceTex = makeEntranceTapestryTexture();
  const entranceMat = new THREE.MeshStandardMaterial({
    ...(entranceTex ? { map: entranceTex } : { color: 0x8e2422 }),
    roughness: 0.74,
    side: THREE.DoubleSide,
  });

  const entranceGroup = new THREE.Group();
  entranceGroup.name = 'tabernacle-entrance';
  entranceGroup.position.x = TABERNACLE.eastX;

  const holyLeftPivot = buildPartingCurtainHalf(halfW, 0, w, h - 0.04, entranceMat, 2, 1);
  const holyRightPivot = buildPartingCurtainHalf(-halfW, 0, w, h - 0.04, entranceMat, 2, 1);
  holyLeftPivot.position.x = -0.02;
  holyRightPivot.position.x = -0.02;
  entranceGroup.add(holyLeftPivot, holyRightPivot);

  // 상단 금 가로대(휘장 걸이 봉)
  const entranceRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, w + 0.32, 12), goldBrightMat);
  entranceRod.rotation.x = Math.PI / 2;
  entranceRod.position.set(0.06, h - 0.04, 0);
  entranceGroup.add(entranceRod);

  // 동쪽 입구 사각 플루티드 금기둥 + 놋받침 (중앙 통로 ±0.8m 비워두고 좌우 2개씩 4기둥 배치)
  for (const z of [-halfW, -1.0, 1.0, halfW]) {
    const p = buildEntrancePillar(h, goldBoardMat, goldBrightMat, bronzeSocketMat);
    p.position.set(0.08, 0, z);
    entranceGroup.add(p);
  }
  group.add(entranceGroup);

  // 4. 성소와 지성소 사이 내부 휘장 (붉은 마름모·세 그룹 이미지 양개형 휘장, 기본 닫힘 → E 키로 개방)
  const innerVeilTex = loadInnerVeilTexture();
  const innerVeilMat = new THREE.MeshStandardMaterial({
    ...(innerVeilTex ? { map: innerVeilTex } : { color: 0x8b1512 }),
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const innerVeilGroup = new THREE.Group();
  innerVeilGroup.name = 'inner-veil';
  innerVeilGroup.position.x = TABERNACLE.veilX;

  // 닫힘 시 z = 0에서 매끄럽게 만나 3명의 그룹(천사)이 온전히 보이며, 열림 시 좌우로 접힘
  const veilLeftPivot = buildPartingCurtainHalf(halfW, 0, w, h, innerVeilMat, 1, 1);
  const veilRightPivot = buildPartingCurtainHalf(-halfW, 0, w, h, innerVeilMat, 1, 1);
  innerVeilGroup.add(veilLeftPivot, veilRightPivot);

  const innerPillarGeo = new THREE.CylinderGeometry(0.065, 0.065, h, 12);
  const innerSilverSocketGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  for (const z of [-halfW + 0.15, -0.75, 0.75, halfW - 0.15]) {
    const p = new THREE.Mesh(innerPillarGeo, goldBrightMat);
    p.position.set(0.05, h / 2, z);
    const socket = new THREE.Mesh(innerSilverSocketGeo, silverBaseMat);
    socket.position.set(0.05, 0.09, z);
    innerVeilGroup.add(p, socket);
  }
  group.add(innerVeilGroup);

  // 5. 성막 4겹 계단식 지붕·측면 덮개 (레퍼런스 이미지 기준: 동→서 4단 전시 + 내부 천장 완비)
  const roofGroup = new THREE.Group();
  roofGroup.name = 'tabernacle-roof';

  const innerTex = makeInnerCurtainTexture();
  const innerCurtainMat = new THREE.MeshStandardMaterial({
    ...(innerTex ? { map: innerTex } : { color: 0x3b4d82 }),
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  const goatTex = makeGoatHairTexture();
  const goatHairMat = new THREE.MeshStandardMaterial({
    ...(goatTex ? { map: goatTex } : { color: 0xe2dcd0 }),
    roughness: 0.92,
    side: THREE.DoubleSide,
  });

  const redRamTex = makeRedRamLeatherTexture();
  const redRamMat = new THREE.MeshStandardMaterial({
    ...(redRamTex ? { map: redRamTex } : { color: 0x9c231a }),
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const tachash = makeTachashHideTexture();
  const tachashMat = new THREE.MeshStandardMaterial({
    ...(tachash ? { map: tachash.colorTex, bumpMap: tachash.bumpTex, bumpScale: 0.03 } : { color: 0x3a2e25 }),
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  // (A) 성소·지성소 내부 천장 전체를 빈틈없이 덮는 내부앙장 천장판
  const innerCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(TABERNACLE.totalLength + 0.1, w + 0.1),
    innerCurtainMat,
  );
  innerCeiling.rotation.x = Math.PI / 2;
  innerCeiling.position.set(centerX, h - 0.01, 0);
  roofGroup.add(innerCeiling);

  const eastEdgeX = TABERNACLE.eastX + 0.06;
  const westEdgeX = TABERNACLE.westX - 0.35;

  // (B) 1겹: 내부앙장 (전체 길이, 금 널판 외벽을 감싸며 하단 은받침 노출)
  const layer1Profile: CanopyPoint[] = [
    { z: -2.47, y: 0.62 },
    { z: -2.46, y: 2.55 },
    { z: -2.44, y: 4.35 },
    { z: -2.28, y: 4.55 },
    { z: -1.15, y: 4.62 },
    { z: 0, y: 4.65 },
    { z: 1.15, y: 4.62 },
    { z: 2.28, y: 4.55 },
    { z: 2.44, y: 4.35 },
    { z: 2.46, y: 2.55 },
    { z: 2.47, y: 0.62 },
  ];
  const layer1Mesh = new THREE.Mesh(
    buildDrapedCanopyGeometry(TABERNACLE.eastX + 0.01, TABERNACLE.westX - 0.12, layer1Profile, 28, 0.014, 4.0, 2.5),
    innerCurtainMat,
  );
  layer1Mesh.name = 'covering-inner-curtain';
  layer1Mesh.castShadow = true;
  layer1Mesh.receiveShadow = true;
  roofGroup.add(layer1Mesh);

  // (C) 2겹: 외부앙장(염소털) — 전체 길이, 1겹 바깥을 감싸며 하단까지 드리워짐
  const layer2Profile: CanopyPoint[] = [
    { z: -2.68, y: 0.44 },
    { z: -2.62, y: 2.4 },
    { z: -2.54, y: 4.35 },
    { z: -2.35, y: 4.63 },
    { z: -1.18, y: 4.72 },
    { z: 0, y: 4.76 },
    { z: 1.18, y: 4.72 },
    { z: 2.35, y: 4.63 },
    { z: 2.54, y: 4.35 },
    { z: 2.62, y: 2.4 },
    { z: 2.68, y: 0.44 },
  ];
  const layer2Mesh = new THREE.Mesh(
    buildDrapedCanopyGeometry(TABERNACLE.eastX + 0.03, TABERNACLE.westX - 0.18, layer2Profile, 28, 0.018, 4.0, 2.2),
    goatHairMat,
  );
  layer2Mesh.name = 'covering-goat-hair';
  layer2Mesh.castShadow = true;
  layer2Mesh.receiveShadow = true;
  roofGroup.add(layer2Mesh);

  // (D) 3겹: 내부덮개(붉은 물들인 숫양의 가죽) — 전체 길이, 동쪽 정면 처마 끝으로 붉은 안감 테두리가 살짝 보임
  const layer3Profile: CanopyPoint[] = [
    { z: -3.44, y: 1.06 },
    { z: -3.06, y: 2.72 },
    { z: -2.66, y: 4.35 },
    { z: -2.38, y: 4.76 },
    { z: -1.2, y: 4.9 },
    { z: 0, y: 4.96 },
    { z: 1.2, y: 4.9 },
    { z: 2.38, y: 4.76 },
    { z: 2.66, y: 4.35 },
    { z: 3.06, y: 2.72 },
    { z: 3.44, y: 1.06 },
  ];
  const layer3Mesh = new THREE.Mesh(
    buildDrapedCanopyGeometry(eastEdgeX + 0.06, TABERNACLE.westX - 0.26, layer3Profile, 30, 0.02, 4.5, 2.2),
    redRamMat,
  );
  layer3Mesh.name = 'covering-red-ram';
  layer3Mesh.castShadow = true;
  layer3Mesh.receiveShadow = true;
  roofGroup.add(layer3Mesh);

  // (E) 4겹: 외부덮개(해달의 가죽) — 동쪽 입구 위부터 서쪽 후면까지 성막 전체를 최종적으로 덮는 외피
  const layer4Profile: CanopyPoint[] = [
    { z: -3.56, y: 1.02 },
    { z: -3.14, y: 2.75 },
    { z: -2.74, y: 4.4 },
    { z: -2.4, y: 4.86 },
    { z: -1.22, y: 5.02 },
    { z: 0, y: 5.08 },
    { z: 1.22, y: 5.02 },
    { z: 2.4, y: 4.86 },
    { z: 2.74, y: 4.4 },
    { z: 3.14, y: 2.75 },
    { z: 3.56, y: 1.02 },
  ];
  const layer4Mesh = new THREE.Mesh(
    buildDrapedCanopyGeometry(eastEdgeX, westEdgeX, layer4Profile, 40, 0.026, 5.2, 2.4),
    tachashMat,
  );
  layer4Mesh.name = 'covering-tachash-hide';
  layer4Mesh.castShadow = true;
  layer4Mesh.receiveShadow = true;
  roofGroup.add(layer4Mesh);

  // 서쪽 후면 해달 가죽 경사 덮개 마감 (서쪽 벽을 바깥으로 부드럽게 덮음)
  const westFlapGeo = new THREE.PlaneGeometry(w + 2.4, 4.25, 16, 8);
  const wfPos = westFlapGeo.attributes.position;
  for (let i = 0; i < wfPos.count; i++) {
    const lx = wfPos.getX(i);
    const ly = wfPos.getY(i);
    const vNorm = (2.125 - ly) / 4.25; // 0(지붕) -> 1(하단)
    // 위는 좁고 아래로 갈수록 천막 경사에 맞춰 넓어지며 살짝 바깥(-X)으로 기울어짐
    const widthScale = 0.74 + 0.28 * vNorm;
    wfPos.setXYZ(i, lx * widthScale, ly, vNorm * 0.75 + Math.sin(lx * 2.5) * 0.03);
  }
  westFlapGeo.computeVertexNormals();
  const westFlap = new THREE.Mesh(westFlapGeo, tachashMat);
  westFlap.rotation.y = -Math.PI / 2;
  westFlap.position.set(westEdgeX, 3.0, 0);
  westFlap.castShadow = true;
  roofGroup.add(westFlap);

  // 6. 장막 줄과 청동 말뚝 (동쪽 앞부터 서쪽 끝까지 양측 전체 + 서쪽 후면 균등 고정)
  const ropeGroup = new THREE.Group();
  ropeGroup.name = 'tabernacle-guy-ropes';

  const sideStakeCount = 10;
  for (let i = 0; i < sideStakeCount; i++) {
    const x = THREE.MathUtils.lerp(eastEdgeX - 0.1, westEdgeX + 0.1, i / (sideStakeCount - 1));
    for (const dir of [-1, 1]) {
      addTentGuyRopeAndStake(
        ropeGroup,
        new THREE.Vector3(x, 1.04, dir * 3.54),
        new THREE.Vector3(x, 0.02, dir * 4.35),
        ropeMat,
        bronzeSocketMat,
      );
    }
  }
  // 서쪽 후면 줄·말뚝
  for (const z of [-2.4, -0.8, 0.8, 2.4]) {
    addTentGuyRopeAndStake(
      ropeGroup,
      new THREE.Vector3(TABERNACLE.westX - 1.08, 0.92, z),
      new THREE.Vector3(TABERNACLE.westX - 1.95, 0.02, z),
      ropeMat,
      bronzeSocketMat,
    );
  }
  roofGroup.add(ropeGroup);

  group.add(roofGroup);

  // 7. 내부 조명 (성소 은은한 금빛 + 지성소 임재 광채)
  const holyLight = new THREE.PointLight(0xffcb74, 2.2, 14, 1.4);
  holyLight.position.set(TABERNACLE.holyCenterX, 3.1, 0.5);
  group.add(holyLight);

  const shekinahLight = new THREE.PointLight(0xffe7a8, 2.4, 10, 1.5);
  shekinahLight.position.set(TABERNACLE.mostHolyCenterX, 2.5, 0);
  group.add(shekinahLight);

  // 성소 문 & 지성소 휘장 개폐 상태 및 부드러운 접힘 애니메이션
  let holyDoorTargetOpen = false;
  let holyDoorProgress = 0;
  let innerVeilTargetOpen = false;
  let innerVeilProgress = 0;

  const applyCurtainPose = (
    leftPivot: THREE.Group,
    rightPivot: THREE.Group,
    progress: number,
    openWidthScale: number,
  ) => {
    const eased = progress * progress * (3 - 2 * progress);
    const widthScale = THREE.MathUtils.lerp(1, openWidthScale, eased);
    const pleatDepth = THREE.MathUtils.lerp(1, 2.2, eased);
    leftPivot.scale.set(pleatDepth, 1, widthScale);
    rightPivot.scale.set(pleatDepth, 1, widthScale);
  };

  const updateDoors = (delta: number): void => {
    const nextHoly = stepGateProgress(holyDoorProgress, holyDoorTargetOpen, delta);
    if (nextHoly !== holyDoorProgress) {
      holyDoorProgress = nextHoly;
      applyCurtainPose(holyLeftPivot, holyRightPivot, holyDoorProgress, 0.62);
    }
    const nextVeil = stepGateProgress(innerVeilProgress, innerVeilTargetOpen, delta);
    if (nextVeil !== innerVeilProgress) {
      innerVeilProgress = nextVeil;
      applyCurtainPose(veilLeftPivot, veilRightPivot, innerVeilProgress, 0.66);
    }
  };

  return {
    group,
    toggleHolyDoor: () => {
      holyDoorTargetOpen = !holyDoorTargetOpen;
      return holyDoorTargetOpen;
    },
    isHolyDoorOpen: () => holyDoorTargetOpen,
    isHolyDoorPassable: () => holyDoorProgress > 0.55,
    toggleInnerVeil: () => {
      innerVeilTargetOpen = !innerVeilTargetOpen;
      return innerVeilTargetOpen;
    },
    isInnerVeilOpen: () => innerVeilTargetOpen,
    isInnerVeilPassable: () => innerVeilProgress > 0.55,
    updateDoors,
  };
}
