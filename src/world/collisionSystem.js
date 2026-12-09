import * as THREE from 'three';

export class WorldRegistry {
  constructor() {
    this.colliders = [];
    this.floorZones = [];
    this.rampZones = [];
    this.doors = [];
    this.interactables = [];
    this.animatedItems = [];
    this.emissiveMaterials = [];
    this.interiorLights = [];
    this.exteriorLights = [];
    this.gamingLights = [];
    this.worldScale = 1;
  }

  applyWorldScale(scale) {
    this.worldScale = scale;
    for (const c of this.colliders) {
      c.box.min.multiplyScalar(scale);
      c.box.max.multiplyScalar(scale);
    }
    for (const fz of this.floorZones) {
      fz.minX *= scale;
      fz.maxX *= scale;
      fz.minZ *= scale;
      fz.maxZ *= scale;
      fz.yTop *= scale;
    }
    for (const rz of this.rampZones) {
      rz.minX *= scale;
      rz.maxX *= scale;
      rz.minZ *= scale;
      rz.maxZ *= scale;
      rz.startCoord *= scale;
      rz.yStart *= scale;
      rz.endCoord *= scale;
      rz.yEnd *= scale;
    }
    for (const d of this.doors) {
      if (d.position) d.position.multiplyScalar(scale);
    }
  }

  addCollider(minX, minY, minZ, maxX, maxY, maxZ, meta = {}) {
    const box = new THREE.Box3(
      new THREE.Vector3(Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ)),
      new THREE.Vector3(Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ))
    );
    const entry = { box, enabled: true, ...meta };
    this.colliders.push(entry);
    return entry;
  }

  addBoxColliderFromCenter(cx, cy, cz, w, h, d, meta = {}) {
    return this.addCollider(
      cx - w / 2,
      cy - h / 2,
      cz - d / 2,
      cx + w / 2,
      cy + h / 2,
      cz + d / 2,
      meta
    );
  }

  addFloorZone(minX, minZ, maxX, maxZ, yTop) {
    this.floorZones.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      yTop
    });
  }

  addRampZone(minX, minZ, maxX, maxZ, startCoord, yStart, endCoord, yEnd, axis = 'z') {
    this.rampZones.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      startCoord,
      yStart,
      endCoord,
      yEnd,
      axis
    });
  }

  registerDoor(doorObj) {
    this.doors.push(doorObj);
    if (doorObj.interactMesh) {
      this.interactables.push({
        mesh: doorObj.interactMesh,
        getLabel: () => (doorObj.isOpen ? `Close ${doorObj.label}` : `Open ${doorObj.label}`),
        onInteract: () => {
          doorObj.toggle();
          // Suppress proximity auto-open until player walks away or opens manually
          doorObj._manualClosed = !doorObj.isOpen;
        }
      });
    }
  }

  registerInteractable(mesh, getLabel, onInteract) {
    this.interactables.push({ mesh, getLabel, onInteract });
  }

  /**
   * Computes ground elevation below player's current XZ and Y.
   */
  getGroundHeight(x, z, currentFootY) {
    let bestY = 0.0; // street / lot ground base
    const s = this.worldScale || 1;

    // Check flat floor zones below or slightly above current foot elevation
    for (const f of this.floorZones) {
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        if (f.yTop <= currentFootY + 0.72 * s && f.yTop > bestY) {
          bestY = f.yTop;
        }
      }
    }

    // Check stair / step ramps (supports both Z-axis and X-axis flights!)
    for (const r of this.rampZones) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const coord = r.axis === 'x' ? x : z;
        const span = r.endCoord - r.startCoord;
        const t = span === 0 ? 0 : THREE.MathUtils.clamp((coord - r.startCoord) / span, 0, 1);
        const rampY = THREE.MathUtils.lerp(r.yStart, r.yEnd, t);
        if (rampY <= currentFootY + 0.78 * s && rampY >= bestY - 0.2 * s) {
          bestY = Math.max(bestY, rampY);
        }
      }
    }

    return bestY;
  }

  /**
   * Checks horizontal capsule/cylinder collision against enabled AABBs.
   */
  collidesAt(x, footY, z, radius = 0.2, height = 1.66) {
    const pMinY = footY + 0.3; // allow stepping smoothly up small ledges/stairs
    const pMaxY = footY + height;

    for (const c of this.colliders) {
      if (!c.enabled) continue;
      const b = c.box;
      if (pMaxY <= b.min.y || pMinY >= b.max.y) continue;

      const closestX = Math.max(b.min.x, Math.min(x, b.max.x));
      const closestZ = Math.max(b.min.z, Math.min(z, b.max.z));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radius * radius) {
        return true;
      }
    }
    return false;
  }
}

export function getRoomLabel(rawX, rawFootY, rawZ, scale = 1) {
  const s = scale || 1;
  const x = rawX / s;
  const footY = rawFootY / s;
  const z = rawZ / s;

  if (footY >= 9.0) {
    return 'Roof Sky Deck — Upper Terrace';
  }
  if (footY >= 6.0) {
    if (x >= 1.0 && z >= -2.45 && z <= 0.1) return 'Roof Terrace — Stairwell Mumty';
    return 'Roof Terrace — Open Pergola Lounge';
  }

  const isFirstFloor = footY >= 2.8;
  if (!isFirstFloor) {
    if (x < -3.22 || x > 4.1 || z < -4.45 || z > 3.86) {
      if (x < -3.22 && z >= -4.45 && z <= -1.3) return 'Exterior — West Wash Area';
      if (x < -3.22 && z > -1.3 && z <= 6.35) return 'Exterior — Car Parking & Entry Gate';
      if (z < -4.45) return 'Exterior — Rear Garden';
      if (z > 3.86) return 'Exterior — Front Elevation & Street';
      return 'Exterior — Plot Compound';
    }
    if (x <= 0.088 && z >= 2.46) return 'Ground Floor — Front Entrance Verandah';
    if (x <= 0.088 && z >= -1.15 && z < 2.46) return 'Ground Floor — Kitchen & Dining';
    if (x <= 0.088 && z < -1.15) return 'Ground Floor — Ground Bedroom';
    if (x >= 1.56 && z <= -2.37) return 'Ground Floor — Spa Bathroom';
    if (x > 1.15 && z > -2.37 && z <= -0.3) return 'Ground Floor — U-Turn Stairwell';
    if (x > 0.088 && z <= -1.3) return 'Ground Floor — Rear Passage Lobby';
    return 'Ground Floor — Drawing Room';
  }

  // First Floor
  if (x <= 0.164 && z >= 2.54) return 'First Floor — Front Lounge Balcony';
  if (x <= -1.74 && z >= 0.45 && z < 2.54) return 'First Floor — Front Attached Bathroom';
  if (x > -1.74 && x <= 0.164 && z >= 0.45 && z < 2.54) return 'First Floor — Front Dressing Room';
  if (x <= 0.164 && z < 0.45) return 'First Floor — Rear Master Bedroom';
  if (x > 0.164 && x <= 2.06 && z <= -2.37) return 'First Floor — Rear Dressing Room';
  if (x > 2.06 && z <= -2.37) return 'First Floor — Rear Attached Bathroom';
  if (x > 1.15 && z > -2.37 && z <= -0.3) return 'First Floor — Stairwell (UP / DN)';
  if (x > 0.164 && z > 0.02) return 'First Floor — Front Master Bedroom';
  return 'First Floor — Stair Lobby';
}
