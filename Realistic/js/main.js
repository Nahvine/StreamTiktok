import * as THREE from 'three';
import { CONFIG } from './config.js';
import { GameController } from './controllers/GameController.js';

/**
 * Main Application Bootstrap (GĐ0 - MVP Luồng Nghiệp Vụ)
 */

async function bootstrap() {
  const container = document.getElementById('canvas-container');
  if (!container) {
    console.error('Không tìm thấy #canvas-container');
    return;
  }

  // 1. Tạo Camera góc cố định duy nhất
  const camera = new THREE.PerspectiveCamera(
    CONFIG.CAMERA.FOV,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(
    CONFIG.CAMERA.POSITION.x,
    CONFIG.CAMERA.POSITION.y,
    CONFIG.CAMERA.POSITION.z
  );
  camera.lookAt(
    CONFIG.CAMERA.TARGET.x,
    CONFIG.CAMERA.TARGET.y,
    CONFIG.CAMERA.TARGET.z
  );

  // 2. Tạo Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // 3. Khởi tạo GameController
  const controller = new GameController();
  const scene = await controller.init();

  // 4. Xử lý Resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });

  // 5. Game Loop
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const deltaTime = Math.min(clock.getDelta(), 0.1); // Giới hạn max delta tránh nhảy frame
    controller.update(deltaTime);
    renderer.render(scene, camera);
  }

  animate();
  console.log('[Main] Hệ thống Cối Cát GĐ0 đã khởi chạy thành công');
}

// Chạy khi DOM sẵn sàng
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
