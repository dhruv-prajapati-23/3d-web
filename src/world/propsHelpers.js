import * as THREE from 'three';
import { addBox, addRoundedBox, createRealMirror, getWorldBox } from './furnitureHelpers.js';

function addBoxCollider(registry, obj, meta = {}) {
  if (!registry) return;
  const b = getWorldBox(obj);
  registry.addCollider(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, meta);
}

function addSprigs(parent, baseY, mats, mode = 'leafy', spread = 0.05) {
  const leafMat = mode === 'dried' ? mats.creamFabric : mats.leafGreen;
  const stemMat = mode === 'dried' ? mats.walnut : mats.bark;
  const count = mode === 'dried' ? 5 : 9;

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + i * 0.41;
    const lean = (0.04 + (i % 3) * 0.03) * (spread / 0.05);
    const h = mode === 'dried' ? 0.16 + (i % 3) * 0.04 : 0.11 + (i % 4) * 0.025;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, baseY - 0.02, 0),
      new THREE.Vector3(Math.cos(a) * lean * 0.45, baseY + h * 0.55, Math.sin(a) * lean * 0.45),
      new THREE.Vector3(Math.cos(a) * lean, baseY + h, Math.sin(a) * lean)
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.0025, 5, false), stemMat);
    parent.add(stem);

    if (mode === 'dried') {
      for (let k = 0; k < 4; k++) {
        const t = 0.58 + k * 0.13;
        const p = curve.getPoint(t);
        const bud = new THREE.Mesh(
          new THREE.SphereGeometry(0.0085 - k * 0.001, 6, 6),
          k % 2 === 0 ? mats.creamFabric : mats.flowerWhite
        );
        bud.position.set(
          p.x + Math.cos(a + k) * 0.014,
          p.y + (k % 2) * 0.008,
          p.z + Math.sin(a + k) * 0.014
        );
        parent.add(bud);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const t = 0.45 + k * 0.24;
        const p = curve.getPoint(t);
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.018, 6, 5),
          k % 2 === 0 ? leafMat : mats.leafLight
        );
        leaf.scale.set(1.5, 0.25, 0.72);
        leaf.position.set(p.x, p.y, p.z);
        leaf.rotation.set(0.35, a + k * 0.6, 0.28);
        leaf.castShadow = true;
        parent.add(leaf);
      }
    }
  }
}

/**
 * Sculptural ceramic vases inspired by modern organic pottery:
 * styles: 'loop' | 'arch' | 'tower' | 'rib' | 'cluster' | 'u' | 'void'
 */
export function buildCeramicVase(parent, style, x, yBottom, z, mats, opts = {}) {
  const s = opts.scale ?? 1.0;
  const mat =
    opts.mat ||
    (style === 'void'
      ? mats.ceramicBlack
      : style === 'rib'
        ? mats.terracotta
        : style === 'u'
          ? mats.taupeCabinet
          : mats.speckledCeramic);

  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = opts.rotY ?? 0;
  let topY = 0.22;

  if (style === 'loop') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068 * s, 0.029 * s, 14, 28), mat);
    ring.scale.set(1.16, 0.94, 0.72);
    ring.position.y = 0.082 * s;
    ring.castShadow = true;
    g.add(ring);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02 * s, 0.024 * s, 0.048 * s, 16),
      mat
    );
    neck.position.y = 0.165 * s;
    neck.castShadow = true;
    g.add(neck);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 0.006 * s, 12),
      mats.matteBlack
    );
    rim.position.y = 0.188 * s;
    g.add(rim);
    topY = 0.188 * s;
  } else if (style === 'arch') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.056 * s, 0.018 * s, 0),
      new THREE.Vector3(-0.054 * s, 0.11 * s, 0),
      new THREE.Vector3(0, 0.165 * s, 0),
      new THREE.Vector3(0.054 * s, 0.11 * s, 0),
      new THREE.Vector3(0.056 * s, 0.018 * s, 0)
    ]);
    const archMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032 * s, 12, false), mat);
    archMesh.scale.z = 0.78;
    archMesh.castShadow = true;
    g.add(archMesh);

    [-0.056, 0.056].forEach((lx) => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.031 * s, 0.022 * s, 14), mat);
      foot.scale.z = 0.78;
      foot.position.set(lx * s, 0.011 * s, 0);
      g.add(foot);
    });

    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * s, 0.022 * s, 0.04 * s, 14), mat);
    spout.position.y = 0.20 * s;
    spout.castShadow = true;
    g.add(spout);
    topY = 0.22 * s;
  } else if (style === 'tower') {
    const radii = [0.068, 0.072, 0.064, 0.048];
    let cy = 0.028 * s;
    radii.forEach((r, idx) => {
      const h = 0.058 * s;
      const tier = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 12), mat);
      tier.scale.set(1, 0.56, 1);
      tier.position.y = cy;
      tier.castShadow = true;
      g.add(tier);
      cy += h * (idx === 3 ? 0.55 : 0.78);
    });
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.026 * s, 0.03 * s, 0.025 * s, 14), mat);
    neck.position.y = cy;
    g.add(neck);
    topY = cy + 0.012 * s;
  } else if (style === 'rib') {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.052 * s, 0),
      new THREE.Vector2(0.046 * s, 0.022 * s),
      new THREE.Vector2(0.088 * s, 0.095 * s),
      new THREE.Vector2(0.072 * s, 0.165 * s),
      new THREE.Vector2(0.026 * s, 0.22 * s),
      new THREE.Vector2(0.032 * s, 0.27 * s),
      new THREE.Vector2(0.024 * s, 0.27 * s),
      new THREE.Vector2(0.022 * s, 0.21 * s)
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mat);
    body.castShadow = true;
    g.add(body);

    const ribCount = 18;
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.SphereGeometry(0.011 * s, 8, 10), mat);
      rib.scale.set(0.55, 5.2, 0.85);
      rib.position.set(Math.cos(a) * 0.082 * s, 0.112 * s, Math.sin(a) * 0.082 * s);
      rib.rotation.y = -a;
      g.add(rib);
    }
    topY = 0.27 * s;
  } else if (style === 'cluster') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * s, 0.032 * s, 0.085 * s, 16), mat);
    stem.position.y = 0.042 * s;
    stem.castShadow = true;
    g.add(stem);

    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 16, 12), mat);
    bowl.scale.set(1.1, 0.72, 0.85);
    bowl.position.y = 0.105 * s;
    bowl.castShadow = true;
    g.add(bowl);

    [
      [-0.048, 0.19, 0, 0.14],
      [0, 0.24, 0, 0],
      [0.046, 0.20, 0.015, -0.14],
      [-0.012, 0.175, 0.032, 0.06]
    ].forEach(([px, py, pz, tilt]) => {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * s, 0.02 * s, py * s * 0.65, 14), mat);
      cyl.position.set(px * s, (0.095 + py * 0.3) * s, pz * s);
      cyl.rotation.z = tilt;
      cyl.castShadow = true;
      g.add(cyl);
    });
    topY = 0.26 * s;
  } else if (style === 'u') {
    const uCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.054 * s, 0.165 * s, 0),
      new THREE.Vector3(-0.052 * s, 0.055 * s, 0),
      new THREE.Vector3(0, 0.024 * s, 0),
      new THREE.Vector3(0.052 * s, 0.055 * s, 0),
      new THREE.Vector3(0.054 * s, 0.175 * s, 0)
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(uCurve, 24, 0.024 * s, 14, false), mat);
    tube.castShadow = true;
    g.add(tube);
    topY = 0.17 * s;
  } else {
    // 'void' matte sculptural slab with round cutout
    const shape = new THREE.Shape();
    shape.moveTo(-0.06 * s, 0);
    shape.bezierCurveTo(-0.08 * s, 0.06 * s, -0.105 * s, 0.11 * s, -0.07 * s, 0.17 * s);
    shape.bezierCurveTo(-0.085 * s, 0.21 * s, -0.03 * s, 0.23 * s, -0.005 * s, 0.195 * s);
    shape.bezierCurveTo(0.025 * s, 0.235 * s, 0.08 * s, 0.22 * s, 0.068 * s, 0.16 * s);
    shape.bezierCurveTo(0.10 * s, 0.10 * s, 0.085 * s, 0.04 * s, 0.055 * s, 0);
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0.01 * s, 0.105 * s, 0.022 * s, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const voidGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.042 * s,
      bevelEnabled: true,
      bevelThickness: 0.012 * s,
      bevelSize: 0.01 * s,
      bevelSegments: 3
    });
    voidGeo.center();
    const voidMesh = new THREE.Mesh(voidGeo, mat);
    voidMesh.position.y = 0.12 * s;
    voidMesh.castShadow = true;
    g.add(voidMesh);
    topY = 0.22 * s;
  }

  if (opts.foliage) {
    addSprigs(g, topY, mats, opts.foliage === 'dried' ? 'dried' : 'leafy', 0.05 * s);
  }

  parent.add(g);
  return g;
}

/**
 * Sage-Green Backlit Half-Moon Architectural Wall Feature:
 * warm perimeter halo + vertical sage fluted ribs + backlit sage half-moon disc +
 * top-right sage disc with brushed brass pendant light + 3 underlit walnut floating shelves +
 * recessed sage cube niche + spherical ceramic/gold planters with leafy sprigs.
 */
