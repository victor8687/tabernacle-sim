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
  0x1ea896, 0x1a4ca8, 0xdce8f2, // 2줄: 석류석/터키옥, 남보석, 홍마노/금강석
  0xd96b1f, 0xa8643a, 0x7c369c, // 3줄: 호박, 백마노, 자수정
  0x3ba8b8, 0x2a2f3a, 0x3a7d44, // 4줄: 녹보석, 호마노, 벽옥
] as const;

function addShadow<T extends THREE.Object3D>(obj: T): T {
  obj.castShadow = true;
  obj.receiveShadow = true;
  return obj;
}

function makeLinenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f3efe2';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(180, 168, 140, 0.14)';
  for (let i = 0; i < 256; i += 6) {
    ctx.fillRect(i, 0, 1, 256);
    ctx.fillRect(0, i, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

function makeSashTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f1ead5';
  ctx.fillRect(0, 0, 256, 128);

  const colors = ['#c42b23', '#1d4f8f', '#e0a938', '#6b2c6e', '#f5efde'];
  const cell = 16;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const idx = (Math.floor(x / cell) + Math.floor(y / cell) * 2) % colors.length;
      ctx.fillStyle = colors[idx];
      ctx.fillRect(x, y, cell, cell);
      ctx.fillStyle = 'rgba(255, 240, 190, 0.35)';
      ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
    }
  }
  ctx.fillStyle = '#d49a2a';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 120, 256, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeEphodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // 금실·청색·자색·홍색 격자 직조 에봇 문양
  const palette = ['#e4b23c', '#c63022', '#17548f', '#e8be4a', '#6d2a6b', '#f2e8cc'];
  const cell = 16;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const ix = Math.floor(x / cell);
      const iy = Math.floor(y / cell);
      ctx.fillStyle = palette[(ix + iy * 3) % palette.length];
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = 'rgba(245, 210, 110, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }
  // 가장자리 금색·홍색 테두리
  ctx.strokeStyle = '#c2291f';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);
  ctx.strokeStyle = '#e7b844';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 232, 232);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

function attachWhiteSleeves(anchors: NpcGarmentAnchors, linenMat: THREE.Material): void {
  const pairs: Array<[THREE.Group, THREE.Group]> = [
    [anchors.leftShoulder, anchors.leftElbow],
    [anchors.rightShoulder, anchors.rightElbow],
  ];
  const capGeo = new THREE.SphereGeometry(0.07, 16, 12);
  const upperGeo = new THREE.CylinderGeometry(0.068, 0.072, 0.3, 18);
  const lowerGeo = new THREE.CylinderGeometry(0.068, 0.08, 0.24, 18);

  for (const [shoulder, elbow] of pairs) {
    shoulder.add(addShadow(new THREE.Mesh(capGeo, linenMat)));
    const upper = addShadow(new THREE.Mesh(upperGeo, linenMat));
    upper.position.y = -0.15;
    shoulder.add(upper);

    const lower = addShadow(new THREE.Mesh(lowerGeo, linenMat));
    lower.position.y = -0.125;
    elbow.add(lower);
  }
}

