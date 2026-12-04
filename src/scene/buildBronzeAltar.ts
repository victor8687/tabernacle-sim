import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';

export interface BronzeMaterials {
  colorTex: THREE.CanvasTexture;
  roughTex: THREE.CanvasTexture;
  bronzeMat: THREE.MeshStandardMaterial;
  bronzeDarkMat: THREE.MeshStandardMaterial;
}

function createBronzeTextures(): { colorTex: THREE.CanvasTexture; roughTex: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#c48361';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 15 + Math.random() * 70;
    const h = 1 + Math.random() * 3;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 220, 195, 0.06)' : 'rgba(65, 30, 15, 0.08)';
    ctx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 250; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 8 + Math.random() * 35;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(95, 50, 28, 0.08)');
    grad.addColorStop(1, 'rgba(95, 50, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1200; i++) {
    const v = 65 + Math.floor(Math.random() * 55);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(Math.random() * size, Math.random() * size, 20 + Math.random() * 50, 2);
  }

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;

  return { colorTex, roughTex };
}

export function createBronzeMaterials(): BronzeMaterials {
  const { colorTex, roughTex } = createBronzeTextures();
  const bronzeMat = new THREE.MeshStandardMaterial({
    map: colorTex,
    roughnessMap: roughTex,
    metalness: 0.85,
    roughness: 0.36,
  });
  const bronzeDarkMat = new THREE.MeshStandardMaterial({
    color: 0xa6694a,
    map: colorTex,
    roughnessMap: roughTex,
    metalness: 0.82,
    roughness: 0.42,
  });
  return { colorTex, roughTex, bronzeMat, bronzeDarkMat };
}

function createMeshTextures(repeatX: number, repeatY: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const step = 32;

  const drawGrid = (ctx: CanvasRenderingContext2D, bg: string, stroke: string) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 14;
    for (let i = -size; i < size * 2; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, size);
      ctx.lineTo(i + size, 0);
      ctx.stroke();
    }
  };

  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = size;
  drawGrid(cCanvas.getContext('2d')!, '#24130b', '#b57452');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = bCanvas.height = size;
  drawGrid(bCanvas.getContext('2d')!, '#000000', '#ffffff');

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return { map, bumpMap };
}