export function buildSageFeatureWall(parent, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  const totalW = 1.48;
  const totalH = 2.68;

  // Perimeter glowing shadow-gap frame + warm off-white plaster inlay
  addBox(g, totalW + 0.03, totalH + 0.03, 0.018, 0, totalH / 2, 0.009, mats.warmLed, { castShadow: false });
  addBox(g, totalW - 0.03, totalH - 0.03, 0.022, 0, totalH / 2, 0.018, mats.creamFabric, { castShadow: false });

  // Backlit sage half-moon disc overlapping behind left vertical fluted slats
  const moonY = totalH * 0.56;
  const moonX = -0.14;
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.555, 0.555, 0.012, 48), mats.warmLed);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(moonX, moonY, 0.032);
  g.add(halo);

  const halfMoon = new THREE.Mesh(new THREE.CylinderGeometry(0.538, 0.538, 0.016, 48), mats.sagePlaster);
  halfMoon.rotation.x = Math.PI / 2;
  halfMoon.position.set(moonX, moonY, 0.042);
  halfMoon.castShadow = true;
  halfMoon.receiveShadow = true;
  g.add(halfMoon);

  // Left vertical fluted sage column
  const colW = 0.42;
  const colX = -0.36;
  addBox(g, colW, totalH - 0.035, 0.024, colX, totalH / 2, 0.048, mats.matteBlack, { castShadow: false });
  const ribCount = 9;
  const ribPitch = colW / ribCount;
  for (let i = 0; i < ribCount; i++) {
    const rx = colX - colW / 2 + (i + 0.5) * ribPitch;
    addBox(g, ribPitch * 0.68, totalH - 0.035, 0.022, rx, totalH / 2, 0.064, mats.sagePlaster);
  }

  // Top-right smaller sage disc + hanging brushed-brass cylinder pendant light
  const discX = 0.36;
  const discY = totalH - 0.44;
  const smallDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.018, 36), mats.sagePlaster);
  smallDisc.rotation.x = Math.PI / 2;
  smallDisc.position.set(discX, discY, 0.044);
  smallDisc.castShadow = true;
  g.add(smallDisc);

  const cordLen = 0.52;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, cordLen, 8), mats.matteBlack);
  cord.position.set(discX + 0.03, totalH - cordLen / 2 - 0.02, 0.14);
  g.add(cord);

  const brassStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 12), mats.brushedGold);
  brassStem.position.set(discX + 0.03, totalH - cordLen - 0.08, 0.14);
  g.add(brassStem);

  const brassBell = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), mats.brushedGold);
  brassBell.scale.set(1, 0.92, 1);
  brassBell.position.set(discX + 0.03, totalH - cordLen - 0.17, 0.14);
  brassBell.castShadow = true;
  g.add(brassBell);

  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 14), mats.warmBulb);
  bulb.position.set(discX + 0.03, totalH - cordLen - 0.212, 0.14);
  g.add(bulb);

  // 3 Walnut Floating Shelves with under-shelf warm LED bars
  const shelfSpecs = [
    { sx: -0.34, sy: 1.66, sw: 0.48, vaseMat: mats.speckledCeramic, style: 'bulb' },
    { sx: 0.28, sy: 1.06, sw: 0.52, vaseMat: mats.speckledCeramic, style: 'bulb' },
    { sx: -0.34, sy: 0.36, sw: 0.48, vaseMat: mats.ceramicBlue, style: 'ribbedBowl' }
  ];
  shelfSpecs.forEach(({ sx, sy, sw, vaseMat, style }) => {
    addRoundedBox(g, sw, 0.042, 0.19, sx, sy, 0.145, mats.walnut, { radius: 0.008 });
    addBox(g, sw - 0.04, 0.008, 0.018, sx, sy - 0.022, 0.125, mats.warmLed, { castShadow: false });

    const potY = sy + 0.021;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), vaseMat);
    body.scale.set(1, 0.85, 1);
    body.position.set(sx, potY + 0.056, 0.155);
    body.castShadow = true;
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.024, 14), vaseMat);
    neck.position.set(sx, potY + 0.112, 0.155);
    g.add(neck);

    if (style === 'ribbedBowl') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 8), vaseMat);
        rib.scale.set(0.5, 3.2, 0.65);
        rib.position.set(sx + Math.cos(a) * 0.068, potY + 0.056, 0.155 + Math.sin(a) * 0.068);
        g.add(rib);
      }
    }

    const sprigHolder = new THREE.Group();
    sprigHolder.position.set(sx, potY + 0.115, 0.155);
    addSprigs(sprigHolder, 0, mats, 'leafy', 0.065);
    g.add(sprigHolder);
  });

  // Recessed sage square box niche (bottom-right) with brass sphere planter + warm downlight
  const boxX = 0.34;
  const boxY = 0.44;
  const boxW = 0.36;
  const boxD = 0.14;
  const t = 0.028;
  addBox(g, boxW - 0.02, boxW - 0.02, 0.02, boxX, boxY, 0.04, mats.sagePlaster, { castShadow: false });
  addBox(g, boxW, t, boxD, boxX, boxY + boxW / 2 - t / 2, 0.095, mats.sagePlaster);
  addBox(g, boxW, t, boxD, boxX, boxY - boxW / 2 + t / 2, 0.095, mats.sagePlaster);
  addBox(g, t, boxW - t * 2, boxD, boxX - boxW / 2 + t / 2, boxY, 0.095, mats.sagePlaster);
  addBox(g, t, boxW - t * 2, boxD, boxX + boxW / 2 - t / 2, boxY, 0.095, mats.sagePlaster);
  addBox(g, 0.06, 0.008, 0.03, boxX, boxY + boxW / 2 - t - 0.004, 0.10, mats.warmBulb, { castShadow: false });

  const brassPot = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), mats.brushedGold);
  brassPot.scale.set(1, 0.88, 1);
  brassPot.position.set(boxX, boxY - boxW / 2 + t + 0.048, 0.095);
  brassPot.castShadow = true;
  g.add(brassPot);
  const nicheSprig = new THREE.Group();
  nicheSprig.position.set(boxX, boxY - boxW / 2 + t + 0.09, 0.095);
  addSprigs(nicheSprig, 0, mats, 'leafy', 0.04);
  g.add(nicheSprig);

  parent.add(g);
  return g;
}

/** Framed canvas art with sleek gallery frame, passe-partout matte, and optional picture light. */
export function buildFramedArt(parent, x, yCenter, z, rotY, w, h, artMat, mats, opts = {}) {
  const { frameStyle = 'black', includeLight = true } = opts;
  const g = new THREE.Group();
  g.position.set(x, yCenter, z);
  g.rotation.y = rotY;

  const frameMat = frameStyle === 'gold' ? mats.brushedGold : mats.matteBlack;
  addBox(g, w + 0.04, h + 0.04, 0.026, 0, 0, 0.013, frameMat);
  addBox(g, w + 0.01, h + 0.01, 0.024, 0, 0, 0.017, mats.creamFabric, { castShadow: false });
  addBox(g, w - 0.055, h - 0.055, 0.014, 0, 0, 0.026, artMat, { castShadow: false });

  if (includeLight) {
    addBox(g, 0.025, 0.02, 0.085, 0, h / 2 + 0.06, 0.046, frameMat, { castShadow: false });
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, Math.min(0.46, w * 0.55), 10),
      frameMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, h / 2 + 0.06, 0.095);
    g.add(bar);
    addBox(g, Math.min(0.4, w * 0.48), 0.008, 0.012, 0, h / 2 + 0.048, 0.095, mats.warmBulb, {
      castShadow: false
    });
  }

  parent.add(g);
  return g;
}

/** Scatter natural plush puffed throw pillows onto sofa seating (`pts`: [x, y, z, rotY, mat, scale]). */
export function buildSofaPillows(parent, pts, mats) {
  pts.forEach(([px, py, pz, ry, pMat, scale = 1.0]) => {
    const grp = new THREE.Group();
    grp.position.set(px, py, pz);
    grp.rotation.y = ry;
    grp.scale.setScalar(scale);
    parent.add(grp);

    const w = 0.42;
    const h = 0.34;
    const d = 0.14;
    const body = addRoundedBox(grp, w, h, d, 0, h * 0.48, -d * 0.25, pMat || mats.pillowAccent, {
      radius: 0.062,
      segments: 4
    });
    body.scale.set(1.0, 1.0, 1.12);
    body.rotation.x = -0.24;
  });
}

/** Architectural baseboards along specified `[x1, z1, x2, z2]` wall runs. */
export function buildBaseboards(parent, runs, yFloor, mats) {
  runs.forEach(([x1, z1, x2, z2]) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const h = 0.095;
    const m = addBox(
      parent,
      len,
      h,
      0.024,
      (x1 + x2) / 2,
      yFloor + h / 2,
      (z1 + z2) / 2,
      mats.stuccoWall,
      { castShadow: false }
    );
    m.rotation.y = -Math.atan2(dz, dx);
  });
}

/** Brushed brass/cream architectural light-switch plates near room doorways. */
export function buildWallSwitches(parent, spots, yFloor, mats) {
  spots.forEach(([x, z, rotY = 0]) => {
    const g = new THREE.Group();
    g.position.set(x, yFloor + 1.18, z);
    g.rotation.y = rotY;
    addRoundedBox(g, 0.088, 0.115, 0.014, 0, 0, 0.007, mats.stuccoWall, {
      radius: 0.004,
      castShadow: false
    });
    addBox(g, 0.026, 0.044, 0.012, -0.016, 0, 0.012, mats.brushedGold, { castShadow: false });
    addBox(g, 0.026, 0.044, 0.012, 0.016, 0, 0.012, mats.brushedGold, { castShadow: false });
    parent.add(g);
  });
}

/** Slim centered brushed-gold designer floor lamp with glowing double-sided fabric drum shade. */
export function buildFloorLamp(parent, x, yBottom, z, mats, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.175, 0.028, 22), mats.creamMarble);
  base.position.y = 0.014;
  base.castShadow = true;
  g.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.035, 16), mats.brushedGold);
  collar.position.y = 0.045;
  g.add(collar);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 1.54, 14), mats.brushedGold);
  pole.position.y = 0.82;
  pole.castShadow = true;
  g.add(pole);

  const shadeMat = mats.creamFabric.clone();
  shadeMat.side = THREE.DoubleSide;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.21, 0.28, 26, 1, true), shadeMat);
  shade.position.y = 1.48;
  shade.castShadow = true;
  g.add(shade);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.006, 8, 24), mats.brushedGold);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.62;
  g.add(ring);

  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.006), mats.brushedGold);
    arm.position.y = 1.59;
    arm.rotation.y = (i * Math.PI * 2) / 3;
    arm.translateX(0.08);
    g.add(arm);
  }

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), mats.warmBulb);
  bulb.position.y = 1.46;
  g.add(bulb);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), mats.brushedGold);
  finial.position.y = 1.64;
  g.add(finial);

  parent.add(g);
  return g;
}

/** Coffee-table & console styling: marble tray, stacked hardcover books, candle, espresso cups. */
export function buildTableStyling(parent, x, yTop, z, mats, opts = {}) {
  const g = new THREE.Group();
  g.position.set(x, yTop, z);
  g.rotation.y = opts.rotY ?? 0;

  addRoundedBox(g, 0.38, 0.018, 0.26, -0.14, 0.009, 0.04, mats.creamMarble, {
    radius: 0.006,
    castShadow: false
  });
  [-0.32, 0.04].forEach((hx) => {
    addBox(g, 0.012, 0.024, 0.12, hx, 0.02, 0.04, mats.brushedGold, { castShadow: false });
  });

  const glassHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.085, 14), mats.amberGlass);
  glassHolder.position.set(-0.22, 0.06, 0.03);
  g.add(glassHolder);
  const waxGlow = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), mats.warmBulb);
  waxGlow.position.set(-0.22, 0.072, 0.03);
  g.add(waxGlow);

  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.008, 14), mats.porcelainWhite);
  saucer.position.set(-0.06, 0.022, 0.06);
  g.add(saucer);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.048, 14), mats.porcelainWhite);
  cup.position.set(-0.06, 0.048, 0.06);
  g.add(cup);

  addRoundedBox(g, 0.25, 0.026, 0.19, 0.20, 0.013, -0.02, mats.bedNavy, {
    radius: 0.004,
    castShadow: false
  });
  const upperBook = addRoundedBox(g, 0.22, 0.022, 0.17, 0.19, 0.037, -0.02, mats.taupeCabinet, {
    radius: 0.004,
    castShadow: false
  });
  upperBook.rotation.y = 0.14;

  parent.add(g);
  return g;
}

/** Formal dining place setting: porcelain charger, smaller plate, linen napkin, silverware, wine glass. */
export function buildDiningPlaceSetting(parent, x, yTop, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yTop, z);
  g.rotation.y = rotY;

  const charger = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.128, 0.012, 20), mats.brushedGold);
  charger.position.y = 0.006;
  g.add(charger);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.10, 0.014, 20), mats.porcelainWhite);
  plate.position.y = 0.014;
  g.add(plate);

  addRoundedBox(g, 0.12, 0.012, 0.055, 0, 0.024, 0.01, mats.creamFabric, {
    radius: 0.004,
    castShadow: false
  });
  addBox(g, 0.01, 0.004, 0.16, -0.175, 0.004, 0.01, mats.chrome, { castShadow: false });
  addBox(g, 0.011, 0.004, 0.17, 0.175, 0.004, 0.01, mats.chrome, { castShadow: false });

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.005, 12), mats.glass);
  foot.position.set(0.125, 0.003, -0.115);
  g.add(foot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.068, 8), mats.glass);
  stem.position.set(0.125, 0.038, -0.115);
  g.add(stem);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), mats.glass);
  bowl.scale.set(0.85, 1.25, 0.85);
  bowl.position.set(0.125, 0.095, -0.115);
  g.add(bowl);

  parent.add(g);
}

