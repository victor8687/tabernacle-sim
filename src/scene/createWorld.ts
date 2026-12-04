import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COURTYARD } from '../config/dimensions.ts';

export interface WorldContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
}

export function createWorld(container: HTMLElement): WorldContext {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd9c29c);
  scene.fog = new THREE.FogExp2(0xd9c29c, 0.0085);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 220);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  // 금속 PBR 반사용 환경맵 (야외 모래·천이 과노출되지 않도록 강도 조절)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pmremGenerator.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.65;
  envScene.dispose();
  pmremGenerator.dispose();

  // 광야 태양광 + 반구광
  const hemi = new THREE.HemisphereLight(0xfff4dc, 0xb88b58, 0.78);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d0, 1.85);
  sun.position.set(28, 36, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 110;
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // 광야 지형
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xd2b181,
    roughness: 0.96,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 뜰 바닥 살짝 밝은 다져진 흙
  const courtFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(COURTYARD.length, COURTYARD.width),
    new THREE.MeshStandardMaterial({ color: 0xc9a574, roughness: 0.92 }),
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.y = 0.01;
  courtFloor.receiveShadow = true;
  scene.add(courtFloor);

  return { scene, renderer, camera };
}