export function attachPriestVestments(anchors: NpcGarmentAnchors, role: NpcRole): void {
  const linenMat = new THREE.MeshStandardMaterial({
    map: makeLinenTexture(),
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8be4a,
    metalness: 0.9,
    roughness: 0.22,
  });

  // 공통: 흰 세마포 긴 소매
  attachWhiteSleeves(anchors, linenMat);

  if (role === 'priest') {
    const sashMat = new THREE.MeshStandardMaterial({
      map: makeSashTexture(),
      roughness: 0.72,
      side: THREE.DoubleSide,
    });

    // 흰 세마포 긴 속옷(케토네트)
    const upperTunic = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.175, 0.42, 24), linenMat));
    upperTunic.scale.set(1.08, 1, 0.78);
    upperTunic.position.y = 1.25;
    anchors.root.add(upperTunic);

    const lowerTunic = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.265, 0.93, 28), linenMat));
    lowerTunic.scale.set(1.06, 1, 0.82);
    lowerTunic.position.y = 0.585;
    anchors.root.add(lowerTunic);

    // 수놓은 제사장 허리띠(아브네트) + 우측으로 길게 드리운 자락
    const belt = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.184, 0.13, 28), sashMat));
    belt.scale.set(1.08, 1, 0.83);
    belt.position.y = 1.03;
    anchors.root.add(belt);

    const sashTail = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.022), sashMat));
    sashTail.position.set(-0.185, 0.72, 0.095);
    sashTail.rotation.set(0.06, -0.35, -0.05);
    anchors.root.add(sashTail);

    // 제사장 흰 세마포 관(미그바아트) + 양옆으로 드리워진 천
    const cap = addShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.108, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), linenMat),
    );
    cap.scale.set(0.92, 0.96, 1.06);
    cap.position.set(0, 0.082, -0.004);
    anchors.headPivot.add(cap);

    const headBand = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.017, 10, 24), linenMat));
    headBand.rotation.x = Math.PI / 2;
    headBand.scale.set(0.92, 1.06, 1);
    headBand.position.set(0, 0.104, -0.002);
    anchors.headPivot.add(headBand);

    const sideDrape = addShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.098, 0.125, 0.21, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3),
        linenMat,
      ),
    );
    sideDrape.position.set(0, -0.005, -0.008);
    anchors.headPivot.add(sideDrape);
    return;
  }

  // === 대제사장 복장 (출애굽기 28장) ===
  const blueRobeMat = new THREE.MeshStandardMaterial({
    color: 0x106ea4,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  const blueCordMat = new THREE.MeshStandardMaterial({ color: 0x155d94, roughness: 0.65 });
  const ephodMat = new THREE.MeshStandardMaterial({
    map: makeEphodTexture(),
    roughness: 0.62,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb82420, roughness: 0.55 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x67286e, roughness: 0.55 });
  const onyxMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.3, roughness: 0.18 });

  // (1) 하단에 살짝 보이는 흰 세마포 속옷 밑단
  const underHem = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.26, 0.12, 24), linenMat));
  underHem.scale.set(1.05, 1, 0.82);
  underHem.position.y = 0.16;
  anchors.root.add(underHem);

  // (2) 청색 에봇 받침 겉옷(메을)
  const blueUpper = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.42, 24), blueRobeMat));
  blueUpper.scale.set(1.08, 1, 0.8);
  blueUpper.position.y = 1.25;
  anchors.root.add(blueUpper);

  const blueLower = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.87, 28), blueRobeMat));
  blueLower.scale.set(1.06, 1, 0.82);
  blueLower.position.y = 0.615;
  anchors.root.add(blueLower);

  // 청색 겉옷 밑단 금 방울 & 석류 장식
  const bellGeo = new THREE.ConeGeometry(0.012, 0.026, 8);
  const pomGeo = new THREE.SphereGeometry(0.015, 8, 8);
  const hemCount = 20;
  for (let i = 0; i < hemCount; i++) {
    const a = (i / hemCount) * Math.PI * 2;
    const x = Math.cos(a) * 0.278 * 1.06;
    const z = Math.sin(a) * 0.278 * 0.82;
    if (i % 2 === 0) {
      const bell = new THREE.Mesh(bellGeo, goldMat);
      bell.position.set(x, 0.17, z);
      anchors.root.add(bell);
    } else {
      const pom = new THREE.Mesh(pomGeo, i % 4 === 1 ? crimsonMat : purpleMat);
      pom.position.set(x, 0.17, z);
      anchors.root.add(pom);
    }
  }

  // (3) 금·청·자·홍색 에봇(앞 좌우 분할 자락 + 뒤 통판 + 허리띠·매듭 + 어깨받이)
  const backEphod = addShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.278, 0.8, 20, 1, true, Math.PI * 0.62, Math.PI * 0.76),
      ephodMat,
    ),
  );
  backEphod.scale.set(1.08, 1, 0.84);
  backEphod.position.y = 0.65;
  anchors.root.add(backEphod);

  for (const [thetaStart, thetaLen] of [
    [0.14, 0.56],
    [-0.7, 0.56],
  ]) {
    const frontApron = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.276, 0.78, 14, 1, true, thetaStart, thetaLen), ephodMat),
    );
    frontApron.scale.set(1.08, 1, 0.84);
    frontApron.position.y = 0.65;
    anchors.root.add(frontApron);
  }

  // 에봇 허리띠 + 앞 매듭
  const ephodBelt = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.192, 0.095, 28), ephodMat));
  ephodBelt.scale.set(1.09, 1, 0.84);
  ephodBelt.position.y = 1.04;
  anchors.root.add(ephodBelt);

  const knot = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), ephodMat));
  knot.scale.set(1.2, 0.9, 0.7);
  knot.position.set(0, 1.04, 0.168);
  anchors.root.add(knot);

  // 좌우 어깨받이 끈(앞 가슴 → 어깨 → 등 허리) + 호마노 보석 2개
  for (const side of [-1, 1]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.105, 1.38, 0.155),
      new THREE.Vector3(side * 0.12, 1.475, 0.02),
      new THREE.Vector3(side * 0.115, 1.44, -0.125),
      new THREE.Vector3(side * 0.095, 1.06, -0.158),
    ]);
    const strap = addShadow(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 18, 0.022, 6, false), ephodMat));
    strap.scale.set(1.25, 1, 0.96);
    anchors.root.add(strap);

    // 어깨 위 금테 + 호마노 보석
    const setting = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.014, 14), goldMat));
    setting.position.set(side * 0.12, 1.488, 0.015);
    anchors.root.add(setting);

    const onyx = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), onyxMat);
    onyx.scale.set(1, 0.5, 1.15);
    onyx.position.set(side * 0.12, 1.496, 0.015);
    anchors.root.add(onyx);
  }

  // (4) 판결 흉패(호센) — 12보석(4줄 × 3열) + 금 사슬 + 청색 끈
  const plateGroup = new THREE.Group();
  plateGroup.position.set(0, 1.29, 0.168);
  plateGroup.rotation.x = -0.06;
  anchors.root.add(plateGroup);

  const plateBack = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.195, 0.02), crimsonMat));
  plateGroup.add(plateBack);

  const frameBorder = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.205, 0.014), goldMat));
  frameBorder.position.z = -0.004;
  plateGroup.add(frameBorder);

  const bezelGeo = new THREE.BoxGeometry(0.044, 0.036, 0.01);
  const gemGeo = new THREE.BoxGeometry(0.032, 0.024, 0.012);
  BREASTPLATE_GEM_COLORS.forEach((hex, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const gx = (col - 1) * 0.056;
    const gy = (1.5 - row) * 0.043;

    const bezel = new THREE.Mesh(bezelGeo, goldMat);
    bezel.position.set(gx, gy, 0.01);
    plateGroup.add(bezel);

    const gem = new THREE.Mesh(
      gemGeo,
      new THREE.MeshStandardMaterial({ color: hex, metalness: 0.25, roughness: 0.16 }),
    );
    gem.position.set(gx, gy, 0.013);
    plateGroup.add(gem);
  });

  // 흉패 상단 금 사슬 & 하단 청색 끈
  for (const side of [-1, 1]) {
    const chainCurve = new THREE.LineCurve3(
      new THREE.Vector3(side * 0.088, 1.385, 0.168),
      new THREE.Vector3(side * 0.12, 1.488, 0.03),
    );
    anchors.root.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 6, 0.006, 6, false), goldMat));

    const cordCurve = new THREE.LineCurve3(
      new THREE.Vector3(side * 0.088, 1.195, 0.166),
      new THREE.Vector3(side * 0.165, 1.075, 0.115),
    );
    anchors.root.add(new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 6, 0.006, 6, false), blueCordMat));
  }

  // (5) 대제사장 흰 터번 관(미츠네페트) + 순금 패(치츠) + 뒤로 묶은 청색 끈
  const turban = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 18), linenMat));
  turban.scale.set(1.06, 0.76, 1.08);
  turban.position.set(0, 0.138, -0.005);
  anchors.headPivot.add(turban);

  const goldPlate = addShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.032, 20, 1, true, -0.52, 1.04), goldMat),
  );
  goldPlate.position.set(0, 0.112, -0.002);
  anchors.headPivot.add(goldPlate);

  // 이마에서 정수리를 넘어 뒤통수로 묶이는 청색 끈 + 매듭
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.126, 0.116),
    new THREE.Vector3(0, 0.232, 0.01),
    new THREE.Vector3(0, 0.12, -0.125),
    new THREE.Vector3(0, 0.045, -0.115),
  ]);
  anchors.headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 18, 0.009, 6, false), blueCordMat));

  const backTie = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), blueCordMat);
  backTie.position.set(0, 0.055, -0.115);
  anchors.headPivot.add(backTie);
}
