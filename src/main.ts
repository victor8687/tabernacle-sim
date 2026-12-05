import './style.css';
import * as THREE from 'three';
import { COURTYARD, FURNISHINGS, NPCS, TABERNACLE } from './config/dimensions.ts';
import { createWorld } from './scene/createWorld.ts';
import {
  buildCourtyard,
  isNearGatePromptZone,
} from './scene/buildCourtyard.ts';
import {
  buildTabernacle,
  isNearHolyDoorZone,
  isNearInnerVeilZone,
} from './scene/buildTabernacle.ts';
import { buildFurnishings } from './scene/buildFurnishings.ts';
import { updateIncenseSmoke } from './scene/buildIncenseAltar.ts';
import { buildNpc } from './scene/buildNpc.ts';
import { createCameraController } from './controls/cameraController.ts';
import { createHud, type JumpTarget } from './ui/hud.ts';

const canvasRoot = document.getElementById('canvas-root') as HTMLElement;
const { scene, renderer, camera } = createWorld(canvasRoot);

const courtyard = buildCourtyard();
scene.add(courtyard.group);

const tabernacle = buildTabernacle();
scene.add(tabernacle.group);

const furnishings = buildFurnishings();
scene.add(furnishings.group);

for (const cfg of NPCS) {
  const npc = buildNpc(cfg.id, cfg.role);
  npc.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z);
  npc.rotation.y = cfg.rotY;
  scene.add(npc);
}

const camCtrl = createCameraController(camera, renderer.domElement, () => ({
  gate: courtyard.isGatePassable(),
  holyDoor: tabernacle.isHolyDoorPassable(),
  innerVeil: tabernacle.isInnerVeilPassable(),
}));

const handleJump = (target: JumpTarget) => {
  switch (target) {
    case 'gate':
      camCtrl.teleport(COURTYARD.length / 2 + 4.2, 0, 0, 0);
      break;
    case 'altar':
      camCtrl.teleport(FURNISHINGS.bronzeAltar.pos.x + 4.5, -1.2, FURNISHINGS.bronzeAltar.pos.x, 0);
      break;
    case 'holy':
      camCtrl.teleport(TABERNACLE.eastX - 1.5, 0, TABERNACLE.veilX, 0);
      break;
    case 'most-holy':
      camCtrl.teleport(TABERNACLE.veilX - 0.8, 0, TABERNACLE.westX, 0);
      break;
  }
};

type ActiveDoor = 'gate' | 'holy' | 'most-holy' | null;

const getActiveDoor = (x: number, z: number): ActiveDoor => {
  if (isNearGatePromptZone(x, z)) return 'gate';
  if (isNearHolyDoorZone(x, z)) return 'holy';
  if (isNearInnerVeilZone(x, z)) return 'most-holy';
  return null;
};

const syncActiveDoorUi = () => {
  const active = getActiveDoor(camera.position.x, camera.position.z);
  if (active === 'gate') {
    const open = courtyard.isGateOpen();
    hud.syncGateButton(open);
    hud.setInteractPrompt(open ? '[E] 동문 닫기' : '[E] 동문 열기', true);
  } else if (active === 'holy') {
    const open = tabernacle.isHolyDoorOpen();
    hud.syncGateButton(open);
    hud.setInteractPrompt(open ? '[E] 성소 문 닫기' : '[E] 성소 문 열기', true);
  } else if (active === 'most-holy') {
    const open = tabernacle.isInnerVeilOpen();
    hud.syncGateButton(open);
    hud.setInteractPrompt(open ? '[E] 지성소 휘장 닫기' : '[E] 지성소 휘장 열기', true);
  } else {
    hud.syncGateButton(courtyard.isGateOpen());
    hud.setInteractPrompt(null, false);
  }
};

const handleToggleNearbyDoor = (allowFallbackGate = false) => {
  const active = getActiveDoor(camera.position.x, camera.position.z);
  if (active === 'gate') {
    courtyard.toggleGate();
  } else if (active === 'holy') {
    tabernacle.toggleHolyDoor();
  } else if (active === 'most-holy') {
    tabernacle.toggleInnerVeil();
  } else if (allowFallbackGate) {
    courtyard.toggleGate();
  } else {
    return;
  }
  syncActiveDoorUi();
};

const hud = createHud(handleJump, () => handleToggleNearbyDoor(true));

// 문 앞에서 E 키로 해당 문(동문·성소 문·지성소 휘장) 개폐, 1~4 키로 빠른 이동
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyE') {
    handleToggleNearbyDoor(false);
  } else if (e.code === 'Digit1') {
    handleJump('gate');
  } else if (e.code === 'Digit2') {
    handleJump('altar');
  } else if (e.code === 'Digit3') {
    handleJump('holy');
  } else if (e.code === 'Digit4') {
    handleJump('most-holy');
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 시작 시 동문 전체 문양이 한눈에 보이도록 약간 뒤에서 바라봄
camCtrl.teleport(COURTYARD.length / 2 + 4.8, 0, 0, 0);

const clock = new THREE.Clock();
function animate(): void {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  camCtrl.update(delta);
  syncActiveDoorUi();
  courtyard.updateGate(delta);
  tabernacle.updateDoors(delta);

  // 번제단·금 등잔대 불꽃 흔들림 및 분향단 향 연기 상승 애니메이션
  furnishings.altarFlameGroup.scale.y = 0.94 + Math.sin(elapsed * 9) * 0.08;
  furnishings.lampFlameGroups.forEach((flame, idx) => {
    flame.scale.y = 0.95 + Math.sin(elapsed * 10.5 + idx * 1.15) * 0.09;
    flame.rotation.z = Math.sin(elapsed * 6.5 + idx * 1.7) * 0.05;
  });
  updateIncenseSmoke(furnishings.incenseSmokePuffs, elapsed);

  renderer.render(scene, camera);
}
animate();
