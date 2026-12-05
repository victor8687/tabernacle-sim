import * as THREE from 'three';

export type NpcRole = 'priest' | 'high-priest';

export interface NpcGarmentAnchors {
  root: THREE.Group;
  headPivot: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
}

// 출애굽기 28:17~20 판결 흉패 12보석 색상 (4줄 × 3열)
export const BREASTPLATE_GEM_COLORS = [
  0xc81d25, 0xe3b42b, 0x1f8a4c, // 1줄: 홍보석, 황옥, 녹주옥
  0x1ea896, 0x1a4ca8, 0xdce8f2, // 2줄: 석류석/터키옥, 남보석, 금강석
  0xd96b1f, 0xa8643a, 0x7c369c, // 3줄: 호박, 백마노, 자수정
  0x3ba8b8, 0x2a2f3a, 0x3a7d44, // 4줄: 녹보석, 호마노, 벽옥
] as const;

function addShadow<T extends THREE.Object3D>(obj: T): T {
  obj.castShadow = true;
  obj.receiveShadow = true;
  return obj;
}

/** 가는 베실(미백색 세마포) 미세 직조 텍스처 */
function makeLinenTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f5f1e3';
  ctx.fillRect(0, 0, size, size);

  // 세밀한 씨실·날실 직조감
  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(175, 162, 134, 0.13)' : 'rgba(255, 252, 244, 0.14)';
    ctx.fillRect(i, 0, 1, size);
    ctx.fillRect(0, i, size, 1);
  }
  // 미세한 자연 린넨 섬유 결
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = 'rgba(165, 152, 124, 0.08)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 14 + Math.random() * 26, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

