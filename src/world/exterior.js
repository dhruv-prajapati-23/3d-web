import * as THREE from 'three';
import {
  addBox,
  addContactShadow,
  addRoundedBox,
  buildGlassRailing,
  buildPlant,
  buildWallWithOpenings,
  buildWindow,
  getWorldBox
} from './furnitureHelpers.js';
import {
  buildCeramicVase,
  buildPatioChair,
  buildWallSconce
} from './propsHelpers.js';

function buildStylizedCar(parent, x, z, rotY, bodyMat, mats, registry, isSUV = false) {
  const g = new THREE.Group();
  g.position.set(x, 0.05, z);
  g.rotation.y = rotY;
  parent.add(g);

  addContactShadow(g, 0, 0.01, 0, 2.35, 4.7, mats, 0.88);

  const roofH = isSUV ? 1.44 : 1.3;
  const hoodH = isSUV ? 0.9 : 0.76;
  const shape = new THREE.Shape();
  shape.moveTo(-2.05, 0.34);
  shape.lineTo(-2.08, 0.76);
  shape.quadraticCurveTo(-2.0, roofH * 0.92, -1.28, roofH);
  shape.lineTo(0.24, roofH);
  shape.quadraticCurveTo(0.82, hoodH + 0.08, 1.1, hoodH);
  shape.lineTo(1.96, hoodH - 0.1);
  shape.quadraticCurveTo(2.12, 0.65, 2.08, 0.34);
  shape.lineTo(-2.05, 0.34);

  const width = isSUV ? 1.8 : 1.72;
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.12,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3
  });
  bodyGeo.translate(0, 0, -(width - 0.12) / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.rotation.y = -Math.PI / 2;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);

  const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.56), mats.glass);
  glassFront.position.set(0, roofH - 0.24, 0.62);
  glassFront.rotation.x = -0.92;
  g.add(glassFront);

  const glassRear = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.52), mats.glass);
  glassRear.position.set(0, roofH - 0.22, -1.6);
  glassRear.rotation.x = 0.92;
  glassRear.rotation.y = Math.PI;
  g.add(glassRear);

  for (const sx of [-1, 1]) {
    addRoundedBox(g, 0.03, 0.32, 1.44, sx * (width / 2 - 0.02), roofH - 0.24, -0.48, mats.glass, {
      radius: 0.01,
      castShadow: false
    });
    addRoundedBox(g, 0.15, 0.085, 0.1, sx * (width / 2 + 0.075), hoodH + 0.07, 0.64, bodyMat, {
      radius: 0.02
    });
  }

  addRoundedBox(g, 0.9, 0.24, 0.06, 0, 0.46, 2.1, mats.matteBlack, { radius: 0.02 });
  for (const sx of [-1, 1]) {
    addRoundedBox(g, 0.34, 0.095, 0.06, sx * 0.6, 0.56, 2.08, mats.headlight, { radius: 0.02, castShadow: false });
    addRoundedBox(g, 0.38, 0.085, 0.06, sx * 0.58, 0.64, -2.08, mats.taillight, { radius: 0.02, castShadow: false });
  }
  addBox(g, 1.32, 0.028, 0.04, 0, 0.64, -2.1, mats.taillight, { castShadow: false });

  const tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 26);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.23, 20);
  const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.24, 12);
  for (const wx of [-width / 2 + 0.05, width / 2 - 0.05]) {
    for (const wz of [-1.28, 1.24]) {
      const tire = new THREE.Mesh(tireGeo, mats.matteBlack);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.33, wz);
      tire.castShadow = true;
      g.add(tire);

      const rim = new THREE.Mesh(rimGeo, mats.chrome);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.33, wz);
      g.add(rim);

      const hub = new THREE.Mesh(hubGeo, mats.matteBlack);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.33, wz);
      g.add(hub);
    }
  }

  const box = getWorldBox(g);
  registry.addCollider(box.min.x, 0, box.min.z, box.max.x, 1.55, box.max.z);
}

function makeBotanicalLeafClusterGeo() {
  // Compound 3-leaf botanical twig spray merged into one lightweight BufferGeometry
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const blades = [
    { rx: -0.22, ry: 0, rz: 0, s: 1.08, ox: 0, oy: 0.02, oz: 0 },
    { rx: -0.18, ry: 2.15, rz: 0.42, s: 0.94, ox: 0.03, oy: 0.05, oz: 0.02 },
    { rx: -0.26, ry: -2.05, rz: -0.38, s: 0.9, ox: -0.03, oy: 0.04, oz: -0.02 }
  ];
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();

  for (const b of blades) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.068, 0.08, 0, 0.21);
    s.quadraticCurveTo(-0.068, 0.08, 0, 0);
    const g = new THREE.ShapeGeometry(s, 4);
    e.set(b.rx, b.ry, b.rz);
    q.setFromEuler(e);
    p.set(b.ox, b.oy, b.oz);
    sc.setScalar(b.s);
    m.compose(p, q, sc);
    g.applyMatrix4(m);

    const base = positions.length / 3;
    const posAttr = g.attributes.position;
    const normAttr = g.attributes.normal;
    const uvAttr = g.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      positions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      normals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
      uvs.push(uvAttr.getX(i), uvAttr.getY(i));
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) indices.push(base + g.index.getX(i));
    } else {
      for (let i = 0; i < posAttr.count; i++) indices.push(base + i);
    }
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(indices);
  return out;
}

const sharedLeafGeo = makeBotanicalLeafClusterGeo();