/** Curated Kitchen props: cooktop pots/pans, espresso bar, knife block, cutting board, fruit bowl. */
export function buildKitchenProps(parent, yFloor, mats) {
  const cTop = yFloor + 0.905;
  const g = new THREE.Group();

  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.125, 0.045, 20), mats.matteBlack);
  pan.position.set(9.02, cTop + 0.042, -5.06);
  pan.castShadow = true;
  g.add(pan);
  const panHandle = addBox(g, 0.16, 0.014, 0.022, 8.83, cTop + 0.062, -5.06, mats.brushedSteel, {
    castShadow: false
  });
  panHandle.rotation.z = -0.14;

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.14, 20), mats.brushedSteel);
  pot.position.set(8.98, cTop + 0.09, -4.68);
  pot.castShadow = true;
  g.add(pot);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 20), mats.glass);
  lid.position.set(8.98, cTop + 0.165, -4.68);
  g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mats.brushedGold);
  knob.position.set(8.98, cTop + 0.182, -4.68);
  g.add(knob);

  addRoundedBox(g, 0.34, 0.026, 0.44, 8.95, cTop + 0.013, -3.72, mats.walnut, { radius: 0.008 });
  const kBlock = addBox(g, 0.14, 0.22, 0.12, 9.16, cTop + 0.11, -3.35, mats.walnut);
  kBlock.rotation.z = 0.24;
  [-0.028, 0, 0.028].forEach((kz) => {
    const kh = addBox(g, 0.025, 0.09, 0.018, 9.11, cTop + 0.22, -3.35 + kz, mats.matteBlack, {
      castShadow: false
    });
    kh.rotation.z = 0.24;
  });

  addRoundedBox(g, 0.34, 0.36, 0.28, 5.12, cTop + 0.18, -7.78, mats.brushedSteel, { radius: 0.02 });
  addBox(g, 0.22, 0.03, 0.14, 5.12, cTop + 0.02, -7.65, mats.matteBlack, { castShadow: false });
  const groupHead = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.06, 14), mats.chrome);
  groupHead.position.set(5.12, cTop + 0.22, -7.63);
  g.add(groupHead);

  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.092, 0.21, 16), mats.matteBlack);
  kettle.position.set(5.58, cTop + 0.11, -7.74);
  kettle.castShadow = true;
  g.add(kettle);
  const soapBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.14, 12), mats.amberGlass);
  soapBottle.position.set(6.95, cTop + 0.07, -7.75);
  g.add(soapBottle);

  // Waterfall Island Top (`yFloor + 0.94`)
  const iTop = yFloor + 0.94;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.09, 0.085, 22), mats.walnut);
  bowl.position.set(5.92, iTop + 0.042, -5.68);
  bowl.castShadow = true;
  g.add(bowl);
  [
    [-0.05, 0.072, -0.02, mats.flowerCoral],
    [0.055, 0.074, 0.02, mats.terracotta],
    [0.0, 0.075, 0.06, mats.leafLight],
    [0.01, 0.112, 0.0, mats.flowerCoral]
  ].forEach(([ox, oy, oz, m]) => {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), m);
    fruit.position.set(5.92 + ox, iTop + oy, -5.68 + oz);
    g.add(fruit);
  });

  buildCeramicVase(g, 'cluster', 5.95, iTop, -4.65, mats, { scale: 1.05, foliage: 'leafy' });

  parent.add(g);
  return g;
}

/** Bedroom/Study Desk Setup: open glowing laptop, architectural lamp, stacked notebooks, mug. */
export function buildDeskSetup(parent, x, yTop, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yTop, z);
  g.rotation.y = rotY;

  addRoundedBox(g, 0.62, 0.006, 0.34, 0, 0.003, 0.02, mats.gamingFabric, {
    radius: 0.008,
    castShadow: false
  });

  addRoundedBox(g, 0.32, 0.012, 0.22, -0.03, 0.012, 0.03, mats.brushedSteel, { radius: 0.004 });
  addBox(g, 0.28, 0.004, 0.12, -0.03, 0.018, 0.01, mats.matteBlack, { castShadow: false });
  const lid = new THREE.Group();
  lid.position.set(-0.03, 0.016, -0.078);
  lid.rotation.x = -0.35;
  addRoundedBox(lid, 0.32, 0.20, 0.008, 0, 0.10, 0, mats.brushedSteel, { radius: 0.004 });
  addBox(lid, 0.295, 0.176, 0.004, 0, 0.102, 0.005, mats.tvSunset, { castShadow: false });
  g.add(lid);

  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.matteBlack);
  mouse.scale.set(0.85, 0.55, 1.4);
  mouse.position.set(0.20, 0.014, 0.04);
  g.add(mouse);

  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.014, 16), mats.matteBlack);
  lBase.position.set(-0.34, 0.007, -0.08);
  g.add(lBase);
  const arm1 = addBox(g, 0.012, 0.26, 0.012, -0.34, 0.13, -0.08, mats.brushedGold);
  arm1.rotation.z = 0.22;
  const arm2 = addBox(g, 0.012, 0.22, 0.012, -0.30, 0.30, -0.04, mats.brushedGold);
  arm2.rotation.z = -0.58;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.068, 0.09, 14), mats.matteBlack);
  shade.position.set(-0.22, 0.34, 0);
  shade.rotation.z = 0.35;
  g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), mats.warmBulb);
  bulb.position.set(-0.21, 0.31, 0);
  g.add(bulb);

  addRoundedBox(g, 0.19, 0.022, 0.24, 0.34, 0.011, -0.04, mats.bedSage, {
    radius: 0.003,
    castShadow: false
  });
  addRoundedBox(g, 0.17, 0.018, 0.21, 0.34, 0.031, -0.04, mats.taupeCabinet, {
    radius: 0.003,
    castShadow: false
  });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.085, 14), mats.speckledCeramic);
  mug.position.set(0.21, 0.045, -0.10);
  g.add(mug);

  parent.add(g);
  return g;
}

/** Upholstered end-of-bed bedroom bench with clean registry collider. */
export function buildBedroomBench(parent, registry, x, yBottom, z, rotY, mats, width = 1.24) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  addRoundedBox(g, width, 0.12, 0.44, 0, 0.38, 0, mats.creamFabric, { radius: 0.035 });
  addBox(g, width - 0.04, 0.04, 0.40, 0, 0.30, 0, mats.walnut);

  [-width / 2 + 0.09, width / 2 - 0.09].forEach((lx) => {
    [-0.15, 0.15].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.29, 10), mats.walnut);
      leg.position.set(lx, 0.145, lz);
      leg.castShadow = true;
      g.add(leg);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.015, 0.045, 10), mats.brushedGold);
      cap.position.set(lx, 0.022, lz);
      g.add(cap);
    });
  });

  addRoundedBox(g, 0.32, 0.03, 0.48, width * 0.28, 0.445, 0, mats.bedSage, {
    radius: 0.012,
    castShadow: false
  });

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'bench' });
  return g;
}

/** Garage gear: EV charger with glowing ring & cable, wall tool pegboard, industrial storage rack. */
export function buildGarageGear(parent, registry, yFloor, mats) {
  const g = new THREE.Group();

  const ev = new THREE.Group();
  ev.position.set(9.34, yFloor + 1.15, 6.2);
  addRoundedBox(ev, 0.11, 0.36, 0.24, -0.055, 0, 0, mats.matteBlack, { radius: 0.018 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 20), mats.rgbCyan);
  ring.rotation.y = Math.PI / 2;
  ring.position.set(-0.112, 0.06, 0);
  ev.add(ring);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, -0.16, 0),
    new THREE.Vector3(-0.14, -0.58, -0.12),
    new THREE.Vector3(-0.09, -0.52, -0.26),
    new THREE.Vector3(-0.06, -0.10, -0.22)
  ]);
  ev.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 20, 0.012, 8, false), mats.matteBlack));
  g.add(ev);

  // Workbench & tool pegboard flush against East garage wall (`X = +9.14..+9.35, Z = 4.15`)
  addBox(g, 0.025, 0.85, 1.35, 9.33, yFloor + 1.38, 4.15, mats.charcoalCladding);
  addRoundedBox(g, 0.44, 0.05, 1.40, 9.14, yFloor + 0.86, 4.15, mats.walnut, { radius: 0.01 });
  addBox(g, 0.42, 0.84, 1.32, 9.14, yFloor + 0.42, 4.15, mats.matteBlack);
  for (let i = 0; i < 6; i++) {
    addBox(g, 0.015, 0.22 - (i % 3) * 0.03, 0.028, 9.31, yFloor + 1.48, 3.68 + i * 0.18, mats.brushedSteel, {
      castShadow: false
    });
  }

  // Industrial 3-tier Steel Storage Rack flush against North-East Garage wall (`X = 7.75, Z = 1.89`)
  const rack = new THREE.Group();
  rack.position.set(7.75, yFloor, 1.89);
  const rw = 1.45;
  const rd = 0.36;
  const rh = 1.72;
  [-rw / 2, rw / 2].forEach((px) => {
    [-rd / 2, rd / 2].forEach((pz) => {
      addBox(rack, 0.04, rh, 0.04, px, rh / 2, pz, mats.matteBlack);
    });
  });
  [0.24, 0.82, 1.38, 1.70].forEach((sy, idx) => {
    addBox(rack, rw, 0.03, rd, 0, sy, 0, mats.walnut);
    if (idx < 3) {
      [-0.48, 0.02, 0.50].forEach((bx, bIdx) => {
        const binMat = bIdx === 1 ? mats.taupeCabinet : mats.charcoalCladding;
        addRoundedBox(rack, 0.38, 0.24, 0.34, bx, sy + 0.135, 0, binMat, { radius: 0.015 });
        addBox(rack, 0.12, 0.05, 0.01, bx, sy + 0.15, 0.172, mats.creamFabric, { castShadow: false });
      });
    }
  });
  g.add(rack);

  parent.add(g);
  addBoxCollider(registry, rack, { tag: 'garage-rack' });
  return g;
}

/** Alfresco Patio Stainless & Charcoal BBQ Grill with side shelves, grates, and warm lid gauge. */
export function buildBBQGrill(parent, registry, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  addBox(g, 0.92, 0.72, 0.52, 0, 0.42, 0, mats.charcoalCladding);
  addBox(g, 0.44, 0.64, 0.025, -0.22, 0.42, 0.265, mats.brushedSteel, { castShadow: false });
  addBox(g, 0.44, 0.64, 0.025, 0.22, 0.42, 0.265, mats.brushedSteel, { castShadow: false });
  [-0.4, 0.4].forEach((cx) => {
    [-0.2, 0.2].forEach((cz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), mats.matteBlack);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(cx, 0.035, cz);
      g.add(wheel);
    });
  });

  addBox(g, 0.92, 0.14, 0.54, 0, 0.85, 0.01, mats.brushedSteel);
  [-0.28, -0.09, 0.10, 0.29].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 12), mats.chrome);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.85, 0.29);
    g.add(knob);
  });

  const hood = addRoundedBox(g, 0.90, 0.28, 0.48, 0, 1.05, -0.02, mats.brushedSteel, { radius: 0.06 });
  hood.rotation.x = -0.1;
  addBox(g, 0.68, 0.022, 0.022, 0, 0.97, 0.26, mats.chrome, { castShadow: false });
  const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.018, 14), mats.creamFabric);
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(0, 1.08, 0.22);
  g.add(gauge);

  [-0.66, 0.66].forEach((sx) => {
    addBox(g, 0.40, 0.04, 0.46, sx, 0.89, 0, mats.brushedSteel);
  });
  addBox(g, 0.26, 0.02, 0.18, -0.66, 0.92, 0, mats.walnut, { castShadow: false });

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'bbq-grill' });
  return g;
}

