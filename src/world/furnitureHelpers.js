import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

function makePillShape(w, h) {
  const r = Math.min(w, h) / 2;
  const hw = w / 2;
  const straight = Math.max(0.01, h / 2 - r);
  const s = new THREE.Shape();
  s.moveTo(-hw, -straight);
  s.lineTo(-hw, straight);
  s.absarc(0, straight, r, Math.PI, 0, true);
  s.lineTo(hw, -straight);
  s.absarc(0, -straight, r, 0, Math.PI, true);
  return s;
}

/**
 * Real-time 1024px planar mirror using Three.js Reflector + CrystalMirrorShader (`circle`, `rect`, or `oval`).
 */
export function createRealMirror(parent, radius, x, y, z, rotY, mats, opts = {}) {
  const { shape = 'circle', width = 0.9, height = 1.15, frameMat = mats.brushedGold } = opts;
  let geo;
  if (shape === 'rect') {
    geo = new THREE.PlaneGeometry(width, height);
  } else if (shape === 'oval') {
    geo = new THREE.ShapeGeometry(makePillShape(width, height), 28);
  } else {
    geo = new THREE.CircleGeometry(radius, 64);
  }

  const mirrorShader = {
    name: 'CrystalMirrorShader',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null }
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      void main() {
        vUv = textureMatrix * vec4( position, 1.0 );
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform sampler2D tDiffuse;
      varying vec4 vUv;
      void main() {
        vec4 base = texture2DProj( tDiffuse, vUv );
        gl_FragColor = vec4( base.rgb * color, 1.0 );
      }
    `
  };
  const mirror = new Reflector(geo, {
    clipBias: 0.002,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0xf2f5f8,
    shader: mirrorShader,
    multisample: 0
  });
  mirror.getRenderTarget().texture.type = THREE.HalfFloatType;
  mirror.material.toneMapped = false;
  mirror.position.set(x, y, z);
  mirror.rotation.y = rotY;

  const origBeforeRender = mirror.onBeforeRender;
  const tmpPos = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  mirror.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    tmpPos.setFromMatrixPosition(mirror.matrixWorld);
    camPos.setFromMatrixPosition(camera.matrixWorld);
    if (tmpPos.distanceToSquared(camPos) > 400) return;
    if (Math.abs(tmpPos.y - camPos.y) > 3.5) return;
    origBeforeRender.call(this, renderer, scene, camera, geometry, material, group);
  };

  parent.add(mirror);

  const fGrp = new THREE.Group();
  fGrp.position.set(x, y, z);
  fGrp.rotation.y = rotY;
  parent.add(fGrp);

  if (shape === 'rect') {
    const t = 0.024;
    addBox(fGrp, width + t * 2, t, 0.025, 0, height / 2 + t / 2, -0.002, frameMat);
    addBox(fGrp, width + t * 2, t, 0.025, 0, -height / 2 - t / 2, -0.002, frameMat);
    addBox(fGrp, t, height, 0.025, -width / 2 - t / 2, 0, -0.002, frameMat);
    addBox(fGrp, t, height, 0.025, width / 2 + t / 2, 0, -0.002, frameMat);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(width + t, height + t), mats.matteBlack);
    back.rotation.y = Math.PI;
    back.position.z = -0.006;
    fGrp.add(back);
  } else if (shape === 'oval') {
    const pts = makePillShape(width + 0.03, height + 0.03).getPoints(36);
    const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, -0.008)), true);
    const halo = new THREE.Mesh(new THREE.TubeGeometry(path, 48, 0.014, 8, true), mats.warmLed);
    fGrp.add(halo);
    const back = new THREE.Mesh(new THREE.ShapeGeometry(makePillShape(width + 0.02, height + 0.02), 24), mats.matteBlack);
    back.rotation.y = Math.PI;
    back.position.z = -0.006;
    fGrp.add(back);
  } else {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.014, 0.015, 14, 64), frameMat);
    fGrp.add(bezel);
    const back = new THREE.Mesh(new THREE.CircleGeometry(radius + 0.012, 48), mats.matteBlack);
    back.rotation.y = Math.PI;
    back.position.z = -0.006;
    fGrp.add(back);
  }

  return mirror;
}

export function getWorldBox(obj) {
  obj.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(obj);
}

export function addBox(parent, w, h, d, x, y, z, mat, opts = {}) {
  const {
    castShadow = true,
    receiveShadow = true,
    collider = null,
    colliderMeta = {},
    rotY = 0
  } = opts;

  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);

  if (collider) {
    const box = getWorldBox(mesh);
    collider.addCollider(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z, colliderMeta);
  }
  return mesh;
}

export function addRoundedBox(parent, w, h, d, x, y, z, mat, opts = {}) {
  const {
    radius = 0.04,
    segments = 3,
    castShadow = true,
    receiveShadow = true,
    collider = null,
    colliderMeta = {},
    rotY = 0,
    rotX = 0
  } = opts;

  const safeR = Math.min(radius, w * 0.42, h * 0.42, d * 0.42);
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segments, safeR), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, rotY, 0);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);

  if (collider) {
    const box = getWorldBox(mesh);
    collider.addCollider(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z, colliderMeta);
  }
  return mesh;
}

export function addContactShadow(parent, x, yBottom, z, w, d, mats, opacity = 0.8) {
  if (!mats.contactShadow) return;
  const mat = opacity === 0.85 ? mats.contactShadow : mats.contactShadow.clone();
  mat.opacity = opacity;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, yBottom + 0.006, z);
  parent.add(plane);
}

/**
 * Real 3D fluted vertical walnut ribs over a dark shadow backing.
 */
export function buildFlutedPanel(parent, span, height, x, yCenter, z, axis, mat, darkBackingMat) {
  const g = new THREE.Group();
  g.position.set(x, yCenter, z);
  if (axis === 'z') g.rotation.y = Math.PI / 2;
  parent.add(g);

  addBox(g, span, height, 0.015, 0, 0, -0.01, darkBackingMat, { castShadow: false });
  const ribPitch = 0.065;
  const count = Math.max(3, Math.floor(span / ribPitch));
  const actualPitch = span / count;
  const ribGeo = new THREE.BoxGeometry(actualPitch * 0.56, height, 0.032);
  for (let i = 0; i < count; i++) {
    const rx = -span / 2 + actualPitch * (i + 0.5);
    const rib = new THREE.Mesh(ribGeo, mat);
    rib.position.set(rx, 0, 0.01);
    rib.castShadow = true;
    rib.receiveShadow = true;
    g.add(rib);
  }
}

export function buildWallWithOpenings(parent, cfg, mat, registry) {
  const {
    axis = 'x',
    cx,
    cz,
    length,
    yBottom,
    yTop,
    thickness = 0.22,
    openings = [],
    collide = true
  } = cfg;

  const halfL = length / 2;
  const sorted = [...openings].sort((a, b) => a.offset - b.offset);
  let cursor = -halfL;

  const placeSegment = (segStart, segEnd, segBottom, segTop) => {
    const segW = segEnd - segStart;
    const segH = segTop - segBottom;
    if (segW <= 0.02 || segH <= 0.02) return;
    const midSpan = (segStart + segEnd) / 2;
    const midY = (segBottom + segTop) / 2;

    if (axis === 'x') {
      addBox(parent, segW, segH, thickness, cx + midSpan, midY, cz, mat, {
        collider: collide ? registry : null
      });
    } else {
      addBox(parent, thickness, segH, segW, cx, midY, cz + midSpan, mat, {
        collider: collide ? registry : null
      });
    }
  };

  for (const op of sorted) {
    const opStart = Math.max(-halfL, op.offset - op.width / 2);
    const opEnd = Math.min(halfL, op.offset + op.width / 2);

    if (opStart > cursor) placeSegment(cursor, opStart, yBottom, yTop);
    if (op.bottom > yBottom) placeSegment(opStart, opEnd, yBottom, op.bottom);
    if (op.top < yTop) placeSegment(opStart, opEnd, op.top, yTop);
    cursor = Math.max(cursor, opEnd);
  }

  if (cursor < halfL) placeSegment(cursor, halfL, yBottom, yTop);
}

export function createDoor(parent, cfg, mats, registry) {
  const {
    x,
    yBottom,
    z,
    width = 1.05,
    height = 2.45,
    thickness = 0.06,
    axis = 'x',
    hingeDir = 1,
    swingDir = 1,
    type = 'swing',
    slideDir = 1,
    mat = mats.walnut,
    frameMat = mats.darkWood,
    handleMat = mats.matteBlack,
    label = 'Door',
    startOpen = false
  } = cfg;

  const group = new THREE.Group();
  group.position.set(x, yBottom, z);
  if (axis === 'z') group.rotation.y = Math.PI / 2;
  parent.add(group);

  const ft = 0.055;
  const fd = 0.24;
  addBox(group, ft, height, fd, -width / 2 - ft / 2, height / 2, 0, frameMat);
  addBox(group, ft, height, fd, width / 2 + ft / 2, height / 2, 0, frameMat);
  addBox(group, width + ft * 2, ft, fd, 0, height - ft / 2, 0, frameMat);
  addBox(group, width, 0.008, 0.14, 0, 0.004, 0, mats.brushedGold, { castShadow: false });

  const pivot = new THREE.Group();
  if (type === 'swing') pivot.position.set((-width / 2) * hingeDir, 0, 0);
  group.add(pivot);

  const leafX = type === 'swing' ? (width / 2) * hingeDir : 0;
  const leafMesh = addRoundedBox(pivot, width - 0.01, height - ft, thickness, leafX, (height - ft) / 2 + 0.005, 0, mat, {
    radius: 0.01
  });

  if (type === 'swing') {
    const hx = leafX + (width / 2 - 0.12) * hingeDir;
    addBox(pivot, 0.018, height - ft - 0.18, thickness + 0.006, leafX + (width / 2 - 0.22) * hingeDir, (height - ft) / 2, 0, mats.brushedGold, { castShadow: false });
    addRoundedBox(pivot, 0.03, 0.4, 0.13, hx, 1.08, 0, handleMat, { radius: 0.01, castShadow: false });
    addBox(pivot, 0.13, 0.025, 0.15, hx - 0.05 * hingeDir, 1.05, 0, handleMat, { castShadow: false });
  } else if (type === 'overhead') {
    for (let r = 1; r <= 4; r++) {
      addBox(pivot, width - 0.08, 0.022, thickness + 0.01, 0, (height * r) / 5, 0, frameMat, { castShadow: false });
    }
    addRoundedBox(pivot, 0.4, 0.035, 0.12, 0, 0.38, 0, handleMat, { radius: 0.01, castShadow: false });
  } else {
    addRoundedBox(pivot, 0.035, 0.52, 0.12, -width / 2 + 0.14, 1.15, 0, handleMat, { radius: 0.01, castShadow: false });
  }

  const colW = axis === 'x' ? width : 0.2;
  const colD = axis === 'x' ? 0.2 : width;
  const colliderEntry = registry.addBoxColliderFromCenter(
    x,
    yBottom + height / 2,
    z,
    colW,
    height,
    colD,
    { isDoor: true }
  );

  let isOpen = startOpen;
  let animT = startOpen ? 1 : 0;

  const applyTransform = () => {
    if (type === 'swing') {
      pivot.rotation.y = animT * (Math.PI * 0.48) * swingDir;
    } else if (type === 'overhead') {
      pivot.position.y = animT * (height * 0.92);
    } else {
      pivot.position.x = animT * (width * 0.85) * slideDir;
    }
    colliderEntry.enabled = animT < 0.45;
  };
  applyTransform();

  const doorObj = {
    label,
    position: new THREE.Vector3(x, yBottom + 1.2, z),
    interactMesh: leafMesh,
    get isOpen() {
      return isOpen;
    },
    toggle() {
      isOpen = !isOpen;
    },
    setOpen(openState) {
      isOpen = openState;
    },
    update(dt) {
      const target = isOpen ? 1 : 0;
      if (Math.abs(target - animT) > 0.002) {
        animT += (target - animT) * Math.min(1, dt * 6.5);
        applyTransform();
      }
    }
  };

  registry.registerDoor(doorObj);
  return doorObj;
}

export function buildWindow(parent, cfg, mats, registry = null) {
  const { x, yBottom, z, width, height, axis = 'x', panels = 2, curtains = false, frameMat = mats.matteBlack } = cfg;

  const group = new THREE.Group();
  group.position.set(x, yBottom, z);
  if (axis === 'z') group.rotation.y = Math.PI / 2;
  parent.add(group);

  const f = 0.065;
  const d = 0.18;
  addBox(group, width, f, d, 0, f / 2, 0, frameMat);
  addBox(group, width, f, d, 0, height - f / 2, 0, frameMat);
  addBox(group, f, height, d, -width / 2 + f / 2, height / 2, 0, frameMat);
  addBox(group, f, height, d, width / 2 - f / 2, height / 2, 0, frameMat);

  for (let i = 1; i < panels; i++) {
    const mx = -width / 2 + (width / panels) * i;
    addBox(group, 0.045, height - f * 2, d * 0.75, mx, height / 2, 0, frameMat);
  }

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width - f, height - f), mats.glass);
  glass.position.set(0, height / 2, 0);
  group.add(glass);

  // Add glass pane collider so player cannot walk through closed windows
  if (registry) {
    const cw = axis === 'x' ? width : 0.18;
    const cd = axis === 'x' ? 0.18 : width;
    registry.addBoxColliderFromCenter(x, yBottom + height / 2, z, cw, height, cd);
  }

  // Soft pleated sheer curtain folds strictly on the interior face of the wall
  if (curtains) {
    const inward = cfg.curtainSide ?? (axis === 'x' ? (z >= 0 ? -1 : 1) : (x >= 0 ? -1 : 1));
    const cz = inward * 0.145;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, width + 0.26, 12), mats.brushedGold);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, height + 0.04, cz);
    group.add(rod);
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), mats.brushedGold);
      fin.position.set(side * (width / 2 + 0.15), height + 0.04, cz);
      group.add(fin);
      for (let p = 0; p < 4; p++) {
        const pleat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, Math.max(0.4, height - 0.1), 10),
          mats.curtainSheer
        );
        const px = side * (width / 2 - 0.12 - p * 0.09);
        pleat.position.set(px, height / 2, cz);
        group.add(pleat);
      }
    }
  }
}

export function buildCoveCeiling(parent, x, yCeiling, z, w, d, mats, opts = {}) {
  const { ledMat = mats.warmLed, depth = 0.22, inset = 0.55 } = opts;
  const g = new THREE.Group();
  g.position.set(x, yCeiling, z);
  parent.add(g);

  const fw = inset;
  addBox(g, w, depth, fw, 0, -depth / 2, d / 2 - fw / 2, mats.ceilingWhite, { castShadow: false });
  addBox(g, w, depth, fw, 0, -depth / 2, -d / 2 + fw / 2, mats.ceilingWhite, { castShadow: false });
  addBox(g, fw, depth, d - fw * 2, -w / 2 + fw / 2, -depth / 2, 0, mats.ceilingWhite, { castShadow: false });
  addBox(g, fw, depth, d - fw * 2, w / 2 - fw / 2, -depth / 2, 0, mats.ceilingWhite, { castShadow: false });

  const iw = w - fw * 2;
  const id = d - fw * 2;
  const s = 0.045;
  addBox(g, iw, s, s, 0, -depth + 0.04, id / 2 - 0.02, ledMat, { castShadow: false });
  addBox(g, iw, s, s, 0, -depth + 0.04, -id / 2 + 0.02, ledMat, { castShadow: false });
  addBox(g, s, s, id, -iw / 2 + 0.02, -depth + 0.04, 0, ledMat, { castShadow: false });
  addBox(g, s, s, id, iw / 2 - 0.02, -depth + 0.04, 0, ledMat, { castShadow: false });

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 16), mats.matteBlack);
      trim.position.set(sx * (w / 2 - fw * 0.5), -depth - 0.002, sz * (d / 2 - fw * 0.5));
      g.add(trim);
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), mats.warmBulb);
      puck.position.set(sx * (w / 2 - fw * 0.5), -depth - 0.005, sz * (d / 2 - fw * 0.5));
      g.add(puck);
    }
  }
}

export function buildChandelier(parent, x, yCeiling, z, mats, style = 'crystal') {
  const g = new THREE.Group();
  g.position.set(x, yCeiling, z);
  parent.add(g);

  if (style === 'ring') {
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 18), mats.darkWood);
    canopy.position.y = -0.02;
    g.add(canopy);
    for (const ang of [0, 2.1, 4.2]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 6), mats.matteBlack);
      wire.position.set(Math.cos(ang) * 0.45, -0.28, Math.sin(ang) * 0.45);
      g.add(wire);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 16, 48), mats.brushedGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.56;
    g.add(ring);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 12, 48), mats.warmBulb);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -0.58;
    g.add(glowRing);
  } else if (style === 'crystal') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.045, 32), mats.brushedGold);
    base.position.y = -0.022;
    g.add(base);
    for (let ring = 0; ring < 2; ring++) {
      const rad = ring === 0 ? 0.46 : 0.26;
      const drop = ring === 0 ? 0.36 : 0.55;
      const count = ring === 0 ? 20 : 12;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.006, drop, 8), mats.warmBulb);
        rod.position.set(Math.cos(a) * rad, -drop / 2 - 0.04, Math.sin(a) * rad);
        g.add(rod);
        const bead = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), mats.chrome);
        bead.position.set(Math.cos(a) * rad, -drop - 0.05, Math.sin(a) * rad);
        g.add(bead);
      }
    }
  } else {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.85, 12), mats.brushedGold);
    stem.position.y = -0.425;
    g.add(stem);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), mats.brushedGold);
    hub.position.y = -0.82;
    g.add(hub);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.46, 8), mats.brushedGold);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = -a;
      arm.position.set(Math.cos(a) * 0.23, -0.82, Math.sin(a) * 0.23);
      g.add(arm);

      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.18, 16), mats.warmBulb);
      shade.position.set(Math.cos(a) * 0.45, -0.7, Math.sin(a) * 0.45);
      g.add(shade);
    }
  }
}

export function buildBarrelChair(parent, x, yBottom, z, rotY, mats, registry) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  addContactShadow(g, 0, 0, 0, 1.15, 1.15, mats, 0.72);
  // 4 tapered brushed-gold legs
  for (const lx of [-0.28, 0.28]) {
    for (const lz of [-0.26, 0.26]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.26, 10), mats.brushedGold);
      leg.position.set(lx, 0.13, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  // Curved round upholstered seat cushion
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.22, 24), mats.creamFabric);
  seat.position.y = 0.34;
  seat.castShadow = true;
  g.add(seat);

  // Curved horseshoe backrest (open in front `+Z`)
  const backGeo = new THREE.CylinderGeometry(0.45, 0.43, 0.52, 24, 1, true, Math.PI * 0.35, Math.PI * 1.3);
  const backOuter = new THREE.Mesh(backGeo, mats.creamFabric);
  backOuter.position.y = 0.56;
  backOuter.castShadow = true;
  g.add(backOuter);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.06, 10, 24, Math.PI * 1.3), mats.creamFabric);
  rim.rotation.x = Math.PI / 2;
  rim.rotation.z = Math.PI * 0.85;
  rim.position.y = 0.8;
  g.add(rim);

  registry.addBoxColliderFromCenter(x, yBottom + 0.45, z, 0.9, 0.9, 0.9);
}

// Shared sculpted pointed botanical leaf shape
const _leafShape = new THREE.Shape();
_leafShape.moveTo(0, 0);
_leafShape.quadraticCurveTo(0.085, 0.12, 0.0, 0.34);
_leafShape.quadraticCurveTo(-0.085, 0.12, 0, 0);
const _leafGeo = new THREE.ShapeGeometry(_leafShape, 6);

const _broadLeafShape = new THREE.Shape();
_broadLeafShape.moveTo(0, 0);
_broadLeafShape.quadraticCurveTo(0.16, 0.12, 0.12, 0.34);
_broadLeafShape.quadraticCurveTo(0.0, 0.44, 0, 0.42);
_broadLeafShape.quadraticCurveTo(-0.12, 0.34, -0.16, 0.12);
_broadLeafShape.quadraticCurveTo(-0.05, 0.04, 0, 0);
const _broadLeafGeo = new THREE.ShapeGeometry(_broadLeafShape, 8);

const _swordShape = new THREE.Shape();
_swordShape.moveTo(-0.032, 0);
_swordShape.quadraticCurveTo(-0.045, 0.28, 0, 0.62);
_swordShape.quadraticCurveTo(0.045, 0.28, 0.032, 0);
_swordShape.closePath();
const _swordGeo = new THREE.ShapeGeometry(_swordShape, 6);

let _plantCounter = 0;

export function buildPlant(parent, x, yBottom, z, mats, scale = 1, potMat = mats.brushedGold, variety = 'auto') {
  const kinds = ['kentia', 'fiddle', 'snake', 'paradise', 'rubber'];
  const kind = variety === 'auto' ? kinds[_plantCounter++ % kinds.length] : variety;

  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.scale.setScalar(scale);
  parent.add(g);

  addContactShadow(g, 0, 0, 0, 0.68, 0.68, mats, 0.62);

  // Tailored pot stand / ceramic planter per variety (matching tall indoor plant styles!)
  const potY = kind === 'fiddle' || kind === 'rubber' ? 0.08 : 0;
  if (kind === 'fiddle' || kind === 'rubber') {
    const standMat = kind === 'fiddle' ? mats.brushedGold : mats.walnut;
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), standMat);
      leg.position.set(Math.cos(a) * 0.17, 0.16, Math.sin(a) * 0.17);
      g.add(leg);
    }
  }
  const potH = kind === 'snake' ? 0.32 : 0.4;
  const potMatUse = kind === 'snake' ? mats.whiteMarble : kind === 'kentia' ? mats.matteBlack : kind === 'paradise' ? mats.speckledCeramic : potMat;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, potH, 22), potMatUse);
  pot.position.y = potY + potH / 2;
  pot.castShadow = true;
  g.add(pot);

  const soilY = potY + potH - 0.015;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.035, 18), mats.soil);
  soil.position.y = soilY;
  g.add(soil);

  if (kind === 'snake') {
    // Architectural upright variegated sword blades (Sansevieria)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + i * 0.5;
      const r = (i % 3) * 0.045;
      const blade = new THREE.Mesh(_swordGeo, i % 3 === 0 ? mats.leafLight : mats.leafGreen);
      const hScale = 0.65 + (i % 4) * 0.16;
      blade.scale.set(0.85 + (i % 2) * 0.25, hScale, 1);
      blade.position.set(Math.cos(a) * r, soilY, Math.sin(a) * r);
      blade.rotation.order = 'YXZ';
      blade.rotation.y = a;
      blade.rotation.x = 0.06 + (i % 3) * 0.06;
      blade.castShadow = true;
      g.add(blade);
    }
  } else if (kind === 'fiddle') {
    // Tall woody stem with sculptural wide Violin/Fiddle-leaf foliage crown
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, soilY, 0),
      new THREE.Vector3(0.03, soilY + 0.42, -0.02),
      new THREE.Vector3(-0.02, soilY + 0.85, 0.02)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.018, 8, false), mats.bark));
    for (let i = 0; i < 16; i++) {
      const t = 0.35 + (i / 16) * 0.64;
      const p = trunkCurve.getPoint(t);
      const a = i * 1.9;
      const leaf = new THREE.Mesh(_broadLeafGeo, i % 3 === 0 ? mats.leafLight : mats.leafGreen);
      const ls = 0.62 + t * 0.25;
      leaf.scale.setScalar(ls);
      leaf.position.copy(p);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = a;
      leaf.rotation.x = 0.62 + (i % 3) * 0.18;
      leaf.castShadow = true;
      g.add(leaf);
    }
  } else if (kind === 'paradise') {
    // Tall sweeping paddle leaves fanning gracefully (Bird of Paradise)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const h = 0.52 + (i % 3) * 0.24;
      const stem = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, soilY, 0),
        new THREE.Vector3(Math.cos(a) * 0.08, soilY + h * 0.55, Math.sin(a) * 0.08),
        new THREE.Vector3(Math.cos(a) * 0.22, soilY + h, Math.sin(a) * 0.22)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 8, 0.011, 6, false), mats.leafGreen));
      const tip = stem.getPoint(1);
      const leaf = new THREE.Mesh(_broadLeafGeo, i % 2 === 0 ? mats.leafGreen : mats.leafLight);
      leaf.scale.set(0.75, 1.15, 0.75);
      leaf.position.copy(tip);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = 0.65 + (i % 3) * 0.16;
      leaf.castShadow = true;
      g.add(leaf);
    }
  } else if (kind === 'rubber') {
    // Dark glossy Rubber Tree on woody stem (avoid chaining .position onto g.add!)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.88, 8), mats.bark);
    trunk.position.y = soilY + 0.44;
    trunk.castShadow = true;
    g.add(trunk);
    const darkFoliage = mats.sagePlaster;
    for (let i = 0; i < 14; i++) {
      const y = soilY + 0.22 + (i / 14) * 0.68;
      const a = i * 2.39;
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.1, 6), mats.bark);
      twig.position.set(Math.cos(a) * 0.025, y, Math.sin(a) * 0.025);
      twig.rotation.order = 'YXZ';
      twig.rotation.y = a;
      twig.rotation.x = 0.65;
      g.add(twig);
      const leaf = new THREE.Mesh(_broadLeafGeo, i % 3 === 0 ? mats.leafGreen : darkFoliage);
      leaf.scale.set(0.45, 0.58, 0.45);
      leaf.position.set(Math.cos(a) * 0.045, y + 0.02, Math.sin(a) * 0.045);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = a;
      leaf.rotation.x = 0.72;
      leaf.castShadow = true;
      g.add(leaf);
    }
  } else {
    // 'kentia': feathery multi-arch palm fronds radiating cleanly
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * Math.PI * 2;
      const h = 0.72 + (f % 3) * 0.16;
      const rachis = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, soilY, 0),
        new THREE.Vector3(Math.cos(a) * 0.16, soilY + h * 0.68, Math.sin(a) * 0.16),
        new THREE.Vector3(Math.cos(a) * 0.42, soilY + h * 0.88, Math.sin(a) * 0.42)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(rachis, 8, 0.008, 6, false), mats.leafGreen));
      for (let t = 0.36; t <= 1.0; t += 0.16) {
        const pt = rachis.getPoint(t);
        for (const side of [-1, 1]) {
          const leaflet = new THREE.Mesh(_leafGeo, f % 2 === 0 ? mats.leafGreen : mats.leafLight);
          leaflet.scale.set(0.32, 0.85, 0.32);
          leaflet.position.copy(pt);
          leaflet.rotation.order = 'YXZ';
          leaflet.rotation.y = -a + side * 1.1;
          leaflet.rotation.x = 0.9 + t * 0.25;
          g.add(leaflet);
        }
      }
    }
  }
}

export function buildBed(parent, x, yBottom, z, rotY, mats, registry, opts = {}) {
  const {
    width = 2.0,
    length = 2.15,
    duvetMat = mats.creamFabric,
    accentMat = mats.pillowAccent,
    headboardWall = true,
    frameMat = mats.walnut,
    headboardMat = mats.beigeFabric,
    standMat = mats.walnut,
    standTopMat = mats.whiteMarble,
    underlit = false,
    rugShape = 'rect',
    rugMat = mats.rugBeige
  } = opts;

  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Soft rug & grounding shadow
  if (rugShape === 'organic') {
    const rw = (width + 1.35) * 0.52;
    const rl = (length + 0.88) * 0.52;
    const rugGeoShape = new THREE.Shape();
    rugGeoShape.moveTo(-rw * 0.88, -rl * 0.65);
    rugGeoShape.bezierCurveTo(-rw * 1.05, -rl * 0.05, -rw * 0.92, rl * 0.85, -rw * 0.15, rl * 0.96);
    rugGeoShape.bezierCurveTo(rw * 0.55, rl * 1.05, rw * 1.06, rl * 0.45, rw * 0.92, -rl * 0.35);
    rugGeoShape.bezierCurveTo(rw * 0.82, -rl * 0.95, 0, -rl * 1.02, -rw * 0.88, -rl * 0.65);
    const rugGeo = new THREE.ExtrudeGeometry(rugGeoShape, { depth: 0.015, bevelEnabled: false, curveSegments: 24 });
    rugGeo.rotateX(Math.PI / 2);
    const rugMesh = new THREE.Mesh(rugGeo, rugMat);
    rugMesh.position.set(0, 0.016, 0.16);
    rugMesh.receiveShadow = true;
    g.add(rugMesh);
  } else {
    addRoundedBox(g, width + 1.25, 0.016, length + 0.78, 0, 0.008, 0.12, rugMat, { radius: 0.008, castShadow: false });
  }
  addContactShadow(g, 0, 0.018, 0, width + 0.5, length + 0.4, mats, 0.85);

  // Walnut frame raised on tapered brass/walnut legs + clean non-overlapping layered mattress/duvet
  for (const fx of [-width / 2 - 0.02, width / 2 + 0.02]) {
    for (const fz of [-length / 2, length / 2]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.08, 10), mats.brushedGold);
      foot.position.set(fx, 0.056, fz);
      g.add(foot);
    }
  }
  if (underlit) {
    addBox(g, width - 0.34, 0.08, length - 0.28, 0, 0.04, 0, mats.matteBlack, { castShadow: false });
    addBox(g, width + 0.02, 0.022, length - 0.04, 0, 0.072, 0, mats.coveLed, { castShadow: false });
  }
  const bedFrame = addRoundedBox(g, width + 0.14, 0.2, 0.06 + length, 0, 0.18, 0, frameMat, { radius: 0.025 });
  addRoundedBox(g, width, 0.2, length - 0.02, 0, 0.37, 0.01, mats.porcelainWhite, { radius: 0.05 });
  addRoundedBox(g, width + 0.05, 0.09, length * 0.65, 0, 0.49, length * 0.16, duvetMat, { radius: 0.04 });
  addRoundedBox(g, width + 0.07, 0.065, 0.42, 0, 0.54, length * 0.34, accentMat, { radius: 0.03 });

  // Vertical Tufted Headboard Cushions
  const hbZ = -length / 2 - 0.06;
  const cols = 6;
  const colW = (width + 0.36) / cols;
  for (let i = 0; i < cols; i++) {
    addRoundedBox(
      g,
      colW - 0.015,
      1.26,
      0.11,
      -(width + 0.36) / 2 + colW * (i + 0.5),
      0.72,
      hbZ,
      headboardMat,
      { radius: 0.032 }
    );
  }

  if (headboardWall) {
    for (const side of [-1, 1]) {
      buildFlutedPanel(g, 0.7, 2.65, side * (width / 2 + 0.58), 1.34, -length / 2 - 0.1, 'x', mats.walnut, mats.darkWood);
      addBox(g, 0.03, 2.48, 0.04, side * (width / 2 + 0.2), 1.3, -length / 2 - 0.07, mats.warmLed, { castShadow: false });
    }
  }

  // Soft Rounded Pillows resting cleanly atop mattress
  for (const side of [-1, 1]) {
    addRoundedBox(g, 0.66, 0.14, 0.38, side * 0.46, 0.54, -length / 2 + 0.27, mats.porcelainWhite, { radius: 0.055 });
    addRoundedBox(g, 0.48, 0.12, 0.24, side * 0.45, 0.59, -length / 2 + 0.47, accentMat, { radius: 0.045 });
  }

  // Nightstands + Turned Lamps (each gets its own tight collider!)
  for (const side of [-1, 1]) {
    const nx = side * (width / 2 + 0.45);
    const nz = -length / 2 + 0.26;
    const sideStandMat = Array.isArray(standMat) ? (nx < 0 ? standMat[0] : standMat[1]) : standMat;
    const stand = addRoundedBox(g, 0.52, 0.46, 0.46, nx, 0.23, nz, sideStandMat, { radius: 0.025 });
    addRoundedBox(g, 0.54, 0.04, 0.48, nx, 0.48, nz, standTopMat, { radius: 0.015 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.16, 16), mats.brushedGold);
    base.position.set(nx, 0.58, nz);
    g.add(base);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.145, 0.2, 20), mats.warmBulb);
    shade.position.set(nx, 0.75, nz);
    g.add(shade);

    const sBox = getWorldBox(stand);
    registry.addCollider(sBox.min.x, yBottom, sBox.min.z, sBox.max.x, yBottom + 0.85, sBox.max.z);
  }

  const bedBox = getWorldBox(bedFrame);
  registry.addCollider(
    bedBox.min.x,
    yBottom,
    bedBox.min.z,
    bedBox.max.x,
    yBottom + 1.35,
    bedBox.max.z
  );
}

export function buildWardrobe(parent, x, yBottom, z, rotY, width, height, mats, registry) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  addRoundedBox(g, width, height, 0.6, 0, height / 2, 0, mats.walnut, { radius: 0.015 });
  const doors = Math.max(2, Math.round(width / 0.75));
  const dw = (width - 0.08) / doors;
  for (let i = 0; i < doors; i++) {
    const dx = -width / 2 + 0.04 + dw * (i + 0.5);
    addRoundedBox(
      g,
      dw - 0.025,
      height - 0.08,
      0.03,
      dx,
      height / 2,
      0.305,
      i % 2 === 0 ? mats.glossyCreamCabinet : mats.walnut,
      { radius: 0.01 }
    );
    addRoundedBox(g, 0.022, 0.48, 0.04, dx + dw * 0.35, 1.2, 0.33, mats.brushedGold, { radius: 0.008, castShadow: false });
  }

  const worldBox = getWorldBox(g);
  registry.addCollider(worldBox.min.x, yBottom, worldBox.min.z, worldBox.max.x, yBottom + height, worldBox.max.z);
}

export function buildTVUnit(parent, x, yBottom, z, rotY, width, mats, screenMat, registry) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  const consoleMesh = addRoundedBox(g, width, 0.4, 0.45, 0, 0.46, 0, mats.taupeCabinet, { radius: 0.02 });
  // 3 Tailored recessed drawer bays + slim brushed-gold top pulls flush on console front
  const bays = 3;
  const bayW = (width - 0.14) / bays;
  for (let i = 0; i < bays; i++) {
    const bx = -width / 2 + 0.07 + bayW * (i + 0.5);
    addRoundedBox(g, bayW - 0.03, 0.3, 0.022, bx, 0.46, 0.226, mats.glossyCreamCabinet, { radius: 0.008 });
    addBox(g, 0.2, 0.014, 0.02, bx, 0.565, 0.238, mats.brushedGold, { castShadow: false });
  }
  addRoundedBox(g, width + 0.02, 0.04, 0.47, 0, 0.68, 0, mats.whiteMarble, { radius: 0.015 });
  addBox(g, width - 0.1, 0.03, 0.04, 0, 0.24, -0.1, mats.warmLed, { castShadow: false });
  addContactShadow(g, 0, 0, 0, width, 0.6, mats, 0.6);

  // Decorative brass spheres on console
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), mats.brushedGold);
  orb.position.set(-width * 0.36, 0.785, 0.04);
  g.add(orb);

  const tvW = Math.min(2.3, width * 0.78);
  const tvH = tvW * 0.56;
  addRoundedBox(g, tvW + 0.06, tvH + 0.06, 0.045, 0, 1.48, -0.15, mats.matteBlack, { radius: 0.012 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(tvW, tvH), screenMat);
  scr.position.set(0, 1.48, -0.12);
  g.add(scr);

  const worldBox = getWorldBox(consoleMesh);
  registry.addCollider(worldBox.min.x, yBottom, worldBox.min.z, worldBox.max.x, yBottom + 1.0, worldBox.max.z);
}

export function buildSplitAC(parent, x, y, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  addRoundedBox(g, 1.05, 0.28, 0.22, 0, 0, 0, mats.porcelainWhite, { radius: 0.05 });
  addBox(g, 0.96, 0.035, 0.04, 0, -0.09, 0.1, mats.matteBlack, { castShadow: false });
}

export function buildFretworkRailing(parent, x1, z1, x2, z2, yBottom, height, mats, registry) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);

  const g = new THREE.Group();
  g.position.set((x1 + x2) / 2, yBottom, (z1 + z2) / 2);
  g.rotation.y = angle;
  parent.add(g);

  addRoundedBox(g, len, 0.08, 0.1, 0, height - 0.04, 0, mats.darkWood, { radius: 0.02 });
  addBox(g, len, 0.07, 0.08, 0, 0.035, 0, mats.darkWood);

  for (const sx of [-1, 1]) {
    const px = sx * (len / 2 - 0.06);
    addRoundedBox(g, 0.11, height + 0.08, 0.11, px, (height + 0.08) / 2, 0, mats.darkWood, { radius: 0.02 });
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), mats.darkWood);
    finial.position.set(px, height + 0.13, 0);
    g.add(finial);
  }

  const bays = Math.max(2, Math.floor(len / 0.48));
  const bayW = (len - 0.22) / bays;
  for (let i = 0; i < bays; i++) {
    const bx = -len / 2 + 0.11 + bayW * (i + 0.5);
    addBox(g, 0.04, height - 0.12, 0.04, bx - bayW * 0.3, height / 2, 0, mats.darkWood);
    addBox(g, 0.04, height - 0.12, 0.04, bx + bayW * 0.3, height / 2, 0, mats.darkWood);
    addBox(g, bayW * 0.62, 0.04, 0.04, bx, height * 0.5, 0, mats.darkWood);
    addBox(g, 0.04, height * 0.45, 0.04, bx, height * 0.5, 0, mats.darkWood);
  }

  if (registry) {
    const box = getWorldBox(g);
    registry.addCollider(box.min.x, yBottom, box.min.z, box.max.x, yBottom + height + 0.3, box.max.z);
  }
}

export function buildGlassRailing(parent, x1, z1, x2, z2, yBottom, height, mats, registry) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);

  const g = new THREE.Group();
  g.position.set((x1 + x2) / 2, yBottom, (z1 + z2) / 2);
  g.rotation.y = angle;
  parent.add(g);

  addRoundedBox(g, len, 0.055, 0.075, 0, height - 0.025, 0, mats.matteBlack, { radius: 0.015 });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(len - 0.06, height - 0.08, 0.02), mats.glass);
  glass.position.set(0, height / 2, 0);
  g.add(glass);

  const posts = Math.max(2, Math.ceil(len / 1.8) + 1);
  for (let i = 0; i < posts; i++) {
    const px = -len / 2 + (len / (posts - 1)) * i;
    addBox(g, 0.045, height, 0.055, px, height / 2, 0, mats.matteBlack);
  }

  if (registry) {
    const box = getWorldBox(g);
    registry.addCollider(box.min.x, yBottom, box.min.z, box.max.x, yBottom + height + 0.35, box.max.z);
  }
}

/**
 * Modern Architectural Warm Greige & Matte-Black Luxury Spa Bathroom (Image #4),
 * supporting compact corner showers, north windows, cylindrical flanking sconces,
 * and floating oak vanity + matte-black framed 1024px Reflector mirror.
 */
export function buildLuxuryBathroom(parent, bounds, mats, registry, opts = {}) {
  const { minX, maxX, minZ, maxZ, yBottom, yTop, doorSide = 'west', doorZ } = bounds;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const w = maxX - minX;
  const d = maxZ - minZ;
  const H = yTop - yBottom;

  const tileMat = mats.warmGreigeStone || mats.greyMarbleTile;
  const metalMat = mats.matteBlack;

  // Oriented room container: -Z is back wall opposite door, +Z is doorway, -X is left, +X is right
  const roomG = new THREE.Group();
  roomG.position.set(cx, yBottom, cz);
  roomG.rotation.y = doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
  parent.add(roomG);
  roomG.updateMatrixWorld(true);

  const roomD = w;
  const roomW = d;
  const ix1 = -roomW / 2 + 0.1;
  const ix2 = roomW / 2 - 0.1;
  const izBack = -roomD / 2 + 0.1;
  const izFront = roomD / 2 - 0.1;
  const spanW = ix2 - ix1;
  const spanD = izFront - izBack;
  const isCompactBath = roomD < 2.1;

  // Floor & flush architectural ceiling with 3 recessed spots
  addBox(roomG, spanW + 0.04, 0.02, spanD + 0.04, 0, -0.01, 0, tileMat, { castShadow: false });
  addBox(roomG, spanW + 0.04, 0.03, spanD + 0.04, 0, H - 0.015, 0, mats.porcelainWhite, { castShadow: false });

  // Warm travertine back wall + right vanity wall (left wall leaves window openings clear)
  addBox(roomG, spanW, H - 0.04, 0.025, 0, (H - 0.04) / 2, izBack - 0.012, tileMat, { castShadow: false });
  addBox(roomG, 0.025, H - 0.04, spanD, ix2 + 0.012, (H - 0.04) / 2, 0, tileMat, { castShadow: false });
  addBox(roomG, 0.025, H * 0.42, spanD, ix1 - 0.012, H * 0.21, 0, tileMat, { castShadow: false });

  // 1. WALK-IN CURBLESS GLASS SHOWER (Back-Left: ix1 .. pierX, izBack .. izBack + showerD)
  const showerW = spanW * 0.54;
  const showerD = isCompactBath ? Math.min(0.6, spanD * 0.38) : Math.min(0.92, spanD * 0.45);
  const pierX = ix1 + showerW;
  const showerZMid = izBack + showerD / 2;
  const showerXMid = (ix1 + pierX) / 2;

  // Ceiling cove wash down back shower wall
  addBox(roomG, showerW - 0.06, 0.018, 0.03, showerXMid, H - 0.055, izBack + 0.02, mats.warmLed, { castShadow: false });

  // Wide horizontal backlit bottle niche on back shower wall
  const nicheW = Math.max(0.55, showerW * 0.72);
  addBox(roomG, nicheW, 0.28, 0.035, showerXMid, 1.24, izBack + 0.018, mats.darkStone);
  addBox(roomG, nicheW - 0.04, 0.02, 0.03, showerXMid, 1.36, izBack + 0.025, mats.warmLed, { castShadow: false });
  for (const bx of [-0.18, -0.09]) {
    const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.13, 12), metalMat);
    btl.position.set(showerXMid + bx, 1.18, izBack + 0.03);
    roomG.add(btl);
  }
  buildPlant(roomG, showerXMid + nicheW * 0.26, 1.12, izBack + 0.03, mats, 0.16, mats.speckledCeramic);

  // Linear trench drain on right side inside shower
  addBox(roomG, 0.045, 0.005, showerD * 0.78, pierX - 0.1, 0.003, showerZMid, metalMat, { castShadow: false });

  // Center-back Travertine Divider Pier Wall separating Shower (Left) & WC Alcove (Right)
  const pier = addBox(roomG, 0.09, H - 0.04, showerD, pierX, (H - 0.04) / 2, showerZMid, tileMat);
  const pierBox = getWorldBox(pier);
  registry.addCollider(pierBox.min.x, pierBox.min.y, pierBox.min.z, pierBox.max.x, pierBox.max.y, pierBox.max.z);

  // Brushed-gold rain shower arm + round head + mixer mounted on pier facing into shower (-X)
  addBox(roomG, 0.34, 0.022, 0.022, pierX - 0.21, 2.24, showerZMid, mats.brushedGold);
  const rHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.018, 22), mats.brushedGold);
  rHead.position.set(pierX - 0.37, 2.21, showerZMid);
  roomG.add(rHead);
  addBox(roomG, 0.018, 0.42, 0.08, pierX - 0.052, 1.18, showerZMid, mats.brushedGold);

  // Full-height frameless clear glass screen covering left 42% of shower front (wide walk-in entry gap!)
  const glassW = showerW * 0.42;
  const glassFrontZ = izBack + showerD;
  const glassPanel = addBox(roomG, glassW, H - 0.05, 0.016, ix1 + glassW / 2, (H - 0.05) / 2, glassFrontZ, mats.interiorGlass || mats.glass);
  const gpBox = getWorldBox(glassPanel);
  registry.addCollider(gpBox.min.x, gpBox.min.y, gpBox.min.z, gpBox.max.x, gpBox.max.y, gpBox.max.z);
  addBox(roomG, glassW, 0.022, 0.026, ix1 + glassW / 2, H - 0.045, glassFrontZ, mats.brushedGold);
  addBox(roomG, 0.03, 0.025, 0.026, ix1 + 0.02, 0.03, glassFrontZ, mats.brushedGold);

  // 2. BACK-RIGHT WC ALCOVE (pierX .. ix2, facing +Z toward entrance)
  const wcX = (pierX + ix2) / 2 + 0.04;
  const wcZ = izBack + 0.26;
  const bowlPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.13, 0.03),
    new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.19, 0.28),
    new THREE.Vector2(0.0, 0.28)
  ];
  const toiletBowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 24), mats.porcelainWhite);
  toiletBowl.scale.set(0.88, 1.0, 1.18);
  toiletBowl.position.set(wcX, 0.22, wcZ);
  toiletBowl.castShadow = true;
  roomG.add(toiletBowl);
  const wcSeat = addRoundedBox(roomG, 0.34, 0.036, 0.42, wcX, 0.51, wcZ, mats.porcelainWhite, { radius: 0.02 });
  const wcBox = getWorldBox(wcSeat);
  registry.addCollider(wcBox.min.x, yBottom, wcBox.min.z, wcBox.max.x, yBottom + 0.6, wcBox.max.z);

  // Matte white twin-button flush plate + backlit WC niche w/ diffuser & plant + black louvered window accent
  addRoundedBox(roomG, 0.2, 0.13, 0.018, wcX, 1.0, izBack + 0.012, mats.porcelainWhite, { radius: 0.008 });
  const wcNicheW = Math.min(0.56, (ix2 - pierX) * 0.78);
  addBox(roomG, wcNicheW, 0.22, 0.03, wcX, 1.36, izBack + 0.015, mats.darkStone);
  addBox(roomG, wcNicheW - 0.04, 0.018, 0.024, wcX, 1.45, izBack + 0.022, mats.warmLed, { castShadow: false });
  buildPlant(roomG, wcX - wcNicheW * 0.26, 1.26, izBack + 0.03, mats, 0.14, mats.speckledCeramic);
  const diffBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.09, 12), mats.amberGlass);
  diffBottle.position.set(wcX + wcNicheW * 0.24, 1.305, izBack + 0.03);
  roomG.add(diffBottle);
  addBox(roomG, wcNicheW, 0.38, 0.035, wcX, 1.98, izBack + 0.015, metalMat);
  for (let l = -1; l <= 1; l++) {
    addBox(roomG, wcNicheW - 0.06, 0.02, 0.04, wcX, 1.98 + l * 0.09, izBack + 0.02, metalMat);
  }

  // 3. RIGHT WALL: BACKLIT BUILT-IN CUBBIES + FLOATING TRAVERTINE VANITY + MIRROR + PENDANT
  const cubbyZ = izBack + showerD + 0.14;
  if (!isCompactBath) {
    addBox(roomG, 0.14, 1.75, 0.26, ix2 - 0.07, 1.18, cubbyZ, tileMat);
    for (const sy of [0.68, 1.15, 1.62]) {
      addBox(roomG, 0.12, 0.022, 0.22, ix2 - 0.06, sy, cubbyZ, mats.warmLed, { castShadow: false });
    }
    buildPlant(roomG, ix2 - 0.07, 1.66, cubbyZ, mats, 0.16, mats.speckledCeramic);
  }

  const vanD = isCompactBath ? 0.28 : 0.34;
  const vanLen = isCompactBath ? 0.48 : Math.min(0.84, spanD - showerD - 0.42);
  const vanZ = isCompactBath
    ? izBack + showerD + vanLen / 2 + 0.02
    : Math.min(izFront - vanLen / 2 - 0.26, cubbyZ + 0.2 + vanLen / 2);
  const vanSlab = addRoundedBox(roomG, vanD, 0.14, vanLen, ix2 - vanD / 2, 0.78, vanZ, tileMat, { radius: 0.012 });
  const vBox = getWorldBox(vanSlab);
  registry.addCollider(vBox.min.x, yBottom, vBox.min.z, vBox.max.x, yBottom + 0.9, vBox.max.z);
  // Lower dark espresso floating shelf + warm under-shelf LED + folded spa towels
  addRoundedBox(roomG, vanD - 0.04, 0.05, vanLen - 0.04, ix2 - vanD / 2 + 0.02, 0.42, vanZ, mats.espressoWood, { radius: 0.01 });
  addBox(roomG, 0.03, 0.016, vanLen - 0.12, ix2 - vanD / 2 + 0.02, 0.388, vanZ, mats.warmLed, { castShadow: false });
  addRoundedBox(roomG, 0.22, 0.055, 0.22, ix2 - vanD / 2 + 0.02, 0.472, vanZ - vanLen * 0.2, mats.creamFabric, { radius: 0.015 });
  addRoundedBox(roomG, 0.2, 0.045, 0.2, ix2 - vanD / 2 + 0.02, 0.522, vanZ - vanLen * 0.2, mats.creamFabric, { radius: 0.014 });

  // Stone vessel bowl sink + brushed-gold wall faucet
  const sinkPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.17, 0.05),
    new THREE.Vector2(0.185, 0.115),
    new THREE.Vector2(0.165, 0.12),
    new THREE.Vector2(0.14, 0.05),
    new THREE.Vector2(0.0, 0.02)
  ];
  const sinkMesh = new THREE.Mesh(new THREE.LatheGeometry(sinkPts, 26), tileMat);
  sinkMesh.position.set(ix2 - vanD / 2, 0.85, vanZ);
  sinkMesh.castShadow = true;
  roomG.add(sinkMesh);
  addBox(roomG, 0.14, 0.022, 0.022, ix2 - 0.08, 1.06, vanZ, mats.brushedGold);
  // Vanity countertop amber soap dispenser, frosted candle & lower woven basket
  const vSoap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.12, 12), mats.amberGlass);
  vSoap.position.set(ix2 - vanD * 0.45, 0.91, vanZ + vanLen * 0.32);
  roomG.add(vSoap);
  const vCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 12), mats.creamFabric);
  vCandle.position.set(ix2 - vanD * 0.52, 0.88, vanZ - vanLen * 0.32);
  roomG.add(vCandle);
  const vBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.12, 14), mats.warmRattan);
  vBasket.position.set(ix2 - vanD / 2 + 0.02, 0.505, vanZ + vanLen * 0.22);
  roomG.add(vBasket);

  // Rounded-corner mirror facing -X across the room
  const mirW = Math.min(0.76, vanLen * 0.85);
  createRealMirror(roomG, 0.38, ix2 - 0.018, 1.56, vanZ, -Math.PI / 2, mats, {
    shape: 'rect',
    width: mirW,
    height: 1.02,
    frameMat: metalMat
  });

  // Hanging vertical frosted glass cylinder pendant beside mirror
  const pendZ = cubbyZ + 0.14;
  const pCord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, H - 1.58, 8), mats.brushedGold);
  pCord.position.set(ix2 - 0.2, (H + 1.58) / 2, pendZ);
  roomG.add(pCord);
  const pBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 14), mats.warmBulb);
  pBulb.position.set(ix2 - 0.2, 1.48, pendZ);
  roomG.add(pBulb);

  // 4. FOREGROUND LEFT TOWEL BAR, WOVEN PLANT BASKET & WOVEN RUNNER RUG
  addBox(roomG, 0.03, 0.025, 0.32, ix1 + 0.04, 1.02, izFront - 0.42, metalMat);
  addRoundedBox(roomG, 0.04, 0.36, 0.2, ix1 + 0.05, 0.84, izFront - 0.42, mats.creamFabric, { radius: 0.012 });
  buildPlant(roomG, ix1 + 0.2, 0.0, izFront - 0.26, mats, 0.42, mats.warmRattan, 'fiddle');
  addRoundedBox(roomG, 0.54, 0.016, Math.min(1.05, spanD * 0.45), -0.05, 0.008, izFront - spanD * 0.26, mats.warmRattan, {
    radius: 0.008,
    castShadow: false
  });

  // Recessed warm ceiling downlights
  for (const [lx, lz] of [
    [showerXMid, showerZMid],
    [wcX, showerZMid],
    [0, 0.18]
  ]) {
    const cRing = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 18), metalMat);
    cRing.position.set(lx, H - 0.032, lz);
    roomG.add(cRing);
    const cLens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.015, 16), mats.warmBulb);
    cLens.position.set(lx, H - 0.035, lz);
    roomG.add(cLens);
  }

  if (opts.addDoor && (doorSide === 'east' || doorSide === 'west')) {
    const dx = doorSide === 'east' ? maxX : minX;
    createDoor(
      parent,
      {
        x: dx,
        yBottom,
        z: doorZ ?? cz,
        width: isCompactBath ? 0.76 : 0.82,
        height: 2.35,
        axis: 'z',
        hingeDir: 1,
        swingDir: opts.swingDir ?? (doorSide === 'east' ? -1 : 1),
        label: opts.doorLabel || 'Bathroom Door'
      },
      mats,
      registry
    );
  }
}

function addSlopedRailRun(parent, x0, y0, x1, y1, zPos, mats, registry, { railH = 0.94, addCollider = false } = {}) {
  const ax = Math.min(x0, x1);
  const bx = Math.max(x0, x1);
  const ay = x0 <= x1 ? y0 : y1;
  const by = x0 <= x1 ? y1 : y0;
  const spanX = bx - ax;
  const spanY = by - ay;
  const len = Math.hypot(spanX, spanY);
  const ang = Math.atan2(spanY, spanX);

  // Vertical matte-black newel posts cleanly capping both ends
  for (const [px, py] of [
    [ax, ay],
    [bx, by]
  ]) {
    addBox(parent, 0.044, railH + 0.05, 0.044, px, py + railH / 2 - 0.01, zPos, mats.matteBlack);
  }

  // Vertical-edged parallelogram balustrade glass (never leans/slices past top or bottom steps!)
  const shape = new THREE.Shape();
  shape.moveTo(ax, ay - 0.02);
  shape.lineTo(bx, by - 0.02);
  shape.lineTo(bx, by + railH - 0.03);
  shape.lineTo(ax, ay + railH - 0.03);
  shape.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
  glassGeo.translate(0, 0, -0.01);
  const glassMesh = new THREE.Mesh(glassGeo, mats.interiorGlass || mats.glass);
  glassMesh.position.z = zPos;
  parent.add(glassMesh);

  // Mitered dark wood top handrail meeting both newel posts
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.04, 0.056), mats.darkWood);
  rail.position.set((ax + bx) / 2, (ay + by) / 2 + railH + 0.01, zPos);
  rail.rotation.z = ang;
  rail.castShadow = true;
  parent.add(rail);

  if (addCollider && registry) {
    const segs = 3;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const sx0 = ax + spanX * t0;
      const sx1 = ax + spanX * t1;
      const syMin = Math.min(ay + spanY * t0, ay + spanY * t1);
      const syMax = Math.max(ay + spanY * t0, ay + spanY * t1) + railH;
      registry.addCollider(sx0, syMin, zPos - 0.03, sx1, syMax, zPos + 0.03);
    }
  }
}

/**
 * Shared U-turn staircase with recessed mono-stringer (zero protrusion) and
 * complete continuous vertical-edge glass + matte-black railings on both runs.
 */
export function buildUTurnStaircase(root, cfg, mats, registry) {
  const { yStart, yMid, yTop, connectToGuardrailZ = null } = cfg;
  const xLeft = 1.25;
  const xTurn = 3.1;
  const xEast = 3.88;
  const nSteps = 9;
  const runW = (xTurn - xLeft) / nSteps;
  const railH = 0.94;

  // Lower Flight (North half Z = -1.80, UP climbing +X from yStart to yMid)
  const rise1 = (yMid - yStart) / nSteps;
  for (let i = 0; i < nSteps; i++) {
    const sy = yStart + (i + 1) * rise1;
    const sx = xLeft + (i + 0.5) * runW;
    addRoundedBox(root, runW + 0.02, 0.08, 0.86, sx, sy - 0.04, -1.8, mats.walnut, { radius: 0.012 });
    addBox(root, 0.024, 0.018, 0.8, sx - runW / 2 + 0.015, sy - 0.086, -1.8, mats.warmLed, { castShadow: false });
  }
  registry.addRampZone(xLeft - 0.08, -2.28, xTurn + 0.08, -1.32, xLeft, yStart, xTurn, yMid, 'x');

  // East Mid-Landing (`X: +3.10..+3.88, Z: -2.26..-0.34, Y = yMid`)
  addRoundedBox(root, xEast - xTurn, 0.14, 1.92, (xTurn + xEast) / 2, yMid - 0.07, -1.3, mats.walnut, { radius: 0.015 });
  registry.addFloorZone(xTurn - 0.05, -2.28, xEast, -0.32, yMid);

  // Upper Flight (South half Z = -0.80, UP climbing -X from yMid to yTop)
  const rise2 = (yTop - yMid) / nSteps;
  for (let i = 0; i < nSteps; i++) {
    const sy = yMid + (i + 1) * rise2;
    const sx = xTurn - (i + 0.5) * runW;
    addRoundedBox(root, runW + 0.02, 0.08, 0.86, sx, sy - 0.04, -0.8, mats.walnut, { radius: 0.012 });
    addBox(root, 0.024, 0.018, 0.8, sx + runW / 2 - 0.015, sy - 0.086, -0.8, mats.warmLed, { castShadow: false });
  }
  registry.addRampZone(xLeft - 0.08, -1.28, xTurn + 0.08, -0.32, xTurn, yMid, xLeft, yTop, 'x');

  // Recessed Central Mono-Stringers tucked completely below treads (zero sticking beams!)
  const lowStr = new THREE.Shape();
  lowStr.moveTo(xLeft + 0.16, yStart + 0.002);
  lowStr.lineTo(xTurn, yMid - 0.22);
  lowStr.lineTo(xTurn, yMid - 0.085);
  lowStr.lineTo(xLeft + 0.16, yStart + 0.085);
  lowStr.closePath();
  const lowGeo = new THREE.ExtrudeGeometry(lowStr, { depth: 0.1, bevelEnabled: false });
  lowGeo.translate(0, 0, -0.05);
  const lowMesh = new THREE.Mesh(lowGeo, mats.matteBlack);
  lowMesh.position.z = -1.8;
  lowMesh.castShadow = true;
  root.add(lowMesh);

  const upStr = new THREE.Shape();
  upStr.moveTo(xTurn, yMid - 0.22);
  upStr.lineTo(xLeft + 0.06, yTop - 0.21);
  upStr.lineTo(xLeft + 0.06, yTop - 0.085);
  upStr.lineTo(xTurn, yMid - 0.085);
  upStr.closePath();
  const upGeo = new THREE.ExtrudeGeometry(upStr, { depth: 0.1, bevelEnabled: false });
  upGeo.translate(0, 0, -0.05);
  const upMesh = new THREE.Mesh(upGeo, mats.matteBlack);
  upMesh.position.z = -0.8;
  upMesh.castShadow = true;
  root.add(upMesh);

  // Continuous Glass & Matte-Black Railings along BOTH runs + Mid-Landing + South Open Edge
  addSlopedRailRun(root, xLeft + 0.04, yStart, xTurn, yMid, -1.35, mats, registry, { railH, addCollider: true });
  addSlopedRailRun(root, xTurn, yMid, xLeft + 0.02, yTop, -1.25, mats, registry, { railH, addCollider: true });
  // Turn Spine Bridge connecting Lower & Upper Spine Newel Posts at Mid-Landing
  addBox(root, 0.044, 0.04, 0.15, xTurn, yMid + railH + 0.01, -1.3, mats.darkWood);
  // Upper South Open Glass Railing + Mid-Landing South Return Guardrail
  addSlopedRailRun(root, xTurn, yMid, xLeft + 0.02, yTop, -0.32, mats, registry, { railH, addCollider: true });
  addSlopedRailRun(root, xTurn, yMid, xEast - 0.02, yMid, -0.32, mats, registry, { railH, addCollider: true });

  if (connectToGuardrailZ !== null) {
    const gzLen = Math.abs(connectToGuardrailZ - -0.32);
    const gzMid = (connectToGuardrailZ + -0.32) / 2;
    addBox(root, 0.044, railH + 0.05, 0.044, xLeft + 0.02, yTop + railH / 2 - 0.01, connectToGuardrailZ, mats.matteBlack);
    addBox(root, 0.056, 0.04, gzLen + 0.04, xLeft + 0.02, yTop + railH + 0.01, gzMid, mats.darkWood);
    addBox(root, 0.02, railH - 0.05, gzLen, xLeft + 0.02, yTop + railH / 2 - 0.02, gzMid, mats.interiorGlass || mats.glass);
  }
}
