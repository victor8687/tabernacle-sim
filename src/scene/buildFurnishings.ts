import * as THREE from 'three';
import { FURNISHINGS } from '../config/dimensions.ts';
import { buildBronzeAltar, createBronzeMaterials } from './buildBronzeAltar.ts';
import { buildBronzeLaver } from './buildBronzeLaver.ts';

export interface FurnishingsRefs {
  group: THREE.Group;
  altarFlameGroup: THREE.Group;
}

function addCarryingPoles(
  parent: THREE.Group,
  length: number,
  offsetZ: number,
  heightY: number,
  mat: THREE.Material,
  alongZ = false,
): void {
  const poleGeo = new THREE.CylinderGeometry(0.035, 0.035, length, 8);
  for (const dir of [-1, 1]) {
    const pole = new THREE.Mesh(poleGeo, mat);
    if (alongZ) {
      pole.rotation.x = Math.PI / 2;
      pole.position.set(dir * offsetZ, heightY, 0);
    } else {
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, heightY, dir * offsetZ);
    }
    pole.castShadow = true;
    parent.add(pole);
  }
}

export function buildFurnishings(): FurnishingsRefs {
  const group = new THREE.Group();
  group.name = 'furnishings';

  const bronze = createBronzeMaterials();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3b647, roughness: 0.25, metalness: 0.9 });
  const breadMat = new THREE.MeshStandardMaterial({ color: 0xd49c56, roughness: 0.85 });

  // 1. 번제단 (Bronze Altar: 5×5×3 규빗 = 2.25×2.25×1.35m)
  const { altarGroup, altarFlameGroup } = buildBronzeAltar(bronze);
  group.add(altarGroup);

  // 2. 물두멍 (Bronze Laver — 성경 치수 미기재, 추정치 1.36×1.10m)
  group.add(buildBronzeLaver(bronze));

  // 3. 진설병 상 (Table of Showbread: 2×1×1.5 규빗 = 0.90×0.45×0.675m, 성소 북쪽)
  const tableCfg = FURNISHINGS.tableOfShowbread;
  const tableGroup = new THREE.Group();
  tableGroup.position.set(tableCfg.pos.x, 0, tableCfg.pos.z);

  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(tableCfg.sizeX, 0.08, tableCfg.sizeZ), goldMat);
  tabletop.position.y = tableCfg.height - 0.04;
  tabletop.castShadow = true;
  tableGroup.add(tabletop);

  const legGeo = new THREE.BoxGeometry(0.055, tableCfg.height - 0.06, 0.055);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, goldMat);
      leg.position.set(sx * (tableCfg.sizeX / 2 - 0.05), (tableCfg.height - 0.06) / 2, sz * (tableCfg.sizeZ / 2 - 0.05));
      tableGroup.add(leg);
    }
  }
  // 떡 12개 (2줄 × 6개 쌓임)
  const loafGeo = new THREE.CylinderGeometry(0.075, 0.08, 0.032, 12);
  for (const rowX of [-0.18, 0.18]) {
    for (let i = 0; i < 6; i++) {
      const loaf = new THREE.Mesh(loafGeo, breadMat);
      loaf.position.set(rowX, tableCfg.height + 0.018 + i * 0.034, 0);
      tableGroup.add(loaf);
    }
  }
  addCarryingPoles(tableGroup, tableCfg.sizeX + 0.6, tableCfg.sizeZ / 2 + 0.06, tableCfg.height * 0.55, goldMat);
  group.add(tableGroup);

  // 4. 금 등잔대 (Golden Lampstand — 추정 높이 1.5m, 성소 남쪽)
  const lampCfg = FURNISHINGS.lampstand;
  const lampGroup = new THREE.Group();
  lampGroup.position.set(lampCfg.pos.x, 0, lampCfg.pos.z);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.12, 16), goldMat);
  lampBase.position.y = 0.06;
  const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, lampCfg.height - 0.12, 12), goldMat);
  mainShaft.position.y = lampCfg.height / 2 + 0.04;
  lampGroup.add(lampBase, mainShaft);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffde6a });
  const addLampCup = (x: number, y: number) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.03, 0.07, 10), goldMat);
    cup.position.set(x, y, 0);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), flameMat);
    fl.position.set(x, y + 0.08, 0);
    lampGroup.add(cup, fl);
  };
  addLampCup(0, lampCfg.height);

  // 좌우 3쌍의 곡선 가지 (총 7등잔)
  const branchConfigs = [
    { span: 0.18, yStart: 0.92 },
    { span: 0.34, yStart: 0.72 },
    { span: 0.5, yStart: 0.52 },
  ];
  for (const cfg of branchConfigs) {
    for (const dir of [-1, 1]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, cfg.yStart, 0),
        new THREE.Vector3(dir * cfg.span, cfg.yStart, 0),
        new THREE.Vector3(dir * cfg.span, lampCfg.height - 0.02, 0),
      );
      const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.022, 8, false), goldMat);
      lampGroup.add(branch);
      addLampCup(dir * cfg.span, lampCfg.height);
    }
  }
  group.add(lampGroup);

  // 5. 분향단 (Altar of Incense: 1×1×2 규빗 = 0.45×0.45×0.90m, 휘장 앞 중앙)
  const incCfg = FURNISHINGS.incenseAltar;
  const incGroup = new THREE.Group();
  incGroup.position.set(incCfg.pos.x, 0, incCfg.pos.z);

  const incBody = new THREE.Mesh(new THREE.BoxGeometry(incCfg.sizeX, incCfg.height, incCfg.sizeZ), goldMat);
  incBody.position.y = incCfg.height / 2;
  incBody.castShadow = true;
  incGroup.add(incBody);

  const incHornGeo = new THREE.ConeGeometry(0.04, incCfg.hornHeight, 6);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hMesh = new THREE.Mesh(incHornGeo, goldMat);
      hMesh.position.set(sx * (incCfg.sizeX / 2 - 0.03), incCfg.height + incCfg.hornHeight / 2, sz * (incCfg.sizeZ / 2 - 0.03));
      incGroup.add(hMesh);
    }
  }
  const incCoal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.03, 12),
    new THREE.MeshStandardMaterial({ color: 0x452010, emissive: 0xd45814, emissiveIntensity: 0.7 }),
  );
  incCoal.position.y = incCfg.height + 0.015;
  incGroup.add(incCoal);
  addCarryingPoles(incGroup, incCfg.sizeX + 0.55, incCfg.sizeZ / 2 + 0.05, incCfg.height * 0.65, goldMat);
  group.add(incGroup);

  // 6. 언약궤와 속죄소 (Ark of the Covenant: 2.5×1.5×1.5 규빗 = 1.125×0.675×0.675m, 지성소 중앙)
  const arkCfg = FURNISHINGS.ark;
  const arkGroup = new THREE.Group();
  arkGroup.position.set(arkCfg.pos.x, 0, arkCfg.pos.z);

  const arkChest = new THREE.Mesh(new THREE.BoxGeometry(arkCfg.sizeX, arkCfg.height, arkCfg.sizeZ), goldMat);
  arkChest.position.y = arkCfg.height / 2;
  arkChest.castShadow = true;
  arkGroup.add(arkChest);

  // 속죄소(Mercy Seat) 뚜껑
  const mercySeat = new THREE.Mesh(
    new THREE.BoxGeometry(arkCfg.sizeX + 0.06, 0.07, arkCfg.sizeZ + 0.06),
    goldMat,
  );
  mercySeat.position.y = arkCfg.height + 0.035;
  arkGroup.add(mercySeat);

  // 마주 보는 두 그룹(천사)과 펴진 날개
  for (const dir of [-1, 1]) {
    const cherub = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.34, 10), goldMat);
    torso.position.y = 0.17;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), goldMat);
    head.position.y = 0.39;
    // 앞쪽으로 뻗은 날개
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), goldMat);
    wing.position.set(0, 0.42, -dir * 0.22);
    wing.rotation.x = dir * 0.35;
    cherub.add(torso, head, wing);
    cherub.position.set(0, arkCfg.height + 0.07, dir * (arkCfg.sizeZ / 2 - 0.16));
    arkGroup.add(cherub);
  }
  addCarryingPoles(arkGroup, arkCfg.sizeX + 1.2, arkCfg.sizeZ / 2 + 0.06, arkCfg.height * 0.35, goldMat, false);
  group.add(arkGroup);

  return { group, altarFlameGroup };
}