/** Upholstered modern dining chair with 4 walnut legs, brass tips, apron frame & curved backrest. */
export function buildDiningChair(parent, registry, x, yBottom, z, rotY, mats, fabricMat = mats.beigeFabric) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  for (const lx of [-0.19, 0.19]) {
    for (const lz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.41, 10), mats.walnut);
      leg.position.set(lx, 0.205, lz);
      leg.castShadow = true;
      g.add(leg);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.012, 0.045, 10), mats.brushedGold);
      cap.position.set(lx, 0.022, lz);
      g.add(cap);
    }
  }
  addBox(g, 0.40, 0.03, 0.38, 0, 0.405, 0, mats.walnut);
  addRoundedBox(g, 0.45, 0.09, 0.44, 0, 0.465, 0.01, fabricMat, { radius: 0.032 });
  // Upright timber back supports + curved upholstered backrest (`-Z` is behind chair, faces `+Z`)
  [-0.17, 0.17].forEach((bx) => {
    const post = addBox(g, 0.026, 0.44, 0.026, bx, 0.63, -0.19, mats.walnut);
    post.rotation.x = -0.09;
  });
  const back = addRoundedBox(g, 0.44, 0.36, 0.08, 0, 0.72, -0.205, fabricMat, { radius: 0.032 });
  back.rotation.x = -0.09;

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'dining-chair' });
  return g;
}

/** Counter-height leather swivel bar stool with spun pedestal base, footrest ring, & curved back. */
export function buildBarStool(parent, registry, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  const footDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.22, 0.024, 24), mats.matteBlack);
  footDisc.position.y = 0.012;
  footDisc.castShadow = true;
  g.add(footDisc);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.61, 14), mats.matteBlack);
  column.position.y = 0.325;
  column.castShadow = true;
  g.add(column);

  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.01, 10, 24), mats.chrome);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.24;
  g.add(footRing);
  const spoke = addBox(g, 0.32, 0.014, 0.018, 0, 0.24, 0, mats.matteBlack, { castShadow: false });
  spoke.rotation.y = 0.4;

  addRoundedBox(g, 0.42, 0.085, 0.40, 0, 0.665, 0.01, mats.leatherBrown, { radius: 0.035 });
  const spine = addBox(g, 0.06, 0.22, 0.025, 0, 0.76, -0.18, mats.matteBlack);
  spine.rotation.x = -0.14;
  const back = addRoundedBox(g, 0.40, 0.24, 0.07, 0, 0.82, -0.17, mats.leatherBrown, { radius: 0.028 });
  back.rotation.x = -0.14;

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'bar-stool' });
  return g;
}

/** Architectural study desk (drawer pedestal + steel sled leg) + full 5-caster swivel office chair. */
export function buildDeskWithChair(parent, registry, x, yBottom, z, rotY, mats, width = 1.44) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  // Tabletop (`y: 0.715..0.765`)
  addRoundedBox(g, width, 0.05, 0.66, 0, 0.74, 0, mats.walnut, { radius: 0.015 });
  // Left 3-drawer cabinet pedestal (`0.00..0.715`)
  const px = -width / 2 + 0.22;
  addRoundedBox(g, 0.38, 0.715, 0.60, px, 0.3575, 0, mats.walnut, { radius: 0.012 });
  for (let d = 0; d < 3; d++) {
    addBox(g, 0.33, 0.19, 0.018, px, 0.15 + d * 0.215, 0.305, mats.taupeCabinet, { castShadow: false });
    addBox(g, 0.11, 0.014, 0.018, px, 0.15 + d * 0.215, 0.318, mats.brushedGold, { castShadow: false });
  }
  // Right matte-black steel sled leg frame (`0.00..0.715`)
  const rx = width / 2 - 0.06;
  [-0.26, 0.26].forEach((rz) => addBox(g, 0.036, 0.715, 0.036, rx, 0.3575, rz, mats.matteBlack));
  addBox(g, 0.036, 0.028, 0.56, rx, 0.014, 0, mats.matteBlack);
  addBox(g, 0.036, 0.028, 0.56, rx, 0.70, 0, mats.matteBlack, { castShadow: false });

  // Swivel Task Chair (`z = +0.58` facing desk)
  const ch = new THREE.Group();
  ch.position.set(0.14, 0, 0.58);
  ch.rotation.y = Math.PI;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 12), mats.chrome);
  hub.position.y = 0.065;
  ch.add(hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = addBox(ch, 0.26, 0.026, 0.032, Math.cos(a) * 0.13, 0.055, Math.sin(a) * 0.13, mats.matteBlack);
    arm.rotation.y = -a;
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 10), mats.matteBlack);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(Math.cos(a) * 0.24, 0.026, Math.sin(a) * 0.24);
    ch.add(wh);
  }
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.36, 12), mats.chrome);
  cyl.position.y = 0.255;
  ch.add(cyl);
  addRoundedBox(ch, 0.48, 0.085, 0.46, 0, 0.46, 0.01, mats.beigeFabric, { radius: 0.035 });
  [-0.25, 0.25].forEach((ax) => {
    addBox(ch, 0.03, 0.16, 0.035, ax, 0.54, 0, mats.matteBlack);
    addRoundedBox(ch, 0.045, 0.026, 0.24, ax, 0.625, 0.02, mats.matteBlack, { radius: 0.01 });
  });
  addBox(ch, 0.045, 0.24, 0.024, 0, 0.56, -0.22, mats.matteBlack);
  const bPad = addRoundedBox(ch, 0.44, 0.40, 0.075, 0, 0.72, -0.21, mats.beigeFabric, { radius: 0.032 });
  bPad.rotation.x = -0.1;
  g.add(ch);

  // Add full desktop setup (`laptop + lamp + books + mug`) flush at `y = 0.765`
  buildDeskSetup(g, 0.12, 0.765, 0, 0, mats);

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'study-desk-chair' });
  return g;
}

/** Racing-style Ergonomic Gaming Chair with 5-star caster base, gas cylinder, armrests & headrest. */
export function buildGamingChair(parent, registry, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.065, 14), mats.matteBlack);
  hub.position.y = 0.075;
  g.add(hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = addBox(g, 0.30, 0.03, 0.038, Math.cos(a) * 0.15, 0.068, Math.sin(a) * 0.15, mats.matteBlack);
    arm.rotation.y = -a;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.032, 12), mats.rgbCyan);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.cos(a) * 0.28, 0.028, Math.sin(a) * 0.28);
    g.add(wheel);
  }
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.36, 12), mats.matteBlack);
  piston.position.y = 0.26;
  g.add(piston);
  addBox(g, 0.26, 0.045, 0.26, 0, 0.425, 0, mats.matteBlack);
  addRoundedBox(g, 0.54, 0.1, 0.52, 0, 0.48, 0.02, mats.gamingFabric, { radius: 0.04 });
  [-0.29, 0.29].forEach((ax) => {
    addBox(g, 0.032, 0.18, 0.04, ax, 0.57, 0.01, mats.matteBlack);
    addRoundedBox(g, 0.055, 0.032, 0.26, ax, 0.665, 0.03, mats.matteBlack, { radius: 0.01 });
  });
  const back = addRoundedBox(g, 0.52, 0.84, 0.1, 0, 0.92, -0.23, mats.gamingFabric, { radius: 0.042 });
  back.rotation.x = -0.08;
  const stripe = addRoundedBox(g, 0.14, 0.72, 0.035, 0, 0.92, -0.275, mats.rgbCyan, {
    radius: 0.015,
    castShadow: false
  });
  stripe.rotation.x = -0.08;
  const headrest = addRoundedBox(g, 0.26, 0.13, 0.075, 0, 1.24, -0.18, mats.matteBlack, { radius: 0.03 });
  headrest.rotation.x = -0.08;

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'gaming-chair' });
  return g;
}

/** Weatherproof outdoor alfresco chair with 4 aluminum legs, armrests, & plush seat/back cushions. */
export function buildPatioChair(parent, registry, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  for (const lx of [-0.21, 0.21]) {
    for (const lz of [-0.2, 0.2]) {
      addBox(g, 0.032, 0.40, 0.032, lx, 0.20, lz, mats.matteBlack);
    }
    addBox(g, 0.03, 0.22, 0.03, lx, 0.51, 0.17, mats.matteBlack);
    addBox(g, 0.032, 0.03, 0.42, lx, 0.615, -0.02, mats.walnut);
  }
  addBox(g, 0.45, 0.03, 0.43, 0, 0.40, 0, mats.matteBlack);
  addRoundedBox(g, 0.44, 0.08, 0.42, 0, 0.455, 0.01, mats.beigeFabric, { radius: 0.03 });
  addBox(g, 0.45, 0.40, 0.03, 0, 0.615, -0.20, mats.matteBlack);
  addRoundedBox(g, 0.42, 0.34, 0.07, 0, 0.625, -0.155, mats.beigeFabric, { radius: 0.028 });

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'patio-chair' });
  return g;
}

/** Wide cedar/teak balcony lounge armchair with tapered legs, wood arms, and plush angled cushions. */
export function buildBalconyLoungeChair(parent, registry, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;

  for (const lx of [-0.29, 0.29]) {
    for (const lz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.016, 0.19, 10), mats.walnut);
      leg.position.set(lx, 0.095, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    addBox(g, 0.04, 0.38, 0.04, lx, 0.38, 0.26, mats.walnut);
    addBox(g, 0.04, 0.38, 0.04, lx, 0.38, -0.26, mats.walnut);
    addRoundedBox(g, 0.055, 0.04, 0.58, lx, 0.57, 0, mats.walnut, { radius: 0.01 });
  }
  addBox(g, 0.64, 0.045, 0.62, 0, 0.21, 0, mats.walnut);
  addRoundedBox(g, 0.56, 0.13, 0.58, 0, 0.295, 0.02, mats.creamFabric, { radius: 0.042 });
  const backFrame = addBox(g, 0.60, 0.52, 0.04, 0, 0.49, -0.28, mats.walnut);
  backFrame.rotation.x = -0.16;
  const backCush = addRoundedBox(g, 0.56, 0.44, 0.12, 0, 0.52, -0.21, mats.creamFabric, { radius: 0.042 });
  backCush.rotation.x = -0.16;

  parent.add(g);
  addBoxCollider(registry, g, { tag: 'lounge-chair' });
  return g;
}

function addLocalCyl(parent, rt, rb, h, x, y, z, mat, segs = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addLedStripRect(parent, w, d, y, mats, thickness = 0.022) {
  const housing = mats.matteBlack;
  const led = mats.warmLed;
  const bars = [
    [w, 0.012, thickness, 0, y, -d / 2],
    [w, 0.012, thickness, 0, y, d / 2],
    [thickness, 0.012, d - thickness, -w / 2, y, 0],
    [thickness, 0.012, d - thickness, w / 2, y, 0]
  ];
  for (const [bw, bh, bd, bx, by, bz] of bars) {
    addBox(parent, bw + 0.012, bh, bd + 0.012, bx, by + 0.002, bz, housing, { castShadow: false });
    addBox(parent, bw, bh + 0.003, bd, bx, by - 0.001, bz, led, { castShadow: false });
  }
}

function addPinholeSpot(parent, x, y, z, mats) {
  addLocalCyl(parent, 0.055, 0.055, 0.01, x, y + 0.001, z, mats.ceilingWhite, 16);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 14), mats.warmBulb);
  bulb.position.set(x, y - 0.002, z);
  parent.add(bulb);
}

/**
 * Flush modern architectural LED ceiling profiles + downlights (+ optional animated fan).
 * Styles: 'diamond', 'fanLines', 'cornerCluster', 'royalRings'
 */