function mulberrySeed(seed) {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildOutdoorTree(parent, x, z, mats, scale = 1, seed = 42) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  parent.add(g);

  const rng = mulberrySeed(seed);
  addContactShadow(g, 0, 0.01, 0, 1.8, 1.8, mats, 0.45);
  // Subtle natural soil mound base
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.06, 16), mats.soil);
  mound.position.y = 0.03;
  g.add(mound);

  // Curved multi-limb olive/ficus tree with dense organic twig anchors (~1,650 lush individual leaf blades)
  const boughs = [
    [[0, 0, 0], [0.05, 0.72, 0.03], [-0.1, 1.38, 0.12], [-0.46, 2.02, 0.3]],
    [[0, 0, 0], [-0.04, 0.75, -0.02], [0.16, 1.42, -0.14], [0.48, 2.08, -0.28]],
    [[0, 0.65, 0], [0.12, 1.28, 0.16], [0.36, 1.88, 0.38], [0.62, 2.38, 0.48]],
    [[0, 0.72, 0], [-0.14, 1.32, -0.15], [-0.44, 1.92, -0.32], [-0.66, 2.42, -0.4]],
    [[0, 0.95, 0], [0.06, 1.68, -0.22], [0.22, 2.25, -0.52], [0.34, 2.58, -0.62]],
    [[0, 0.98, 0], [-0.08, 1.66, 0.2], [-0.24, 2.24, 0.52], [-0.36, 2.56, 0.62]],
    [[0, 1.05, 0], [0.04, 1.8, 0.02], [-0.1, 2.45, 0.06], [0.04, 2.9, -0.04]]
  ];

  const tipAnchors = [];
  boughs.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const rad = idx < 2 ? 0.058 : 0.032;
    const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, rad, 7, false), mats.bark);
    limb.castShadow = true;
    g.add(limb);

    for (let t = 0.44; t <= 1.0; t += 0.12) {
      tipAnchors.push(curve.getPoint(t));
    }
  });

  // ~550 3-blade spray instances (~1,650 lush individual leaves) giving a rich natural full canopy
  const dummy = new THREE.Object3D();
  const darkLeaves = [];
  const lightLeaves = [];

  for (const anchor of tipAnchors) {
    const count = 16;
    for (let i = 0; i < count; i++) {
      const th = rng() * Math.PI * 2;
      const ph = (rng() - 0.32) * Math.PI * 0.75;
      const d = 0.08 + rng() * 0.58;
      dummy.position.set(
        anchor.x + Math.cos(th) * Math.cos(ph) * d,
        anchor.y + Math.sin(ph) * d * 0.66 + 0.08,
        anchor.z + Math.sin(th) * Math.cos(ph) * d
      );
      dummy.rotation.set(
        (rng() - 0.5) * 1.5,
        rng() * Math.PI * 2,
        (rng() - 0.5) * 1.2
      );
      const ls = 0.85 + rng() * 0.78;
      dummy.scale.set(ls, ls * 1.1, ls);
      dummy.updateMatrix();
      if ((i + darkLeaves.length) % 2 === 0) darkLeaves.push(dummy.matrix.clone());
      else lightLeaves.push(dummy.matrix.clone());
    }
  }

  for (const [list, mat] of [
    [darkLeaves, mats.leafGreen],
    [lightLeaves, mats.leafLight]
  ]) {
    const inst = new THREE.InstancedMesh(sharedLeafGeo, mat, list.length);
    list.forEach((mtx, i) => inst.setMatrixAt(i, mtx));
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    inst.receiveShadow = true;
    g.add(inst);
  }
}

function buildOrnamentalShrub(parent, x, z, mats, scale = 1, seed = 99) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  parent.add(g);

  const rng = mulberrySeed(seed);
  addContactShadow(g, 0, 0.01, 0, 0.85, 0.85, mats, 0.42);
  const dummy = new THREE.Object3D();
  const darkLeaves = [];
  const lightLeaves = [];

  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const twigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(ang) * 0.14, 0.35, Math.sin(ang) * 0.14),
      new THREE.Vector3(Math.cos(ang) * 0.28, 0.65, Math.sin(ang) * 0.28)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(twigCurve, 6, 0.014, 5, false), mats.bark));
  }

  for (let i = 0; i < 150; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.55) * 0.46;
    const h = 0.15 + (1 - rad / 0.52) * 0.52 + rng() * 0.28;
    dummy.position.set(Math.cos(ang) * rad, h, Math.sin(ang) * rad);
    dummy.rotation.set((rng() - 0.4) * 1.3, ang + (rng() - 0.5), (rng() - 0.5) * 1.1);
    const ls = 0.72 + rng() * 0.52;
    dummy.scale.setScalar(ls);
    dummy.updateMatrix();
    if (i % 2 === 0) darkLeaves.push(dummy.matrix.clone());
    else lightLeaves.push(dummy.matrix.clone());
  }

  for (const [list, mat] of [
    [darkLeaves, mats.leafGreen],
    [lightLeaves, mats.leafLight]
  ]) {
    const inst = new THREE.InstancedMesh(sharedLeafGeo, mat, list.length);
    list.forEach((mtx, i) => inst.setMatrixAt(i, mtx));
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    g.add(inst);
  }
}

function buildNeighborHouse(parent, x, z, mats) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  addBox(g, 8.2, 5.6, 10.5, 0, 2.8, 0, mats.warmWall, { castShadow: false });
  addBox(g, 8.5, 0.35, 10.9, 0, 5.775, 0, mats.charcoalCladding, { castShadow: false });
  for (const wy of [1.8, 4.3]) {
    addBox(g, 2.4, 1.5, 0.08, 0, wy, 5.26, mats.matteBlack, { castShadow: false });
    addBox(g, 2.1, 1.35, 0.09, 0, wy, 5.27, mats.warmLed, { castShadow: false });
  }
}

function buildSlattedGateLeaf(parent, cfg, mats, registry) {
  const {
    x,
    yBottom = 0.04,
    z,
    width = 1.48,
    height = 1.9,
    hingeDir = 1,
    swingDir = 1,
    style = 'driveway',
    label = 'Gate'
  } = cfg;

  const group = new THREE.Group();
  group.position.set(x, yBottom, z);
  parent.add(group);

  const pivot = new THREE.Group();
  pivot.position.set((-width / 2) * hingeDir, 0, 0);
  group.add(pivot);

  const lx = (width / 2) * hingeDir;
  const ft = 0.05;
  const fz = 0.06;
  // Matte-black outer steel frame + horizontal intermediate transom rail
  const frameLeft = addBox(pivot, ft, height, fz, lx - width / 2 + ft / 2, height / 2, 0, mats.matteBlack);
  addBox(pivot, ft, height, fz, lx + width / 2 - ft / 2, height / 2, 0, mats.matteBlack);
  addBox(pivot, width, ft, fz, lx, height - ft / 2, 0, mats.matteBlack);
  addBox(pivot, width, ft, fz, lx, ft / 2 + 0.04, 0, mats.matteBlack);

  if (style === 'driveway') {
    const midY = height * 0.78;
    addBox(pivot, width, ft * 0.85, fz, lx, midY, 0, mats.matteBlack);
    // Horizontal lower modern steel louvers (left 62%) + vertical dark louvers right (matches ref!)
    const splitW = (width - ft * 2) * 0.6;
    const vertW = (width - ft * 2) * 0.36;
    const hCenter = lx - (width / 2 - ft - splitW / 2) * hingeDir;
    const vCenter = lx + (width / 2 - ft - vertW / 2) * hingeDir;
    addBox(pivot, 0.036, midY - 0.09, fz * 0.9, lx + (splitW - width / 2 + ft + 0.015) * hingeDir, midY / 2, 0, mats.matteBlack);

    const rowCount = 7;
    for (let r = 0; r < rowCount; r++) {
      const sy = 0.14 + (r / rowCount) * (midY - 0.18);
      addRoundedBox(pivot, splitW - 0.02, 0.11, 0.028, hCenter, sy, 0, mats.charcoalCladding, { radius: 0.005 });
    }
    const vSlats = 6;
    for (let i = 0; i < vSlats; i++) {
      const sx = vCenter - vertW / 2 + ((i + 0.5) / vSlats) * vertW;
      addBox(pivot, 0.035, midY - 0.11, 0.026, sx, (midY + 0.04) / 2, 0, mats.matteBlack);
    }
    const topBars = 11;
    for (let i = 0; i < topBars; i++) {
      const bx = lx - (width / 2 - ft) + ((i + 0.5) / topBars) * (width - ft * 2);
      addBox(pivot, 0.022, height - ft - midY, 0.024, bx, (height - ft + midY) / 2, 0, mats.matteBlack);
    }
    addRoundedBox(pivot, 0.03, 0.36, 0.09, lx + (width / 2 - 0.11) * hingeDir, 0.98, 0, mats.brushedGold, { radius: 0.008, castShadow: false });
  } else {
    // Architectural walnut vertical slats + matte-black steel border frame + vertical pull handle
    const slats = 11;
    const innerW = width - ft * 2 - 0.03;
    for (let i = 0; i < slats; i++) {
      const sx = lx - innerW / 2 + ((i + 0.5) / slats) * innerW;
      addRoundedBox(pivot, 0.068, height - ft * 2 - 0.04, 0.034, sx, height / 2 + 0.02, 0, mats.walnut, { radius: 0.005 });
    }
    const hx = lx + (width / 2 - 0.13) * hingeDir;
    addRoundedBox(pivot, 0.028, 0.52, 0.11, hx, 1.06, 0, mats.matteBlack, { radius: 0.008, castShadow: false });
    addBox(pivot, 0.045, 0.16, 0.048, hx, 1.04, 0, mats.brushedGold, { castShadow: false });
  }

  const colliderEntry = registry.addBoxColliderFromCenter(x, yBottom + height / 2, z, width, height, 0.2, { isDoor: true });
  let isOpen = false;
  let animT = 0;

  const applyTransform = () => {
    pivot.rotation.y = animT * (Math.PI * 0.48) * swingDir;
    colliderEntry.enabled = animT < 0.45;
  };

  const gateObj = {
    label,
    position: new THREE.Vector3(x, yBottom + 1.15, z),
    interactMesh: pivot,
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
        animT += (target - animT) * Math.min(1, dt * 5.8);
        applyTransform();
      }
    }
  };
  registry.registerDoor(gateObj);
  return gateObj;
}

