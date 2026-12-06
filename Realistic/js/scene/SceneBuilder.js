import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * SceneBuilder (GĐ0 - MVP Luồng Nghiệp Vụ)
 * - Dựng cảnh hình học cơ bản: Cối tâm + Mặt phẳng tròn + 6 Ống cát chĩa vào tâm
 * - Quản lý animation quay cối và hiệu ứng van mở nhấp nháy cho từng ống
 */
export class SceneBuilder {
  constructor() {
    this.scene = new THREE.Scene();
    this.bowlGroup = null;
    this.tubes = [];
    this.floor = null;

    // Trạng thái vận tốc góc của cối (rad/s)
    this.angularVelocity = CONFIG.BOWL.BASE_SPEED;
    this.targetSpeed = CONFIG.BOWL.BASE_SPEED;
  }

  build() {
    this.scene.background = new THREE.Color(0x0e1117);

    // Ánh sáng cơ bản (để nhìn rõ khối 3D cho GĐ0)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(5, 12, 7);
    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x64748b, 0.5);
    fillLight.position.set(-6, 4, -5);
    this.scene.add(fillLight);

    // 1. Mặt phẳng tròn đáy
    this.buildFloor();

    // 2. Cối xoay ở tâm
    this.buildBowl();

    // 3. 6 ống cát phân bố 360 độ chĩa vào tâm
    this.buildTubes();

