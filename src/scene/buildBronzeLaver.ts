import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';
import type { BronzeMaterials } from './buildBronzeAltar.ts';

const BOWL_BOTTOM_Y = 0.24;
const BOWL_RIM_BASE_Y = 0.78;
const BOWL_FLAT_R = 0.14;
const BOWL_OUTER_R = 0.72;
const WALL_THICKNESS = 0.028;

export function bowlOuterY(r: number): number {
  if (r <= BOWL_FLAT_R) return BOWL_BOTTOM_Y;
  const t = Math.min(1, (r - BOWL_FLAT_R) / (BOWL_OUTER_R - BOWL_FLAT_R));
  return BOWL_BOTTOM_Y + (BOWL_RIM_BASE_Y - BOWL_BOTTOM_Y) * Math.pow(t, 1.55);
}

function createWaterBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let r = 8; r < size / 2; r += 10) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}

export function scaleGeometryUV(geometry: THREE.BufferGeometry, uScale: number, vScale: number): void {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
  }
  uv.needsUpdate = true;
}

export function buildBronzeLaver(bronze: BronzeMaterials): THREE.Group {
  const laverCfg = FURNISHINGS.laver;
  const { colorTex, roughTex } = bronze;

  // 레퍼런스 이미지의 따뜻하고 광택 있는 두드린 동(Copper-Bronze) 재질
  const copperPolishedMat = new THREE.MeshStandardMaterial({
    color: 0xee9664,
    map: colorTex,
    roughnessMap: roughTex,
    metalness: 0.88,
    roughness: 0.22,
  });

  const copperStandMat = new THREE.MeshStandardMaterial({
    color: 0xe28654,
    map: colorTex,
    roughnessMap: roughTex,
    metalness: 0.86,
    roughness: 0.26,
  });

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0b86b8,
    bumpMap: createWaterBumpTexture(),
    bumpScale: 0.003,
    metalness: 0.12,
    roughness: 0.08,
    transparent: true,
    opacity: 0.9,
  });

  const laverGroup = new THREE.Group();
  laverGroup.name = 'bronzeLaver';
  laverGroup.position.set(laverCfg.pos.x, 0, laverCfg.pos.z);

  const SEGMENTS = 64;
  const BASE_SIZE = 1.08;
  const BASE_H = 0.036;
  const HALF_DIAG = (BASE_SIZE * Math.SQRT2) / 2 - 0.016;
  const CRADLE_PEAK_Y = 0.768;
  const FIN_THICKNESS = 0.026;

  // (1) 사각 동판 바닥 받침대
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(BASE_SIZE, BASE_H, BASE_SIZE), copperStandMat);
  basePlate.position.y = BASE_H / 2;
  basePlate.castShadow = basePlate.receiveShadow = true;
  laverGroup.add(basePlate);

  // (2) 대각선 X자 오목 받침 날개 2장 교차 (4모서리에서 대야를 감싸 지지)
  const finShape = new THREE.Shape();
  finShape.moveTo(-HALF_DIAG, BASE_H);
  finShape.lineTo(HALF_DIAG, BASE_H);
  finShape.lineTo(HALF_DIAG, CRADLE_PEAK_Y);

  const samples = 48;
  for (let i = 0; i <= samples; i++) {
    const x = HALF_DIAG - (i / samples) * (HALF_DIAG * 2);
    const y = Math.min(CRADLE_PEAK_Y, bowlOuterY(Math.abs(x)) - 0.002);
    finShape.lineTo(x, y);
  }
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: FIN_THICKNESS, bevelEnabled: false });
  finGeo.translate(0, 0, -FIN_THICKNESS / 2);

  for (const rotY of [Math.PI / 4, -Math.PI / 4]) {
    const fin = new THREE.Mesh(finGeo, copperStandMat);
    fin.rotation.y = rotY;
    fin.castShadow = fin.receiveShadow = true;
    laverGroup.add(fin);
  }

  // (3) 넓고 둥근 청동 물두멍 대야 + 상단 말린 테두리(Rolled Rim)
  const bowlPts: THREE.Vector2[] = [new THREE.Vector2(0.001, BOWL_BOTTOM_Y)];
  const profileSteps = 22;
  for (let i = 0; i <= profileSteps; i++) {
    const r = BOWL_FLAT_R + (i / profileSteps) * (BOWL_OUTER_R - BOWL_FLAT_R);
    bowlPts.push(new THREE.Vector2(r, bowlOuterY(r)));
  }
  // 상단 둥근 말린 테두리
  bowlPts.push(
    new THREE.Vector2(0.746, 0.802),
    new THREE.Vector2(0.752, 0.826),
    new THREE.Vector2(0.734, 0.844),
    new THREE.Vector2(0.706, 0.842),
    new THREE.Vector2(0.688, 0.82),
  );
  // 대야 내부 오목면
  for (let i = profileSteps; i >= 0; i--) {
    const r = BOWL_FLAT_R + (i / profileSteps) * (BOWL_OUTER_R - BOWL_FLAT_R);
    const innerR = Math.max(0.001, r - WALL_THICKNESS);
    bowlPts.push(new THREE.Vector2(innerR, bowlOuterY(r) + 0.026));
  }
  bowlPts.push(new THREE.Vector2(0.001, BOWL_BOTTOM_Y + 0.026));

  const basinGeo = new THREE.LatheGeometry(bowlPts, SEGMENTS);
  scaleGeometryUV(basinGeo, 3.0, 1.5);
  const basin = new THREE.Mesh(basinGeo, copperPolishedMat);
  basin.castShadow = basin.receiveShadow = true;
  laverGroup.add(basin);

  // (4) 푸른 수면 (대야 상단 가까이 가득 찬 물)
  const waterGeo = new THREE.CircleGeometry(0.682, SEGMENTS);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0.77;
  laverGroup.add(water);

  return laverGroup;
}
