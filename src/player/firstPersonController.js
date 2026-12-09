import * as THREE from 'three';

export const TOUR_SPOTS = [
  // Exterior
  { id: 'ext-front', group: 'exterior', name: 'Front Elevation', sub: 'Main Facade', x: -0.4, y: 0.0, z: 9.8, yaw: 0.0, pitch: 0.1 },
  { id: 'ext-parking', group: 'exterior', name: 'Car Parking & Gate', sub: 'Driveway Bay', x: -4.9, y: 0.0, z: 6.2, yaw: 0.0, pitch: 0.04 },
  { id: 'ext-wash', group: 'exterior', name: 'West Wash Area', sub: 'Side Utility Zone', x: -4.8, y: 0.0, z: -2.5, yaw: -1.1, pitch: -0.04 },

  // Ground Floor
  { id: 'gf-otta', group: 'floor1', name: 'Front Entrance Porch', sub: 'Otta Verandah', x: -1.6, y: 0.3, z: 3.16, yaw: -Math.PI / 2, pitch: 0.0 },
  { id: 'gf-drg', group: 'floor1', name: 'Drawing Room', sub: 'Living & Lounge', x: 1.75, y: 0.3, z: 3.05, yaw: 0.52, pitch: -0.04 },
  { id: 'gf-kitchen', group: 'floor1', name: 'Kitchen / Dining', sub: 'Culinary & Dining', x: -0.65, y: 0.3, z: 0.9, yaw: 0.9, pitch: -0.03 },
  { id: 'gf-bed', group: 'floor1', name: 'Ground Bedroom', sub: 'Terracotta Suite', x: -0.4, y: 0.3, z: -2.05, yaw: 1.55, pitch: -0.04 },
  { id: 'gf-toilet', group: 'floor1', name: 'Common Toilet', sub: 'Spa Bathroom', x: 2.02, y: 0.3, z: -3.15, yaw: -1.5, pitch: -0.04 },

  // First Floor + Roof Terrace
  { id: 'ff-lobby', group: 'floor2', name: 'First Floor Lobby', sub: 'UP / DN Stairwell', x: 0.75, y: 3.55, z: -1.2, yaw: -1.5, pitch: -0.02 },
  { id: 'ff-mbed-r', group: 'floor2', name: 'Rear Master Bedroom', sub: 'Espresso Marble Suite', x: -1.8, y: 3.55, z: -2.85, yaw: Math.PI, pitch: -0.04 },
  { id: 'ff-dress-r', group: 'floor2', name: 'Rear Dress & Bath', sub: 'Walk-in & Ensuite', x: 1.1, y: 3.55, z: -3.2, yaw: -1.55, pitch: -0.03 },
  { id: 'ff-mbed-f', group: 'floor2', name: 'Front Master Bedroom', sub: 'Ice-Blue Suite', x: 1.0, y: 3.55, z: 2.2, yaw: -1.55, pitch: -0.03 },
  { id: 'ff-dress-f', group: 'floor2', name: 'Front Dress & Bath', sub: 'Walk-in & Ensuite', x: -0.8, y: 3.55, z: 1.75, yaw: 1.55, pitch: -0.03 },
  { id: 'ff-balcony', group: 'floor2', name: 'Front Balcony', sub: 'Front West Terrace', x: -1.95, y: 3.55, z: 3.85, yaw: 0.4, pitch: -0.02 },
  { id: 'rf-terrace', group: 'floor2', name: 'Roof Lounge Terrace', sub: 'Pergola & Views', x: -1.6, y: 6.8, z: -0.4, yaw: 0.0, pitch: -0.02 },
  { id: 'rf-skydeck', group: 'floor2', name: 'Roof Sky Deck', sub: 'Elevated View Terrace', x: 2.18, y: 9.5, z: -1.15, yaw: Math.PI, pitch: -0.04 }
];

