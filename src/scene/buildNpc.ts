import * as THREE from 'three';
import { attachPriestVestments, type NpcRole } from './buildPriestVestments.ts';

interface FingerJoint {
  base: THREE.Group;
  mid: THREE.Group;
  tip: THREE.Group;
}

interface HandData {
  hand: THREE.Group;
  fingerJoints: FingerJoint[];
  thumbBase: THREE.Group;
  thumbTip: THREE.Group;
}

interface ArmData {
  shoulderPivot: THREE.Group;
  elbowPivot: THREE.Group;
  wristPivot: THREE.Group;
  handData: HandData;
}

function addShadow<T extends THREE.Object3D>(mesh: T): T {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createTeslaLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#24272d';
  ctx.font = '700 44px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const letters = ['T', 'E', 'S', 'L', 'A'];
  letters.forEach((ch, idx) => {
    ctx.fillText(ch, 116 + idx * 70, 66);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildNpc(name = 'npc', role?: NpcRole): THREE.Group {
  const whiteShellMat = new THREE.MeshStandardMaterial({ color: 0xedeff2, metalness: 0.12, roughness: 0.28 });
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1c21, metalness: 0.25, roughness: 0.58 });
  const visorGlassMat = new THREE.MeshStandardMaterial({ color: 0x050608, metalness: 0.88, roughness: 0.07 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x3b4049, metalness: 0.85, roughness: 0.34 });
  const silverMetalMat = new THREE.MeshStandardMaterial({ color: 0xaab2bd, metalness: 0.92, roughness: 0.22 });
  const handAccentMat = new THREE.MeshStandardMaterial({ color: 0xd9dce2, metalness: 0.2, roughness: 0.38 });

  // 전체 키: 1.73m 휴머노이드 베이스
  const robot = new THREE.Group();
  robot.name = name;

  // (A) 골반 & 허리 (y = 0.88 ~ 1.18m)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = 'Pelvis';
  pelvisGroup.position.set(0, 0.95, 0);
  robot.add(pelvisGroup);

  const pelvisCore = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.088, 0.14, 24), matteBlackMat));
  pelvisCore.scale.set(1.22, 1, 0.82);
  pelvisGroup.add(pelvisCore);

  const pelvisFrontPlate = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.055, 8, 16), whiteShellMat));
  pelvisFrontPlate.scale.set(1.15, 1, 0.55);
  pelvisFrontPlate.position.set(0, -0.01, 0.065);
  pelvisGroup.add(pelvisFrontPlate);

  const pelvisBackPlate = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.05, 8, 16), whiteShellMat));
  pelvisBackPlate.scale.set(1.25, 1, 0.55);
  pelvisBackPlate.position.set(0, 0, -0.068);
  pelvisGroup.add(pelvisBackPlate);

  const waistGroup = new THREE.Group();
  waistGroup.name = 'Waist';
  waistGroup.position.set(0, 0.14, 0);
  pelvisGroup.add(waistGroup);

  const spineColumn = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 0.18, 20), matteBlackMat));
  spineColumn.scale.set(1.18, 1, 0.82);
  waistGroup.add(spineColumn);

  for (const side of [-1, 1]) {
    const sideRib = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.095), darkMetalMat));
    sideRib.position.set(side * 0.092, 0, -0.005);
    waistGroup.add(sideRib);

    const piston = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 12), silverMetalMat));
    piston.position.set(side * 0.062, 0.01, 0.055);
    piston.rotation.z = side * -0.14;
    waistGroup.add(piston);
  }

  // (B) 상체 / 흉부 (world y = 1.18 ~ 1.47m)
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'Torso';
  torsoGroup.position.set(0, 0.23, 0);
  waistGroup.add(torsoGroup);

  const chestInner = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.105, 0.27, 28), matteBlackMat));
  chestInner.scale.set(1.24, 1, 0.78);
  torsoGroup.add(chestInner);

  const chestFrontShell = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.175, 32, 24), whiteShellMat));
  chestFrontShell.scale.set(1.06, 0.88, 0.56);
  chestFrontShell.position.set(0, 0.02, 0.048);
  torsoGroup.add(chestFrontShell);

  const chestBackShell = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.165, 32, 24), whiteShellMat));
  chestBackShell.scale.set(1.02, 0.9, 0.54);
  chestBackShell.position.set(0, 0.025, -0.048);
  torsoGroup.add(chestBackShell);

  const collarRing = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 14, 32), matteBlackMat));
  collarRing.rotation.x = Math.PI / 2;
  collarRing.scale.set(1.38, 0.85, 1);
  collarRing.position.set(0, 0.142, 0.005);
  torsoGroup.add(collarRing);

  if (!role) {
    const logoMat = new THREE.MeshStandardMaterial({
      map: createTeslaLogoTexture(),
      transparent: true,
      roughness: 0.35,
      metalness: 0.2,
      depthWrite: false,
    });
    const logoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.184, 0.184, 0.045, 24, 1, true, -0.34, 0.68),
      logoMat,
    );
    logoMesh.scale.set(1, 1, 0.56);
    logoMesh.position.set(0, 0.055, 0.049);
    torsoGroup.add(logoMesh);
  }

  // (C) 목 & 머리 (world y = 1.46 ~ 1.73m)
  const neckPivot = new THREE.Group();
  neckPivot.name = 'NeckPivot';
  neckPivot.position.set(0, 0.155, 0.005);
  torsoGroup.add(neckPivot);

  const neckCore = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.095, 20), matteBlackMat));
  neckCore.position.y = 0.045;
  neckPivot.add(neckCore);

  for (const side of [-1, 1]) {
    const neckRod = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 10), silverMetalMat));
    neckRod.position.set(side * 0.036, 0.042, 0.025);
    neckRod.rotation.z = side * 0.16;
    neckPivot.add(neckRod);
  }

  const headPivot = new THREE.Group();
  headPivot.name = 'HeadPivot';
  headPivot.position.set(0, 0.085, 0.01);
  neckPivot.add(headPivot);

  const headBackShell = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.096, 32, 24), whiteShellMat));
  headBackShell.scale.set(0.84, 1.08, 1.04);
  headBackShell.position.set(0, 0.066, -0.01);
  headPivot.add(headBackShell);

  const headVisor = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.094, 32, 24), visorGlassMat));
  headVisor.scale.set(0.81, 1.03, 0.96);
  headVisor.position.set(0, 0.06, 0.012);
  headPivot.add(headVisor);

  for (const side of [-1, 1]) {
    const earCap = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 20), darkMetalMat));
    earCap.rotation.z = Math.PI / 2;
    earCap.position.set(side * 0.078, 0.058, -0.008);
    headPivot.add(earCap);
  }

  // (D) 팔 & 다관절 손
  const createArticulatedHand = (side: number): HandData => {
    const hand = new THREE.Group();
    hand.name = side > 0 ? 'LeftHand' : 'RightHand';

    const wrist = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.029, 0.028, 16), darkMetalMat));
    wrist.position.y = -0.012;
    hand.add(wrist);

    const palm = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.086, 0.078), matteBlackMat));
    palm.position.set(0, -0.065, 0);
    hand.add(palm);

    const backPlate = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.072, 0.066), handAccentMat));
    backPlate.position.set(side * 0.013, -0.063, 0);
    hand.add(backPlate);

    const fingerJoints: FingerJoint[] = [];
    const fingerSpecs = [
      { z: 0.028, len1: 0.036, len2: 0.026, len3: 0.02, r: 0.0078 },
      { z: 0.009, len1: 0.041, len2: 0.029, len3: 0.021, r: 0.008 },
      { z: -0.01, len1: 0.038, len2: 0.027, len3: 0.02, r: 0.0076 },
      { z: -0.028, len1: 0.03, len2: 0.022, len3: 0.017, r: 0.0068 },
    ];

    for (const f of fingerSpecs) {
      const base = new THREE.Group();
      base.position.set(0, -0.108, f.z);
      hand.add(base);

      const seg1 = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len1 - f.r * 1.4, 4, 10), handAccentMat));
      seg1.position.y = -f.len1 / 2;
      base.add(seg1);

      const mid = new THREE.Group();
      mid.position.y = -f.len1;
      base.add(mid);

      mid.add(new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.95, 8, 8), darkMetalMat));

      const seg2 = addShadow(
        new THREE.Mesh(new THREE.CapsuleGeometry(f.r * 0.9, f.len2 - f.r * 1.2, 4, 10), handAccentMat),
      );
      seg2.position.y = -f.len2 / 2;
      mid.add(seg2);

      const tip = new THREE.Group();
      tip.position.y = -f.len2;
      mid.add(tip);

      const seg3 = addShadow(
        new THREE.Mesh(new THREE.CapsuleGeometry(f.r * 0.82, f.len3 - f.r, 4, 10), matteBlackMat),
      );
      seg3.position.y = -f.len3 / 2;
      tip.add(seg3);

      fingerJoints.push({ base, mid, tip });
    }

    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.008, -0.056, 0.041);
    thumbBase.rotation.set(0.55, 0, -side * 0.35);
    hand.add(thumbBase);

    const tSeg1 = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.024, 4, 10), handAccentMat));
    tSeg1.position.y = -0.018;
    thumbBase.add(tSeg1);

    const thumbTip = new THREE.Group();
    thumbTip.position.y = -0.036;
    thumbBase.add(thumbTip);

    const tSeg2 = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.018, 4, 10), matteBlackMat));
    tSeg2.position.y = -0.015;
    thumbTip.add(tSeg2);

    return { hand, fingerJoints, thumbBase, thumbTip };
  };

  const createArm = (side: number): ArmData => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.name = side > 0 ? 'LeftShoulder' : 'RightShoulder';
    shoulderPivot.position.set(side * 0.212, 0.095, 0);
    torsoGroup.add(shoulderPivot);

    shoulderPivot.add(addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.054, 20, 16), matteBlackMat)));

    const shoulderCap = addShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), whiteShellMat),
    );
    shoulderCap.rotation.z = -side * 0.72;
    shoulderCap.position.set(side * 0.008, 0.008, 0);
    shoulderPivot.add(shoulderCap);

    const upperArmCore = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.27, 18), matteBlackMat));
    upperArmCore.position.y = -0.155;
    shoulderPivot.add(upperArmCore);

    const upperArmShell = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.145, 8, 16), whiteShellMat));
    upperArmShell.scale.set(0.95, 1, 1.05);
    upperArmShell.position.set(side * 0.008, -0.145, 0);
    shoulderPivot.add(upperArmShell);

    const elbowPivot = new THREE.Group();
    elbowPivot.name = side > 0 ? 'LeftElbow' : 'RightElbow';
    elbowPivot.position.set(0, -0.295, 0);
    shoulderPivot.add(elbowPivot);

    const elbowJoint = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.064, 18), darkMetalMat));
    elbowJoint.rotation.z = Math.PI / 2;
    elbowPivot.add(elbowJoint);

    const forearmCore = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.025, 0.25, 18), matteBlackMat));
    forearmCore.position.y = -0.135;
    elbowPivot.add(forearmCore);

    const forearmShell = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.031, 0.195, 20), whiteShellMat));
    forearmShell.scale.set(0.92, 1, 1.08);
    forearmShell.position.set(side * 0.005, -0.118, 0.004);
    elbowPivot.add(forearmShell);

    const wristPivot = new THREE.Group();
    wristPivot.name = side > 0 ? 'LeftWrist' : 'RightWrist';
    wristPivot.position.set(0, -0.265, 0);
    elbowPivot.add(wristPivot);

    const handData = createArticulatedHand(side);
    wristPivot.add(handData.hand);

    return { shoulderPivot, elbowPivot, wristPivot, handData };
  };

  const leftArm = createArm(1);
  const rightArm = createArm(-1);

  // (E) 다리 & 발 (world y = 0.00 ~ 0.92m)
  const createLeg = (side: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.name = side > 0 ? 'LeftHip' : 'RightHip';
    hipPivot.position.set(side * 0.102, -0.03, 0);
    pelvisGroup.add(hipPivot);

    const hipJoint = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.065, 20), darkMetalMat));
    hipJoint.rotation.z = Math.PI / 2;
    hipPivot.add(hipJoint);

    const thighCore = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.39, 20), matteBlackMat));
    thighCore.position.y = -0.21;
    hipPivot.add(thighCore);

    const thighShell = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.23, 10, 20), whiteShellMat));
    thighShell.scale.set(0.96, 1, 1.08);
    thighShell.position.set(side * 0.012, -0.2, 0.012);
    hipPivot.add(thighShell);

    const kneePivot = new THREE.Group();
    kneePivot.name = side > 0 ? 'LeftKnee' : 'RightKnee';
    kneePivot.position.set(0, -0.42, 0);
    hipPivot.add(kneePivot);

    const kneeJoint = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.088, 20), darkMetalMat));
    kneeJoint.rotation.z = Math.PI / 2;
    kneePivot.add(kneeJoint);

    const kneeCap = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), matteBlackMat));
    kneeCap.scale.set(0.85, 1.1, 0.7);
    kneeCap.position.set(0, 0, 0.036);
    kneePivot.add(kneeCap);

    const shinCore = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.39, 20), matteBlackMat));
    shinCore.position.y = -0.205;
    kneePivot.add(shinCore);

    const shinShell = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.036, 0.31, 20), whiteShellMat));
    shinShell.scale.set(0.92, 1, 1.06);
    shinShell.position.set(side * 0.005, -0.185, 0.014);
    kneePivot.add(shinShell);

    for (const offsetX of [-0.018, 0.018]) {
      const calfRod = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 10), silverMetalMat));
      calfRod.position.set(offsetX, -0.23, -0.036);
      calfRod.rotation.x = 0.05;
      kneePivot.add(calfRod);
    }

    const anklePivot = new THREE.Group();
    anklePivot.name = side > 0 ? 'LeftAnkle' : 'RightAnkle';
    anklePivot.position.set(0, -0.41, 0);
    kneePivot.add(anklePivot);

    anklePivot.add(addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), darkMetalMat)));

    const footMain = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.054, 0.165), matteBlackMat));
    footMain.position.set(0, -0.063, 0.025);
    anklePivot.add(footMain);

    const footCover = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.026, 0.13), whiteShellMat));
    footCover.position.set(0, -0.034, 0.038);
    footCover.rotation.x = 0.18;
    anklePivot.add(footCover);

    const footToe = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.032, 0.078), matteBlackMat));
    footToe.position.set(0, -0.074, 0.145);
    anklePivot.add(footToe);
  };

  createLeg(1);
  createLeg(-1);

  if (role) {
    // 제사장/대제사장 복장 착용 시 단정한 직립 자세로 정렬 후 의복 부착
    leftArm.shoulderPivot.rotation.set(-0.06, 0, 0.14);
    leftArm.elbowPivot.rotation.set(-0.18, 0, 0);
    rightArm.shoulderPivot.rotation.set(-0.06, 0, -0.14);
    rightArm.elbowPivot.rotation.set(-0.18, 0, 0);

    attachPriestVestments(
      {
        root: robot,
        headPivot,
        leftShoulder: leftArm.shoulderPivot,
        leftElbow: leftArm.elbowPivot,
        rightShoulder: rightArm.shoulderPivot,
        rightElbow: rightArm.elbowPivot,
      },
      role,
    );
  } else {
    // 기본 전시 포즈 적용
    headPivot.rotation.set(0.08, 0.34, -0.04);
    leftArm.shoulderPivot.rotation.set(-0.42, 0.1, 0.18);
    leftArm.elbowPivot.rotation.set(-1.72, 0, 0);
    leftArm.wristPivot.rotation.set(-0.12, 0.55, 0.15);
    leftArm.handData.fingerJoints.forEach((f, idx) => {
      f.base.rotation.z = -(0.18 + idx * 0.07);
      f.mid.rotation.z = -0.3 - idx * 0.05;
      f.tip.rotation.z = -0.22;
    });
    leftArm.handData.thumbBase.rotation.set(0.45, 0.25, -0.45);
    leftArm.handData.thumbTip.rotation.z = -0.25;

    rightArm.shoulderPivot.rotation.set(0.04, 0, -0.1);
    rightArm.elbowPivot.rotation.set(-0.18, 0, 0);
    rightArm.handData.fingerJoints.forEach((f) => {
      f.base.rotation.z = 0.18;
      f.mid.rotation.z = 0.22;
      f.tip.rotation.z = 0.14;
    });
  }

  return robot;
}