/** 대제사장 청색 겉옷(에봇받침) 직조 텍스처 */
function makeBlueRobeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0d56b8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(8, 35, 92, 0.16)' : 'rgba(92, 165, 255, 0.09)';
    ctx.fillRect(i, 0, 1, size);
    ctx.fillRect(0, i, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

/** 일반 제사장 붉은 수놓은 허리띠(아브네트) 텍스처 — 레퍼런스 2 기준 */
function makePriestRedSashTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 깊은 진홍/버건디 베이스 + 가로 천 주름 음영
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#7c121e');
  grad.addColorStop(0.22, '#a81c2b');
  grad.addColorStop(0.42, '#8b1421');
  grad.addColorStop(0.65, '#b62130');
  grad.addColorStop(0.84, '#841320');
  grad.addColorStop(1, '#6f0f19');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 직조 결
  ctx.fillStyle = 'rgba(255, 220, 210, 0.06)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }

  // 레퍼런스 이미지의 섬세한 청·금·미색 마름모 자수 점 문양
  const drawDiamond = (cx: number, cy: number, rx: number, ry: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fill();
  };

  for (let row = 0; row < 4; row++) {
    const cy = 18 + row * 30;
    for (let col = 0; col < 8; col++) {
      const cx = 16 + col * 32 + (row % 2 === 0 ? 0 : 16);
      drawDiamond(cx, cy, 5.5, 4.0, (row + col) % 2 === 0 ? '#24457c' : '#d5a344');
      drawDiamond(cx, cy, 2.5, 1.8, '#f3e7c8');
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * 대제사장 에봇(청색·자색·홍색·가늘게 꼰 베실·금색실) 고전 꽃무늬 브로케이드 텍스처.
 * 레퍼런스 1의 화려한 금·홍·청·자 꽃덩굴 직조 문양과 금색 테두리를 구현.
 */
function makeEphodBrocadeTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 따뜻한 베실·금빛 비단 바탕
  ctx.fillStyle = '#efe2be';
  ctx.fillRect(0, 0, size, size);

  // 바탕 미세 금실 격자
  ctx.strokeStyle = 'rgba(205, 152, 42, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // 반복되는 고전 보태니컬/덩굴 브로케이드 메달리온 (8×8 타일)
  const tile = 64;
  for (let ty = 0; ty < size; ty += tile) {
    for (let tx = 0; tx < size; tx += tile) {
      const cx = tx + tile / 2;
      const cy = ty + tile / 2;
      const alt = ((tx / tile) + (ty / tile)) % 2 === 0;

      // 금색·주황빛 덩굴 아치 프레임
      ctx.strokeStyle = '#d48d22';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, 26, alt ? 0.25 : -0.25, 0, Math.PI * 2);
      ctx.stroke();

      // 홍색/주홍 꽃잎 4장
      ctx.fillStyle = alt ? '#c9331e' : '#b8281c';
      for (let p = 0; p < 4; p++) {
        const a = (p * Math.PI) / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 9, 5.5, a, 0, Math.PI * 2);
        ctx.fill();
      }

      // 청색·자색 작은 잎과 꽃받침
      ctx.fillStyle = alt ? '#1552a6' : '#652675';
      for (let p = 0; p < 4; p++) {
        const a = (p * Math.PI) / 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 6.5, 3.8, a, 0, Math.PI * 2);
        ctx.fill();
      }

      // 중앙 금색·미색 꽃술
      ctx.fillStyle = '#f2c144';
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // 모서리 자색/청색 작은 장식 점
      ctx.fillStyle = alt ? '#69277a' : '#1859b2';
      ctx.beginPath();
      ctx.arc(tx + 4, ty + 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 가장자리 고급 금실·홍색 이중 자수 테두리
  ctx.strokeStyle = '#f6ecd2';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, size - 22, size - 22);
  ctx.strokeStyle = '#cf9224';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.strokeStyle = '#b92a1e';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/** 대제사장 순금패(이마 '여호와께 성결' — קדש ליהוה) 각인 텍스처 */
function makeGoldDiademTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f5c74b');
  grad.addColorStop(0.5, '#ffe17a');
  grad.addColorStop(1, '#d89b28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 상·하 장식선
  ctx.strokeStyle = '#9c6412';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 10, w - 12, h - 20);
  ctx.strokeStyle = '#fff0b2';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 18, w - 28, h - 36);

  // '여호와께 성결' (히브리어 קדש ליהוה) 각인
  ctx.fillStyle = '#7a480a';
  ctx.font = '700 46px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('קדש ליהוה', w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 자연스러운 세로 천 주름(Drapery Pleats)과 정점 AO 음영이 적용된
 * 연속 원통형 로브(속옷·청색 겉옷) 지오메트리 생성.
 */
export function buildPleatedRobeGeometry(
  height: number,
  topRx: number,
  topRz: number,
  botRx: number,
  botRz: number,
  foldCount = 11,
  foldDepth = 0.011,
  arcStart = 0,
  arcLength = Math.PI * 2,
): THREE.BufferGeometry {
  const segV = 24;
  const segU = arcLength >= Math.PI * 1.99 ? 48 : 32;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0(밑단) -> 1(상단)
    const y = (v - 0.5) * height;
    // 아래로 내려갈수록 주름이 풍성하고 자연스럽게 퍼짐
    const spread = Math.pow(1 - v, 0.85);
    const rx = THREE.MathUtils.lerp(botRx, topRx, v);
    const rz = THREE.MathUtils.lerp(botRz, topRz, v);
    const amp = foldDepth * (0.28 + 0.72 * spread);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = arcStart + u * arcLength;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const wave =
        Math.sin(theta * foldCount + v * 1.1) * 0.68 +
        Math.cos(theta * (foldCount + 4) - v * 0.7) * 0.32;
      const rMod = 1 + (wave * amp) / Math.max(0.08, (rx + rz) * 0.5);

      const x = cosT * rx * rMod;
      const z = sinT * rz * rMod;
      positions.push(x, y, z);
      uvs.push(u, v);

      // 주름 골짜기에 부드러운 그림자(Vertex AO)
      const ao = THREE.MathUtils.clamp(0.92 + 0.08 * wave, 0.8, 1.0);
      colors.push(ao, ao, ao);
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

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 일반 제사장용 넓게 퍼지는 흰 세마포 종모양(Bell) 긴 소매 부착.
 */
function attachPriestBellSleeves(anchors: NpcGarmentAnchors, linenMat: THREE.Material): void {
  const pairs: Array<[THREE.Group, THREE.Group]> = [
    [anchors.leftShoulder, anchors.leftElbow],
    [anchors.rightShoulder, anchors.rightElbow],
  ];
  const capGeo = new THREE.SphereGeometry(0.074, 18, 14);
  const upperGeo = buildPleatedRobeGeometry(0.3, 0.072, 0.074, 0.086, 0.088, 7, 0.005);
  // 팔꿈치 아래로 우아하게 퍼지는 넓은 종모양 소매 (레퍼런스 2 기준)
  const lowerBellGeo = buildPleatedRobeGeometry(0.245, 0.082, 0.084, 0.118, 0.112, 8, 0.0075);

  for (const [shoulder, elbow] of pairs) {
    shoulder.add(addShadow(new THREE.Mesh(capGeo, linenMat)));

    const upper = addShadow(new THREE.Mesh(upperGeo, linenMat));
    upper.position.y = -0.15;
    shoulder.add(upper);

    const lower = addShadow(new THREE.Mesh(lowerBellGeo, linenMat));
    lower.position.y = -0.12;
    elbow.add(lower);
  }
}

/**
 * 대제사장용 2중 소매 부착 (레퍼런스 1 기준):
 * - 상완: 짙은 청색 에봇받침 겉옷 반소매 + 소맷단
 * - 하완: 청색 소매 안쪽에서 손목까지 나오는 주름진 흰 세마포 속옷 소매
 */
function attachHighPriestLayeredSleeves(
  anchors: NpcGarmentAnchors,
  blueRobeMat: THREE.Material,
  linenMat: THREE.Material,
  goldMat: THREE.Material,
): void {
  const pairs: Array<[THREE.Group, THREE.Group]> = [
    [anchors.leftShoulder, anchors.leftElbow],
    [anchors.rightShoulder, anchors.rightElbow],
  ];
  const blueCapGeo = new THREE.SphereGeometry(0.076, 18, 14);
  const blueUpperGeo = buildPleatedRobeGeometry(0.285, 0.076, 0.078, 0.088, 0.09, 7, 0.005);
  const cuffTrimGeo = new THREE.TorusGeometry(0.088, 0.0055, 8, 22);
  cuffTrimGeo.rotateX(Math.PI / 2);

  // 청색 소매 아래로 자연스럽게 이어지는 흰 세마포 긴 소매(손목에서 살짝 좁아짐)
  const whiteLowerGeo = buildPleatedRobeGeometry(0.265, 0.068, 0.07, 0.056, 0.058, 7, 0.0045);

  for (const [shoulder, elbow] of pairs) {
    shoulder.add(addShadow(new THREE.Mesh(blueCapGeo, blueRobeMat)));

    const blueUpper = addShadow(new THREE.Mesh(blueUpperGeo, blueRobeMat));
    blueUpper.position.y = -0.145;
    shoulder.add(blueUpper);

    const cuffTrim = new THREE.Mesh(cuffTrimGeo, goldMat);
    cuffTrim.position.y = -0.285;
    shoulder.add(cuffTrim);

    const whiteLower = addShadow(new THREE.Mesh(whiteLowerGeo, linenMat));
    whiteLower.position.y = -0.115;
    elbow.add(whiteLower);
  }
}

/**
 * 일반 제사장(Priest) 복장 조립 — 레퍼런스 2 기준.
 * - 세로 주름 + V-랩 가슴 겹침 깃 + 넓은 종모양 소매의 흰 세마포 긴 속옷
 * - 진홍색 마름모 자수 주름 허리띠와 오른쪽 옆구리로 늘어진 긴 자락
 * - 흰 세마포 관(두건)과 귀 뒤~어깨로 드리운 천 자락
 */
function buildOrdinaryPriestVestments(
  anchors: NpcGarmentAnchors,
  linenMat: THREE.Material,
  linenPlainMat: THREE.Material,
): void {
  const redSashTex = makePriestRedSashTexture();
  const redSashMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(redSashTex ? { map: redSashTex } : { color: 0x9f1826 }),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const hemStitchMat = new THREE.MeshStandardMaterial({
    color: 0x9c8b70,
    roughness: 0.85,
  });

  // 1. 넓은 종모양 흰 세마포 긴 소매
  attachPriestBellSleeves(anchors, linenMat);

  // 2. 상체 + 하체 연속 주름 흰 세마포 속옷(케토네트)
  const upperTunic = addShadow(
    new THREE.Mesh(buildPleatedRobeGeometry(0.43, 0.212, 0.156, 0.192, 0.148, 9, 0.006), linenMat),
  );
  upperTunic.name = 'priestLinenTunic';
  upperTunic.position.y = 1.245;
  anchors.root.add(upperTunic);

  const lowerTunic = addShadow(
    new THREE.Mesh(buildPleatedRobeGeometry(0.95, 0.192, 0.148, 0.278, 0.216, 13, 0.013), linenMat),
  );
  lowerTunic.position.y = 0.575;
  anchors.root.add(lowerTunic);

  // 밑단 은은한 바느질 테두리선(레퍼런스 2 하단 디테일)
  const hemStitch = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.0045, 8, 36), hemStitchMat);
  hemStitch.rotation.x = Math.PI / 2;
  hemStitch.scale.set(1.12, 0.87, 1);
  hemStitch.position.y = 0.14;
  anchors.root.add(hemStitch);

  // 3. 가슴 사선 V-랩(겹침) 깃 + 둥근 목선 테두리
  const neckCollar = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 10, 28), linenPlainMat));
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.scale.set(1.2, 0.86, 1);
  neckCollar.position.set(0, 1.448, 0.012);
  anchors.root.add(neckCollar);

  const wrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.088, 1.438, 0.088),
    new THREE.Vector3(-0.025, 1.325, 0.152),
    new THREE.Vector3(0.068, 1.185, 0.154),
    new THREE.Vector3(0.112, 1.075, 0.135),
  ]);
  const wrapLapel = addShadow(new THREE.Mesh(new THREE.TubeGeometry(wrapCurve, 18, 0.015, 8, false), linenPlainMat));
  wrapLapel.scale.set(1.25, 1, 0.45);
  anchors.root.add(wrapLapel);

  // 4. 붉은 수놓은 허리띠(3겹으로 감긴 주름 형태) + 우측으로 길게 드리운 자락
  const beltGroup = new THREE.Group();
  beltGroup.name = 'priestRedSash';
  for (let i = 0; i < 3; i++) {
    const fold = addShadow(
      new THREE.Mesh(
        new THREE.TorusGeometry(0.188, 0.024, 12, 34),
        redSashMat,
      ),
    );
    fold.rotation.x = Math.PI / 2;
    fold.scale.set(1.09, 0.83, 1.18);
    fold.position.y = 1.005 + i * 0.036;
    fold.rotation.z = (i - 1) * 0.03;
    beltGroup.add(fold);
  }

  // 오른쪽 허리에서 다리 옆선을 따라 우아하게 내려오는 붉은 자락(곡선 천)
  const tailGeo = new THREE.PlaneGeometry(0.115, 0.56, 6, 16);
  const tPos = tailGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const vNorm = (0.28 - y) / 0.56; // 0(허리) -> 1(끝단)
    // 끝으로 갈수록 살짝 넓어지고 부드럽게 휘날림
    const zCurve = Math.sin(vNorm * Math.PI * 1.4) * 0.016 - Math.pow(x / 0.06, 2) * 0.01;
    tPos.setXYZ(i, x * (0.9 + 0.18 * vNorm), y, zCurve);
  }
  tailGeo.computeVertexNormals();
  const sashTail = addShadow(new THREE.Mesh(tailGeo, redSashMat));
  sashTail.position.set(-0.205, 0.72, 0.112);
  sashTail.rotation.set(0.05, -0.52, -0.07);
  beltGroup.add(sashTail);
  anchors.root.add(beltGroup);

  // 5. 흰 세마포 관(미그바아트) + 귀 뒤에서 어깨까지 부드럽게 흘러내리는 천 자락
  const cap = addShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.106, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), linenPlainMat),
  );
  cap.scale.set(0.94, 0.96, 1.06);
  cap.position.set(0, 0.088, -0.004);
  anchors.headPivot.add(cap);

  const headBand = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 12, 28), linenPlainMat));
  headBand.rotation.x = Math.PI / 2;
  headBand.scale.set(0.92, 1.05, 1.12);
  headBand.position.set(0, 0.112, -0.002);
  anchors.headPivot.add(headBand);

  const veilDrape = addShadow(
    new THREE.Mesh(
      buildPleatedRobeGeometry(0.24, 0.098, 0.104, 0.132, 0.125, 7, 0.008, Math.PI * 0.72, Math.PI * 1.56),
      linenMat,
    ),
  );
  veilDrape.position.set(0, -0.015, -0.01);
  anchors.headPivot.add(veilDrape);
}