    return this.scene;
  }

  buildFloor() {
    const floorGeo = new THREE.CircleGeometry(CONFIG.FLOOR.RADIUS, 64);
    floorGeo.rotateX(-Math.PI / 2);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
      metalness: 0.1
    });

    this.floor = new THREE.Mesh(floorGeo, floorMat);
    this.floor.position.y = 0;
    this.scene.add(this.floor);

    // Vòng bo viền sàn tinh tế
    const ringGeo = new THREE.RingGeometry(CONFIG.FLOOR.RADIUS - 0.05, CONFIG.FLOOR.RADIUS + 0.05, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.005;
    this.scene.add(ring);
  }

  buildBowl() {
    this.bowlGroup = new THREE.Group();

    const radius = CONFIG.BOWL.RADIUS;
    const height = CONFIG.BOWL.HEIGHT;

    // Thân ngoài cối: Cylinder
    const outerGeo = new THREE.CylinderGeometry(radius, radius * 0.85, height, 48);
    const bowlMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.65
    });

    const outerMesh = new THREE.Mesh(outerGeo, bowlMat);
    outerMesh.position.y = height / 2;
    this.bowlGroup.add(outerMesh);

    // Lòng cối khoét sâu (mặt phẳng lõm bên trong)
    const innerRadius = radius * 0.88;
    const innerHeight = height * 0.75;
    const innerGeo = new THREE.CylinderGeometry(innerRadius, innerRadius * 0.8, innerHeight, 40, 1, true);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.5,
      side: THREE.BackSide
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    innerMesh.position.y = height / 2 + (height - innerHeight) / 2;
    this.bowlGroup.add(innerMesh);

    // Vành cối trên cùng (Torus)
    const rimGeo = new THREE.TorusGeometry(radius * 0.94, (radius - innerRadius) / 2, 16, 48);
    rimGeo.rotateX(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, bowlMat);
    rimMesh.position.y = height;
    this.bowlGroup.add(rimMesh);

    // Trục / Cánh khuấy xoay bên trong để mắt thường dễ nhận biết chuyển động quay
    const vaneGeo = new THREE.BoxGeometry(innerRadius * 1.7, height * 0.35, 0.12);
    const vaneMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.2,
      metalness: 0.8
    });
    const vane1 = new THREE.Mesh(vaneGeo, vaneMat);
    vane1.position.y = height * 0.35;
    this.bowlGroup.add(vane1);

    const vane2 = new THREE.Mesh(vaneGeo, vaneMat);
    vane2.rotation.y = Math.PI / 2;
    vane2.position.y = height * 0.35;
    this.bowlGroup.add(vane2);

    this.scene.add(this.bowlGroup);
  }

  buildTubes() {
    const { DISTANCE_FROM_CENTER, HEIGHT_Y, LENGTH, RADIUS, TILT_ANGLE_RAD } = CONFIG.TUBE_GEOM;

    CONFIG.TUBES.forEach((tubeDef) => {
      const angleRad = (tubeDef.angleDeg * Math.PI) / 180;

      // Group chứa ống để dễ xoay hướng vào tâm
      const tubeHolder = new THREE.Group();

      // Vị trí gốc ống trên không gian tròn
      const posX = Math.cos(angleRad) * DISTANCE_FROM_CENTER;
      const posZ = Math.sin(angleRad) * DISTANCE_FROM_CENTER;
      tubeHolder.position.set(posX, HEIGHT_Y, posZ);

      // Hướng ống quay mặt vào tâm (0, y, 0)
      tubeHolder.lookAt(0, HEIGHT_Y - Math.sin(TILT_ANGLE_RAD) * LENGTH, 0);

      // Thân ống chính
      const tubeGeo = new THREE.CylinderGeometry(RADIUS, RADIUS, LENGTH, 24);
      // Chuyển trục cylinder để nằm dọc theo hướng chĩa
      tubeGeo.rotateX(Math.PI / 2);

      const tubeMat = new THREE.MeshStandardMaterial({
        color: tubeDef.colorInt,
        roughness: 0.3,
        metalness: 0.2,
        emissive: new THREE.Color(0x000000)
      });

      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      tubeMesh.position.z = LENGTH / 2; // Đầu ống kéo về phía tâm
      tubeHolder.add(tubeMesh);

      // Vòng van servo phát sáng ở miệng ống
      const nozzleGeo = new THREE.TorusGeometry(RADIUS * 1.15, RADIUS * 0.2, 16, 24);
      const nozzleMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.9,
        roughness: 0.1,
        emissive: new THREE.Color(0x000000)
      });
      const nozzleMesh = new THREE.Mesh(nozzleGeo, nozzleMat);
      nozzleMesh.position.z = LENGTH; // Ở đúng miệng phun
      tubeHolder.add(nozzleMesh);

      this.scene.add(tubeHolder);

      // Lưu trữ để truy cập khi nhấp nháy
      this.tubes.push({
        def: tubeDef,
        holder: tubeHolder,
        mesh: tubeMesh,
        mat: tubeMat,
        nozzleMat: nozzleMat,
        flashTimer: 0,
        flashDuration: 0,
        originalColor: tubeDef.colorInt
      });
    });
  }

  /**
   * Kích hoạt hiệu ứng nhấp nháy mở van cho ống được donate
   * @param {number} tubeIndex Chỉ số ống (0..5)
   * @param {number} duration Thời gian nhấp nháy (giây)
   */
  flashTube(tubeIndex, duration = 1.2) {
    const tube = this.tubes[tubeIndex];
    if (!tube) return;

    tube.flashDuration = duration;
    tube.flashTimer = duration;
  }

  /**
   * Tăng tốc độ quay cối khi nhận donate
   * @param {number} amount Lượng cát donate
   */
  boostBowl(amount = 50) {
    // Tăng tốc độ tỉ lệ theo lượng donate
    const boost = Math.min(2.5, 0.6 + (amount / 200) * 1.5);
    this.targetSpeed = Math.min(CONFIG.BOWL.MAX_SPEED, this.angularVelocity + boost);
    this.angularVelocity = this.targetSpeed;
  }

  update(deltaTime) {
    // 1. Cập nhật xoay cối
    if (this.bowlGroup) {
      // Giảm chấn từ từ về tốc độ cơ bản BASE_SPEED
      if (this.angularVelocity > CONFIG.BOWL.BASE_SPEED) {
        this.angularVelocity = CONFIG.BOWL.BASE_SPEED + (this.angularVelocity - CONFIG.BOWL.BASE_SPEED) * CONFIG.BOWL.DECAY_RATE;
      }

      this.bowlGroup.rotation.y += this.angularVelocity * deltaTime;
    }

    // 2. Cập nhật hiệu ứng nhấp nháy của ống
    const timeNow = performance.now() * 0.001;
    this.tubes.forEach((tube) => {
      if (tube.flashTimer > 0) {
        tube.flashTimer -= deltaTime;
        // Hiệu ứng nhấp nháy sin wave tần số 12Hz
        const pulse = Math.sin(timeNow * 25) * 0.5 + 0.5;
        const intensity = (tube.flashTimer / tube.flashDuration) * pulse;

        tube.mat.emissive.setHex(tube.originalColor);
        tube.mat.emissiveIntensity = 0.8 * intensity + 0.2;
        tube.nozzleMat.emissive.setHex(tube.originalColor);
        tube.nozzleMat.emissiveIntensity = 1.5 * intensity + 0.5;

        // Hiệu ứng nhích nhẹ van (scale)
        const scaleVal = 1 + 0.06 * intensity;
        tube.holder.scale.set(scaleVal, scaleVal, scaleVal);
      } else {
        tube.mat.emissiveIntensity = 0;
        tube.nozzleMat.emissiveIntensity = 0;
        tube.holder.scale.set(1, 1, 1);
      }
    });
  }

  getBowlSpeed() {
    return this.angularVelocity;
  }
}