export class FirstPersonController {
  constructor(camera, domElement, registry, onInteractHint) {
    this.camera = camera;
    this.domElement = domElement;
    this.registry = registry;
    this.onInteractHint = onInteractHint;

    this.eyeHeight = 1.65;
    this.footPos = new THREE.Vector3(-0.4 * 1.35, 0.0, 9.8 * 1.35);
    this.velY = 0;
    this.onGround = true;

    this.yaw = 0;
    this.pitch = 0.08;
    this.camera.rotation.order = 'YXZ';

    this.keys = new Set();
    this.isPointerLocked = false;
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.autoOpenDoors = true;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.2;
    this.activeInteractable = null;
    this.cinematicOverride = false;
    this.interactMeshes = registry.interactables.map((it) => it.mesh);
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._move = new THREE.Vector3();

    this._bindEvents();
    this.syncCamera();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyE') {
        if (!e.repeat && this.activeInteractable) {
          this.activeInteractable.onInteract();
        }
        return;
      }
      this.keys.add(e.code);
      if (e.code === 'Space' && this.onGround) {
        this.velY = 5.4;
        this.onGround = false;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
    });

    this.domElement.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      let dx = 0;
      let dy = 0;
      if (this.isPointerLocked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (this.isDragging) {
        dx = e.clientX - this.lastPointer.x;
        dy = e.clientY - this.lastPointer.y;
        this.lastPointer = { x: e.clientX, y: e.clientY };
      } else {
        return;
      }

      const sens = this.isPointerLocked ? 0.0021 : 0.004;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -Math.PI * 0.46, Math.PI * 0.46);
    });
  }

  requestLock() {
    if (this.domElement.requestPointerLock) {
      this.domElement.requestPointerLock();
    }
  }

  teleportTo(spot) {
    const s = this.registry.worldScale || 1;
    this.footPos.set(spot.x * s, spot.y * s, spot.z * s);
    this.yaw = spot.yaw ?? 0;
    this.pitch = spot.pitch ?? 0;
    this.velY = 0;
    this.onGround = true;
    this.syncCamera();
  }

  syncCamera() {
    this.camera.position.set(this.footPos.x, this.footPos.y + this.eyeHeight, this.footPos.z);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    if (this.cinematicOverride) {
      this.keys.clear();
      this.activeInteractable = null;
      this.onInteractHint(null);
      this.syncCamera();
      return;
    }

    // 1. Movement vector from WASD / Arrows
    const forward = this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = this._move.set(0, 0, 0);

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(forward);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(forward);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);

    const s = this.registry.worldScale || 1;
    const isSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = (isSprint ? 7.2 : 4.2) * Math.min(1.25, s);

    if (move.lengthSq() > 0.0001) {
      move.normalize().multiplyScalar(speed * clampedDt);

      // Slide X independently
      const nextX = THREE.MathUtils.clamp(this.footPos.x + move.x, -9.8 * s, 9.8 * s);
      if (!this.registry.collidesAt(nextX, this.footPos.y, this.footPos.z)) {
        this.footPos.x = nextX;
      }

      // Slide Z independently
      const nextZ = THREE.MathUtils.clamp(this.footPos.z + move.z, -7.2 * s, 13.5 * s);
      if (!this.registry.collidesAt(this.footPos.x, this.footPos.y, nextZ)) {
        this.footPos.z = nextZ;
      }
    }

    // 2. Gravity & smooth floor / stair height following
    const targetGroundY = this.registry.getGroundHeight(this.footPos.x, this.footPos.z, this.footPos.y);
    if (!this.onGround || this.footPos.y > targetGroundY + 0.12) {
      this.velY -= 16.5 * clampedDt;
      this.footPos.y += this.velY * clampedDt;
      if (this.footPos.y <= targetGroundY) {
        this.footPos.y = targetGroundY;
        this.velY = 0;
        this.onGround = true;
      }
    } else {
      // Follow stair & floor elevation crisply upward so feet never lag at stair crest
      if (targetGroundY > this.footPos.y) {
        this.footPos.y += (targetGroundY - this.footPos.y) * Math.min(1, clampedDt * 24);
      } else {
        this.footPos.y += (targetGroundY - this.footPos.y) * Math.min(1, clampedDt * 18);
      }
      this.velY = 0;
      this.onGround = true;
    }

    // 3. Auto-open nearby doors when enabled (respects manual E-key close until player steps clear)
    for (const d of this.registry.doors) {
      const distSq =
        (d.position.x - this.footPos.x) ** 2 +
        (d.position.z - this.footPos.z) ** 2 +
        (d.position.y - (this.footPos.y + 1.0 * s)) ** 2;
      if (distSq > (2.65 * s) ** 2) {
        d._manualClosed = false;
      }
      if (this.autoOpenDoors && distSq < (2.25 * s) ** 2 && !d.isOpen && !d._manualClosed) {
        d.setOpen(true);
      }
    }

    // 4. Center crosshair interaction raycast (supports single meshes and grouped door pivots)
    this.syncCamera();
    this.raycaster.far = 3.2 * s;
    this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactMeshes, true);

    if (hits.length > 0) {
      let cur = hits[0].object;
      let found = null;
      while (cur && !found) {
        found = this.registry.interactables.find((it) => it.mesh === cur) || null;
        cur = cur.parent;
      }
      this.activeInteractable = found;
      this.onInteractHint(found ? found.getLabel() : null);
    } else {
      this.activeInteractable = null;
      this.onInteractHint(null);
    }
  }
}