function buildMainCompoundBoundary(root, mats, registry) {
  const fz = 5.2;

  // Stone Gate Piers flanking Driveway Gate & Pedestrian Main Gate + Matte-Black Coping Caps
  const piers = [
    { x: -5.92, w: 0.68, h: 2.04 },
    { x: -2.26, w: 0.6, h: 2.08 },
    { x: -0.34, w: 0.54, h: 2.04 }
  ];
  for (const p of piers) {
    addBox(root, p.w, p.h, 0.42, p.x, p.h / 2, fz, mats.stoneCladding, { collider: registry });
    addBox(root, p.w + 0.06, 0.055, 0.48, p.x, p.h + 0.0275, fz, mats.matteBlack);
  }

  // Backlit House Number Plaque ("NO. 36") & Street Sconces on Gate Piers
  addBox(root, 0.36, 0.22, 0.04, -2.26, 1.54, fz + 0.215, mats.matteBlack, { castShadow: false });
  addBox(root, 0.31, 0.17, 0.044, -2.26, 1.54, fz + 0.218, mats.warmLed, { castShadow: false });
  addBox(root, 0.26, 0.12, 0.048, -2.26, 1.54, fz + 0.221, mats.charcoalCladding, { castShadow: false });
  buildWallSconce(root, -2.26, 0.04, fz + 0.225, 0, mats, 'cylinderUpDown', 1.84);
  buildWallSconce(root, -0.34, 0.04, fz + 0.225, 0, mats, 'cylinderUpDown', 1.84);

  // Interactive Double Matte-Black Slatted Driveway Gates (X: -5.58..-2.56, Z = 5.20)
  buildSlattedGateLeaf(root, { x: -4.82, z: fz, width: 1.5, height: 1.9, hingeDir: 1, swingDir: 1, style: 'driveway', label: 'Main Driveway Gate (Left)' }, mats, registry);
  buildSlattedGateLeaf(root, { x: -3.31, z: fz, width: 1.5, height: 1.9, hingeDir: -1, swingDir: -1, style: 'driveway', label: 'Main Driveway Gate (Right)' }, mats, registry);

  // Interactive Vertical Walnut & Steel Pedestrian Entrance Gate (X: -1.96..-0.61, Z = 5.20)
  buildSlattedGateLeaf(root, { x: -1.29, z: fz, width: 1.32, height: 1.94, hingeDir: -1, swingDir: -1, style: 'pedestrian', label: 'Main Pedestrian Gate' }, mats, registry);

  // Light-Theme Plaster Compound Wall (East Side X: -0.07..+6.25, Z = 5.20) w/ Matte-Black Coping & Courtyard Planter Bed
  addBox(root, 6.32, 1.66, 0.24, 3.09, 0.83, fz, mats.warmWall, { collider: registry });
  addBox(root, 6.36, 0.05, 0.28, 3.09, 1.685, fz, mats.matteBlack);
  addBox(root, 6.3, 0.025, 0.012, 3.09, 1.24, fz + 0.125, mats.charcoalCladding, { castShadow: false });

  // Clean Street-Side Planter Trough along Front Compound (`X: +0.30..+5.75, Z = +5.72`) w/ varied botanicals
  addBox(root, 5.45, 0.22, 0.52, 3.025, 0.11, 5.72, mats.stoneCladding, { castShadow: false });
  addBox(root, 5.3, 0.025, 0.42, 3.025, 0.2325, 5.72, mats.soil, { castShadow: false });
  buildPlant(root, 0.9, 0.25, 5.74, mats, 0.72, mats.ceramicBlack, 'snake');
  buildPlant(root, 3.05, 0.25, 5.74, mats, 0.78, mats.warmGreigeStone, 'kentia');
  buildPlant(root, 5.1, 0.25, 5.74, mats, 0.74, mats.ceramicBlack, 'fiddle');
  buildOrnamentalShrub(root, 1.95, 5.76, mats, 0.48, 601);
  buildOrnamentalShrub(root, 4.15, 5.76, mats, 0.48, 602);
}

function addTopPipeRailing(parent, x1, z1, x2, z2, yBase, mats, height = 0.28) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const yaw = Math.atan2(-dz, dx);
  const g = new THREE.Group();
  g.position.set(cx, yBase, cz);
  g.rotation.y = yaw;
  parent.add(g);

  // Horizontal brushed matte-black pipe rail + corner/mid stanchions
  addBox(g, len, 0.032, 0.032, 0, height, 0, mats.matteBlack);
  const posts = Math.max(2, Math.round(len / 1.4) + 1);
  for (let i = 0; i < posts; i++) {
    const px = -len / 2 + (len / (posts - 1)) * i;
    addBox(g, 0.026, height, 0.026, px, height / 2, 0, mats.matteBlack);
  }
}

