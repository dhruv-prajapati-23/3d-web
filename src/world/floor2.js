import * as THREE from 'three';
import {
  addBox,
  addRoundedBox,
  buildBed,
  buildChandelier,
  buildCoveCeiling,
  buildFlutedPanel,
  buildGlassRailing,
  buildLuxuryBathroom,
  buildPlant,
  buildSplitAC,
  buildUTurnStaircase,
  buildWallWithOpenings,
  createDoor
} from './furnitureHelpers.js';
import {
  buildBalconyLoungeChair,
  buildBaseboards,
  buildBedroomBench,
  buildCeilingProfileDesign,
  buildCeramicVase,
  buildDualPendantLight,
  buildEspressoMarbleHeadboard,
  buildFloorLamp,
  buildFramedArt,
  buildGlassWardrobe,
  buildIceBlueFeatureWall,
  buildSofaPillows,
  buildVanityNookWithOvalMirror,
  buildWallSconce,
  buildWallSwitches,
  buildWallWashCove
} from './propsHelpers.js';

function buildMasterHeadboardWall(root, x, yFloor, z, rotY, mats, registry) {
  const g = new THREE.Group();
  g.position.set(x, yFloor, z);
  g.rotation.y = rotY;
  root.add(g);

  addBox(g, 2.64, 2.96, 0.12, 0, 1.48, 0, mats.taupeCabinet, { collider: registry });
  for (const ox of [-0.52, 0, 0.52]) {
    addBox(g, 0.48, 2.88, 0.024, ox, 1.46, 0.072, mats.creamFabric, { castShadow: false });
  }
  for (const s of [-1, 1]) {
    addBox(g, 0.022, 2.88, 0.02, s * 0.82, 1.46, 0.072, mats.warmLed, { castShadow: false });
    buildFlutedPanel(g, 0.44, 2.94, s * 1.08, 1.47, 0.078, 'x', mats.walnut, mats.darkWood);
    addBox(g, 0.026, 0.56, 0.022, s * 1.08, 1.48, 0.106, mats.matteBlack);
    addBox(g, 0.012, 0.5, 0.014, s * 1.08, 1.48, 0.115, mats.warmLed, { castShadow: false });
  }
}

function buildFirstToTerraceStairs(root, mats, registry) {
  const yStart = 3.55;
  const yMid = 5.175;
  const yTop = 6.8;

  // Complete U-turn staircase matching GF->1F (recessed mono-stringer + full continuous rails)
  buildUTurnStaircase(root, { yStart, yMid, yTop }, mats, registry);

  // 1F Stairwell South Guardrail matching exact GF->1F stair rail corner post `(1.27, -0.24)` & height
  buildGlassRailing(root, 1.27, -0.24, 3.88, -0.24, yStart, 0.95, mats, registry);

  // Roof Terrace Mumty Door opening from Y=6.80 landing south onto Terrace
  createDoor(
    root,
    { x: 1.0, yBottom: yTop, z: 0.05, width: 0.94, height: 2.22, axis: 'x', hingeDir: 1, swingDir: 1, label: 'Roof Terrace Door' },
    mats,
    registry
  );
}

/**
 * ALT-01 First Floor Plan (27'-0" W x 29'-3" D):
 * - Rear M-Bed Room 13'3" x 15'3" + En-suite Dress 6'0"x6'0" + Toilet 6'0"x6'0"
 * - Front M-Bed Room 12'6" x 13'9" + En-suite Dress 6'0"x6'6" + Toilet 7'0"x6'6"
 * - Front-Left 6'-0" Wide Balcony
 */