export function buildCurvedHornGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.02, 0.14, 0.0),
    new THREE.Vector3(0.07, 0.27, 0.0),
    new THREE.Vector3(0.15, 0.37, 0.0),
  ]);

  const tubularSegments = 24;
  const radialSegments = 16;
  const baseRadius = 0.072;
  const tipRadius = 0.005;

  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = baseRadius * Math.pow(1 - t, 0.85) + tipRadius * t;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      positions.push(
        pt.x + r * (cos * N.x + sin * B.x),
        pt.y + r * (cos * N.y + sin * B.y),
        pt.z + r * (cos * N.z + sin * B.z),
      );
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildBronzeAltar(
  bronze: BronzeMaterials = createBronzeMaterials(),
): { altarGroup: THREE.Group; altarFlameGroup: THREE.Group } {
  const altarCfg = FURNISHINGS.bronzeAltar;
  const W = altarCfg.sizeX;
  const H = altarCfg.height;
  const HALF_H = H / 2;
  const WALL_T = 0.11;

  const { bronzeMat, bronzeDarkMat } = bronze;

  const lowerMeshTex = createMeshTextures(22, 6);
  const lowerMeshMat = new THREE.MeshStandardMaterial({
    map: lowerMeshTex.map,
    bumpMap: lowerMeshTex.bumpMap,
    bumpScale: 0.015,
    metalness: 0.78,
    roughness: 0.45,
  });

  const innerGrateTex = createMeshTextures(16, 16);
  const innerGrateMat = new THREE.MeshStandardMaterial({
    map: innerGrateTex.map,
    bumpMap: innerGrateTex.bumpMap,
    bumpScale: 0.015,
    metalness: 0.75,
    roughness: 0.48,
  });

  const altarGroup = new THREE.Group();
  altarGroup.name = 'bronzeAltar';
  altarGroup.position.set(altarCfg.pos.x, 0, altarCfg.pos.z);
  // 운반 채가 동-서(±X) 축을 따르도록 90도 회전
  altarGroup.rotation.y = Math.PI / 2;

  // (1) 하단 2단 받침대
  const baseBottom = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.07, 2.48), bronzeMat);
  baseBottom.position.y = 0.035;
  baseBottom.castShadow = baseBottom.receiveShadow = true;
  altarGroup.add(baseBottom);

  const baseTop = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.04, 2.36), bronzeMat);
  baseTop.position.y = 0.09;
  baseTop.castShadow = baseTop.receiveShadow = true;
  altarGroup.add(baseTop);

  // (2) 하부 그물망 외벽 (y = 0.11 ~ 0.675)
  const lowerMeshH = HALF_H - 0.11;
  const lowerMeshBox = new THREE.Mesh(new THREE.BoxGeometry(2.14, lowerMeshH, 2.14), lowerMeshMat);
  lowerMeshBox.position.y = 0.11 + lowerMeshH / 2;
  lowerMeshBox.castShadow = lowerMeshBox.receiveShadow = true;
  altarGroup.add(lowerMeshBox);

  // (3) 중간 청동 띠/턱 + 몰딩
  const bandH = 0.24;
  const midBand = new THREE.Mesh(new THREE.BoxGeometry(2.3, bandH, 2.3), bronzeMat);
  midBand.position.y = HALF_H + bandH / 2;
  midBand.castShadow = midBand.receiveShadow = true;
  altarGroup.add(midBand);

  const midTrim = new THREE.Mesh(new THREE.BoxGeometry(2.33, 0.03, 2.33), bronzeDarkMat);
  midTrim.position.y = HALF_H + bandH;
  altarGroup.add(midTrim);

  // (4) 상단 속이 빈 청동 벽면 4개 + 테두리 립
  const upperWallH = H - HALF_H;
  const upperWallY = HALF_H + upperWallH / 2;
  const wallGeoFB = new THREE.BoxGeometry(W, upperWallH, WALL_T);
  const wallGeoLR = new THREE.BoxGeometry(WALL_T, upperWallH, W - WALL_T * 2);

  const wallEntries: Array<[THREE.BufferGeometry, [number, number, number]]> = [
    [wallGeoFB, [0, upperWallY, W / 2 - WALL_T / 2]],
    [wallGeoFB, [0, upperWallY, -(W / 2 - WALL_T / 2)]],
    [wallGeoLR, [-(W / 2 - WALL_T / 2), upperWallY, 0]],
    [wallGeoLR, [W / 2 - WALL_T / 2, upperWallY, 0]],
  ];
  for (const [geo, pos] of wallEntries) {
    const wall = new THREE.Mesh(geo, bronzeMat);
    wall.position.set(...pos);
    wall.castShadow = wall.receiveShadow = true;
    altarGroup.add(wall);
  }

  const rimT = 0.14;
  const rimH = 0.035;
  const rimFB = new THREE.BoxGeometry(W + 0.06, rimH, rimT);
  const rimLR = new THREE.BoxGeometry(rimT, rimH, W + 0.06 - rimT * 2);
  const rimEntries: Array<[THREE.BufferGeometry, [number, number, number]]> = [
    [rimFB, [0, H - rimH / 2, W / 2 - WALL_T / 2]],
    [rimFB, [0, H - rimH / 2, -(W / 2 - WALL_T / 2)]],
    [rimLR, [-(W / 2 - WALL_T / 2), H - rimH / 2, 0]],
    [rimLR, [W / 2 - WALL_T / 2, H - rimH / 2, 0]],
  ];
  for (const [geo, pos] of rimEntries) {
    const rim = new THREE.Mesh(geo, bronzeMat);
    rim.position.set(...pos);
    altarGroup.add(rim);
  }

  // (5) 내부 놋그물 (절반 높이 0.675m)
  const innerSize = W - WALL_T * 2;
  const innerGrate = new THREE.Mesh(new THREE.BoxGeometry(innerSize, 0.03, innerSize), innerGrateMat);
  innerGrate.position.y = HALF_H + 0.015;
  innerGrate.receiveShadow = true;
  altarGroup.add(innerGrate);

  // (6) 네 모퉁이 곡선 청동 뿔
  const hornGeo = buildCurvedHornGeometry();
  const cornerOffset = W / 2 - WALL_T / 2;
  const hornConfigs = [
    { x: cornerOffset, z: cornerOffset, rotY: -Math.PI / 4 },
    { x: -cornerOffset, z: cornerOffset, rotY: (-3 * Math.PI) / 4 },
    { x: -cornerOffset, z: -cornerOffset, rotY: (3 * Math.PI) / 4 },
    { x: cornerOffset, z: -cornerOffset, rotY: Math.PI / 4 },
  ];
  for (const { x, z, rotY } of hornConfigs) {
    const horn = new THREE.Mesh(hornGeo, bronzeMat);
    horn.position.set(x, H - 0.01, z);
    horn.rotation.y = rotY;
    horn.castShadow = true;
    altarGroup.add(horn);
  }

  // (7) 청동 고리 4개 & 운반용 채 2개
  const poleY = 1.02;
  const poleX = W / 2 + 0.065;
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 4.2, 24);
  poleGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.068, 0.016, 12, 24);

  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(poleGeo, bronzeMat);
    pole.position.set(side * poleX, poleY, 0);
    pole.castShadow = true;
    altarGroup.add(pole);

    for (const zPos of [-0.86, 0.86]) {
      const ring = new THREE.Mesh(ringGeo, bronzeDarkMat);
      ring.position.set(side * (W / 2 + 0.04), poleY, zPos);
      ring.castShadow = true;
      altarGroup.add(ring);
    }
  }

  // (8) 내부 그물 위 숯불 + 흔들리는 불꽃
  const embers = new THREE.Mesh(
    new THREE.BoxGeometry(innerSize - 0.24, 0.06, innerSize - 0.24),
    new THREE.MeshStandardMaterial({
      color: 0x3b180c,
      emissive: 0xc2380a,
      emissiveIntensity: 0.9,
      roughness: 0.9,
    }),
  );
  embers.position.y = HALF_H + 0.05;
  altarGroup.add(embers);

  const altarFlameGroup = new THREE.Group();
  altarFlameGroup.position.set(0, HALF_H + 0.08, 0);
  const baseFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.85, 7),
    new THREE.MeshBasicMaterial({ color: 0xff7b1c, transparent: true, opacity: 0.85 }),
  );
  baseFlame.position.y = 0.42;
  altarFlameGroup.add(baseFlame);
  const altarLight = new THREE.PointLight(0xff842c, 2.2, 12, 1.6);
  altarLight.position.y = 0.95;
  altarFlameGroup.add(altarLight);
  altarGroup.add(altarFlameGroup);

  return { altarGroup, altarFlameGroup };
}
