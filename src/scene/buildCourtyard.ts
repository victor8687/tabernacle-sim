import * as THREE from 'three';
import { COURTYARD } from '../config/dimensions.ts';

function makeGateCurtainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // 청색, 자색, 홍색, 가늘게 꼰 베실 줄무늬 패턴 (출 27:16)
  const stripes = ['#efe8d8', '#1d4d8f', '#6b2d6c', '#b52b27', '#efe8d8'];
  const w = canvas.width / 20;
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = stripes[i % stripes.length];
    ctx.fillRect(i * w, 0, w, canvas.height);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let y = 0; y < canvas.height; y += 16) {
    ctx.fillRect(0, y, canvas.width, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCourtyard(): THREE.Group {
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

  // 기둥 + 놋받침 + 은갈고리 (5규빗 = 2.25m 간격)
  const pillarGeo = new THREE.CylinderGeometry(0.055, 0.06, h + 0.12, 8);
  const baseGeo = new THREE.BoxGeometry(0.22, 0.14, 0.22);
  const capGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.12, 8);

  const addPillar = (x: number, z: number) => {
    const p = new THREE.Group();
    const pole = new THREE.Mesh(pillarGeo, woodMat);
    pole.position.y = (h + 0.12) / 2;
    pole.castShadow = true;
    const base = new THREE.Mesh(baseGeo, bronzeMat);
    base.position.y = 0.07;
    const cap = new THREE.Mesh(capGeo, silverMat);
    cap.position.y = h + 0.12;
    p.add(pole, base, cap);
    p.position.set(x, 0, z);
    fenceGroup.add(p);
  };

  for (let x = -halfL; x <= halfL + 0.01; x += COURTYARD.pillarSpacing) {
    addPillar(x, -halfW);
    addPillar(x, halfW);
  }
  for (let z = -halfW + COURTYARD.pillarSpacing; z < halfW - 0.01; z += COURTYARD.pillarSpacing) {
    addPillar(-halfL, z);
    // 동쪽 문 중앙 4.5m 폭은 걸어 들어가기 편하도록 기둥 배치 유지하되 양측 분할
    if (Math.abs(z) >= gateHalf - 0.01) {
      addPillar(halfL, z);
    }
  }
  group.add(fenceGroup);

  // 동쪽 문 휘장 (20규빗 = 9.0m, 1인칭 진입 가능하게 중앙 3.2m 살짝 걷어 열린 형태)
  const gateGroup = new THREE.Group();
  const gateTex = makeGateCurtainTexture();
  const gateMat = new THREE.MeshStandardMaterial({
    map: gateTex,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  const panelW = (COURTYARD.gateWidth - 3.2) / 2; // 좌우 각 2.9m 휘장
  for (const dir of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(panelW, h, 0.07), gateMat);
    panel.position.set(halfL, h / 2, dir * (1.6 + panelW / 2));
    panel.rotation.y = Math.PI / 2;
    panel.castShadow = true;
    gateGroup.add(panel);
  }
  // 상단 드리운 휘장 아치(입구 20규빗 전체를 시각적으로 연결)
  const topValance = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 0.08), gateMat);
  topValance.position.set(halfL, h - 0.18, 0);
  topValance.rotation.y = Math.PI / 2;
  gateGroup.add(topValance);

  // 문 기둥 4개 (출 27:16)
  for (const z of [-gateHalf, -1.6, 1.6, gateHalf]) {
    const pole = new THREE.Mesh(pillarGeo, woodMat);
    pole.position.set(halfL, (h + 0.12) / 2, z);
    const base = new THREE.Mesh(baseGeo, bronzeMat);
    base.position.set(halfL, 0.07, z);
    const cap = new THREE.Mesh(capGeo, silverMat);
    cap.position.set(halfL, h + 0.12, z);
    gateGroup.add(pole, base, cap);
  }

  group.add(gateGroup);

  return group;
}