export function buildFloor2(scene, mats, registry) {
  const root = new THREE.Group();
  root.name = 'Floor2';
  scene.add(root);

  const yFloor = 3.55;
  const yCeil = 6.6;

  // =========================================================================
  // 1. FIRST FLOOR FINISHES (`Y = 3.525..3.55`) & WALKABLE ZONES
  // =========================================================================
  addBox(root, 4.04, 0.025, 4.65, -1.91, yFloor - 0.0125, -1.925, mats.oakFloor, { castShadow: false }); // Rear M-Bed
  addBox(root, 1.82, 0.025, 1.84, 1.12, yFloor - 0.0125, -3.33, mats.oakFloor, { castShadow: false }); // Rear Dress
  addBox(root, 1.8, 0.025, 1.98, -0.78, yFloor - 0.0125, 1.5, mats.oakFloor, { castShadow: false }); // Mid Dress
  addBox(root, 3.68, 0.025, 4.19, 2.06, yFloor - 0.0125, 2.17, mats.oakFloor, { castShadow: false }); // Front M-Bed
  addBox(root, 1.1, 0.025, 2.38, 0.72, yFloor - 0.0125, -1.16, mats.creamMarble, { castShadow: false }); // Upper Stair Lobby
  addBox(root, 3.3, 0.025, 1.66, -1.56, yFloor - 0.0125, 3.43, mats.creamMarble, { castShadow: false }); // 6'-0" Balcony

  // Walk zones split cleanly around Stairwell opening (`X: +1.25..+3.90, Z: -2.31..-0.24`)!
  registry.addFloorZone(-4.13, -4.45, 1.25, 4.46, yFloor);
  registry.addFloorZone(1.2, -4.45, 4.1, -2.28, yFloor);
  registry.addFloorZone(1.2, -0.24, 4.1, 4.46, yFloor);

  // =========================================================================
  // 2. CONTINUOUS SPINE & INTERIOR PARTITIONS + DOORS
  // =========================================================================
  // Continuous N-S Spine (`X = +0.164`): Rear M-Bed East Wall + Mid Dress East Wall + Balcony East Wall
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: 0.164,
      cz: 0.0075,
      length: 8.915,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [
        { offset: -3.7075, width: 0.86, bottom: yFloor, top: yFloor + 2.22 }, // Rear Dress Door (Z=-3.70)
        { offset: -0.3575, width: 0.96, bottom: yFloor, top: yFloor + 2.28 }, // Rear M-Bed Lobby Door (Z=-0.35)
        { offset: 1.0925, width: 0.86, bottom: yFloor, top: yFloor + 2.22 }, // Front Mid Dress Door (Z=+1.10)
        { offset: 3.4425, width: 1.02, bottom: yFloor, top: yFloor + 2.3 } // Balcony Door (Z=+3.45)
      ]
    },
    mats.warmWall,
    registry
  );
  createDoor(
    root,
    { x: 0.164, yBottom: yFloor, z: -3.7, width: 0.86, height: 2.22, axis: 'z', hingeDir: 1, swingDir: 1, label: 'Rear Dress Door' },
    mats,
    registry
  );
  createDoor(
    root,
    { x: 0.164, yBottom: yFloor, z: -0.35, width: 0.96, height: 2.28, axis: 'z', hingeDir: 1, swingDir: -1, label: 'Master Suite Rear Door' },
    mats,
    registry
  );
  createDoor(
    root,
    { x: 0.164, yBottom: yFloor, z: 1.1, width: 0.86, height: 2.22, axis: 'z', hingeDir: 1, swingDir: -1, label: 'Front Dress Door' },
    mats,
    registry
  );
  createDoor(
    root,
    {
      x: 0.164,
      yBottom: yFloor,
      z: 3.45,
      width: 1.02,
      height: 2.3,
      axis: 'z',
      hingeDir: 1,
      swingDir: -1,
      mat: mats.matteBlack,
      frameMat: mats.matteBlack,
      handleMat: mats.brushedGold,
      label: 'Balcony Access Door'
    },
    mats,
    registry
  );

  // Rear M-Bed South Wall (`Z = +0.453`, X: -3.93..+0.11) & Mid Toilet/Dress South Wall (`Z = +2.544`, X: -3.93..+0.11)
  addBox(root, 4.04, yCeil - yFloor, 0.11, -1.91, (yFloor + yCeil) / 2, 0.453, mats.warmWall, { collider: registry });
  addBox(root, 4.04, yCeil - yFloor, 0.11, -1.91, (yFloor + yCeil) / 2, 2.544, mats.warmWall, { collider: registry });

  // Rear Dress / Toilet South Wall (`Z = -2.366`, X: +0.22..+3.90)
  addBox(root, 3.68, yCeil - yFloor, 0.11, 2.06, (yFloor + yCeil) / 2, -2.366, mats.warmWall, { collider: registry });

  // Front M-Bed North Partition (`Z = +0.019`, X: +0.22..+3.90) with West-end doorway (`X = +0.74`)!
  buildWallWithOpenings(
    root,
    {
      axis: 'x',
      cx: 2.06,
      cz: 0.019,
      length: 3.68,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [{ offset: -1.32, width: 1.0, bottom: yFloor, top: yFloor + 2.28 }]
    },
    mats.warmWall,
    registry
  );
  createDoor(
    root,
    { x: 0.74, yBottom: yFloor, z: 0.019, width: 1.0, height: 2.28, axis: 'x', hingeDir: 1, swingDir: 1, label: 'Master Suite Front Door' },
    mats,
    registry
  );

  // =========================================================================
  // 3. REAR-LEFT M-BED ROOM 13'-3" x 15'-3" (X: -3.93..+0.11, Z: -4.25..+0.40)
  // =========================================================================
  buildCeilingProfileDesign(root, 'doubleArcWood', -1.91, yCeil, -1.92, 3.6, 4.1, mats, registry);
  // Espresso Walnut & Backlit Marble Crescent Feature Wall centered at `X = -2.30`
  buildEspressoMarbleHeadboard(root, -2.3, yFloor, 0.34, Math.PI, mats, registry);
  buildBed(root, -2.3, yFloor, -0.96, Math.PI, mats, registry, {
    width: 1.68,
    duvetMat: mats.creamFabric,
    accentMat: mats.espressoWood,
    frameMat: mats.espressoWood,
    headboardMat: mats.creamFabric,
    standMat: [mats.espressoWood, mats.creamFabric],
    standTopMat: mats.whiteMarble,
    underlit: true,
    headboardWall: false
  });
  addRoundedBox(root, 1.7, 0.025, 0.62, -2.3, yFloor + 0.598, -1.62, mats.knitThrow, { radius: 0.012, castShadow: false });
  buildBedroomBench(root, registry, -2.3, yFloor, -2.28, Math.PI, mats, 1.15);
  // Oval Mirror Vanity Nook placed cleanly North of West Window (`X = -3.65, Z = -3.45`, facing East)
  buildVanityNookWithOvalMirror(root, registry, -3.65, yFloor, -3.45, Math.PI / 2, mats);
  buildCeramicVase(root, 'tower', -1.04, yFloor + 0.5, -0.35, mats, { scale: 0.82 });
  buildSplitAC(root, -2.3, yFloor + 2.75, 0.16, Math.PI, mats);
  buildPlant(root, -0.4, yFloor, -4.02, mats, 0.85, mats.ceramicBlack, 'fiddle');

  // Rear Walk-In DRESS (6'0"x6'0") + Flush Diamond Ceiling Light Profile & Glass Wardrobe
  buildCeilingProfileDesign(root, 'oliveArcWood', 1.12, yCeil, -3.33, 1.3, 1.3, mats);
  buildGlassWardrobe(root, registry, 1.28, yFloor, -3.92, 0, 1.0, 2.62, mats);
  buildWallSconce(root, 1.12, yFloor, -2.44, Math.PI, mats, 'diamondHalo', 1.85);
  buildFramedArt(root, 1.12, yFloor + 1.52, -2.44, Math.PI, 0.44, 0.56, mats.abstractArtWarm[2], mats, { includeLight: false });
  buildPlant(root, 0.46, yFloor, -3.92, mats, 0.48, mats.warmRattan, 'fiddle');
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: 1.9,
      cz: -3.31,
      length: 1.88,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [{ offset: 0.41, width: 0.8, bottom: yFloor, top: yFloor + 2.35 }]
    },
    mats.warmWall,
    registry
  );
  buildLuxuryBathroom(
    root,
    { minX: 1.9, maxX: 3.9, minZ: -4.25, maxZ: -2.37, yBottom: yFloor, yTop: yCeil, doorSide: 'west', doorZ: -2.9 },
    mats,
    registry,
    {
      addDoor: true,
      mirrorX: true,
      compactShower: true,
      vanityShiftX: 0.32,
      toiletShiftX: -0.26,
      doorLabel: 'Rear Ensuite Toilet Door',
      northWindow: { x: 3.0, width: 0.85, bottom: 5.3, top: 6.05 }
    }
  );

  // =========================================================================
  // 4. FRONT-RIGHT M-BED ROOM 12'-6" x 13'-9" (X: +0.22..+3.90, Z: +0.07..+4.26)
  // =========================================================================
  buildCeilingProfileDesign(root, 'linearTrackTray', 2.06, yCeil, 2.17, 3.3, 3.8, mats, registry);
  // Cool Icy Cloud-Blue Floating Minimalist LED Feature Wall
  buildIceBlueFeatureWall(root, 3.89, yFloor, 2.0, -Math.PI / 2, mats);
  buildBed(root, 2.56, yFloor, 2.15, -Math.PI / 2, mats, registry, {
    width: 1.8,
    duvetMat: mats.porcelainWhite,
    accentMat: mats.skyBlueAccent,
    frameMat: mats.iceBlueFabric,
    headboardMat: mats.iceBlueFabric,
    standMat: mats.skyBlueAccent,
    standTopMat: mats.porcelainWhite,
    underlit: true,
    headboardWall: false
  });
  addRoundedBox(root, 0.62, 0.025, 1.84, 1.9, yFloor + 0.598, 2.15, mats.iceBlueFabric, { radius: 0.012, castShadow: false });
  buildDualPendantLight(root, 3.42, yCeil - 0.15, 0.9, 0, mats, 1.51);
  // SE corner round tufted ice-blue pouf
  const pouf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.4, 24), mats.iceBlueFabric);
  pouf.position.set(3.5, yFloor + 0.2, 3.82);
  pouf.castShadow = true;
  root.add(pouf);
  buildFloorLamp(root, 3.6, yFloor, 0.42, mats, -0.8);
  buildSplitAC(root, 2.6, yFloor + 2.75, 0.16, 0, mats);

  // Front Walk-In DRESS (6'0"x6'6") + Flush Diamond Ceiling Light Profile & Glass Wardrobe
  buildCeilingProfileDesign(root, 'oliveArcWood', -0.78, yCeil, 1.5, 1.3, 1.3, mats);
  buildGlassWardrobe(root, registry, -1.0, yFloor, 0.84, 0, 1.0, 2.62, mats);
  buildWallSconce(root, -0.78, yFloor, 2.47, Math.PI, mats, 'ovalFrame', 1.85);
  buildFramedArt(root, -0.78, yFloor + 1.52, 2.47, Math.PI, 0.44, 0.56, mats.abstractArtWarm[5], mats, { includeLight: false });
  buildPlant(root, -0.28, yFloor, 0.86, mats, 0.48, mats.warmRattan, 'snake');
  buildWallWithOpenings(
    root,
    {
      axis: 'z',
      cx: -1.58,
      cz: 1.5,
      length: 1.98,
      yBottom: yFloor,
      yTop: yCeil,
      thickness: 0.11,
      openings: [{ offset: 0.52, width: 0.8, bottom: yFloor, top: yFloor + 2.35 }]
    },
    mats.warmWall,
    registry
  );
  buildLuxuryBathroom(
    root,
    { minX: -3.93, maxX: -1.58, minZ: 0.51, maxZ: 2.49, yBottom: yFloor, yTop: yCeil, doorSide: 'east', doorZ: 2.02 },
    mats,
    registry,
    {
      addDoor: true,
      mirrorX: false,
      compactShower: true,
      vanityShiftX: -0.28,
      toiletShiftX: 0.42,
      doorLabel: 'Front Ensuite Toilet Door'
    }
  );

  // =========================================================================
  // 5. FRONT-LEFT 6'-0" WIDE BALCONY (X: -3.215..+0.11, Z: +2.60..+4.22)
  // =========================================================================
  addRoundedBox(root, 2.1, 0.02, 1.2, -1.98, yFloor + 0.01, 3.22, mats.rugBeige, { radius: 0.01, castShadow: false });
  buildBalconyLoungeChair(root, registry, -2.58, yFloor, 3.16, Math.PI / 2, mats);
  buildBalconyLoungeChair(root, registry, -1.38, yFloor, 3.16, -Math.PI / 2, mats);
  const bTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.04, 18), mats.walnut);
  bTbl.position.set(-1.98, yFloor + 0.4, 3.16);
  root.add(bTbl);
  const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.36, 12), mats.matteBlack);
  bLeg.position.set(-1.98, yFloor + 0.2, 3.16);
  root.add(bLeg);
  buildCeramicVase(root, 'loop', -1.98, yFloor + 0.42, 3.16, mats, { scale: 0.72, foliage: 'leafy' });
  buildWallSconce(root, -1.6, yFloor, 2.61, 0, mats, 'roundHalo', 1.85);
  buildPlant(root, -0.5, yFloor, 2.86, mats, 0.7, mats.warmGreigeStone, 'rubber');

  // Upper Lobby Halo Ring Chandelier + DoubleTube Sconce + Gallery Print + Stairs
  buildChandelier(root, 0.72, yCeil, -1.2, mats, 'ring');
  buildWallSconce(root, 0.23, yFloor, -1.82, Math.PI / 2, mats, 'cubeUpDown', 1.85);
  buildFramedArt(root, 0.22, yFloor + 1.7, -1.24, Math.PI / 2, 0.44, 0.58, mats.artBotanical[0], mats);
  buildFirstToTerraceStairs(root, mats, registry);

  buildBaseboards(
    root,
    [
      [-3.91, -4.22, -3.91, 0.38],
      [3.88, 0.1, 3.88, 4.22]
    ],
    yFloor,
    mats
  );
  buildWallSwitches(
    root,
    [
      [0.24, -0.95, Math.PI / 2],
      [1.38, 0.08, 0],
      [0.24, 2.8, Math.PI / 2]
    ],
    yFloor,
    mats
  );

  return root;
}