function addCeilingSpot(parent, x, yLocal, z, mats, square = false) {
  if (square) {
    addBox(parent, 0.11, 0.016, 0.11, x, yLocal, z, mats.matteBlack, { castShadow: false });
    addBox(parent, 0.075, 0.018, 0.075, x, yLocal - 0.002, z, mats.warmLed, { castShadow: false });
  } else {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 18), mats.matteBlack);
    bezel.position.set(x, yLocal, z);
    parent.add(bezel);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 16), mats.warmLed);
    lens.position.set(x, yLocal - 0.002, z);
    parent.add(lens);
  }
}

export function addModernFan(parent, x, yLocal, z, mats, bladeMat = mats.matteBlack, hubMat = mats.brushedGold, registry = null, scale = 1) {
  const fg = new THREE.Group();
  fg.position.set(x, yLocal, z);
  if (scale !== 1) fg.scale.setScalar(scale);
  parent.add(fg);

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.04, 24), hubMat);
  canopy.position.y = -0.02;
  fg.add(canopy);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 16), mats.matteBlack);
  rod.position.y = -0.12;
  fg.add(rod);

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.065, 24), bladeMat);
  motor.position.y = -0.23;
  fg.add(motor);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.016, 20), mats.warmLed);
  diffuser.position.y = -0.266;
  fg.add(diffuser);

  const rotor = new THREE.Group();
  rotor.position.y = -0.225;
  fg.add(rotor);

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const bladePivot = new THREE.Group();
    bladePivot.rotation.y = angle;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.11), bladeMat);
    blade.position.x = 0.28;
    blade.rotation.x = 0.12;
    bladePivot.add(blade);
    rotor.add(bladePivot);
  }
  if (registry && registry.animatedItems) {
    registry.animatedItems.push((_, dt) => {
      rotor.rotation.y += dt * 3.6;
    });
  }
  return fg;
}

function createRoundedRectPath(w, d, r) {
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw * 0.95, hd * 0.95);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

function addHollowCeilingTray(parent, outerW, outerD, innerW, innerD, depth, rOuter, rInner, mat, yLocal, zOffset = 0, xOffset = 0) {
  const shape = createRoundedRectPath(outerW, outerD, rOuter);
  const hole = createRoundedRectPath(innerW, innerD, rInner);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(xOffset, yLocal, zOffset);
  parent.add(mesh);
  return mesh;
}

function buildCustomRoomCeiling(parent, style, x, yCeiling, z, w, d, mats, registry = null) {
  const g = new THREE.Group();
  g.position.set(x, yCeiling - 0.004, z);
  parent.add(g);

  const outerW = Math.max(1.4, w * 0.9);
  const outerD = Math.max(1.4, d * 0.9);

  if (style === 'hallDualDisc') {
    const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x3a3e42, roughness: 0.85 });
    // Outer charcoal soffit frame with hollow center recess
    addHollowCeilingTray(g, outerW, outerD, outerW * 0.74, outerD * 0.72, 0.06, 0.04, 0.22, charcoalMat, 0, 0.04);
    // Warm cove LED rim tucked inside the charcoal recess
    addHollowCeilingTray(g, outerW * 0.76, outerD * 0.74, outerW * 0.72, outerD * 0.70, 0.014, 0.22, 0.20, mats.coveLed, -0.045, 0.04);
    // Stepped inner floating white tray
    addRoundedBox(g, outerW * 0.56, 0.045, outerD * 0.44, 0, -0.025, 0.28, mats.porcelainWhite, { radius: 0.14, castShadow: false });
    addCeilingSpot(g, -outerW * 0.18, -0.05, 0.28, mats, true);
    addCeilingSpot(g, outerW * 0.18, -0.05, 0.28, mats, true);

    // Hollow charcoal ring disc circling the chandelier (clear of chandelier canopy!)
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 0.68, 0, Math.PI * 2, false);
    const ringHole = new THREE.Path();
    ringHole.absarc(0, 0, 0.44, 0, Math.PI * 2, true);
    ringShape.holes.push(ringHole);
    const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.055, bevelEnabled: false, curveSegments: 36 });
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, charcoalMat);
    ringMesh.position.set(0, -0.035, -0.38);
    g.add(ringMesh);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.012, 12, 36), mats.coveLed);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.set(0, -0.06, -0.38);
    g.add(ledRing);
    return g;
  }

  if (style === 'woodOvalFrame') {
    // Hollow slatted walnut perimeter frame
    addHollowCeilingTray(g, outerW, outerD, outerW * 0.68, outerD * 0.68, 0.055, 0.04, 0.36, mats.walnut, 0);
    addHollowCeilingTray(g, outerW * 0.7, outerD * 0.7, outerW * 0.66, outerD * 0.66, 0.014, 0.36, 0.34, mats.coveLed, -0.042);
    // Inner stepped walnut-trim oval halo
    addHollowCeilingTray(g, outerW * 0.46, outerD * 0.46, outerW * 0.38, outerD * 0.38, 0.045, 0.24, 0.2, mats.walnut, -0.01);
    addModernFan(g, 0, -0.01, 0.45, mats, mats.matteBlack, mats.brushedGold, registry);
    return g;
  }

  if (style === 'wavyCloudPod') {
    addHollowCeilingTray(g, outerW, outerD, outerW * 0.72, outerD * 0.72, 0.055, 0.04, 0.38, mats.porcelainWhite, 0);
    addHollowCeilingTray(g, outerW * 0.74, outerD * 0.74, outerW * 0.70, outerD * 0.70, 0.014, 0.38, 0.36, mats.coveLed, -0.042);
    addRoundedBox(g, outerW * 0.42, 0.048, outerD * 0.36, -0.18, -0.025, -0.12, mats.walnut, { radius: 0.22, castShadow: false });
    addModernFan(g, 0, -0.01, 0, mats, mats.warmRattan, mats.brushedGold, registry);
    for (const [sx, sz] of [
      [-outerW * 0.36, -outerD * 0.36],
      [outerW * 0.36, -outerD * 0.36],
      [-outerW * 0.36, outerD * 0.36],
      [outerW * 0.36, outerD * 0.36]
    ]) {
      addCeilingSpot(g, sx, -0.056, sz, mats, false);
    }
    return g;
  }

  if (style === 'doubleArcWood') {
    addHollowCeilingTray(g, outerW, outerD, outerW * 0.64, outerD * 0.72, 0.055, 0.04, 0.36, mats.porcelainWhite, 0, 0, outerW * 0.08);
    addHollowCeilingTray(g, outerW * 0.66, outerD * 0.74, outerW * 0.62, outerD * 0.70, 0.014, 0.36, 0.34, mats.coveLed, -0.042, 0, outerW * 0.08);
    addBox(g, outerW * 0.26, 0.058, outerD * 0.92, -outerW * 0.35, -0.029, 0, mats.walnut, { castShadow: false });
    addBox(g, 0.2, 0.055, outerD * 0.5, outerW * 0.16, -0.028, 0, mats.espressoWood, { castShadow: false });
    addCeilingSpot(g, -outerW * 0.35, -0.06, -outerD * 0.26, mats, false);
    addCeilingSpot(g, -outerW * 0.35, -0.06, outerD * 0.26, mats, false);
    addCeilingSpot(g, outerW * 0.16, -0.058, -outerD * 0.18, mats, true);
    addCeilingSpot(g, outerW * 0.16, -0.058, outerD * 0.18, mats, true);
    addModernFan(g, 0, -0.055, 0, mats, mats.espressoWood, mats.brushedGold, registry);
    return g;
  }

  if (style === 'linearTrackTray') {
    addHollowCeilingTray(g, outerW, outerD, outerW * 0.72, outerD * 0.72, 0.055, 0.04, 0.24, mats.porcelainWhite, 0);
    addHollowCeilingTray(g, outerW * 0.74, outerD * 0.74, outerW * 0.70, outerD * 0.70, 0.014, 0.24, 0.22, mats.coveLed, -0.042);
    for (const tx of [-outerW * 0.2, outerW * 0.2]) {
      addBox(g, 0.05, 0.018, outerD * 0.62, tx, -0.01, 0, mats.matteBlack, { castShadow: false });
      addBox(g, 0.026, 0.02, outerD * 0.6, tx, -0.012, 0, mats.warmLed, { castShadow: false });
    }
    for (const [sx, sz] of [
      [-outerW * 0.32, -outerD * 0.32],
      [outerW * 0.32, -outerD * 0.32],
      [-outerW * 0.32, outerD * 0.32],
      [outerW * 0.32, outerD * 0.32]
    ]) {
      addCeilingSpot(g, sx, -0.056, sz, mats, false);
    }
    addModernFan(g, 0, -0.01, 0, mats, mats.porcelainWhite, mats.brushedSteel, registry);
    return g;
  }

  if (style === 'oliveArcWood') {
    addHollowCeilingTray(g, outerW, outerD, outerW * 0.64, outerD * 0.64, 0.055, 0.04, 0.26, mats.walnut, 0);
    addHollowCeilingTray(g, outerW * 0.66, outerD * 0.66, outerW * 0.62, outerD * 0.62, 0.014, 0.26, 0.24, mats.coveLed, -0.042);
    addCeilingSpot(g, -outerW * 0.34, -0.056, 0, mats, false);
    addCeilingSpot(g, outerW * 0.34, -0.056, 0, mats, false);
    return g;
  }

  return g;
}

export function buildWickerPendant(parent, x, yCeiling, z, mats) {
  const g = new THREE.Group();
  g.position.set(x, yCeiling, z);
  parent.add(g);

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.025, 16), mats.brushedGold);
  canopy.position.y = -0.012;
  g.add(canopy);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 10), mats.matteBlack);
  cord.position.y = -0.27;
  g.add(cord);

  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.warmRattan);
  shade.position.y = -0.56;
  g.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), mats.warmLed);
  bulb.position.y = -0.62;
  g.add(bulb);
  return g;
}

export function buildTerracottaArchBackdrop(parent, x, yFloor, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yFloor, z);
  g.rotation.y = rotY;
  parent.add(g);

  // True arched niche frame + backlit halo
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.92, 0.2);
  archShape.lineTo(-0.92, 1.75);
  archShape.absarc(0, 1.75, 0.92, Math.PI, 0, true);
  archShape.lineTo(0.92, 0.2);
  archShape.closePath();
  const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.025, bevelEnabled: false, curveSegments: 28 });
  const archMesh = new THREE.Mesh(archGeo, mats.walnut);
  g.add(archMesh);

  addBox(g, 1.66, 2.28, 0.012, 0, 1.38, 0.026, mats.coveLed, { castShadow: false });
  addBox(g, 1.58, 2.2, 0.014, 0, 1.38, 0.032, mats.terracottaArchMural, { castShadow: false });
  return g;
}

export function buildEspressoMarbleHeadboard(parent, x, yFloor, z, rotY, mats, registry = null) {
  const g = new THREE.Group();
  g.position.set(x, yFloor, z);
  g.rotation.y = rotY;
  parent.add(g);

  addBox(g, 2.64, 2.94, 0.1, 0, 1.47, 0, mats.espressoWood, { collider: registry });
  for (const sx of [-1.18, 1.18]) {
    addBox(g, 0.44, 2.88, 0.03, sx, 1.46, 0.06, mats.walnut, { castShadow: false });
  }
  const discGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.024, 36), mats.coveLed);
  discGlow.rotation.x = Math.PI / 2;
  discGlow.position.set(0, 1.65, 0.062);
  g.add(discGlow);

  const marbleDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.028, 36), mats.whiteMarble);
  marbleDisc.rotation.x = Math.PI / 2;
  marbleDisc.position.set(0, 1.65, 0.072);
  g.add(marbleDisc);

  addBox(g, 0.86, 1.12, 0.02, 0, 1.68, 0.095, mats.landscapeWarmTree, { castShadow: false });

  // Lit curio shelf tower on right flank
  addBox(g, 0.42, 2.2, 0.24, 1.24, 1.18, 0.14, mats.espressoWood, { castShadow: false });
  for (const sy of [0.72, 1.26, 1.8]) {
    addBox(g, 0.36, 0.022, 0.2, 1.24, sy, 0.16, mats.warmLed, { castShadow: false });
  }
  return g;
}

