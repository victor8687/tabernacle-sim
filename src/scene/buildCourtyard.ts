import * as THREE from 'three';
import { COURTYARD } from '../config/dimensions.ts';

const GATE_ANIM_SPEED = 1.8; // 약 0.55초에 걸쳐 부드럽고 경쾌하게 개폐

export interface CourtyardRefs {
  group: THREE.Group;
  gateTargets: THREE.Object3D[];
  toggleGate: () => boolean;
  setGateOpen: (open: boolean) => boolean;
  isGateOpen: () => boolean;
  isGatePassable: () => boolean;
  updateGate: (delta: number) => void;
}

export function isInGateAutoOpenZone(x: number, z: number): boolean {
  const gateX = COURTYARD.length / 2;
  return Math.abs(x - gateX) < 2.8 && Math.abs(z) < COURTYARD.gateWidth / 2 - 0.3;
}

export function isNearGatePromptZone(x: number, z: number): boolean {
  const gateX = COURTYARD.length / 2;
  return Math.abs(x - gateX) < 5.6 && Math.abs(z) < COURTYARD.gateWidth / 2 + 0.8;
}

export function stepGateProgress(current: number, targetOpen: boolean, delta: number): number {
  const target = targetOpen ? 1 : 0;
  if (current === target) return current;
  const dir = target > current ? 1 : -1;
  return THREE.MathUtils.clamp(current + dir * GATE_ANIM_SPEED * delta, 0, 1);
}

function makeGateCurtainTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const cx = W / 2;
  const cy = H / 2;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 기본 바탕 (깊은 청자색)
  ctx.fillStyle = '#1b2b52';
  ctx.fillRect(0, 0, W, H);

  // 1. 좌우 날개 및 상하단 방사형 광선 (청색·자색·홍색·흰 베실)
  const rayCount = 44;
  const maxR = Math.hypot(cx, cy) + 40;
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2;
    const a1 = ((i + 1) / rayCount) * Math.PI * 2;
    const mid = (a0 + a1) / 2;
    const absSin = Math.abs(Math.sin(mid));

    let fill: string;
    if (absSin > 0.72) {
      // 상·하단 중앙 부채꼴: 흰색 / 홍색 / 청색 교차
      const palette = ['#f5efe0', '#b82a22', '#1a3b78', '#f5efe0', '#b82a22'];
      fill = palette[i % palette.length];
    } else if (absSin > 0.42) {
      // 대각선 구역: 깊은 청색과 짙은 홍색/자색 바탕 (위에 흰 종려나무 잎 자수 배치)
      fill = i % 2 === 0 ? '#18346b' : '#7b2228';
    } else {
      // 좌·우측 넓은 날개: 붉은 홍색과 짙은 자색/남색 방사형 띠
      fill = i % 2 === 0 ? '#be2d22' : '#2a1a38';
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * maxR, cy + Math.sin(a0) * maxR);
    ctx.lineTo(cx + Math.cos(a1) * maxR, cy + Math.sin(a1) * maxR);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // 2. 좌우 날개 위 방사형 마름모/지그재그 청·홍 자수 띠 (레퍼런스 좌우 기하학 문양)
  const drawWingDiamonds = (dir: -1 | 1) => {
    const bandXs = [155, 255, 360, 445];
    for (const dx of bandXs) {
      const bx = cx + dir * dx;
      for (let y = 18; y < H - 10; y += 28) {
        ctx.beginPath();
        ctx.moveTo(bx, y - 11);
        ctx.lineTo(bx + dir * 32, y);
        ctx.lineTo(bx, y + 11);
        ctx.lineTo(bx - dir * 24, y);
        ctx.closePath();
        ctx.fillStyle = (Math.floor(y / 28) + Math.floor(dx / 100)) % 2 === 0 ? '#172954' : '#3a1a3d';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(bx, y - 5);
        ctx.lineTo(bx + dir * 16, y);
        ctx.lineTo(bx, y + 5);
        ctx.lineTo(bx - dir * 12, y);
        ctx.closePath();
        ctx.fillStyle = '#c43125';
        ctx.fill();
      }
    }
  };
  drawWingDiamonds(-1);
  drawWingDiamonds(1);

  // 3. 방사형 흰 베실 구분선
  ctx.strokeStyle = '#f5efe0';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
    ctx.stroke();
  }

  // 4. 중앙 좌우 대각선 흰색 종려잎(깃털형) 자수 문양
  const drawFrond = (angleRad: number, length: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);

    ctx.strokeStyle = '#f8f3e6';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();

    for (let d = 36; d < length - 6; d += 11) {
      const leafLen = 10 + (1 - d / length) * 8;
      ctx.lineWidth = 2.6;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + leafLen * 0.72, side * leafLen * 0.68);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const frondAnglesDeg = [-44, -26, -10, 10, 26, 44];
  for (const deg of frondAnglesDeg) {
    const rad = THREE.MathUtils.degToRad(deg);
    const len = Math.abs(deg) > 30 ? 155 : 148;
    drawFrond(rad, len);
    drawFrond(Math.PI - rad, len);
  }

  // 5. 정중앙 흰색 마름모 + 홍색 쐐기 포인트
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 13, cy);
    ctx.lineTo(cx + dir * 42, cy - 14);
    ctx.lineTo(cx + dir * 42, cy + 14);
    ctx.closePath();
    ctx.fillStyle = '#c42d23';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(cx, cy - 28);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx, cy + 28);
  ctx.lineTo(cx - 16, cy);
  ctx.closePath();
  ctx.fillStyle = '#fbf7ec';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#2a182d';
  ctx.stroke();

  // 6. 직조 천 질감 + 가장자리 흰 세마포 테두리
  ctx.fillStyle = 'rgba(255, 248, 232, 0.06)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }
  ctx.strokeStyle = '#f2ead7';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCurtainHalfGeometry(width: number, height: number, uStart: number, uEnd: number): THREE.PlaneGeometry {
  const segX = 24;
  const geo = new THREE.PlaneGeometry(width, height, segX, 4);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  // 천이 자연스럽게 드리워진 미세 주름과 정확한 좌/우 UV 분할
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const t = (x + width / 2) / width; // 0..1
    const fold = Math.sin(t * Math.PI * 10) * 0.025;
    pos.setZ(i, fold);
    uv.setX(i, THREE.MathUtils.lerp(uStart, uEnd, t));
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildCourtyard(): CourtyardRefs {
  const group = new THREE.Group();
  group.name = 'courtyard';

  const halfL = COURTYARD.length / 2; // 22.5
  const halfW = COURTYARD.width / 2;  // 11.25
  const h = COURTYARD.height;         // 2.25
  const gateHalf = COURTYARD.gateWidth / 2; // 4.5

  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee0,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.8 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9b6633, roughness: 0.4, metalness: 0.72 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.25, metalness: 0.85 });

  // 울타리 세마포 벽 (북, 남, 서, 동쪽 양 날개)
  const fenceGroup = new THREE.Group();
  const makeWall = (w: number, x: number, z: number, rotY: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), linenMat);
    mesh.position.set(x, h / 2, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    fenceGroup.add(mesh);
  };

  makeWall(COURTYARD.length, 0, -halfW, 0); // 북쪽
  makeWall(COURTYARD.length, 0, halfW, 0);  // 남쪽
  makeWall(COURTYARD.width, -halfL, 0, Math.PI / 2); // 서쪽

  // 동쪽 양쪽 날개 (각 15규빗 = 6.75m)
  const wingLen = (COURTYARD.width - COURTYARD.gateWidth) / 2;
  makeWall(wingLen, halfL, -(gateHalf + wingLen / 2), Math.PI / 2);
  makeWall(wingLen, halfL, gateHalf + wingLen / 2, Math.PI / 2);

  // 기둥 + 놋받침 + 은머리/갈고리 (5규빗 = 2.25m 간격)
  const pillarGeo = new THREE.CylinderGeometry(0.055, 0.06, h + 0.14, 8);
  const baseGeo = new THREE.BoxGeometry(0.22, 0.14, 0.22);
  const capGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.12, 8);

  const addPillar = (parent: THREE.Group, x: number, z: number) => {
    const p = new THREE.Group();
    const pole = new THREE.Mesh(pillarGeo, woodMat);
    pole.position.y = (h + 0.14) / 2;
    pole.castShadow = true;
    const base = new THREE.Mesh(baseGeo, bronzeMat);
    base.position.y = 0.07;
    const cap = new THREE.Mesh(capGeo, silverMat);
    cap.position.y = h + 0.14;
    p.add(pole, base, cap);
    p.position.set(x, 0, z);
    parent.add(p);
  };

  for (let x = -halfL; x <= halfL + 0.01; x += COURTYARD.pillarSpacing) {
    addPillar(fenceGroup, x, -halfW);
    addPillar(fenceGroup, x, halfW);
  }
  for (let z = -halfW + COURTYARD.pillarSpacing; z < halfW - 0.01; z += COURTYARD.pillarSpacing) {
    addPillar(fenceGroup, -halfL, z);
    if (Math.abs(z) >= gateHalf - 0.01) {
      addPillar(fenceGroup, halfL, z);
    }
  }
  group.add(fenceGroup);

  // 동쪽 문 프레임 (상단 은 가름대 + 출 27:16 문 기둥)
  const gateGroup = new THREE.Group();
  const topRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, COURTYARD.gateWidth + 0.2, 12),
    silverMat,
  );
  topRod.rotation.x = Math.PI / 2;
  topRod.position.set(halfL + 0.05, h + 0.05, 0);
  topRod.castShadow = true;
  gateGroup.add(topRod);

  // 동문 내측 기둥 2개 (양 끝 ±4.5m 기둥과 합쳐 총 4기둥, 중앙 4.5m 개방)
  for (const z of [-2.25, 2.25]) {
    addPillar(gateGroup, halfL - 0.05, z);
  }

  // 동쪽 문 양개형 휘장 (닫힘 시 9.0m 전면 밀폐 → 열림 시 좌우로 접히며 개방)
  const gateMat = new THREE.MeshStandardMaterial({
    map: makeGateCurtainTexture(),
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  // 동문 밖(+X)에서 서쪽(-X)을 바라볼 때: 왼쪽 = +Z(남), 오른쪽 = -Z(북)
  const leftPivot = new THREE.Group();
  leftPivot.position.set(halfL + 0.06, 0, gateHalf);
  leftPivot.rotation.y = Math.PI / 2; // local +X -> world -Z (중앙 방향)
  const leftCurtain = new THREE.Mesh(makeCurtainHalfGeometry(gateHalf, h, 0, 0.5), gateMat);
  leftCurtain.position.set(gateHalf / 2, h / 2, 0);
  leftCurtain.castShadow = true;
  leftCurtain.receiveShadow = true;
  leftPivot.add(leftCurtain);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(halfL + 0.06, 0, -gateHalf);
  rightPivot.rotation.y = Math.PI / 2; // local -X -> world +Z (중앙 방향)
  const rightCurtain = new THREE.Mesh(makeCurtainHalfGeometry(gateHalf, h, 0.5, 1), gateMat);
  rightCurtain.position.set(-gateHalf / 2, h / 2, 0);
  rightCurtain.castShadow = true;
  rightCurtain.receiveShadow = true;
  rightPivot.add(rightCurtain);

  gateGroup.add(leftPivot, rightPivot);
  group.add(gateGroup);

  let gateTargetOpen = false;
  let gateProgress = 0;

  const applyGatePose = () => {
    const eased = gateProgress * gateProgress * (3 - 2 * gateProgress);
    const widthScale = THREE.MathUtils.lerp(1, 0.42, eased);
    const pleatDepth = THREE.MathUtils.lerp(1, 2.3, eased);
    leftPivot.scale.set(widthScale, 1, pleatDepth);
    rightPivot.scale.set(widthScale, 1, pleatDepth);
  };

  const setGateOpen = (open: boolean): boolean => {
    gateTargetOpen = open;
    return gateTargetOpen;
  };

  const toggleGate = (): boolean => setGateOpen(!gateTargetOpen);

  const updateGate = (delta: number): void => {
    const next = stepGateProgress(gateProgress, gateTargetOpen, delta);
    if (next !== gateProgress) {
      gateProgress = next;
      applyGatePose();
    }
  };

  return {
    group,
    gateTargets: [leftCurtain, rightCurtain],
    toggleGate,
    setGateOpen,
    isGateOpen: () => gateTargetOpen,
    isGatePassable: () => gateProgress > 0.55,
    updateGate,
  };
}
