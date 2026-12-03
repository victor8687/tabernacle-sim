import * as THREE from 'three';
import { TABERNACLE } from '../config/dimensions.ts';

function makeVeilTexture(cherubim: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
  grad.addColorStop(0, '#1e3f7a');
  grad.addColorStop(0.33, '#63266a');
  grad.addColorStop(0.66, '#a82323');
  grad.addColorStop(1, '#1e3f7a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 세로 베실 직조 질감
  ctx.fillStyle = 'rgba(246,238,215,0.22)';
  for (let x = 0; x < canvas.width; x += 24) {
    ctx.fillRect(x, 0, 5, canvas.height);
  }
  if (cherubim) {
    // 지성소 휘장 금빛 그룹(날개) 문양 상징
    ctx.strokeStyle = 'rgba(245,205,105,0.85)';
    ctx.lineWidth = 6;
    for (const cy of [150, 355]) {
      for (const cx of [140, 372]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 42, Math.PI * 0.15, Math.PI * 0.85, true);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 58, cy + 8);
        ctx.quadraticCurveTo(cx, cy - 42, cx + 58, cy + 8);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildTabernacle(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'tabernacle';

  const w = TABERNACLE.width;       // 4.5m (Z)
  const h = TABERNACLE.height;      // 4.5m (Y)
  const halfW = w / 2;              // 2.25m
  const boardThick = 0.14;

  const goldBoardMat = new THREE.MeshStandardMaterial({
    color: 0xd9aa45,
    roughness: 0.34,
    metalness: 0.82,
  });
  const silverBaseMat = new THREE.MeshStandardMaterial({
    color: 0xd0d5dc,
    roughness: 0.28,
    metalness: 0.88,
  });

  // 바닥 구획 (성소 vs 지성소 구분)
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

  // 성소 벽체(북/남, 20규빗) + 지성소 벽체(북/남/서, 10규빗) — 금으로 싼 널판 + 은받침
  const holyWalls = new THREE.Group();
  for (const dir of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(TABERNACLE.holyLength, h, boardThick), goldBoardMat);
    wall.position.set(TABERNACLE.holyCenterX, h / 2, dir * (halfW + boardThick / 2));
    wall.castShadow = true;
    wall.receiveShadow = true;
    holyWalls.add(wall);

    const base = new THREE.Mesh(new THREE.BoxGeometry(TABERNACLE.holyLength, 0.22, boardThick + 0.08), silverBaseMat);
    base.position.set(TABERNACLE.holyCenterX, 0.11, dir * (halfW + boardThick / 2));
    holyWalls.add(base);
  }
  group.add(holyWalls);

  const mostHolyWalls = new THREE.Group();
  for (const dir of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(TABERNACLE.mostHolyLength, h, boardThick), goldBoardMat);
    wall.position.set(TABERNACLE.mostHolyCenterX, h / 2, dir * (halfW + boardThick / 2));
    wall.castShadow = true;
    wall.receiveShadow = true;
    mostHolyWalls.add(wall);

    const base = new THREE.Mesh(new THREE.BoxGeometry(TABERNACLE.mostHolyLength, 0.22, boardThick + 0.08), silverBaseMat);
    base.position.set(TABERNACLE.mostHolyCenterX, 0.11, dir * (halfW + boardThick / 2));
    mostHolyWalls.add(base);
  }
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(boardThick, h, w + boardThick * 2), goldBoardMat);
  westWall.position.set(TABERNACLE.westX - boardThick / 2, h / 2, 0);
  westWall.castShadow = true;
  mostHolyWalls.add(westWall);

  const westBase = new THREE.Mesh(new THREE.BoxGeometry(boardThick + 0.08, 0.22, w + boardThick * 2), silverBaseMat);
  westBase.position.set(TABERNACLE.westX - boardThick / 2, 0.11, 0);
  mostHolyWalls.add(westBase);

  group.add(mostHolyWalls);

  // 성막 동쪽 문 (5개 금기둥 + 수놓은 휘장, 1인칭 관람 진입을 위해 중앙 1.6m 열림)
  const entranceMat = new THREE.MeshStandardMaterial({
    map: makeVeilTexture(false),
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const entranceGroup = new THREE.Group();
  const sideCurtainW = (w - 1.6) / 2;
  for (const dir of [-1, 1]) {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, sideCurtainW), entranceMat);
    curtain.position.set(TABERNACLE.eastX, h / 2, dir * (0.8 + sideCurtainW / 2));
    entranceGroup.add(curtain);
  }
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 1.6), entranceMat);
  doorHeader.position.set(TABERNACLE.eastX, h - 0.25, 0);
  entranceGroup.add(doorHeader);

  const pillarGeo = new THREE.CylinderGeometry(0.065, 0.065, h, 10);
  for (let i = 0; i < 5; i++) {
    const z = -halfW + (w / 4) * i;
    if (Math.abs(z) < 0.7) continue; // 중앙 통로 개방
    const pillar = new THREE.Mesh(pillarGeo, goldBoardMat);
    pillar.position.set(TABERNACLE.eastX + 0.08, h / 2, z);
    entranceGroup.add(pillar);
  }
  group.add(entranceGroup);

  // 성소와 지성소 사이 휘장 (4개 금기둥 + 반투명 그룹 수놓은 휘장, 중앙 살짝 열림으로 관람 가능)
  const innerVeilMat = new THREE.MeshStandardMaterial({
    map: makeVeilTexture(true),
    roughness: 0.75,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const innerVeilGroup = new THREE.Group();
  const innerSideW = (w - 1.4) / 2;
  for (const dir of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, innerSideW), innerVeilMat);
    panel.position.set(TABERNACLE.veilX, h / 2, dir * (0.7 + innerSideW / 2));
    innerVeilGroup.add(panel);
  }
  const veilTop = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.75, 1.4), innerVeilMat);
  veilTop.position.set(TABERNACLE.veilX, h - 0.375, 0);
  innerVeilGroup.add(veilTop);

  for (const z of [-halfW + 0.15, -0.75, 0.75, halfW - 0.15]) {
    const p = new THREE.Mesh(pillarGeo, goldBoardMat);
    p.position.set(TABERNACLE.veilX, h / 2, z);
    innerVeilGroup.add(p);
  }
  group.add(innerVeilGroup);

  // 4겹 성막 덮개 (앙장 → 염소털 → 붉은 숫양 가죽 → 해달 가죽)
  const roofGroup = new THREE.Group();
  roofGroup.name = 'tabernacle-roof';
  const centerX = (TABERNACLE.westX + TABERNACLE.eastX) / 2; // -11.25m
  const layers: Array<{ color: number; y: number; pad: number }> = [
    { color: 0x3b4d82, y: h + 0.04, pad: 0.05 }, // 1겹: 가늘게 꼰 베실·청자홍색 앙장
    { color: 0xd9d2c4, y: h + 0.11, pad: 0.16 }, // 2겹: 염소털 휘장
    { color: 0x8e2c26, y: h + 0.18, pad: 0.24 }, // 3겹: 붉은 물들인 숫양 가죽
    { color: 0x5c4f44, y: h + 0.26, pad: 0.34 }, // 4겹: 해달(물개) 가죽 외피
  ];
  for (const layer of layers) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(TABERNACLE.totalLength + layer.pad * 2, 0.06, w + layer.pad * 2),
      new THREE.MeshStandardMaterial({ color: layer.color, roughness: 0.86 }),
    );
    slab.position.set(centerX, layer.y, 0);
    slab.castShadow = true;
    roofGroup.add(slab);
  }
  group.add(roofGroup);

  // 내부 조명 (등잔대 쪽 성소 은은한 금빛 + 지성소 임재 광채)
  const holyLight = new THREE.PointLight(0xffcb74, 2.2, 14, 1.4);
  holyLight.position.set(TABERNACLE.holyCenterX, 3.1, 0.5);
  group.add(holyLight);

  const shekinahLight = new THREE.PointLight(0xffe7a8, 2.4, 10, 1.5);
  shekinahLight.position.set(TABERNACLE.mostHolyCenterX, 2.5, 0);
  group.add(shekinahLight);

  return group;
}