export function buildIceBlueFeatureWall(parent, x, yFloor, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yFloor, z);
  g.rotation.y = rotY;
  parent.add(g);

  addBox(g, 2.5, 2.94, 0.06, 0, 1.47, 0.03, mats.porcelainWhite, { castShadow: false });
  for (const sx of [-0.94, 0.94]) {
    addBox(g, 0.022, 2.84, 0.02, sx, 1.45, 0.068, mats.warmLed, { castShadow: false });
  }
  const ringGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.02, 36), mats.coveLed);
  ringGlow.rotation.x = Math.PI / 2;
  ringGlow.position.set(0, 1.72, 0.066);
  g.add(ringGlow);

  const lotusDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.024, 36), mats.lotusCircleArt);
  lotusDisc.rotation.x = Math.PI / 2;
  lotusDisc.position.set(0, 1.72, 0.076);
  g.add(lotusDisc);

  // Tall floor-to-ceiling rounded backlit mirror on right side (kept inside solid East wall!)
  createRealMirror(g, 0.27, 1.28, 1.24, 0.068, 0, mats, {
    shape: 'oval',
    width: 0.5,
    height: 1.96,
    frameMat: mats.matteBlack
  });
  return g;
}

export function buildCeilingProfileDesign(parent, style, x, yCeiling, z, w, d, mats, registry = null) {
  if (
    style === 'hallDualDisc' ||
    style === 'woodOvalFrame' ||
    style === 'wavyCloudPod' ||
    style === 'doubleArcWood' ||
    style === 'linearTrackTray' ||
    style === 'oliveArcWood'
  ) {
    return buildCustomRoomCeiling(parent, style, x, yCeiling, z, w, d, mats, registry);
  }
  const g = new THREE.Group();
  g.position.set(x, yCeiling - 0.006, z);
  parent.add(g);

  const outerW = Math.max(1.2, w * 0.86);
  const outerD = Math.max(1.2, d * 0.86);

  if (style === 'diamond') {
    addLedStripRect(g, outerW, outerD, 0, mats, 0.022);
    const sq = Math.min(outerW, outerD) * 0.42;
    for (const offsetZ of [-sq * 0.28, sq * 0.28]) {
      const dia = new THREE.Group();
      dia.position.set(0, -0.004, offsetZ);
      dia.rotation.y = Math.PI / 4;
      addLedStripRect(dia, sq, sq, 0, mats, 0.018);
      g.add(dia);
    }
    addPinholeSpot(g, -outerW * 0.36, 0, -outerD * 0.36, mats);
    addPinholeSpot(g, outerW * 0.36, 0, outerD * 0.36, mats);
  } else if (style === 'fanLines') {
    addLedStripRect(g, outerW, outerD, 0, mats, 0.022);
    addLedStripRect(g, outerW * 0.62, outerD * 0.62, -0.002, mats, 0.018);

    const cx = outerW * 0.39;
    const cz = outerD * 0.39;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addPinholeSpot(g, sx * cx, 0, sz * cz, mats);
      }
    }

    // Modern 3-blade matte-black ceiling fan centered cleanly flush to ceiling
    addLocalCyl(g, 0.075, 0.06, 0.04, 0, -0.014, 0, mats.matteBlack, 20);
    addLocalCyl(g, 0.016, 0.016, 0.22, 0, -0.135, 0, mats.matteBlack, 14);
    const rotor = new THREE.Group();
    rotor.position.set(0, -0.25, 0);
    g.add(rotor);
    addLocalCyl(rotor, 0.095, 0.088, 0.06, 0, 0, 0, mats.matteBlack, 24);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.016, 18), mats.warmBulb);
    cap.position.y = -0.036;
    rotor.add(cap);

    const bladeGeo = new THREE.BoxGeometry(0.54, 0.012, 0.115);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, mats.matteBlack);
      blade.position.set(0.32, 0.004, 0);
      blade.rotation.x = 0.12;
      blade.castShadow = true;
      arm.add(blade);
      rotor.add(arm);
    }

    if (registry?.animatedItems) {
      registry.animatedItems.push((t) => {
        rotor.rotation.y = t * 2.5;
      });
    }
  } else if (style === 'cornerCluster') {
    const legW = outerW * 0.55;
    const legD = outerD * 0.55;
    // Asymmetric intersecting L-bars in opposite diagonal corners
    for (const [sx, sz] of [[-1, -1], [1, 1]]) {
      addBox(g, legW, 0.014, 0.022, sx * (outerW / 2 - legW / 2), -0.001, sz * (outerD / 2 - 0.16), mats.warmLed, { castShadow: false });
      addBox(g, 0.022, 0.014, legD, sx * (outerW / 2 - 0.16), -0.001, sz * (outerD / 2 - legD / 2), mats.warmLed, { castShadow: false });
      // Twin black square bezel recessed spotlights
      for (let k = 0; k < 2; k++) {
        const bx = sx * (outerW * 0.34 - k * 0.18);
        const bz = sz * (outerD * 0.34);
        addBox(g, 0.11, 0.014, 0.11, bx, 0, bz, mats.matteBlack, { castShadow: false });
        addLocalCyl(g, 0.034, 0.034, 0.012, bx, -0.004, bz, mats.warmBulb, 12);
      }
    }
  } else {
    // 'royalRings': perimeter LED channel + rows of pinhole spots
    addLedStripRect(g, outerW, outerD, 0, mats, 0.022);
    const sideSpots = 3;
    for (let i = 0; i < sideSpots; i++) {
      const sz = -outerD * 0.32 + i * ((outerD * 0.64) / (sideSpots - 1));
      addPinholeSpot(g, -outerW * 0.36, 0, sz, mats);
      addPinholeSpot(g, outerW * 0.36, 0, sz, mats);
    }
  }

  return g;
}

/**
 * Twin staggered matte-black oval wire hoop pendants with glowing glass globe bulbs.
 */
export function buildDualPendantLight(parent, x, yCeil, z, rotY, mats, dropBase = 1.68) {
  const g = new THREE.Group();
  g.position.set(x, yCeil, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Flush matte-black canopy bar
  addBox(g, 0.34, 0.022, 0.08, 0, -0.011, 0, mats.matteBlack, { castShadow: false });

  const specs = [
    { ox: -0.095, drop: dropBase },
    { ox: 0.095, drop: dropBase + 0.20 }
  ];

  for (const s of specs) {
    addLocalCyl(g, 0.0045, 0.0045, s.drop, s.ox, -s.drop / 2 - 0.02, 0, mats.matteBlack, 8);
    const hoopY = -s.drop - 0.14;
    addLocalCyl(g, 0.012, 0.012, 0.024, s.ox, -s.drop - 0.02, 0, mats.matteBlack, 10);

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.007, 10, 28), mats.matteBlack);
    hoop.scale.set(0.72, 1.55, 1.0);
    hoop.position.set(s.ox, hoopY, 0);
    hoop.castShadow = true;
    g.add(hoop);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 14), mats.warmBulb);
    globe.position.set(s.ox, hoopY - 0.068, 0);
    g.add(globe);
  }

  return g;
}

/**
 * Classic European cream wainscoting picture-frame wall moldings & optional between-bay wall sconces.
 */
export function buildWainscotingWall(parent, x, yFloor, z, rotY, width, height, mats, bayCount = 3, showSconces = true) {
  const g = new THREE.Group();
  g.position.set(x, yFloor, z);
  g.rotation.y = rotY;
  parent.add(g);

  const moldingMat = mats.creamFabric;
  const trimD = 0.016;

  // Base plinth, continuous dado rail & cornice molding
  addBox(g, width, 0.13, 0.02, 0, 0.065, trimD / 2, moldingMat, { castShadow: false });
  addBox(g, width, 0.042, 0.026, 0, 0.90, trimD / 2 + 0.003, moldingMat, { castShadow: false });
  addBox(g, width, 0.055, 0.026, 0, height - 0.12, trimD / 2 + 0.003, moldingMat, { castShadow: false });

  const bayW = width / bayCount;
  const addFrameRect = (cx, yMin, yMax, fw) => {
    const fh = yMax - yMin;
    const cy = (yMin + yMax) / 2;
    const barW = 0.032;
    addBox(g, fw, barW, trimD, cx, yMax - barW / 2, trimD / 2, moldingMat, { castShadow: false });
    addBox(g, fw, barW, trimD, cx, yMin + barW / 2, trimD / 2, moldingMat, { castShadow: false });
    addBox(g, barW, fh - barW * 2, trimD, cx - fw / 2 + barW / 2, cy, trimD / 2, moldingMat, { castShadow: false });
    addBox(g, barW, fh - barW * 2, trimD, cx + fw / 2 - barW / 2, cy, trimD / 2, moldingMat, { castShadow: false });
  };

  for (let i = 0; i < bayCount; i++) {
    const bx = -width / 2 + bayW * (i + 0.5);
    const frameW = bayW - 0.24;
    addFrameRect(bx, 1.06, height - 0.30, frameW);
    addFrameRect(bx, 0.22, 0.78, frameW);
  }

  // Sculptural gold & frosted tulip glass wall sconces mounted cleanly on stiles between bays
  if (showSconces) {
    for (let i = 1; i < bayCount; i++) {
      const sx = -width / 2 + bayW * i;
      addLocalCyl(g, 0.052, 0.052, 0.016, sx, 1.82, 0.015, mats.brushedGold, 16).rotation.x = Math.PI / 2;
      addBox(g, 0.016, 0.02, 0.09, sx, 1.82, 0.06, mats.brushedGold, { castShadow: false });
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.032, 0.15, 16, 1, true),
        mats.interiorGlass
      );
      shade.position.set(sx, 1.92, 0.105);
      g.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), mats.warmBulb);
      bulb.position.set(sx, 1.90, 0.105);
      g.add(bulb);
    }
  }

  return g;
}

/**
 * Hourglass hammered brushed-gold pedestal glass-top coffee table with floral centerpiece.
 */
export function buildGoldPedestalGlassTable(parent, registry, x, yBottom, z, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  parent.add(g);

  // Hourglass Lathe pedestal base
  const pts = [
    new THREE.Vector2(0.01, 0.002),
    new THREE.Vector2(0.36, 0.002),
    new THREE.Vector2(0.35, 0.03),
    new THREE.Vector2(0.24, 0.10),
    new THREE.Vector2(0.18, 0.18),
    new THREE.Vector2(0.25, 0.26),
    new THREE.Vector2(0.41, 0.35),
    new THREE.Vector2(0.45, 0.375),
    new THREE.Vector2(0.01, 0.375)
  ];
  const ped = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), mats.brushedGold);
  ped.castShadow = true;
  ped.receiveShadow = true;
  g.add(ped);

  // Gold bezel + smoked beveled tempered glass tabletop
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.013, 12, 48), mats.brushedGold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.39;
  rim.castShadow = true;
  g.add(rim);

  addLocalCyl(g, 0.56, 0.56, 0.018, 0, 0.394, 0, mats.smokedGlass, 40);

  // Decorative white ceramic low floral bowl + coffee table book + blossom bouquet
  addBox(g, 0.28, 0.028, 0.21, -0.22, 0.417, 0.12, mats.creamFabric);
  addBox(g, 0.26, 0.008, 0.195, -0.22, 0.433, 0.12, mats.bedNavy);
  addLocalCyl(g, 0.135, 0.075, 0.11, 0.12, 0.458, -0.05, mats.speckledCeramic, 22);

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const rad = i === 0 ? 0 : 0.065;
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 10, 8),
      i % 2 === 0 ? mats.flowerWhite : mats.creamFabric
    );
    bloom.position.set(0.12 + Math.cos(a) * rad, 0.53 + (i === 0 ? 0.025 : 0), -0.05 + Math.sin(a) * rad);
    g.add(bloom);
  }
  addSprigs(g, 0.50, mats, 'leafy', 0.05);

  addBoxCollider(registry, g, { tag: 'coffee-table' });
  return g;
}

