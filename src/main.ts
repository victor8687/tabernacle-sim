import './style.css';
import * as THREE from 'three';
import { COURTYARD, FURNISHINGS, TABERNACLE } from './config/dimensions.ts';
import { createWorld } from './scene/createWorld.ts';
import { buildCourtyard } from './scene/buildCourtyard.ts';
import { buildTabernacle } from './scene/buildTabernacle.ts';
import { buildFurnishings } from './scene/buildFurnishings.ts';
import { createCameraController } from './controls/cameraController.ts';
import { createHud, type JumpTarget } from './ui/hud.ts';

const canvasRoot = document.getElementById('canvas-root') as HTMLElement;
const { scene, renderer, camera } = createWorld(canvasRoot);

scene.add(buildCourtyard());
scene.add(buildTabernacle());

const furnishings = buildFurnishings();
scene.add(furnishings.group);

const camCtrl = createCameraController(camera);

const handleJump = (target: JumpTarget) => {
  switch (target) {
    case 'gate':
      camCtrl.teleport(COURTYARD.length / 2 + 2.2, 0, 0, 0);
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

createHud(handleJump);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate(): void {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  camCtrl.update(delta);

  // 번제단 불꽃 미세 흔들림
  furnishings.altarFlameGroup.scale.y = 0.94 + Math.sin(elapsed * 9) * 0.08;

  renderer.render(scene, camera);
}
animate();
