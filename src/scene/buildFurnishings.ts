import * as THREE from 'three';
import { buildArk } from './buildArk.ts';
import { buildBronzeAltar, createBronzeMaterials } from './buildBronzeAltar.ts';
import { buildBronzeLaver } from './buildBronzeLaver.ts';
import { buildIncenseAltar, type SmokePuff } from './buildIncenseAltar.ts';
import { buildLampstand } from './buildLampstand.ts';
import { buildTableOfShowbread } from './buildTableOfShowbread.ts';

export interface FurnishingsRefs {
  group: THREE.Group;
  altarFlameGroup: THREE.Group;
  lampFlameGroups: THREE.Group[];
  incenseSmokePuffs: SmokePuff[];
}

export function buildFurnishings(): FurnishingsRefs {
  const group = new THREE.Group();
  group.name = 'furnishings';

  const bronze = createBronzeMaterials();

  // 1. 번제단 (Bronze Altar: 5×5×3 규빗 = 2.25×2.25×1.35m)
  const { altarGroup, altarFlameGroup } = buildBronzeAltar(bronze);
  group.add(altarGroup);

  // 2. 물두멍 (Bronze Laver — 성경 치수 미기재, 추정치 1.36×1.10m)
  group.add(buildBronzeLaver(bronze));

  // 3. 진설병 상 (Table of Showbread: 2×1×1.5 규빗 = 0.90×0.45×0.675m, 성소 북쪽)
  group.add(buildTableOfShowbread());

  // 4. 금 등잔대 (Golden Lampstand — 출 25:31-37 2단 플루티드 밑판, 살구꽃 잔 22개, 7등잔, 성소 남쪽)
  const { lampGroup, flameGroups: lampFlameGroups } = buildLampstand();
  group.add(lampGroup);

  // 5. 분향단 (Altar of Incense: 1×1×2 규빗 = 0.45×0.45×0.90m, 휘장 앞 중앙)
  const { incenseGroup, smokePuffs: incenseSmokePuffs } = buildIncenseAltar();
  group.add(incenseGroup);

  // 6. 언약궤와 속죄소 (Ark of the Covenant: 2.5×1.5×1.5 규빗 = 1.125×0.675×0.675m, 지성소 중앙)
  group.add(buildArk());

  return { group, altarFlameGroup, lampFlameGroups, incenseSmokePuffs };
}