/**
 * Illuminated smoked-glass walk-in wardrobe with real hanging garments & warm LED shelves.
 */
export function buildGlassWardrobe(parent, registry, x, yBottom, z, rotY, width, height, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  const depth = 0.58;
  const wallT = 0.028;

  // Walnut interior carcass + matte-black outer aluminum carcass
  const shell = addBox(g, width, height, depth, 0, height / 2, 0, mats.walnut, { castShadow: false });
  addBox(g, width, 0.05, depth, 0, 0.025, 0, mats.matteBlack);
  addBox(g, width, 0.05, depth, 0, height - 0.025, 0, mats.matteBlack);
  addBox(g, wallT, height, depth, -width / 2 + wallT / 2, height / 2, 0, mats.matteBlack);
  addBox(g, wallT, height, depth, width / 2 - wallT / 2, height / 2, 0, mats.matteBlack);

  const bays = width >= 2.0 ? 3 : 2;
  const innerW = width - wallT * 2;
  const bayW = innerW / bays;

  for (let i = 1; i < bays; i++) {
    addBox(g, 0.022, height - 0.1, depth - 0.06, -innerW / 2 + i * bayW, height / 2, -0.01, mats.walnut);
  }

  const coatMats = [mats.creamFabric, mats.taupeCabinet, mats.bedNavy, mats.leatherBrown, mats.beigeFabric];

  for (let b = 0; b < bays; b++) {
    const bx = -innerW / 2 + bayW * (b + 0.5);

    // Lower drawer bank
    addBox(g, bayW - 0.03, 0.58, depth - 0.10, bx, 0.34, -0.02, mats.walnut);
    for (let dr = 0; dr < 2; dr++) {
      addBox(g, bayW - 0.08, 0.012, 0.016, bx, 0.24 + dr * 0.26, depth / 2 - 0.08, mats.matteBlack, { castShadow: false });
    }

    // Upper display shelves with glowing warm LED strips + folded sweaters/bags
    const shelfYs = [2.05, Math.min(height - 0.36, 2.40)];
    for (const sy of shelfYs) {
      addBox(g, bayW - 0.02, 0.024, depth - 0.08, bx, sy, -0.01, mats.walnut);
      addBox(g, bayW - 0.06, 0.008, 0.016, bx, sy - 0.016, -depth / 2 + 0.09, mats.warmLed, { castShadow: false });
      addBox(g, bayW * 0.42, 0.14, 0.26, bx - bayW * 0.16, sy + 0.08, -0.02, coatMats[(b + 1) % coatMats.length]);
      addBox(g, 0.16, 0.18, 0.16, bx + bayW * 0.22, sy + 0.10, -0.02, mats.ceramicBlack);
    }

    // Hanging rail + vertical hanging coats/shirts
    addBox(g, bayW - 0.06, 0.008, 0.016, bx, height - 0.055, -depth / 2 + 0.09, mats.warmLed, { castShadow: false });
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, bayW - 0.06, 10), mats.brushedSteel);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(bx, 1.94, 0);
    g.add(rail);

    const hangerCount = Math.max(4, Math.floor(bayW / 0.12));
    for (let h = 0; h < hangerCount; h++) {
      const hx = bx - (bayW - 0.16) / 2 + (h / Math.max(1, hangerCount - 1)) * (bayW - 0.16);
      const gm = coatMats[(b * 3 + h) % coatMats.length];
      addBox(g, 0.048, 0.78 + (h % 2) * 0.12, 0.34, hx, 1.48 - (h % 2) * 0.06, 0, gm);
    }

    // Smoked glass door + slim black aluminum perimeter mullions + tall handle
    const doorZ = depth / 2 - 0.014;
    addBox(g, bayW - 0.036, height - 0.12, 0.012, bx, height / 2, doorZ, mats.smokedGlass, { castShadow: false });
    addBox(g, 0.018, height - 0.10, 0.022, bx - bayW / 2 + 0.012, height / 2, doorZ, mats.matteBlack);
    addBox(g, 0.018, height - 0.10, 0.022, bx + bayW / 2 - 0.012, height / 2, doorZ, mats.matteBlack);
    addBox(g, 0.014, 0.56, 0.024, bx + (b % 2 === 0 ? bayW * 0.36 : -bayW * 0.36), 1.18, doorZ + 0.02, mats.matteBlack);
  }

  addBoxCollider(registry, shell, { tag: 'wardrobe' });
  return g;
}

/**
 * Full-height matte cream paneled wardrobe with central lit shelf niche + right mirror vanity alcove.
 */
export function buildBuiltInWardrobeVanity(parent, registry, x, yBottom, z, rotY, width, height, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  const depth = 0.56;
  const nicheW = 0.38;
  const vanityW = Math.min(0.68, width * 0.24);
  const wardW = width - nicheW - vanityW;
  const leftWardW = wardW * 0.52;
  const rightWardW = wardW * 0.48;

  const shell = addBox(g, width, height, depth, 0, height / 2, 0, mats.walnut, { castShadow: false });

  // Cursor tracks X from -width/2 to +width/2
  let cursor = -width / 2;

  const addWardrobeBay = (bw) => {
    const cx = cursor + bw / 2;
    cursor += bw;
    // Fluted oak kickplate
    addBox(g, bw - 0.01, 0.16, depth + 0.01, cx, 0.08, 0.002, mats.flutedWood);
    // Double tall matte cream doors
    const leafW = bw / 2 - 0.008;
    for (const s of [-1, 1]) {
      const lx = cx + s * (bw / 4);
      addBox(g, leafW, 2.02, 0.022, lx, 1.18, depth / 2 + 0.005, mats.glossyCreamCabinet);
      addBox(g, leafW, Math.max(0.3, height - 2.22), 0.022, lx, 2.21 + Math.max(0.3, height - 2.22) / 2, depth / 2 + 0.005, mats.glossyCreamCabinet);
      // Long vertical black bar handle near center split
      addBox(g, 0.014, 0.62, 0.024, cx + s * 0.045, 1.15, depth / 2 + 0.024, mats.matteBlack);
    }
  };

  // Left Wardrobe Bay
  addWardrobeBay(leftWardW);

  // Center Lit Display Niche Column
  const nx = cursor + nicheW / 2;
  cursor += nicheW;
  addBox(g, nicheW - 0.02, 0.85, depth - 0.04, nx, 0.425, 0, mats.walnut);
  for (let s = 0; s < 4; s++) {
    const sy = 0.88 + s * 0.45;
    addBox(g, nicheW - 0.02, 0.026, depth - 0.04, nx, sy, 0, mats.walnut);
    addBox(g, nicheW - 0.06, 0.01, 0.016, nx, sy - 0.018, -depth / 2 + 0.12, mats.warmLed, { castShadow: false });
    if (s === 0) addBox(g, 0.14, 0.18, 0.04, nx, sy + 0.10, 0.02, mats.bedNavy);
    if (s === 1) addLocalCyl(g, 0.042, 0.032, 0.12, nx, sy + 0.075, 0.02, mats.speckledCeramic, 14);
    if (s === 2) addLocalCyl(g, 0.055, 0.045, 0.09, nx, sy + 0.06, 0.02, mats.leafGreen, 14);
  }

  // Right Wardrobe Bay
  addWardrobeBay(rightWardW);

  // Far-Right Built-In Vanity Mirror Alcove + Floating Drawer + Boucle Ottoman
  const vx = cursor + vanityW / 2;
  // Alcove top soffit & side recessed glow strips
  addBox(g, vanityW, 0.36, depth, vx, height - 0.18, 0, mats.walnut);
  addBox(g, 0.014, height - 0.90, 0.016, vx - vanityW / 2 + 0.03, 1.56, -depth / 2 + 0.12, mats.warmLed, { castShadow: false });
  addBox(g, 0.014, height - 0.90, 0.016, vx + vanityW / 2 - 0.03, 1.56, -depth / 2 + 0.12, mats.warmLed, { castShadow: false });
  // Floating cream vanity drawer counter + black pull handle
  addBox(g, vanityW - 0.04, 0.13, depth - 0.08, vx, 0.72, 0.02, mats.glossyCreamCabinet);
  addBox(g, vanityW * 0.35, 0.012, 0.02, vx, 0.72, depth / 2 - 0.01, mats.matteBlack);
  // Real slim planar vanity mirror inside alcove
  createRealMirror(g, 0.3, vx, 1.55, -depth / 2 + 0.16, 0, mats, {
    shape: 'rect',
    width: vanityW - 0.14,
    height: 1.25,
    frameMat: mats.walnut
  });
  // Small bud vase on vanity
  addLocalCyl(g, 0.032, 0.024, 0.11, vx - 0.14, 0.84, 0.04, mats.amberGlass, 14);
  // Cylindrical Cream Boucle Vanity Ottoman tucked neatly in front/under counter
  addLocalCyl(g, 0.185, 0.185, 0.38, vx, 0.22, 0.09, mats.creamFabric, 24);
  addLocalCyl(g, 0.16, 0.16, 0.035, vx, 0.018, 0.09, mats.matteBlack, 20);

  addBoxCollider(registry, shell, { tag: 'wardrobe-vanity' });
  return g;
}

/**
 * Designer dressing vanity nook: illuminated side skincare shelves + pill/oval backlit mirror + boucle ottoman.
 */
export function buildVanityNookWithOvalMirror(parent, registry, x, yBottom, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yBottom, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Back fluted walnut + taupe accent panel
  const backing = addBox(g, 1.48, 2.74, 0.04, 0, 1.37, -0.22, mats.taupeCabinet, { castShadow: false });
  addBox(g, 0.24, 2.74, 0.046, 0.61, 1.37, -0.215, mats.flutedWood, { castShadow: false });

  // Left vertical backlit walnut skincare shelf column
  const shX = -0.55;
  addBox(g, 0.36, 1.94, 0.34, shX, 1.77, -0.06, mats.walnut, { castShadow: false });
  for (let s = 0; s < 5; s++) {
    const sy = 0.88 + s * 0.42;
    addBox(g, 0.34, 0.024, 0.32, shX, sy, -0.05, mats.walnut);
    addBox(g, 0.30, 0.008, 0.014, shX, sy - 0.016, -0.18, mats.warmLed, { castShadow: false });
    addLocalCyl(g, 0.028, 0.024, 0.09, shX - 0.07, sy + 0.055, -0.04, s % 2 === 0 ? mats.amberGlass : mats.ceramicBlack, 12);
    addLocalCyl(g, 0.022, 0.022, 0.11, shX + 0.06, sy + 0.065, -0.04, mats.speckledCeramic, 12);
  }

  // Floating twin-drawer glossy cream vanity desk + slim matte-black metal support leg
  addBox(g, 1.12, 0.15, 0.46, 0.18, 0.74, 0, mats.glossyCreamCabinet);
  addBox(g, 0.014, 0.13, 0.01, 0.18, 0.74, 0.232, mats.matteBlack, { castShadow: false });
  addBox(g, 0.025, 0.67, 0.42, 0.71, 0.335, 0, mats.matteBlack);

  // Pill / Oval Backlit Mirror (Reflector + automatic warm LED tube halo)
  createRealMirror(g, 0.3, 0.14, 1.54, -0.175, 0, mats, {
    shape: 'oval',
    width: 0.56,
    height: 1.08,
    frameMat: mats.brushedGold
  });

  // Tabletop glass vase + perfume tray
  addLocalCyl(g, 0.065, 0.065, 0.012, 0.36, 0.822, 0.04, mats.brushedGold, 18);
  addLocalCyl(g, 0.028, 0.022, 0.09, 0.36, 0.87, 0.04, mats.amberGlass, 12);
  addLocalCyl(g, 0.04, 0.032, 0.11, -0.22, 0.87, 0.05, mats.smokedGlass, 14);
  addSprigs(g, 0.92, mats, 'leafy', 0.035);

  // Cream Boucle Cylinder Vanity Stool
  addLocalCyl(g, 0.20, 0.20, 0.40, 0.14, 0.23, 0.08, mats.creamFabric, 24);
  addLocalCyl(g, 0.17, 0.17, 0.032, 0.14, 0.016, 0.08, mats.walnut, 20);

  const deskHit = addBox(g, 1.48, 0.82, 0.48, 0, 0.41, 0, mats.matteBlack, { castShadow: false });
  deskHit.visible = false;
  addBoxCollider(registry, deskHit, { tag: 'vanity-nook' });
  // Keep vertical shelf tower flush against backing collider too
  addBoxCollider(registry, backing, { tag: 'vanity-nook-back' });
  return g;
}