function buildTerraceToSkyDeckStairs(root, yTer, ySky, mats, registry) {
  const xMid = 3.26;
  const xMin = 2.79;
  const xMax = 3.73;
  const zBot = 2.9;
  const zTop = 0.12;
  const nSteps = 11;
  const stepD = (zBot - zTop) / nSteps;
  const rise = (ySky - yTer) / nSteps;

  // 11 Floating Walnut Treads w/ Warm LED Underside Glow climbing North (`+2.90 -> +0.12`)
  for (let i = 0; i < nSteps; i++) {
    const sy = yTer + (i + 1) * rise;
    const sz = zBot - (i + 0.5) * stepD;
    addRoundedBox(root, xMax - xMin, 0.075, stepD + 0.015, xMid, sy - 0.0375, sz, mats.walnut, { radius: 0.012 });
    addBox(root, xMax - xMin - 0.08, 0.015, 0.02, xMid, sy - 0.08, sz + stepD * 0.42, mats.warmLed, { castShadow: false });
  }
  registry.addRampZone(xMin - 0.06, zTop - 0.12, xMax + 0.06, zBot + 0.12, zBot, yTer, zTop, ySky, 'z');

  // Recessed Matte-Black Mono-Stringer Spine beneath exterior steps (`+0.12..+2.90`)
  const strShape = new THREE.Shape();
  strShape.moveTo(-(zBot - 0.14), yTer + 0.004);
  strShape.lineTo(-zTop, ySky - 0.22);
  strShape.lineTo(-zTop, ySky - 0.085);
  strShape.lineTo(-(zBot - 0.14), yTer + 0.085);
  strShape.closePath();
  const strGeo = new THREE.ExtrudeGeometry(strShape, { depth: 0.09, bevelEnabled: false });
  strGeo.rotateY(Math.PI / 2);
  strGeo.translate(xMid - 0.045, 0, 0);
  const strMesh = new THREE.Mesh(strGeo, mats.matteBlack);
  strMesh.castShadow = true;
  root.add(strMesh);

  // Sloped Vertical-Edge Glass Balustrade + Matte-Black Newels & Handrails along BOTH sides
  const railH = 0.96;
  const runLen = Math.hypot(zBot - zTop, ySky - yTer);
  const slopeAng = Math.atan2(ySky - yTer, zBot - zTop);
  for (const sx of [xMin - 0.02, xMax + 0.02]) {
    addBox(root, 0.044, railH + 0.04, 0.044, sx, yTer + railH / 2 - 0.01, zBot, mats.matteBlack);
    addBox(root, 0.044, railH + 0.04, 0.044, sx, ySky + railH / 2 - 0.01, zTop, mats.matteBlack);

    const gShape = new THREE.Shape();
    gShape.moveTo(-zBot, yTer - 0.02);
    gShape.lineTo(-zTop, ySky - 0.02);
    gShape.lineTo(-zTop, ySky + railH - 0.03);
    gShape.lineTo(-zBot, yTer + railH - 0.03);
    gShape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.018, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2);
    gGeo.translate(sx - 0.009, 0, 0);
    root.add(new THREE.Mesh(gGeo, mats.interiorGlass || mats.glass));

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.038, runLen + 0.04), mats.darkWood);
    handrail.position.set(sx, (yTer + ySky) / 2 + railH + 0.01, (zBot + zTop) / 2);
    handrail.rotation.x = slopeAng;
    handrail.castShadow = true;
    root.add(handrail);

    for (let k = 0; k < 3; k++) {
      const t0 = k / 3;
      const t1 = (k + 1) / 3;
      const bz0 = zBot - (zBot - zTop) * t0;
      const bz1 = zBot - (zBot - zTop) * t1;
      const by0 = yTer + (ySky - yTer) * t0;
      const by1 = yTer + (ySky - yTer) * t1;
      registry.addCollider(sx - 0.03, Math.min(by0, by1), Math.min(bz0, bz1), sx + 0.03, Math.max(by0, by1) + railH, Math.max(bz0, bz1));
    }
  }
}