/**
 * 대제사장(High Priest) 예복 조립 — 출애굽기 28장 & 레퍼런스 1 기준.
 */
function buildHighPriestVestments(
  anchors: NpcGarmentAnchors,
  linenMat: THREE.Material,
  linenPlainMat: THREE.Material,
  goldMat: THREE.Material,
): void {
  const blueTex = makeBlueRobeTexture();
  const blueRobeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(blueTex ? { map: blueTex } : { color: 0x0d56b8 }),
    vertexColors: true,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  const bluePlainMat = new THREE.MeshStandardMaterial({
    color: 0x0d56b8,
    ...(blueTex ? { map: blueTex } : {}),
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  const blueCordMat = new THREE.MeshStandardMaterial({ color: 0x104fa6, roughness: 0.6 });

  const ephodTex = makeEphodBrocadeTexture(1, 1);
  const ephodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(ephodTex ? { map: ephodTex } : { color: 0xd99b2a }),
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.26,
    side: THREE.DoubleSide,
  });
  const ephodPlainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(ephodTex ? { map: ephodTex } : { color: 0xd99b2a }),
    roughness: 0.58,
    metalness: 0.26,
    side: THREE.DoubleSide,
  });
  const ephodBeltTex = makeEphodBrocadeTexture(3, 1);
  const ephodBeltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(ephodBeltTex ? { map: ephodBeltTex } : { color: 0xd99b2a }),
    roughness: 0.56,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });

  const diademTex = makeGoldDiademTexture();
  const diademMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(diademTex ? { map: diademTex } : { color: 0xf0c248 }),
    metalness: 0.88,
    roughness: 0.22,
    side: THREE.DoubleSide,
  });

  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc2221e, roughness: 0.52 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x6a247a, roughness: 0.52 });
  const deepBluePomMat = new THREE.MeshStandardMaterial({ color: 0x154b9e, roughness: 0.52 });
  const onyxMat = new THREE.MeshStandardMaterial({ color: 0x181c22, metalness: 0.32, roughness: 0.14 });

  // 1. 2중 소매 (청색 반소매 아래로 흰 세마포 긴 소매)
  attachHighPriestLayeredSleeves(anchors, blueRobeMat, linenMat, goldMat);

  // 2. 하단 흰 세마포 속옷 밑단 (청색 겉옷 아래로 풍성하게 드러남)
  const underHem = addShadow(
    new THREE.Mesh(buildPleatedRobeGeometry(0.19, 0.258, 0.2, 0.282, 0.222, 13, 0.012), linenMat),
  );
  underHem.name = 'highPriestUndertunic';
  underHem.position.y = 0.185;
  anchors.root.add(underHem);

  // 3. 청색 에봇받침 겉옷(메을) — 자연스러운 세로 주름
  const blueUpper = addShadow(
    new THREE.Mesh(buildPleatedRobeGeometry(0.43, 0.214, 0.158, 0.196, 0.152, 9, 0.006), blueRobeMat),
  );
  blueUpper.name = 'highPriestBlueRobe';
  blueUpper.position.y = 1.245;
  anchors.root.add(blueUpper);

  const blueLower = addShadow(
    new THREE.Mesh(buildPleatedRobeGeometry(0.82, 0.196, 0.152, 0.284, 0.222, 13, 0.013), blueRobeMat),
  );
  blueLower.position.y = 0.635;
  anchors.root.add(blueLower);

  // 청색 겉옷 목선 테두리 & 밑단 금장 테두리
  const blueCollar = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.015, 10, 28), bluePlainMat));
  blueCollar.rotation.x = Math.PI / 2;
  blueCollar.scale.set(1.22, 0.86, 1);
  blueCollar.position.set(0, 1.448, 0.01);
  anchors.root.add(blueCollar);

  const blueHemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.007, 8, 36), goldMat);
  blueHemTrim.rotation.x = Math.PI / 2;
  blueHemTrim.scale.set(1.13, 0.88, 1);
  blueHemTrim.position.y = 0.232;
  anchors.root.add(blueHemTrim);

  // 4. 청색 겉옷 밑단 순금 방울(14개) & 청·자·홍색 석류(14개) 교차 배치 (총 28개)
  const bellGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, 0.028),
      new THREE.Vector2(0.006, 0.022),
      new THREE.Vector2(0.009, 0.012),
      new THREE.Vector2(0.013, 0.002),
      new THREE.Vector2(0.011, 0.0),
    ],
    10,
  );
  const pomGeo = new THREE.SphereGeometry(0.0145, 10, 10);
  const pomCrownGeo = new THREE.ConeGeometry(0.007, 0.009, 5);
  const pomMats = [crimsonMat, purpleMat, deepBluePomMat];
  const hemCount = 28;

  for (let i = 0; i < hemCount; i++) {
    const a = (i / hemCount) * Math.PI * 2;
    const x = Math.cos(a) * 0.288;
    const z = Math.sin(a) * 0.226;

    if (i % 2 === 0) {
      const bell = new THREE.Mesh(bellGeo, goldMat);
      bell.name = 'goldBell';
      bell.position.set(x, 0.202, z);
      anchors.root.add(bell);
    } else {
      const pomGroup = new THREE.Group();
      pomGroup.name = 'pomegranate';
      const pom = new THREE.Mesh(pomGeo, pomMats[Math.floor(i / 2) % pomMats.length]);
      const crown = new THREE.Mesh(pomCrownGeo, goldMat);
      crown.position.y = -0.015;
      crown.rotation.x = Math.PI;
      pomGroup.add(pom, crown);
      pomGroup.position.set(x, 0.214, z);
      anchors.root.add(pomGroup);
    }
  }

  // 5. 브로케이드 에봇 (앞치마 통판 + 등판 + 금실 테두리) — 레퍼런스 1 기준
  // 앞 에봇 상·하 일체형 앞치마 (흉패 아래부터 무릎 아래 y = 0.45 까지 풍성하게 덮음)
  const frontEphod = addShadow(
    new THREE.Mesh(
      buildPleatedRobeGeometry(0.95, 0.205, 0.165, 0.262, 0.21, 9, 0.008, Math.PI * 0.16, Math.PI * 0.68),
      ephodMat,
    ),
  );
  frontEphod.name = 'ephodFront';
  frontEphod.position.y = 0.92;
  anchors.root.add(frontEphod);

  // 뒤 에봇 등판
  const backEphod = addShadow(
    new THREE.Mesh(
      buildPleatedRobeGeometry(0.92, 0.205, 0.165, 0.262, 0.21, 9, 0.008, Math.PI * 1.16, Math.PI * 0.68),
      ephodMat,
    ),
  );
  backEphod.name = 'ephodBack';
  backEphod.position.y = 0.92;
  anchors.root.add(backEphod);

  // 에봇 허리띠(브로케이드 2겹) + 앞 매듭 + 중앙으로 길게 드리운 2갈래 띠 자락 (레퍼런스 1 핵심 디테일!)
  const ephodBelt = addShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.206, 0.095, 32), ephodBeltMat),
  );
  ephodBelt.scale.set(1.09, 1, 0.85);
  ephodBelt.position.y = 1.045;
  anchors.root.add(ephodBelt);

  const beltBorderGeo = new THREE.TorusGeometry(0.194, 0.0055, 8, 32);
  beltBorderGeo.rotateX(Math.PI / 2);
  for (const dy of [-0.046, 0.046]) {
    const trim = new THREE.Mesh(beltBorderGeo, goldMat);
    trim.scale.set(1.13, 0.89, 1);
    trim.position.y = 1.045 + dy;
    anchors.root.add(trim);
  }

  // 앞 매듭
  const knot = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.036), ephodPlainMat));
  knot.position.set(0, 1.045, 0.175);
  knot.rotation.z = 0.08;
  anchors.root.add(knot);

  // 매듭 아래 에봇 중앙을 따라 드리워지는 두 갈래 브로케이드 띠 자락
  for (const dir of [-1, 1]) {
    const tailGeo = new THREE.PlaneGeometry(0.064, 0.54, 4, 14);
    const tp = tailGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      const vn = (0.27 - y) / 0.54;
      // 에봇 치마 경사를 따라 자연스럽게 앞으로 살짝 뻗어나감
      tp.setZ(i, vn * 0.032 + Math.sin(vn * Math.PI) * 0.008);
    }
    tailGeo.computeVertexNormals();
    const tail = addShadow(new THREE.Mesh(tailGeo, ephodPlainMat));
    tail.position.set(dir * 0.038, 0.76, 0.184);
    tail.rotation.z = -dir * 0.05;
    anchors.root.add(tail);
  }

  // 6. 견대 (양 어깨 브로케이드 어깨받이 끈 + 금테 호마노 보석 2개)
  for (const side of [-1, 1]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.112, 1.38, 0.16),
      new THREE.Vector3(side * 0.128, 1.482, 0.02),
      new THREE.Vector3(side * 0.122, 1.445, -0.128),
      new THREE.Vector3(side * 0.1, 1.06, -0.165),
    ]);
    const strap = addShadow(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 22, 0.024, 8, false), ephodPlainMat));
    strap.scale.set(1.3, 1, 0.96);
    anchors.root.add(strap);

    // 금테 필리그리 세팅 + 검은 호마노(Onyx) 보석
    const settingGroup = new THREE.Group();
    settingGroup.name = 'shoulderOnyx';
    settingGroup.position.set(side * 0.128, 1.498, 0.015);
    const outerFrame = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.032, 0.015, 16), goldMat));
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0045, 8, 18), goldMat);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = 0.008;
    const onyx = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 12), onyxMat);
    onyx.scale.set(1.0, 0.48, 1.18);
    onyx.position.y = 0.009;
    settingGroup.add(outerFrame, innerRim, onyx);
    anchors.root.add(settingGroup);
  }

  // 7. 판결 흉패(호센) — 12보석(4줄 × 3열) + 이중 금테 + 4모서리 금고리 + 꼰 금사슬 & 청색 끈
  const plateGroup = new THREE.Group();
  plateGroup.name = 'breastplate';
  plateGroup.position.set(0, 1.295, 0.178);
  plateGroup.rotation.x = -0.05;
  anchors.root.add(plateGroup);

  const plateBack = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.204, 0.21, 0.02), ephodPlainMat));
  plateGroup.add(plateBack);

  const goldFrameOuter = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.214, 0.22, 0.014), goldMat));
  goldFrameOuter.position.z = -0.003;
  plateGroup.add(goldFrameOuter);

  const innerGoldBacking = new THREE.Mesh(new THREE.BoxGeometry(0.184, 0.19, 0.012), goldMat);
  innerGoldBacking.position.z = 0.007;
  plateGroup.add(innerGoldBacking);

  // 4개 모서리 금고리
  const cornerRingGeo = new THREE.TorusGeometry(0.011, 0.003, 8, 14);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const cRing = new THREE.Mesh(cornerRingGeo, goldMat);
      cRing.position.set(sx * 0.104, sy * 0.104, 0.006);
      plateGroup.add(cRing);
    }
  }

  // 12개 보석 (베젤 소켓 + 광택 보석)
  const bezelGeo = new THREE.BoxGeometry(0.048, 0.039, 0.011);
  const gemGeo = new THREE.BoxGeometry(0.035, 0.027, 0.014);
  BREASTPLATE_GEM_COLORS.forEach((hex, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const gx = (col - 1) * 0.056;
    const gy = (1.5 - row) * 0.044;

    const bezel = new THREE.Mesh(bezelGeo, goldMat);
    bezel.position.set(gx, gy, 0.012);
    plateGroup.add(bezel);

    const gem = new THREE.Mesh(
      gemGeo,
      new THREE.MeshStandardMaterial({
        color: hex,
        metalness: 0.22,
        roughness: 0.12,
      }),
    );
    gem.name = 'breastplateGem';
    gem.position.set(gx, gy, 0.016);
    plateGroup.add(gem);
  });

  // 흉패 상단 꼰 금사슬 & 하단 청색 끈
  for (const side of [-1, 1]) {
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.098, 1.395, 0.178),
      new THREE.Vector3(side * 0.122, 1.455, 0.115),
      new THREE.Vector3(side * 0.128, 1.498, 0.032),
    ]);
    anchors.root.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 12, 0.0065, 8, false), goldMat));

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.098, 1.195, 0.175),
      new THREE.Vector3(side * 0.145, 1.135, 0.155),
      new THREE.Vector3(side * 0.178, 1.078, 0.118),
    ]);
    anchors.root.add(new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 10, 0.0065, 8, false), blueCordMat));
  }

  // 8. 대제사장 높은 둥근 흰 베실 관(미츠네페트) + 각인 순금패('여호와께 성결') + 청색 끈
  // 레퍼런스 1처럼 높고 위엄 있게 솟아 뒤로 살짝 기운 둥근 흰 관
  const mitreProfile = [
    new THREE.Vector2(0.094, 0.0),
    new THREE.Vector2(0.112, 0.025),
    new THREE.Vector2(0.124, 0.075),
    new THREE.Vector2(0.122, 0.13),
    new THREE.Vector2(0.104, 0.178),
    new THREE.Vector2(0.068, 0.212),
    new THREE.Vector2(0.024, 0.228),
    new THREE.Vector2(0.001, 0.232),
  ];
  const mitre = addShadow(new THREE.Mesh(new THREE.LatheGeometry(mitreProfile, 30), linenPlainMat));
  mitre.name = 'highPriestMitre';
  mitre.scale.set(0.96, 1.0, 1.06);
  mitre.position.set(0, 0.095, -0.012);
  mitre.rotation.x = -0.18; // 레퍼런스 1처럼 뒤쪽으로 부드럽게 기운 실루엣
  anchors.headPivot.add(mitre);

  // 관 아랫단을 감싸는 흰 천 감김 띠
  const mitreWrap = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.016, 10, 28), linenPlainMat));
  mitreWrap.rotation.x = Math.PI / 2 - 0.12;
  mitreWrap.scale.set(0.95, 1.06, 1);
  mitreWrap.position.set(0, 0.108, -0.004);
  anchors.headPivot.add(mitreWrap);

  // 이마 순금패(치츠 — 'קדש ליהוה' 각인)
  const goldPlate = addShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.11, 0.038, 24, 1, true, -0.64, 1.28), diademMat),
  );
  goldPlate.name = 'holyGoldPlate';
  goldPlate.position.set(0, 0.112, 0.004);
  anchors.headPivot.add(goldPlate);

  // 순금패 양끝에서 뒤통수로 둘러 묶는 청색 끈 + 매듭
  const blueRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.112, 0.088),
    new THREE.Vector3(-0.112, 0.11, 0.0),
    new THREE.Vector3(0, 0.095, -0.118),
    new THREE.Vector3(0.112, 0.11, 0.0),
    new THREE.Vector3(0.072, 0.112, 0.088),
  ]);
  anchors.headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(blueRibbonCurve, 26, 0.007, 8, false), blueCordMat));

  const backTie = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), blueCordMat);
  backTie.position.set(0, 0.095, -0.118);
  anchors.headPivot.add(backTie);
}

export function attachPriestVestments(anchors: NpcGarmentAnchors, role: NpcRole): void {
  const linenTex = makeLinenTexture();
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(linenTex ? { map: linenTex } : { color: 0xf5f1e3 }),
    vertexColors: true,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const linenPlainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(linenTex ? { map: linenTex } : { color: 0xf5f1e3 }),
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xefc048,
    metalness: 0.9,
    roughness: 0.22,
  });

  if (role === 'priest') {
    buildOrdinaryPriestVestments(anchors, linenMat, linenPlainMat);
    return;
  }

  buildHighPriestVestments(anchors, linenMat, linenPlainMat, goldMat);
}
