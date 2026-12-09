import * as THREE from 'three';
import {
  addBox,
  addContactShadow,
  addRoundedBox,
  buildBed,
  buildChandelier,
  buildCoveCeiling,
  buildLuxuryBathroom,
  buildPlant,
  buildSplitAC,
  buildTVUnit,
  buildUTurnStaircase,
  buildWallWithOpenings,
  buildWardrobe,
  createDoor,
  createRealMirror
} from './furnitureHelpers.js';
import {
  addModernFan,
  buildBaseboards,
  buildCeilingProfileDesign,
  buildCeramicVase,
  buildDiningChair,
  buildDiningPlaceSetting,
  buildDualPendantLight,
  buildFloorLamp,
  buildFramedArt,
  buildGoldPedestalGlassTable,
  buildLinearChandelier,
  buildSofaPillows,
  buildTerracottaArchBackdrop,
  buildWainscotingWall,
  buildWallSconce,
  buildWallSwitches,
  buildWallWashCove,
  buildWickerPendant
} from './propsHelpers.js';

/**
 * ALT-01 Ground Floor Plan (24'-0" W x 27'-3" D + 4'-3" Wide Otta):
 * - 4'3" Wide Covered Otta (SW porch)
 * - Drg. Room 12'6" x 16'3" (Front-Right Living + Stair Lounge)
 * - Kitchen / Dining 10'0" x 11'0" (Front-Left + Utility Door to West Wash Area)
 * - Bed Room 10'0" x 10'0" (Rear-Left)
 * - Toilet 7'6" x 6'0" (Rear-Right)
 */