/**
 * Sculptural luxury wall sconces inspired by the 20-design modern catalog:
 * 'cubeUpDown'/'updown' (#01), 'cylinderUpDown' (#02), 'minimalLine'/'linear' (#03),
 * 'spiral' (#04), 'ovalFrame'/'opal' (#05), 'doubleTube' (#06), 'goldenOval' (#07),
 * 'ovalLoop' (#09), 'roundHalo' (#10), 'layeredRect' (#11), 'diamondHalo' (#12),
 * 'leafWave' (#15/#16), 'ringLine' (#20).
 */
export function buildWallSconce(parent, x, yFloor, z, rotY, mats, style = 'minimalLine', yOffset = 1.88) {
  const g = new THREE.Group();
  g.position.set(x, yFloor + yOffset, z);
  g.rotation.y = rotY;
  parent.add(g);

  const addBackMount = (rad = 0.042, zPos = 0.01, mat = mats.matteBlack) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.02, 20), mat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 0, zPos);
    g.add(cap);
    return cap;
  };

  if (style === 'cubeUpDown' || style === 'updown') {
    addRoundedBox(g, 0.1, 0.1, 0.088, 0, 0, 0.044, mats.matteBlack, { radius: 0.01 });
    addBox(g, 0.102, 0.014, 0.09, 0, 0, 0.044, mats.brushedGold, { castShadow: false });
    addBox(g, 0.076, 0.014, 0.064, 0, 0.052, 0.046, mats.warmBulb, { castShadow: false });
    addBox(g, 0.076, 0.014, 0.064, 0, -0.052, 0.046, mats.warmBulb, { castShadow: false });
  } else if (style === 'cylinderUpDown') {
    addBackMount(0.032, 0.012);
    addLocalCyl(g, 0.042, 0.042, 0.21, 0, 0, 0.058, mats.matteBlack, 20);
    addLocalCyl(g, 0.044, 0.044, 0.01, 0, 0, 0.058, mats.brushedGold, 20);
    for (const sy of [-1, 1]) {
      addLocalCyl(g, 0.032, 0.032, 0.012, 0, sy * 0.108, 0.058, mats.warmBulb, 16);
    }
  } else if (style === 'spiral') {
    addBackMount(0.04, 0.01);
    const blackCurvePts = [];
    const ledCurvePts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const a = t * Math.PI * 2.5;
      const py = (t - 0.5) * 0.42;
      blackCurvePts.push(new THREE.Vector3(Math.sin(a) * 0.052, py, 0.06 + Math.cos(a) * 0.025));
      ledCurvePts.push(new THREE.Vector3(Math.sin(a + Math.PI) * 0.044, py, 0.052 + Math.cos(a + Math.PI) * 0.022));
    }
    const bTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(blackCurvePts), 28, 0.012, 8, false), mats.matteBlack);
    bTube.castShadow = true;
    g.add(bTube);
    const lTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledCurvePts), 28, 0.008, 8, false), mats.warmLed);
    g.add(lTube);
  } else if (style === 'ovalFrame' || style === 'opal') {
    addBackMount(0.044, 0.01);
    const makeCapsuleTrack = (rx, ry, rTube, mat, zOff) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, zOff));
      }
      return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 36, rTube, 8, true), mat);
    };
    const outer = makeCapsuleTrack(0.088, 0.21, 0.012, mats.matteBlack, 0.044);
    outer.castShadow = true;
    g.add(outer);
    g.add(makeCapsuleTrack(0.072, 0.194, 0.007, mats.warmLed, 0.042));
    addBox(g, 0.02, 0.02, 0.036, 0, -0.04, 0.028, mats.matteBlack, { castShadow: false });
  } else if (style === 'doubleTube') {
    addBackMount(0.038, 0.01, mats.brushedGold);
    addLocalCyl(g, 0.011, 0.011, 0.44, 0, 0, 0.036, mats.brushedGold, 12);
    for (const [ang, oy] of [
      [0.62, 0.04],
      [-0.68, -0.05]
    ]) {
      const tGrp = new THREE.Group();
      tGrp.position.set(0, oy, 0.052);
      tGrp.rotation.z = ang;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 12), mats.warmBulb);
      tGrp.add(rod);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 12), mats.brushedGold);
      tGrp.add(collar);
      g.add(tGrp);
    }
  } else if (style === 'goldenOval') {
    addRoundedBox(g, 0.135, 0.38, 0.032, 0, 0, 0.016, mats.brushedGold, { radius: 0.065 });
    addRoundedBox(g, 0.092, 0.24, 0.028, 0, 0.045, 0.038, mats.warmBulb, { radius: 0.044, castShadow: false });
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), mats.brushedGold);
    hub.position.set(0, -0.11, 0.038);
    g.add(hub);
  } else if (style === 'ovalLoop') {
    addRoundedBox(g, 0.16, 0.34, 0.014, 0, 0, 0.022, mats.warmLed, { radius: 0.05, castShadow: false });
    addRoundedBox(g, 0.145, 0.325, 0.024, 0, 0, 0.032, mats.matteBlack, { radius: 0.045 });
    addBox(g, 0.026, 0.055, 0.024, 0.035, 0, 0.012, mats.matteBlack, { castShadow: false });
  } else if (style === 'roundHalo') {
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.012, 28), mats.warmLed);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0, 0.016);
    g.add(halo);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.022, 28), mats.matteBlack);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0, 0.03);
    disc.castShadow = true;
    g.add(disc);
  } else if (style === 'layeredRect') {
    for (const [ox, oy, pz] of [
      [-0.035, 0.045, 0.02],
      [0.035, -0.045, 0.044]
    ]) {
      addBox(g, 0.1, 0.27, 0.01, ox, oy, pz - 0.008, mats.warmLed, { castShadow: false });
      addRoundedBox(g, 0.088, 0.255, 0.016, ox, oy, pz, mats.matteBlack, { radius: 0.006 });
    }
  } else if (style === 'diamondHalo') {
    const dGrp = new THREE.Group();
    dGrp.rotation.z = Math.PI / 4;
    addBox(dGrp, 0.21, 0.21, 0.012, 0, 0, 0.016, mats.warmLed, { castShadow: false });
    addRoundedBox(dGrp, 0.185, 0.185, 0.022, 0, 0, 0.03, mats.matteBlack, { radius: 0.012 });
    g.add(dGrp);
  } else if (style === 'leafWave') {
    addBackMount(0.038, 0.012, mats.brushedGold);
    const s1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.015, -0.21, 0.035),
      new THREE.Vector3(-0.045, -0.07, 0.046),
      new THREE.Vector3(0.048, 0.08, 0.046),
      new THREE.Vector3(-0.015, 0.22, 0.038)
    ]);
    const outerCurve = new THREE.Mesh(new THREE.TubeGeometry(s1, 24, 0.011, 8, false), mats.matteBlack);
    outerCurve.castShadow = true;
    g.add(outerCurve);
    const s2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.005, -0.19, 0.03),
      new THREE.Vector3(-0.032, -0.06, 0.038),
      new THREE.Vector3(0.034, 0.07, 0.038),
      new THREE.Vector3(-0.005, 0.2, 0.032)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(s2, 24, 0.006, 8, false), mats.warmLed));
  } else if (style === 'ringLine') {
    addBackMount(0.036, 0.01);
    const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.008, 12, 36), mats.warmLed);
    ringGlow.position.set(0, 0, 0.032);
    g.add(ringGlow);
    const ringFrame = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.01, 12, 36), mats.matteBlack);
    ringFrame.position.set(0, 0, 0.036);
    ringFrame.castShadow = true;
    g.add(ringFrame);
    addBox(g, 0.38, 0.018, 0.018, 0, -0.045, 0.048, mats.matteBlack);
  } else {
    // 'minimalLine' / 'linear' (#03 sleek matte-black bar over circular mount & warm glow spine)
    addBackMount(0.042, 0.01);
    addBox(g, 0.016, 0.56, 0.012, 0, 0, 0.026, mats.warmLed, { castShadow: false });
    addRoundedBox(g, 0.024, 0.58, 0.016, 0, 0, 0.04, mats.matteBlack, { radius: 0.005 });
  }

  return g;
}

/**
 * Architectural top-of-wall grazing linear LED wall-washer profile along local +Z.
 */
export function buildWallWashCove(parent, x, yFloor, z, rotY, width, yOffset, mats) {
  const g = new THREE.Group();
  g.position.set(x, yFloor + yOffset, z);
  g.rotation.y = rotY;
  parent.add(g);

  addBox(g, width, 0.01, 0.046, 0, 0.022, 0.023, mats.brushedGold, { castShadow: false });
  addBox(g, width, 0.032, 0.012, 0, 0.0, 0.042, mats.warmWall, { castShadow: false });
  addBox(g, Math.max(0.2, width - 0.04), 0.01, 0.024, 0, -0.008, 0.022, mats.warmLed, { castShadow: false });
  return g;
}

/**
 * Modern brushed-gold 4-globe linear bar chandelier for Dining & Kitchen islands (#4 Linear Glass Chandelier).
 */
export function buildLinearChandelier(parent, x, yCeil, z, rotY, mats) {
  const g = new THREE.Group();
  g.position.set(x, yCeil, z);
  g.rotation.y = rotY;
  parent.add(g);

  addBox(g, 0.56, 0.024, 0.08, 0, -0.012, 0, mats.brushedGold, { castShadow: false });
  for (const ox of [-0.2, 0.2]) {
    addLocalCyl(g, 0.008, 0.008, 0.54, ox, -0.28, 0, mats.brushedGold, 10);
  }
  addBox(g, 0.98, 0.028, 0.036, 0, -0.55, 0, mats.brushedGold);

  for (let i = 0; i < 4; i++) {
    const gx = -0.36 + i * 0.24;
    addLocalCyl(g, 0.018, 0.018, 0.045, gx, -0.58, 0, mats.brushedGold, 12);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.11, 14), mats.warmBulb);
    bulb.position.set(gx, -0.66, 0);
    g.add(bulb);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.17, 16, 1, true),
      mats.interiorGlass || mats.glass
    );
    glass.position.set(gx, -0.66, 0);
    g.add(glass);
  }
  return g;
}