function buildRoofTerrace(root, mats, registry) {
  const yTer = 6.8;
  const yParBase = 6.6;
  const parH = yTer + 0.96 - yParBase; // 1.16m -> covers 6.60..7.76 flush to ffCeil

  // Full continuous Roof Terrace Parapet Walls + Matte-Black Top Pipe Railing (`7.76..8.06`)
  // Back North Parapet (`Z = -4.37`)
  addBox(root, 8.23, parH, 0.16, -0.015, yParBase + parH / 2, -4.37, mats.stuccoWall, { collider: registry });
  addBox(root, 8.27, 0.05, 0.2, -0.015, yTer + 0.985, -4.37, mats.charcoalCladding, { castShadow: false });
  addTopPipeRailing(root, -4.05, -4.37, 4.02, -4.37, yTer + 1.01, mats);
  // East Parapet (`X = +4.02`)
  addBox(root, 0.16, parH, 8.915, 4.02, yParBase + parH / 2, 0.0075, mats.stuccoWall, { collider: registry });
  addBox(root, 0.2, 0.05, 8.95, 4.02, yTer + 0.985, 0.0075, mats.charcoalCladding, { castShadow: false });
  addTopPipeRailing(root, 4.02, -4.37, 4.02, 4.38, yTer + 1.01, mats);
  // West Rear Parapet (`X = -4.05`)
  addBox(root, 0.16, parH, 7.12, -4.05, yParBase + parH / 2, -0.89, mats.stuccoWall, { collider: registry });
  addBox(root, 0.2, 0.05, 7.16, -4.05, yTer + 0.985, -0.89, mats.charcoalCladding, { castShadow: false });
  addTopPipeRailing(root, -4.05, -4.37, -4.05, 2.6, yTer + 1.01, mats);
  // Step-in parapet closing the 3' overhang to Balcony West edge (`X: -4.13..-3.06` at `Z = +2.60`)
  addBox(root, 1.08, parH, 0.16, -3.59, yParBase + parH / 2, 2.6, mats.stuccoWall, { collider: registry });
  addBox(root, 1.12, 0.05, 0.2, -3.59, yTer + 0.985, 2.6, mats.charcoalCladding, { castShadow: false });
  addTopPipeRailing(root, -4.05, 2.6, -3.14, 2.6, yTer + 1.01, mats);

  // West Balcony-side Low Parapet Curb + Coping + Glass Railing (`X = -3.14, Z: +2.68..+4.22`)
  addBox(root, 0.16, 0.62, 1.62, -3.14, 6.91, 3.45, mats.stuccoWall, { collider: registry });
  addBox(root, 0.2, 0.04, 1.66, -3.14, yTer + 0.44, 3.45, mats.charcoalCladding, { castShadow: false });
  buildGlassRailing(root, -3.14, 2.7, -3.14, 4.18, yTer + 0.46, 0.62, mats, registry);

  // South Front Parapet Low Curb (`0.42m` + coping) + Smoked Glass Railing (`0.62m`)
  addBox(root, 3.24, 0.42, 0.16, -1.52, yTer + 0.21, 4.22, mats.stuccoWall, { collider: registry });
  addBox(root, 3.28, 0.04, 0.2, -1.52, yTer + 0.44, 4.22, mats.charcoalCladding, { castShadow: false });
  buildGlassRailing(root, -3.06, 4.22, -0.02, 4.22, yTer + 0.46, 0.62, mats, registry);
  // Transition step curb at X = +0.08
  addBox(root, 0.16, 0.96, 0.28, 0.08, yTer + 0.48, 4.32, mats.stuccoWall, { collider: registry });
  addBox(root, 3.92, 0.42, 0.16, 2.04, yTer + 0.21, 4.38, mats.stuccoWall, { collider: registry });
  addBox(root, 3.96, 0.04, 0.2, 2.04, yTer + 0.44, 4.38, mats.charcoalCladding, { castShadow: false });
  buildGlassRailing(root, 0.18, 4.38, 3.94, 4.38, yTer + 0.46, 0.62, mats, registry);

  // Staircase Mumty / Pent House + Accessible Walkable Sky Deck Roof (`Y = 9.50`)!
  const ySky = 9.5;
  addBox(root, 0.18, 2.55, 2.6, 0.36, yTer + 1.275, -1.2, mats.stuccoWall, { collider: registry });
  addBox(root, 3.62, 2.55, 0.18, 2.26, yTer + 1.275, -2.41, mats.stuccoWall, { collider: registry });
  addBox(root, 0.2, 2.55, 2.6, 4.0, yTer + 1.275, -1.2, mats.stuccoWall, { collider: registry });
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: 2.185,
      cz: 0.05,
      length: 3.83,
      yBottom: yTer,
      yTop: yTer + 2.55,
      thickness: 0.18,
      openings: [{ offset: -1.185, width: 0.94, bottom: yTer, top: yTer + 2.25 }] // Aligned at X = +1.00 off landing!
    },
    mats.stuccoWall,
    registry
  );
  addBox(root, 3.88, 0.12, 2.7, 2.18, yTer + 2.61, -1.21, mats.charcoalCladding, { castShadow: false });
  addBox(root, 3.5, 0.02, 2.38, 2.18, yTer + 2.545, -1.21, mats.porcelainWhite, { castShadow: false });
  addBox(root, 3.74, 0.026, 2.56, 2.18, ySky - 0.013, -1.21, mats.warmGreigeStone, { castShadow: false });
  registry.addFloorZone(0.28, -2.46, 4.04, 0.14, ySky);
  // Sky Deck Perimeter Masonry Parapet Curb (`0.26m`) + Smoked Glass & Pipe Rail (`0.70m`) w/ Stair Opening (`+2.77..+3.75`)
  addBox(root, 3.78, 0.26, 0.14, 2.18, ySky + 0.13, -2.41, mats.stuccoWall, { collider: registry });
  buildGlassRailing(root, 0.36, -2.41, 3.98, -2.41, ySky + 0.26, 0.72, mats, registry);
  addBox(root, 0.14, 0.26, 2.58, 0.36, ySky + 0.13, -1.16, mats.stuccoWall, { collider: registry });
  buildGlassRailing(root, 0.36, -2.35, 0.36, 0.08, ySky + 0.26, 0.72, mats, registry);
  addBox(root, 0.14, 0.26, 2.58, 3.98, ySky + 0.13, -1.16, mats.stuccoWall, { collider: registry });
  buildGlassRailing(root, 3.98, -2.35, 3.98, 0.08, ySky + 0.26, 0.72, mats, registry);
  addBox(root, 2.4, 0.26, 0.14, 1.56, ySky + 0.13, 0.08, mats.stuccoWall, { collider: registry });
  buildGlassRailing(root, 0.42, 0.08, 2.74, 0.08, ySky + 0.26, 0.72, mats, registry);
  // Exterior Floating Walnut & Steel Terrace Staircase (`Y = 6.80 -> Y = 9.50` Sky Deck)
  buildTerraceToSkyDeckStairs(root, yTer, ySky, mats, registry);

  // Flush modern ceiling panel luminaire inside Mumty roof (`Y = 9.35`)
  addBox(root, 0.48, 0.022, 0.48, 2.18, yTer + 2.539, -1.18, mats.matteBlack, { castShadow: false });
  addBox(root, 0.4, 0.026, 0.4, 2.18, yTer + 2.535, -1.18, mats.warmBulb, { castShadow: false });
  buildWallSconce(root, 2.15, yTer, 0.15, 0, mats, 'cubeUpDown', 1.85);

  // Decorative Open-Sky Pergola Lounge + Patio Furniture on West Terrace (`X: -3.6..-0.05, Z: -3.8..+3.5`)
  for (const px of [-3.6, -0.05]) {
    for (const pz of [-3.6, -0.4]) {
      addBox(root, 0.14, 2.45, 0.14, px, yTer + 1.225, pz, mats.charcoalCladding, { collider: registry });
    }
    addBox(root, 0.12, 0.16, 3.6, px, yTer + 2.52, -2.0, mats.charcoalCladding);
  }
  for (let i = 0; i < 6; i++) {
    addBox(root, 3.85, 0.11, 0.08, -1.82, yTer + 2.56, -3.5 + i * 0.6, mats.walnut);
  }
  addRoundedBox(root, 2.6, 0.02, 2.0, -1.65, yTer + 0.01, -2.0, mats.rugBeige, { radius: 0.01, castShadow: false });
  buildPatioChair(root, registry, -2.45, yTer, -2.0, Math.PI / 2, mats);
  buildPatioChair(root, registry, -0.85, yTer, -2.0, -Math.PI / 2, mats);
  addRoundedBox(root, 0.88, 0.05, 0.72, -1.65, yTer + 0.42, -2.0, mats.walnut, { radius: 0.02, collider: registry });
  addBox(root, 0.6, 0.4, 0.5, -1.65, yTer + 0.2, -2.0, mats.matteBlack);
  buildCeramicVase(root, 'arch', -1.65, yTer + 0.445, -2.0, mats, { scale: 0.85, foliage: 'dried' });
  buildPlant(root, -2.8, yTer, 2.6, mats, 0.9, mats.ceramicBlack, 'paradise');
  buildPlant(root, 1.9, yTer, 3.6, mats, 0.9, mats.creamFabric, 'fiddle');
}

