import './style.css';
import * as THREE from 'three';
import { COURTYARD, FURNISHINGS, NPCS, TABERNACLE } from './config/dimensions.ts';
import { createWorld } from './scene/createWorld.ts';
import { buildCourtyard } from './scene/buildCourtyard.ts';
import { buildTabernacle } from './scene/buildTabernacle.ts';
import { buildFurnishings } from './scene/buildFurnishings.ts';
import { buildNpc } from './scene/buildNpc.ts';
import { createCameraController } from './controls/cameraController.ts';
import { createHud, type JumpTarget } from './ui/hud.ts';

const canvasRoot = document.getElementById('canvas-root') as HTMLElement;
const { scene, renderer, camera } = createWorld(canvasRoot);

const courtyard = buildCourtyard();
scene.add(courtyard.group);
scene.add(buildTabernacle());

const furnishings = buildFurnishings();
scene.add(furnishings.group);

for (const cfg of NPCS) {
  const npc = buildNpc(cfg.id, cfg.role);
  npc.position.set(cfg.pos.x, cfg.pos.y, cfg.pos.z);
  npc.rotation.y = cfg.rotY;
  scene.add(npc);
}

const camCtrl = createCameraController(camera, renderer.domElement, courtyard.isGatePassable);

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

const handleToggleGate = () => {
  const isOpen = courtyard.toggleGate();
  hud.syncGateButton(isOpen);
};

const hud = createHud(handleJump, handleToggleGate);

// 게임 시선 모드(Pointer Lock)에서도 E 키로 문을 열고 닫을 수 있도록 지원
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyE' && !e.repeat) {
    handleToggleGate();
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
  courtyard.updateGate(delta);

  // 번제단 불꽃 미세 흔들림
  furnishings.altarFlameGroup.scale.y = 0.94 + Math.sin(elapsed * 9) * 0.08;

  renderer.render(scene, camera);
}
animate();