export function buildFloor1(scene, mats, registry) {
  const root = new THREE.Group();
  root.name = 'Floor1';
  scene.add(root);

  const yFloor = 0.3;
  const yCeil = 3.35;

  // =========================================================================
  // 1. FLOOR FINISHES (`Y = 0.27..0.30`)
  // =========================================================================
  addBox(root, 3.3, 0.025, 1.38, -1.56, yFloor - 0.0125, 3.16, mats.creamMarble, { castShadow: false }); // 4'3" Otta
  addBox(root, 3.74, 0.025, 4.78, 2.02, yFloor - 0.0125, 1.26, mats.creamMarble, { castShadow: false }); // Drg. Room
  addBox(root, 3.04, 0.025, 3.35, -1.49, yFloor - 0.0125, 0.58, mats.creamMarble, { castShadow: false }); // Kitchen/Dining
  addBox(root, 3.04, 0.025, 3.05, -1.49, yFloor - 0.0125, -2.72, mats.oakFloor, { castShadow: false }); // Bed Room 10x10
  addBox(root, 1.4, 0.025, 3.12, 0.84, yFloor - 0.0125, -2.68, mats.creamMarble, { castShadow: false }); // Rear Lobby

  // =========================================================================
  // 2. INTERIOR PARTITIONS & DOORS (11cm walls)
  // =========================================================================
  // Bed / Kitchen East Partition (`X = +0.088`): Bed Door (`Z = -1.70`), Open Kitchen Arch (`Z: -1.09..+1.15`), Kitchen Nib + Main Door
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: 0.088,
      cz: -2.68,
      length: 3.14,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [{ offset: 0.98, width: 0.92, bottom: yFloor, top: yFloor + 2.2 }] // Bed Door at Z=-1.70
    },
    mats.warmWall,
    registry
  );
  createDoor(
    root,
    { x: 0.088, yBottom: yFloor, z: -1.7, width: 0.92, height: 2.2, axis: 'z', hingeDir: 1, swingDir: -1, label: 'Ground Bedroom Door' },
    mats,
    registry
  );

  // Kitchen East Nib Wall (`Z: +0.72..+2.46`) supporting Sofa flush & leaving wide 1.81m Kitchen-Dining arch (`-1.09..+0.72`)
  addBox(root, 0.11, yCeil - yFloor, 1.74, 0.088, (yFloor + yCeil) / 2, 1.59, mats.warmWall, { collider: registry });

  // Main Front Entrance Wall (`X = +0.088, Z: +2.46..+3.656`) between Otta & Drg.Room
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: 0.088,
      cz: 3.058,
      length: 1.196,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [{ offset: 0.0, width: 1.0, bottom: yFloor, top: yFloor + 2.28 }]
    },
    mats.warmWall,
    registry
  );
  createDoor(
    root,
    { x: 0.088, yBottom: yFloor, z: 3.058, width: 1.0, height: 2.28, axis: 'z', hingeDir: 1, swingDir: 1, label: 'Main Entrance Door' },
    mats,
    registry
  );

  // Bed / Kitchen North-South Divider (`Z = -1.147`, X: -3.01..+0.088)
  addBox(root, 3.1, yCeil - yFloor, 0.11, -1.46, (yFloor + yCeil) / 2, -1.147, mats.warmWall, { collider: registry });

  // Kitchen Exterior West Door (`X = -3.115, Z = -0.55`) opening out onto Wash Area
  createDoor(
    root,
    { x: -3.115, yBottom: yFloor, z: -0.55, width: 0.92, height: 2.18, axis: 'z', hingeDir: 1, swingDir: -1, label: 'Wash Area Utility Door' },
    mats,
    registry
  );

  // =========================================================================
  // 3. 4'-3" WIDE OTTA (Covered Verandah, X: -3.21..+0.03, Z: +2.46..+3.85 — 100% clear walkway!)
  // =========================================================================
  buildWallSconce(root, -0.42, yFloor, 2.47, 0, mats, 'goldenOval', 1.85);
  const oTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.016, 20), mats.matteBlack);
  oTrim.position.set(-1.55, yCeil - 0.008, 3.16);
  root.add(oTrim);
  const oRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 20), mats.warmBulb);
  oRing.position.set(-1.55, yCeil - 0.012, 3.16);
  root.add(oRing);

  // =========================================================================
  // 4. DRG. ROOM 12'-6" x 16'-3" (X: +0.14..+3.90, Z: -0.24..+3.65 — clears Stairwell `-0.24`!)
  // =========================================================================
  buildCoveCeiling(root, 2.02, yCeil, 1.7, 3.4, 3.7, mats, { inset: 0.35, depth: 0.12 });
  buildChandelier(root, 2.95, yCeil, 1.45, mats, 'ring');
  addModernFan(root, 1.25, yCeil - 0.02, 1.75, mats, mats.walnut, mats.brushedGold, registry, 1.85);
  // Damask Contrast Rug + Cream Border + Gold Hourglass Glass Table (`0.79m` walkway between Sofa & Table!)
  addRoundedBox(root, 2.35, 0.012, 2.55, 2.25, yFloor + 0.006, 1.6, mats.rugBeige, { radius: 0.008, castShadow: false });
  addRoundedBox(root, 1.85, 0.008, 2.05, 2.25, yFloor + 0.015, 1.6, mats.patternRug, { radius: 0.004, castShadow: false });
  buildGoldPedestalGlassTable(root, registry, 2.35, yFloor + 0.02, 1.6, mats);

  // East Feature Wall: Classic Wainscoting + TV Media Center (`X = +3.88`, facing `-X`, zero sconces over TV)
  buildWainscotingWall(root, 3.885, yFloor, 1.45, -Math.PI / 2, 3.6, 2.72, mats, 3, false);
  buildWallWashCove(root, 3.885, yFloor, 1.45, -Math.PI / 2, 2.6, 2.86, mats);
  buildTVUnit(root, 3.66, yFloor, 1.45, -Math.PI / 2, 1.85, mats, mats.tvSunset, registry);

  // West-Facing 3-Seat Designer Sofa seated FLUSH against Kitchen East Nib Wall (`X = +0.143`)
  for (const sx of [0.3, 1.0]) {
    for (const sz of [0.82, 2.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.09, 8), mats.brushedGold);
      leg.position.set(sx, yFloor + 0.045, sz);
      root.add(leg);
    }
  }
  addRoundedBox(root, 0.88, 0.05, 1.66, 0.62, yFloor + 0.115, 1.6, mats.walnut, { radius: 0.015 });
  addRoundedBox(root, 0.78, 0.14, 1.54, 0.71, yFloor + 0.21, 1.6, mats.creamFabric, { radius: 0.03, collider: registry });
  addRoundedBox(root, 0.16, 0.62, 1.54, 0.23, yFloor + 0.45, 1.6, mats.creamFabric, { radius: 0.04 });
  for (const armZ of [0.77, 2.43]) {
    addRoundedBox(root, 0.94, 0.48, 0.1, 0.63, yFloor + 0.38, armZ, mats.creamFabric, { radius: 0.035 });
  }
  // Dual tailored seat & back cushions + 4 grounded plush throw pillows
  for (const cz of [1.21, 1.99]) {
    addRoundedBox(root, 0.76, 0.13, 0.755, 0.72, yFloor + 0.345, cz, mats.creamFabric, { radius: 0.048, segments: 4 });
    const backCush = addRoundedBox(root, 0.15, 0.38, 0.74, 0.36, yFloor + 0.58, cz, mats.creamFabric, { radius: 0.05, segments: 4 });
    backCush.rotation.z = 0.08;
  }
  buildSofaPillows(
    root,
    [
      [0.59, yFloor + 0.41, 1.04, Math.PI / 2 - 0.18, mats.oliveFabric, 1.0],
      [0.65, yFloor + 0.41, 1.18, Math.PI / 2 - 0.32, mats.terracottaVelvet, 0.82],
      [0.59, yFloor + 0.41, 2.16, Math.PI / 2 + 0.18, mats.beigeFabric, 1.0],
      [0.65, yFloor + 0.41, 2.02, Math.PI / 2 + 0.32, mats.oliveFabric, 0.82]
    ],
    mats
  );
  buildFloorLamp(root, 3.55, yFloor, 3.25, mats, -2.4);
  buildPlant(root, 3.52, yFloor, -0.15, mats, 0.72, mats.ceramicBlack, 'snake');
  // Rich Under-Stair Zen Nook (2-tier walnut & marble console, warm LED, plants, vases & books)
  addRoundedBox(root, 1.15, 0.08, 0.46, 3.15, yFloor + 0.24, -1.75, mats.walnut, { radius: 0.015 });
  addRoundedBox(root, 1.19, 0.03, 0.5, 3.15, yFloor + 0.295, -1.75, mats.whiteMarble, { radius: 0.01 });
  addBox(root, 1.05, 0.016, 0.03, 3.15, yFloor + 0.01, -1.75, mats.warmLed, { castShadow: false });
  buildCeramicVase(root, 'rib', 2.75, yFloor + 0.31, -1.75, mats, { scale: 0.78, foliage: 'dried' });
  buildCeramicVase(root, 'loop', 3.05, yFloor + 0.31, -1.75, mats, { scale: 0.65, foliage: 'leafy' });
  addRoundedBox(root, 0.22, 0.035, 0.16, 3.3, yFloor + 0.328, -1.75, mats.terracottaVelvet, { radius: 0.004 });
  addRoundedBox(root, 0.2, 0.03, 0.14, 3.3, yFloor + 0.36, -1.75, mats.creamFabric, { radius: 0.004 });
  buildPlant(root, 3.58, yFloor + 0.31, -1.75, mats, 0.58, mats.ceramicBlack, 'fiddle');
  buildPlant(root, 2.48, yFloor, -1.75, mats, 0.48, mats.ceramicBlack, 'snake');
  // Warm Beige Vertical Paneling + Vertical LED Light Slits behind Sofa (`X = +0.145`)
  for (let i = 0; i < 4; i++) {
    const pz = 0.88 + i * 0.48;
    addBox(root, 0.02, 2.75, 0.44, 0.145, yFloor + 1.4, pz, mats.beigeFabric, { castShadow: false });
    if (i < 3) {
      addBox(root, 0.016, 2.7, 0.022, 0.15, yFloor + 1.4, pz + 0.24, mats.warmLed, { castShadow: false });
    }
  }
  // Bold Terracotta Accent Armchair angled toward Coffee Table
  const armG = new THREE.Group();
  armG.position.set(2.45, yFloor, 0.55);
  armG.rotation.y = -0.55;
  root.add(armG);
  addRoundedBox(armG, 0.72, 0.22, 0.7, 0, 0.24, 0, mats.terracottaVelvet, { radius: 0.04, collider: registry });
  addRoundedBox(armG, 0.72, 0.46, 0.14, 0, 0.54, -0.28, mats.terracottaVelvet, { radius: 0.04 });
  addRoundedBox(armG, 0.12, 0.34, 0.66, -0.32, 0.42, 0, mats.terracottaVelvet, { radius: 0.03 });
  addRoundedBox(armG, 0.12, 0.34, 0.66, 0.32, 0.42, 0, mats.terracottaVelvet, { radius: 0.03 });

  // =========================================================================
  // 5. KITCHEN / DINING 10'-0" x 11'-0" (X: -3.01..+0.03, Z: -1.09..+2.26)
  // =========================================================================
  // Linear 4-Globe Glass Chandelier over Dining + Modern 3-Blade Ceiling Fan/Light over Kitchen Prep
  buildLinearChandelier(root, -1.0, yCeil, -0.34, 0, mats);
  buildCeilingProfileDesign(root, 'woodOvalFrame', -1.48, yCeil, 0.45, 2.9, 3.25, mats, registry);

  // L-Shaped South + West Granite & Taupe Counters stopping clean West of Refrigerator (-0.72)
  addRoundedBox(root, 2.24, 0.84, 0.62, -1.84, yFloor + 0.42, 1.94, mats.taupeCabinet, { radius: 0.015, collider: registry });
  addRoundedBox(root, 2.28, 0.05, 0.66, -1.84, yFloor + 0.865, 1.94, mats.whiteMarble, { radius: 0.012 });
  addBox(root, 2.0, 0.02, 0.03, -1.84, yFloor + 0.015, 1.62, mats.warmLed, { castShadow: false });
  // South Base Cabinet Recessed Drawer/Door Bays + Matte-Black Bar Pulls (`Z = 1.626`)
  for (let i = 0; i < 3; i++) {
    const bx = -2.2 + i * 0.58;
    addRoundedBox(root, 0.52, 0.18, 0.02, bx, yFloor + 0.7, 1.626, mats.glossyCreamCabinet, { radius: 0.005 });
    addBox(root, 0.18, 0.014, 0.024, bx, yFloor + 0.7, 1.64, mats.matteBlack, { castShadow: false });
    addRoundedBox(root, 0.52, 0.48, 0.02, bx, yFloor + 0.34, 1.626, mats.glossyCreamCabinet, { radius: 0.005 });
    addBox(root, 0.014, 0.16, 0.024, bx + 0.2, yFloor + 0.44, 1.64, mats.matteBlack, { castShadow: false });
  }

  addRoundedBox(root, 0.62, 0.84, 1.62, -2.69, yFloor + 0.42, 0.82, mats.taupeCabinet, { radius: 0.015, collider: registry });
  addRoundedBox(root, 0.66, 0.05, 1.64, -2.69, yFloor + 0.865, 0.82, mats.whiteMarble, { radius: 0.012 });
  addBox(root, 0.03, 0.02, 1.48, -2.37, yFloor + 0.015, 0.82, mats.warmLed, { castShadow: false });
  // White Marble Backsplash on West Counter Wall (`X = -3.00`)
  addBox(root, 0.02, 0.94, 1.66, -3.0, yFloor + 1.36, 0.82, mats.whiteMarble, { castShadow: false });
  // West Counter Recessed Drawer & Built-in Oven Detail (`X = -2.376`)
  for (const [bz, isOven] of [
    [0.24, false],
    [0.8, true],
    [1.36, false]
  ]) {
    if (isOven) {
      addRoundedBox(root, 0.022, 0.68, 0.56, -2.376, yFloor + 0.44, bz, mats.matteBlack, { radius: 0.006 });
      addBox(root, 0.026, 0.36, 0.44, -2.374, yFloor + 0.41, bz, mats.smokedGlass, { castShadow: false });
      addBox(root, 0.026, 0.018, 0.42, -2.362, yFloor + 0.64, bz, mats.brushedSteel, { castShadow: false });
      for (const kz of [-0.18, -0.06, 0.06, 0.18]) {
        addBox(root, 0.024, 0.026, 0.026, -2.364, yFloor + 0.73, bz + kz, mats.brushedGold, { castShadow: false });
      }
    } else {
      for (const [dy, dh] of [
        [0.7, 0.18],
        [0.47, 0.2],
        [0.23, 0.22]
      ]) {
        addRoundedBox(root, 0.02, dh, 0.48, -2.376, yFloor + dy, bz, mats.glossyCreamCabinet, { radius: 0.005 });
        addBox(root, 0.024, 0.014, 0.18, -2.362, yFloor + dy, bz, mats.matteBlack, { castShadow: false });
      }
    }
  }

  // Kitchen Sink + Faucet under South Window (`-1.45, +1.94`) & Gas Hob + Burner Rings on West Counter
  addBox(root, 0.68, 0.03, 0.44, -1.45, yFloor + 0.89, 1.94, mats.brushedSteel);
  addBox(root, 0.6, 0.015, 0.38, -1.45, yFloor + 0.905, 1.94, mats.matteBlack, { castShadow: false });
  const kTap = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, yFloor + 0.91, 2.16),
    new THREE.Vector3(-1.45, yFloor + 1.2, 2.16),
    new THREE.Vector3(-1.45, yFloor + 1.24, 2.01),
    new THREE.Vector3(-1.45, yFloor + 1.14, 1.96)
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(kTap, 14, 0.013, 10, false), mats.matteBlack));
  addRoundedBox(root, 0.46, 0.035, 0.72, -2.69, yFloor + 0.9, 0.8, mats.matteBlack, { radius: 0.01 });
  for (const bz of [0.64, 0.96]) {
    const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.015, 12), mats.brushedSteel);
    grate.position.set(-2.69, yFloor + 0.922, bz);
    root.add(grate);
  }

  // Angled Matte-Black Chimney Range Hood (`Z = 0.80`) Flanking Upper Framed + Lit Smoked-Glass Display Cupboards!
  addBox(root, 0.24, 1.18, 0.34, -2.87, yFloor + 2.46, 0.8, mats.matteBlack);
  addRoundedBox(root, 0.56, 0.14, 0.74, -2.72, yFloor + 1.84, 0.8, mats.matteBlack, { radius: 0.01 });
  addBox(root, 0.04, 0.016, 0.54, -2.56, yFloor + 1.765, 0.8, mats.warmLed, { castShadow: false });
  // North Upper Framed Shaker Cupboard (`Z = 0.18`)
  addRoundedBox(root, 0.34, 0.96, 0.54, -2.82, yFloor + 2.3, 0.18, mats.walnut, { radius: 0.01 });
  addRoundedBox(root, 0.02, 0.88, 0.46, -2.64, yFloor + 2.3, 0.18, mats.glossyCreamCabinet, { radius: 0.005 });
  addBox(root, 0.024, 0.2, 0.014, -2.625, yFloor + 2.02, 0.34, mats.brushedGold, { castShadow: false });
  // South Upper Smoked-Glass Backlit Display Cupboard w/ Porcelain Plates (`Z = 1.44`)
  addBox(root, 0.34, 0.96, 0.54, -2.82, yFloor + 2.3, 1.44, mats.walnut);
  addBox(root, 0.3, 0.025, 0.48, -2.8, yFloor + 2.26, 1.44, mats.warmLed, { castShadow: false });
  for (const py of [2.0, 2.36]) {
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 14), mats.porcelainWhite);
    dish.position.set(-2.8, yFloor + py, 1.44);
    root.add(dish);
  }
  addBox(root, 0.018, 0.9, 0.5, -2.64, yFloor + 2.3, 1.44, mats.smokedGlass, { castShadow: false });
  addBox(root, 0.03, 0.02, 1.62, -2.68, yFloor + 1.79, 0.82, mats.warmLed, { castShadow: false });

  // Detailed Twin-Door Brushed-Steel Refrigerator (`X = -0.34, Z = +1.85`) Facing North Kitchen Aisle
  addRoundedBox(root, 0.68, 2.08, 0.68, -0.34, yFloor + 1.04, 1.85, mats.brushedSteel, { radius: 0.025, collider: registry });
  addBox(root, 0.018, 2.02, 0.02, -0.34, yFloor + 1.04, 1.505, mats.matteBlack, { castShadow: false });
  addBox(root, 0.66, 0.018, 0.02, -0.34, yFloor + 0.62, 1.505, mats.matteBlack, { castShadow: false });
  for (const hx of [-0.39, -0.29]) {
    addBox(root, 0.02, 0.72, 0.035, hx, yFloor + 1.25, 1.49, mats.matteBlack, { castShadow: false });
  }
  addBox(root, 0.16, 0.24, 0.02, -0.5, yFloor + 1.28, 1.505, mats.charcoalCladding, { castShadow: false });

  // Compact 4-Seat Marble Dining Table (`X = -1.00, Z = -0.34`) — clears Bedroom Wall (`-1.092`) AND Kitchen walkway (`+0.65`)!
  addRoundedBox(root, 1.08, 0.05, 0.7, -1.0, yFloor + 0.74, -0.34, mats.whiteMarble, { radius: 0.015, collider: registry });
  addBox(root, 0.14, 0.71, 0.34, -1.0, yFloor + 0.355, -0.34, mats.walnut);
  for (const ox of [-0.3, 0.3]) {
    buildDiningChair(root, registry, -1.0 + ox, yFloor, -0.76, 0, mats);
    buildDiningChair(root, registry, -1.0 + ox, yFloor, 0.08, Math.PI, mats);
    buildDiningPlaceSetting(root, -1.0 + ox, yFloor + 0.77, -0.52, 0, mats);
    buildDiningPlaceSetting(root, -1.0 + ox, yFloor + 0.77, -0.16, Math.PI, mats);
  }
  buildCeramicVase(root, 'rib', -1.0, yFloor + 0.77, -0.34, mats, { scale: 0.72, foliage: 'dried' });
  // Dining North Wall Boho Sun & Architectural Steps Diptych (`Z = -1.09`) w/ #05 Oval Frame Sconce + Kitchen Nib #11 Layered Light
  buildFramedArt(root, -1.28, yFloor + 1.62, -1.09, 0, 0.46, 0.62, mats.abstractArtWarm[5], mats, { includeLight: false });
  buildFramedArt(root, -0.72, yFloor + 1.62, -1.09, 0, 0.46, 0.62, mats.abstractArtWarm[7], mats, { includeLight: false });
  buildWallSconce(root, -1.0, yFloor, -1.09, 0, mats, 'ovalFrame', 2.25);
  buildWallSconce(root, 0.03, yFloor, 1.8, -Math.PI / 2, mats, 'layeredRect', 1.75);

  // =========================================================================
  // 6. GROUND BED ROOM 10'-0" x 10'-0" (X: -3.01..+0.03, Z: -4.25..-1.20)
  // =========================================================================
  buildCeilingProfileDesign(root, 'wavyCloudPod', -1.49, yCeil, -2.72, 2.8, 2.8, mats, registry);
  buildWickerPendant(root, -2.55, yCeil, -3.55, mats);
  buildTerracottaArchBackdrop(root, -2.99, yFloor, -2.72, Math.PI / 2, mats);
  buildBed(root, -2.04, yFloor, -2.58, Math.PI / 2, mats, registry, {
    width: 1.24,
    length: 1.8,
    duvetMat: mats.creamFabric,
    accentMat: mats.oliveFabric,
    frameMat: mats.terracottaVelvet,
    headboardMat: mats.terracottaVelvet,
    standMat: mats.warmRattan,
    standTopMat: mats.walnut,
    underlit: true,
    rugShape: 'organic',
    headboardWall: false
  });
  addRoundedBox(root, 0.52, 0.025, 1.26, -1.48, yFloor + 0.598, -2.58, mats.oliveFabric, { radius: 0.012, castShadow: false });
  buildDualPendantLight(root, -2.61, yCeil - 0.14, -1.9, 0, mats, 1.44);
  buildWardrobe(root, -0.44, yFloor, -3.96, 0, 0.78, 2.55, mats, registry);
  // Warm oak study shelf accents
  addRoundedBox(root, 0.24, 0.03, 0.72, -2.9, yFloor + 1.32, -1.52, mats.walnut, { radius: 0.008 });
  addRoundedBox(root, 0.24, 0.03, 0.72, -2.9, yFloor + 1.7, -1.52, mats.walnut, { radius: 0.008 });
  buildWallSconce(root, -2.99, yFloor, -3.6, Math.PI / 2, mats, 'spiral', 1.52);
  buildSplitAC(root, -0.04, yFloor + 2.7, -2.9, -Math.PI / 2, mats);

  // =========================================================================
  // 7. GROUND TOILET 7'-6" x 6'-0" (X: +1.56..+3.90, Z: -4.25..-2.37) + U-STAIRS
  // =========================================================================
  addBox(root, 2.38, yCeil - yFloor, 0.11, 2.73, (yFloor + yCeil) / 2, -2.366, mats.warmWall, { collider: registry });
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: 1.16,
      cz: -3.308,
      length: 1.884,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [{ offset: 0.158, width: 0.8, bottom: yFloor, top: yFloor + 2.35 }]
    },
    mats.warmWall,
    registry
  );
  buildLuxuryBathroom(
    root,
    { minX: 1.16, maxX: 3.9, minZ: -4.25, maxZ: -2.37, yBottom: yFloor, yTop: yCeil, doorSide: 'west', doorZ: -3.15 },
    mats,
    registry,
    {
      addDoor: true,
      mirrorX: true,
      compactShower: true,
      vanityShiftX: 0.25,
      toiletShiftX: -0.35,
      doorLabel: 'Ground Toilet Door',
      northWindow: { x: 2.8, width: 0.9, bottom: 2.1, top: 2.85 }
    }
  );
  buildFramedArt(root, 0.62, yFloor + 1.5, -4.24, 0, 0.54, 0.72, mats.abstractArtWarm[4], mats, { includeLight: false });
  buildWallSconce(root, 0.62, yFloor, -4.24, 0, mats, 'ringLine', 2.08);
  buildPlant(root, 0.96, yFloor, -3.96, mats, 0.52, mats.warmRattan, 'snake');
  buildUTurnStaircase(root, { yStart: yFloor, yMid: 1.925, yTop: 3.55, connectToGuardrailZ: -0.24 }, mats, registry);

  // Light-theme baseboards & wall switches
  buildBaseboards(
    root,
    [
      [3.88, -0.2, 3.88, 3.62],
      [-2.99, -4.22, -2.99, -1.22],
      [0.145, 0.72, 0.145, 2.46]
    ],
    yFloor,
    mats
  );
  buildWallSwitches(
    root,
    [
      [0.16, 2.48, Math.PI / 2],
      [0.16, -2.2, Math.PI / 2],
      [1.48, -3.72, -Math.PI / 2]
    ],
    yFloor,
    mats
  );

  return root;
}