/**
 * Builds ALT-01 (No. 36 & No. 37) Blueprint Architecture:
 * - Ground Floor outer: 24'-0" W (7.315m, X: -3.215..+4.100) x 27'-3" D (8.306m, Z: -4.450..+3.856) + 4'-3" Otta
 * - West Left Margin: Car Parking bay + 7' Entry Gate + Rear-Left Outdoor Wash Area
 * - First Floor outer: 27'-0" W (8.230m, X: -4.130..+4.100 -> 3'-0" W overhang) x 29'-3" D (8.915m, Z: -4.450..+4.465 -> 2'-0" F overhang)
 */
export function buildExterior(scene, mats, registry) {
  const root = new THREE.Group();
  root.name = 'Exterior';
  scene.add(root);

  const gfY0 = 0.3;
  const gfWallBase = 0.275;
  const gfCeil = 3.35;
  const ffY0 = 3.55;
  const ffWallBase = gfCeil; // 3.35 -> seals 1F perimeter down past structural slab (ZERO horizon gap!)
  const ffCeil = 6.6;

  // 1. Site Lawn, Street, Front Driveway, West Parking Lane & Plain Rear Yard (ZERO Y-overlap!)
  addBox(root, 120, 0.1, 100, 0, -0.05, 0, mats.grass, { castShadow: false });
  addBox(root, 120, 0.03, 7.2, 0, 0.015, 11.4, mats.road, { castShadow: false }); // Street South
  addBox(root, 120, 0.04, 1.45, 0, 0.02, 7.075, mats.paver, { castShadow: false }); // Sidewalk cleanly abutting road

  // Left Car Parking Driveway & Apron out to Main Gate (`X: -6.25..-3.22, Z: -4.45..+6.35`)
  addBox(root, 3.03, 0.04, 10.8, -4.735, 0.02, 0.95, mats.paver, { castShadow: false });
  // Front Stepping Path from Main Pedestrian Gate to Otta Entry (`X: -3.22..-0.35, Z: +3.85..+6.35`)
  addBox(root, 2.87, 0.04, 2.5, -1.785, 0.02, 5.1, mats.paver, { castShadow: false });

  // Ground Floor Foundation Plinth (`X: -3.215..+4.100, Z: -4.450..+3.856, Y: 0.0..0.275` under finish floor!)
  addBox(root, 7.315, 0.275, 8.306, 0.4425, 0.1375, -0.297, mats.stuccoWall, { collider: registry });
  registry.addFloorZone(-3.22, -4.45, 4.1, 3.86, gfY0);

  // "Enter" 2 Exterior Granite Steps climbing onto Left side of 4'3" Wide Otta (`X: -3.215`, `Z: +2.65..+3.72`)
  for (let s = 0; s < 2; s++) {
    addRoundedBox(root, 0.34, 0.145, 1.08, -3.55 + s * 0.25, 0.085 + s * 0.14, 3.18, mats.whiteMarble, { radius: 0.012 });
  }
  registry.addRampZone(-3.78, 2.6, -3.05, 3.76, -3.72, 0.0, -3.15, gfY0, 'x');

  // Parked Sedan cleanly in West Parking Driveway (clear of Otta steps Z>2.95 & Wash Area Z<-1.85!)
  buildStylizedCar(root, -5.32, 0.55, Math.PI, mats.porcelainWhite, mats, registry, false);

  // Rear-Left Outdoor Wash Area (`X: -5.90..-3.22, Z: -4.35..-2.30`) outside Kitchen Door (`Z = -0.55`)
  addBox(root, 2.25, 0.03, 2.2, -4.52, 0.055, -3.25, mats.warmGreigeStone, { castShadow: false });
  addRoundedBox(root, 0.7, 0.84, 1.15, -3.58, 0.5, -3.72, mats.stoneCladding, { radius: 0.02, collider: registry });
  addBox(root, 0.66, 0.06, 1.12, -3.58, 0.94, -3.72, mats.darkStone);
  addBox(root, 0.42, 0.04, 0.44, -3.58, 0.98, -3.45, mats.brushedSteel, { castShadow: false });
  addBox(root, 0.62, 0.84, 0.62, -3.6, 0.5, -2.75, mats.porcelainWhite, { collider: registry }); // Washing machine
  const wDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 18), mats.smokedGlass);
  wDrum.rotation.z = Math.PI / 2;
  wDrum.position.set(-3.92, 0.56, -2.75);
  root.add(wDrum);

  // Perimeter Compound Boundary Walls + Interactive Front Compound Gates & Stone Piers
  addBox(root, 0.2, 1.85, 10.85, -6.35, 0.925, -0.225, mats.warmWall, { collider: registry }); // West plot wall
  addBox(root, 0.24, 0.04, 10.85, -6.35, 1.87, -0.225, mats.matteBlack);
  addBox(root, 12.6, 1.85, 0.2, -0.05, 0.925, -5.65, mats.warmWall, { collider: registry }); // Plain back plot wall
  addBox(root, 12.6, 0.04, 0.24, -0.05, 1.87, -5.65, mats.matteBlack);
  addBox(root, 0.2, 1.85, 10.85, 6.15, 0.925, -0.225, mats.warmWall, { collider: registry }); // East plot wall
  addBox(root, 0.24, 0.04, 10.85, 6.15, 1.87, -0.225, mats.matteBlack);
  buildMainCompoundBoundary(root, mats, registry);

  // Lush Natural Side/Front Trees + Clean Plain Rear Yard w/ Varied Plants Only
  buildOutdoorTree(root, 8.2, 4.1, mats, 0.95, 101);
  buildOutdoorTree(root, -8.4, 3.9, mats, 0.92, 202);
  buildOutdoorTree(root, -8.6, -2.8, mats, 0.88, 303);
  buildOrnamentalShrub(root, 5.1, 4.45, mats, 0.85, 501);
  buildPlant(root, -2.4, 0.04, -5.12, mats, 0.95, mats.stoneCladding, 'snake');
  buildPlant(root, 0.2, 0.04, -5.12, mats, 1.0, mats.ceramicBlack, 'kentia');
  buildPlant(root, 2.8, 0.04, -5.12, mats, 0.95, mats.warmGreigeStone, 'paradise');
  buildNeighborHouse(root, 22.0, -7.5, mats);
  buildNeighborHouse(root, -22.2, -7.5, mats);

  // =========================================================================
  // 2. GROUND FLOOR EXTERIOR SHELL (24'-0" x 27'-3", Y: 0.275 to 3.35)
  // =========================================================================
  // Plain Back North Wall (`Z = -4.35`, X: -3.215..+4.100): GF Bed Window (`X=-1.55`) & GF Toilet Vent (`X=+2.80`)
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: 0.4425,
      cz: -4.35,
      length: 7.315,
      yBottom: gfWallBase,
      yTop: gfCeil,
      thickness: 0.2,
      openings: [
        { offset: -1.9925, width: 1.4, bottom: 1.15, top: 2.8 }, // Bed Room North Window (X=-1.55)
        { offset: 2.3575, width: 0.9, bottom: 2.1, top: 2.85 } // Toilet High Vent (X=+2.80)
      ]
    },
    mats.stuccoWall,
    registry
  );
  buildWindow(root, { x: -1.55, yBottom: 1.15, z: -4.35, width: 1.4, height: 1.65, axis: 'x', panels: 2, curtains: true }, mats, registry);
  buildWindow(root, { x: 2.8, yBottom: 2.1, z: -4.35, width: 0.9, height: 0.75, axis: 'x', panels: 1 }, mats, registry);

  // West GF Wall (`X = -3.115`, Z: -4.450..+2.461 -> ends at Kitchen/Otta corner!): Kitchen Side Door (`Z = -0.55`)
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: -3.115,
      cz: -0.9945,
      length: 6.911,
      yBottom: gfWallBase,
      yTop: gfCeil,
      thickness: 0.2,
      openings: [{ offset: 0.4445, width: 0.92, bottom: gfWallBase, top: 2.48 }] // Door at Z = -0.55 to Wash Area!
    },
    mats.stuccoWall,
    registry
  );

  // East GF Wall (`X = +4.00`, Z: -4.450..+3.856): Solid East party wall
  addBox(root, 0.2, gfCeil - gfWallBase, 8.306, 4.0, (gfWallBase + gfCeil) / 2, -0.297, mats.stuccoWall, { collider: registry });

  // Kitchen South Front Wall overlooking 4'-3" Wide Otta (`Z = +2.361`, X: -3.215..+0.088): Window (`X = -1.45`)
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: -1.5635,
      cz: 2.361,
      length: 3.303,
      yBottom: gfWallBase,
      yTop: gfCeil,
      thickness: 0.2,
      openings: [{ offset: 0.1135, width: 1.38, bottom: 1.15, top: 2.68 }]
    },
    mats.stuccoWall,
    registry
  );
  buildWindow(root, { x: -1.45, yBottom: 1.15, z: 2.361, width: 1.38, height: 1.53, axis: 'x', panels: 2 }, mats, registry);

  // Drg. Room South Front Wall (`Z = +3.756`, X: +0.038..+4.100): Large Front Window (`X = +2.10`)
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: 2.069,
      cz: 3.756,
      length: 4.062,
      yBottom: gfWallBase,
      yTop: gfCeil,
      thickness: 0.2,
      openings: [{ offset: 0.031, width: 1.85, bottom: 0.95, top: 2.85 }]
    },
    mats.stuccoWall,
    registry
  );
  buildWindow(root, { x: 2.1, yBottom: 0.95, z: 3.756, width: 1.85, height: 1.9, axis: 'x', panels: 2, curtains: true }, mats, registry);

  // Front-Left Otta Corner Support Pillar aligned cleanly in crisp white stucco (`Y = 0.275..3.35`)
  addBox(root, 0.2, gfCeil - gfWallBase, 0.2, -3.115, (gfWallBase + gfCeil) / 2, 3.756, mats.stuccoWall, { collider: registry });
  buildWallSconce(root, 0.65, gfY0, 3.865, 0, mats, 'updown', 1.85);
  buildWallSconce(root, 3.55, gfY0, 3.865, 0, mats, 'updown', 1.85);
  buildWallSconce(root, -3.225, gfY0, -0.05, -Math.PI / 2, mats, 'updown', 1.9);

  // =========================================================================
  // 3. FIRST FLOOR SLAB (structural top Y = 3.525 inset cleanly inside wall inner faces!)
  // =========================================================================
  addBox(root, 5.18, 0.175, 6.93, -1.34, 3.4375, -0.785, mats.stuccoWall, { castShadow: false }); // West/Rear Wing (-3.93..+1.25, -4.25..+2.68)
  addBox(root, 4.465, 0.175, 1.585, -0.9825, 3.4375, 3.4725, mats.stuccoWall, { castShadow: false }); // Front Balcony/Otta Wing (+2.68..+4.265)
  addBox(root, 2.65, 0.175, 1.94, 2.575, 3.4375, -3.28, mats.stuccoWall, { castShadow: false }); // East-North Wing (+1.25..+3.90, -4.25..-2.31)
  addBox(root, 2.65, 0.175, 4.505, 2.575, 3.4375, 2.0125, mats.stuccoWall, { castShadow: false }); // East-South Wing (+1.25..+3.90, -0.24..+4.265)
  // Finished Vertical Fascia Framing around 1F Stairwell Cutout (`Y = 3.35..3.55`)
  addBox(root, 0.03, 0.2, 2.1, 1.25, 3.45, -1.275, mats.warmWall, { castShadow: false });
  addBox(root, 2.66, 0.2, 0.03, 2.58, 3.45, -2.31, mats.warmWall, { castShadow: false });
  addBox(root, 2.66, 0.2, 0.03, 2.58, 3.45, -0.24, mats.warmWall, { castShadow: false });

  // Under-Cantilever Architectural Dark Charcoal Trim Soffits (`Y = 3.30..3.35`, flush under slab!)
  addBox(root, 0.94, 0.05, 7.12, -3.68, 3.325, -0.89, mats.charcoalCladding, { castShadow: false });
  addBox(root, 4.2, 0.05, 0.64, 2.0, 3.325, 4.15, mats.charcoalCladding, { castShadow: false });

  // =========================================================================
  // 4. FIRST FLOOR EXTERIOR SHELL (27'-0" x 29'-3", Y: 3.35 to 6.60 -> ZERO horizon gap!)
  // =========================================================================
  // North 1F Wall (`Z = -4.35`, X: -4.130..+4.100): Rear M-Bed Window (`X=-2.0`) & Rear Toilet Vent (`X=+3.0`)
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: -0.015,
      cz: -4.35,
      length: 8.23,
      yBottom: ffWallBase,
      yTop: ffCeil,
      thickness: 0.2,
      openings: [
        { offset: -1.985, width: 1.75, bottom: 4.35, top: 6.05 }, // M-Bed 13'3"x15'3" North Window
        { offset: 3.015, width: 0.85, bottom: 5.3, top: 6.05 } // Rear Toilet 6'x6' High Vent
      ]
    },
    mats.stuccoWall,
    registry
  );
  buildWindow(root, { x: -2.0, yBottom: 4.35, z: -4.35, width: 1.75, height: 1.7, axis: 'x', panels: 2, curtains: true }, mats, registry);
  buildWindow(root, { x: 3.0, yBottom: 5.3, z: -4.35, width: 0.85, height: 0.75, axis: 'x', panels: 1 }, mats, registry);

  // West 1F Wall (`X = -4.030`, Z: -4.450..+2.599 -> M-Bed + Attached Toilet 7'x6'6" overhang!)
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: -4.03,
      cz: -0.9255,
      length: 7.049,
      yBottom: ffWallBase,
      yTop: ffCeil,
      thickness: 0.2,
      openings: [
        { offset: -1.0745, width: 1.25, bottom: 4.4, top: 6.0 }, // M-Bed West Side Window (Z=-2.0)
        { offset: 2.4755, width: 0.78, bottom: 5.3, top: 6.05 } // Mid Toilet 7'x6'6" High Vent (Z=+1.55)
      ]
    },
    mats.stuccoWall,
    registry
  );
  buildWindow(root, { x: -4.03, yBottom: 4.4, z: -2.0, width: 1.25, height: 1.6, axis: 'z', panels: 2, curtains: true }, mats, registry);
  buildWindow(root, { x: -4.03, yBottom: 5.3, z: 1.55, width: 0.78, height: 0.75, axis: 'z', panels: 1 }, mats, registry);

  // East 1F Wall (`X = +4.00`, Z: -4.450..+4.465): Solid East party wall
  addBox(root, 0.2, ffCeil - ffWallBase, 8.915, 4.0, (ffWallBase + ffCeil) / 2, 0.0075, mats.stuccoWall, { collider: registry });

  // Front-Right 1F M-Bed South Wall (`Z = +4.365`, X: +0.064..+4.100): Twin Front Windows (`X = +1.15` & `+2.90`)
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: 2.082,
      cz: 4.365,
      length: 4.036,
      yBottom: ffWallBase,
      yTop: ffCeil,
      thickness: 0.2,
      openings: [
        { offset: -0.932, width: 1.15, bottom: 4.25, top: 6.1 },
        { offset: 0.818, width: 1.15, bottom: 4.25, top: 6.1 }
      ]
    },
    mats.stuccoWall,
    registry
  );
  buildWindow(root, { x: 1.15, yBottom: 4.25, z: 4.365, width: 1.15, height: 1.85, axis: 'x', panels: 2, curtains: true }, mats, registry);
  buildWindow(root, { x: 2.9, yBottom: 4.25, z: 4.365, width: 1.15, height: 1.85, axis: 'x', panels: 2, curtains: true }, mats, registry);

  // Front-Left 1F Balcony Parapet Curb (`0.36m`) + Coping + Smoked Glass Balustrade (`0.68m`)
  addBox(root, 3.24, 0.36, 0.16, -1.52, ffY0 + 0.18, 4.22, mats.stuccoWall, { collider: registry });
  addBox(root, 3.28, 0.04, 0.2, -1.52, ffY0 + 0.38, 4.22, mats.charcoalCladding, { castShadow: false });
  buildGlassRailing(root, -3.02, 4.22, 0.08, 4.22, ffY0 + 0.4, 0.68, mats, registry);
  addBox(root, 0.16, 0.36, 1.62, -3.14, ffY0 + 0.18, 3.41, mats.stuccoWall, { collider: registry });
  addBox(root, 0.2, 0.04, 1.66, -3.14, ffY0 + 0.38, 3.41, mats.charcoalCladding, { castShadow: false });
  buildGlassRailing(root, -3.14, 2.6, -3.14, 4.18, ffY0 + 0.4, 0.68, mats, registry);
  // Solid Covered Roof Slab over 6'-0" Balcony (`X: -3.06..+0.085, Z: +2.68..+4.265`) w/ warm Walnut Soffit & 3 LED spots!
  addBox(root, 3.145, 0.175, 1.585, -1.4875, 6.6875, 3.4725, mats.stuccoWall, { castShadow: false });
  addBox(root, 3.1, 0.025, 1.54, -1.5, 6.7875, 3.44, mats.warmGreigeStone, { castShadow: false });
  addBox(root, 3.06, 0.02, 1.5, -1.52, 6.59, 3.44, mats.walnut, { castShadow: false });
  // Complete Roof Slab over Front M-Bed Left bay (`X: +0.085..+1.25, Z: +2.68..+4.265`)
  addBox(root, 1.165, 0.175, 1.585, 0.6675, 6.6875, 3.4725, mats.stuccoWall, { castShadow: false });
  addBox(root, 1.08, 0.025, 1.54, 0.66, 6.7875, 3.44, mats.warmGreigeStone, { castShadow: false });
  for (const lx of [-2.45, -1.56, -0.68]) {
    const bLight = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 14), mats.warmBulb);
    bLight.position.set(lx, 6.578, 3.42);
    root.add(bLight);
  }
  // Crisp White/Charcoal Architectural Frame enclosing 6'-0" Balcony + Front Facade (non-overlapping top/side caps)
  addBox(root, 4.02, 0.2, 0.12, 2.09, 6.7, 4.54, mats.charcoalCladding, { castShadow: false });
  addBox(root, 3.28, 0.2, 0.12, -1.57, 6.7, 4.38, mats.stuccoWall, { castShadow: false });
  addBox(root, 0.18, 3.16, 0.18, -3.14, 5.13, 4.21, mats.charcoalCladding, { castShadow: false });
  buildWallSconce(root, 2.02, ffY0, 4.48, 0, mats, 'updown', 1.85);

  // =========================================================================
  // 5. ROOF TERRACE SLAB (structural top Y = 6.775 cleanly inside parapets; aligned Stairwell!)
  // =========================================================================
  addBox(root, 5.22, 0.175, 6.97, -1.36, 6.6875, -0.805, mats.stuccoWall, { castShadow: false }); // (-3.97..+1.25, -4.29..+2.68)
  addBox(root, 2.69, 0.175, 1.98, 2.595, 6.6875, -3.3, mats.stuccoWall, { castShadow: false }); // (+1.25..+3.94, -4.29..-2.31)
  addBox(root, 2.69, 0.175, 4.54, 2.595, 6.6875, 2.03, mats.stuccoWall, { castShadow: false }); // (+1.25..+3.94, -0.24..+4.30)
  addBox(root, 0.03, 0.2, 2.1, 1.25, 6.7, -1.275, mats.warmWall, { castShadow: false });
  addBox(root, 2.66, 0.2, 0.03, 2.58, 6.7, -2.31, mats.warmWall, { castShadow: false });
  addBox(root, 2.66, 0.2, 0.03, 2.58, 6.7, -0.24, mats.warmWall, { castShadow: false });
  addBox(root, 7.82, 0.025, 1.94, -0.05, 6.7875, -3.28, mats.warmGreigeStone, { castShadow: false });
  addBox(root, 5.12, 0.025, 4.9, -1.38, 6.7875, 0.15, mats.warmGreigeStone, { castShadow: false });
  addBox(root, 2.65, 0.025, 4.46, 2.575, 6.7875, 2.02, mats.warmGreigeStone, { castShadow: false });
  registry.addFloorZone(-4.13, -4.45, 4.1, 4.46, 6.8);

  buildRoofTerrace(root, mats, registry);

  return root;
}
