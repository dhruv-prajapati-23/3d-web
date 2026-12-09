import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createMaterials } from './textures/proceduralTextures.js';
import { WorldRegistry } from './world/collisionSystem.js';
import { buildExterior } from './world/exterior.js';
import { buildFloor1 } from './world/floor1.js';
import { buildFloor2 } from './world/floor2.js';
import { FirstPersonController } from './player/firstPersonController.js';
import { setupHUD } from './ui/hud.js';
import { createCinematicTour } from './cinematic/cinematicTour.js';

function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(140, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x274472) },
      midColor: { value: new THREE.Color(0xd58a62) },
      bottomColor: { value: new THREE.Color(0xf8ca93) },
      sunDir: { value: new THREE.Vector3(-0.5, 0.32, 0.8).normalize() },
      sunColor: { value: new THREE.Color(0xffe1ad) },
      sunIntensity: { value: 1.0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float sunIntensity;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.22, h));
        col = mix(col, topColor, smoothstep(0.18, 0.72, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunColor * (pow(sunAmt, 14.0) * 0.35 + pow(sunAmt, 280.0) * 1.1) * sunIntensity;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/** Pure outdoor sky + dark earth bounce (ZERO floating fake rectangle billboards!). */
function createOutdoorEnvScene() {
  const envScene = new THREE.Scene();
  const dome = createSkyDome();
  envScene.add(dome);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshBasicMaterial({ color: 0x2f2a24 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2;
  envScene.add(ground);
  return { envScene, dome };
}

function init() {
  const canvas = document.getElementById('scene-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd8b498, 42, 145);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.04, 260);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const { envScene: outdoorEnvScene, dome: outdoorEnvDome } = createOutdoorEnvScene();

  const skyDome = createSkyDome();
  scene.add(skyDome);

  // Multisampled HDR RenderTarget so EffectComposer keeps full 4x hardware MSAA!
  const maxSamples = renderer.capabilities.maxSamples || 0;
  const msaaTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: Math.min(2, maxSamples)
  });

  const composer = new EffectComposer(renderer, msaaTarget);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.16,
    0.36,
    0.94
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xffe7c6, 0x4b3f34, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffcb8c, 2.85);
  sunLight.position.set(-20, 24, 28);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 78;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 20;
  sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.015;
  scene.add(sunLight);

  // Primary Interior Living Hall Crystal Chandelier Key Shadow Light
  const interiorKeyLight = new THREE.PointLight(0xffd6a0, 3.6, 18, 1.5);
  interiorKeyLight.position.set(2.02, 2.88, 1.55);
  interiorKeyLight.castShadow = true;
  interiorKeyLight.shadow.mapSize.set(1024, 1024);
  interiorKeyLight.shadow.bias = -0.0007;
  scene.add(interiorKeyLight);

  // Physically motivated ALT-01 architectural room & wall-sconce fixture anchors!
  const fixtureAnchors = [
    { pos: new THREE.Vector3(2.02, 2.85, 1.35), base: 3.4, dist: 7.5 }, // GF Drg. Room crystal chandelier
    { pos: new THREE.Vector3(3.55, 2.95, 1.45), base: 1.4, dist: 4.5 }, // GF Drg. Room TV wall wash cove
    { pos: new THREE.Vector3(3.45, 1.9, 3.2), base: 1.4, dist: 4.8 }, // GF Drg. Room floor lamp
    { pos: new THREE.Vector3(0.55, 2.25, 1.58), base: 1.45, dist: 4.4 }, // GF Drg. Room sofa gallery sconce
    { pos: new THREE.Vector3(-1.0, 2.72, -0.34), base: 2.5, dist: 5.5 }, // GF Dining Linear Chandelier
    { pos: new THREE.Vector3(-1.88, 2.95, 1.12), base: 2.7, dist: 6.0 }, // GF Kitchen Ceiling Fan LED
    { pos: new THREE.Vector3(-1.49, 2.85, -2.72), base: 2.7, dist: 5.8 }, // GF Bed Room ceiling fan
    { pos: new THREE.Vector3(2.7, 2.9, -3.3), base: 2.6, dist: 4.8 }, // GF Toilet ceiling & mirror
    { pos: new THREE.Vector3(0.85, 2.35, -3.95), base: 1.9, dist: 5.0 }, // GF Rear lobby ringLine sconce
    { pos: new THREE.Vector3(-1.55, 2.95, 3.16), base: 2.2, dist: 5.0 }, // GF 4'3" Otta ceiling light
    { pos: new THREE.Vector3(-2.26, 2.05, 5.55), base: 1.8, dist: 5.5 }, // Main Gate Pier Sconces
    { pos: new THREE.Vector3(-1.91, 6.1, -1.92), base: 3.1, dist: 7.0 }, // 1F Rear M-Bed fan & LED profiles
    { pos: new THREE.Vector3(-1.91, 5.2, 0.1), base: 2.1, dist: 5.8 }, // 1F Rear M-Bed backlit headboard sconces
    { pos: new THREE.Vector3(1.12, 6.25, -3.33), base: 2.1, dist: 4.5 }, // 1F Rear Dress diamond ceiling LED
    { pos: new THREE.Vector3(2.98, 6.1, -3.31), base: 2.6, dist: 4.8 }, // 1F Rear Toilet spa vanity & ceiling
    { pos: new THREE.Vector3(2.06, 6.1, 2.17), base: 3.1, dist: 7.0 }, // 1F Front M-Bed fan & pendants
    { pos: new THREE.Vector3(-1.56, 6.25, 3.42), base: 2.0, dist: 5.0 }, // 1F Balcony soffit LED spots
    { pos: new THREE.Vector3(-0.78, 6.25, 1.5), base: 2.1, dist: 4.5 }, // 1F Front Dress diamond ceiling LED
    { pos: new THREE.Vector3(-2.83, 6.1, 1.5), base: 2.6, dist: 4.8 }, // 1F Front Toilet spa vanity & ceiling
    { pos: new THREE.Vector3(0.72, 6.02, -1.2), base: 2.2, dist: 5.2 }, // 1F Stairwell lobby ring chandelier
    { pos: new THREE.Vector3(2.18, 9.0, -1.18), base: 2.4, dist: 5.5 }, // Roof Terrace Mumty flush ceiling light
    { pos: new THREE.Vector3(2.2, 10.6, -1.2), base: 2.2, dist: 6.5 } // Roof Sky Deck stair/deck anchor
  ];

  const fixtureSlots = Array.from({ length: 12 }, () => {
    const pl = new THREE.PointLight(0xffd49a, 0, 7.5, 1.85);
    scene.add(pl);
    return pl;
  });
  const rankedFixtures = fixtureAnchors.map((f) => ({ f, d2: 0 }));
  const lastFixtureRankPosition = new THREE.Vector3(Infinity, Infinity, Infinity);
  let lastFixtureRankScale = NaN;

  const mats = createMaterials();
  const registry = new WorldRegistry();

  const WORLD_SCALE = 1.35;
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  buildExterior(worldGroup, mats, registry);
  buildFloor1(worldGroup, mats, registry);
  buildFloor2(worldGroup, mats, registry);
  worldGroup.scale.setScalar(WORLD_SCALE);
  registry.applyWorldScale(WORLD_SCALE);

  interiorKeyLight.position.multiplyScalar(WORLD_SCALE);
  interiorKeyLight.distance *= WORLD_SCALE;
  for (const f of fixtureAnchors) {
    f.pos.multiplyScalar(WORLD_SCALE);
    f.dist *= WORLD_SCALE;
  }

  // Gather Reflectors so static Cubemap probes temporarily hide mirrors (no recursive warnings)
  const mirrors = [];
  scene.traverse((obj) => {
    if (obj.type === 'Reflector') mirrors.push(obj);
  });

  // Real CubeCamera reflection probes (eliminates fake softboxes / unknown reflections!)
  const interiorCubeRT = new THREE.WebGLCubeRenderTarget(128, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter
  });
  const interiorCubeCam = new THREE.CubeCamera(0.25, 60, interiorCubeRT);

  const garageCubeRT = new THREE.WebGLCubeRenderTarget(128, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter
  });
  const garageCubeCam = new THREE.CubeCamera(0.25, 35, garageCubeRT);

  let currentInteriorRT = null;
  let currentGarageRT = null;
  let currentOutdoorRT = null;
  let lightScale = 1.0;
  let cinematicRenderActive = false;
  let currentLightingMode = 'golden';
  let cinematicMoodTransition = null;

  function assignFixtureSlots(refPos, modeMult) {
    if (lastFixtureRankPosition.distanceToSquared(refPos) > 0.16 || lastFixtureRankScale !== modeMult) {
      for (const item of rankedFixtures) {
        const dy = Math.abs(item.f.pos.y - refPos.y);
        const floorBias = dy < 3.2 ? 0 : 120;
        item.d2 = item.f.pos.distanceToSquared(refPos) + floorBias;
      }
      rankedFixtures.sort((a, b) => a.d2 - b.d2);
      lastFixtureRankPosition.copy(refPos);
      lastFixtureRankScale = modeMult;
    }

    for (let i = 0; i < fixtureSlots.length; i++) {
      const slot = fixtureSlots[i];
      const { f, d2 } = rankedFixtures[i];
      const dist = Math.sqrt(d2);
      const fade = THREE.MathUtils.clamp(1 - Math.max(0, dist - 10) / 5.5, 0.15, 1.0);
      slot.position.copy(f.pos);
      slot.distance = f.dist;
      slot.intensity = f.base * modeMult * fade;
    }
  }

  function rebakeReflectionProbes() {
    if (currentOutdoorRT) currentOutdoorRT.dispose();
    if (currentInteriorRT) currentInteriorRT.dispose();
    if (currentGarageRT) currentGarageRT.dispose();

    // 1. Pure Outdoor Sky Probe (road, exterior stone/charcoal facades, exterior glass)
    const ou = outdoorEnvDome.material.uniforms;
    const su = skyDome.material.uniforms;
    ou.topColor.value.copy(su.topColor.value);
    ou.midColor.value.copy(su.midColor.value);
    ou.bottomColor.value.copy(su.bottomColor.value);
    ou.sunDir.value.copy(su.sunDir.value);
    ou.sunColor.value.copy(su.sunColor.value);
    ou.sunIntensity.value = su.sunIntensity.value;
    currentOutdoorRT = pmrem.fromScene(outdoorEnvScene, 0.04);

    for (const m of [mats.road, mats.paver, mats.stoneCladding, mats.charcoalCladding, mats.glass, mats.carDark]) {
      m.envMap = currentOutdoorRT.texture;
      m.needsUpdate = true;
    }

    mirrors.forEach((m) => (m.visible = false));

    // 2. Interior Architectural Probe (Drg. Room, Kitchen & Lobby chandeliers/sconces)
    assignFixtureSlots(new THREE.Vector3(1.5, 1.8, 0.8), lightScale);
    interiorCubeCam.position.set(1.5, 1.8, 0.8);
    interiorCubeCam.update(renderer, scene);
    currentInteriorRT = pmrem.fromCubemap(interiorCubeRT.texture);
    scene.environment = currentInteriorRT.texture;

    mirrors.forEach((m) => (m.visible = true));
  }

  function setLightingMode(mode, { rebake = !cinematicRenderActive } = {}) {
    currentLightingMode = mode;
    const u = skyDome.material.uniforms;
    if (mode === 'golden') {
      u.topColor.value.setHex(0x274472);
      u.midColor.value.setHex(0xd58a62);
      u.bottomColor.value.setHex(0xf8ca93);
      u.sunDir.value.set(-20, 14, 28).normalize();
      u.sunIntensity.value = 1.0;
      scene.fog.color.setHex(0xd8b498);
      scene.fog.near = 42;
      scene.fog.far = 145;
      sunLight.color.setHex(0xffcb8c);
      sunLight.intensity = 2.85;
      sunLight.position.set(-20, 24, 28);
      hemiLight.color.setHex(0xffe7c6);
      hemiLight.groundColor.setHex(0x4b3f34);
      hemiLight.intensity = 0.86;
      scene.environmentIntensity = 0.78;
      mats.warmLed.emissiveIntensity = 2.6;
      mats.warmBulb.emissiveIntensity = 3.2;
      bloomPass.strength = 0.16;
      interiorKeyLight.intensity = 3.8;
      lightScale = 1.04;
    } else if (mode === 'day') {
      u.topColor.value.setHex(0x2e75d6);
      u.midColor.value.setHex(0x7cc2f7);
      u.bottomColor.value.setHex(0xdcf0ff);
      u.sunDir.value.set(14, 34, 22).normalize();
      u.sunIntensity.value = 0.85;
      scene.fog.color.setHex(0xcde5fa);
      scene.fog.near = 48;
      scene.fog.far = 160;
      sunLight.color.setHex(0xfff7ec);
      sunLight.intensity = 3.4;
      sunLight.position.set(14, 34, 22);
      hemiLight.color.setHex(0xdff0ff);
      hemiLight.groundColor.setHex(0x7a7062);
      hemiLight.intensity = 1.06;
      scene.environmentIntensity = 0.9;
      mats.warmLed.emissiveIntensity = 1.5;
      mats.warmBulb.emissiveIntensity = 1.7;
      bloomPass.strength = 0.11;
      interiorKeyLight.intensity = 2.3;
      lightScale = 0.72;
    } else {
      u.topColor.value.setHex(0x040712);
      u.midColor.value.setHex(0x0d172e);
      u.bottomColor.value.setHex(0x1b2540);
      u.sunIntensity.value = 0.12;
      scene.fog.color.setHex(0x0d1322);
      scene.fog.near = 34;
      scene.fog.far = 130;
      sunLight.color.setHex(0x7aa4ff);
      sunLight.intensity = 0.45;
      sunLight.position.set(16, 26, 20);
      hemiLight.color.setHex(0x2b3c66);
      hemiLight.groundColor.setHex(0x1b191d);
      hemiLight.intensity = 0.36;
      scene.environmentIntensity = 0.44;
      mats.warmLed.emissiveIntensity = 3.3;
      mats.warmBulb.emissiveIntensity = 3.7;
      bloomPass.strength = 0.28;
      interiorKeyLight.intensity = 4.2;
      lightScale = 1.42;
    }
    // Reflection probes render six additional scene views. Keep the current
    // baked environment during the tour so mood changes do not stall capture.
    if (rebake && !cinematicRenderActive) rebakeReflectionProbes();
  }

  function captureCinematicLighting() {
    const u = skyDome.material.uniforms;
    return {
      skyTop: u.topColor.value.clone(),
      skyMid: u.midColor.value.clone(),
      skyBottom: u.bottomColor.value.clone(),
      sunDirection: u.sunDir.value.clone(),
      skySunIntensity: u.sunIntensity.value,
      fogColor: scene.fog.color.clone(),
      fogNear: scene.fog.near,
      fogFar: scene.fog.far,
      sunColor: sunLight.color.clone(),
      sunIntensity: sunLight.intensity,
      sunPosition: sunLight.position.clone(),
      hemiColor: hemiLight.color.clone(),
      hemiGroundColor: hemiLight.groundColor.clone(),
      hemiIntensity: hemiLight.intensity,
      environmentIntensity: scene.environmentIntensity,
      warmLedIntensity: mats.warmLed.emissiveIntensity,
      warmBulbIntensity: mats.warmBulb.emissiveIntensity,
      bloomStrength: bloomPass.strength,
      interiorKeyIntensity: interiorKeyLight.intensity,
      lightScale
    };
  }

  function applyCinematicLighting(from, to, amount) {
    const mix = (a, b) => THREE.MathUtils.lerp(a, b, amount);
    const u = skyDome.material.uniforms;
    u.topColor.value.copy(from.skyTop).lerp(to.skyTop, amount);
    u.midColor.value.copy(from.skyMid).lerp(to.skyMid, amount);
    u.bottomColor.value.copy(from.skyBottom).lerp(to.skyBottom, amount);
    u.sunDir.value.copy(from.sunDirection).lerp(to.sunDirection, amount).normalize();
    u.sunIntensity.value = mix(from.skySunIntensity, to.skySunIntensity);
    scene.fog.color.copy(from.fogColor).lerp(to.fogColor, amount);
    scene.fog.near = mix(from.fogNear, to.fogNear);
    scene.fog.far = mix(from.fogFar, to.fogFar);
    sunLight.color.copy(from.sunColor).lerp(to.sunColor, amount);
    sunLight.intensity = mix(from.sunIntensity, to.sunIntensity);
    sunLight.position.copy(from.sunPosition).lerp(to.sunPosition, amount);
    hemiLight.color.copy(from.hemiColor).lerp(to.hemiColor, amount);
    hemiLight.groundColor.copy(from.hemiGroundColor).lerp(to.hemiGroundColor, amount);
    hemiLight.intensity = mix(from.hemiIntensity, to.hemiIntensity);
    scene.environmentIntensity = mix(from.environmentIntensity, to.environmentIntensity);
    mats.warmLed.emissiveIntensity = mix(from.warmLedIntensity, to.warmLedIntensity);
    mats.warmBulb.emissiveIntensity = mix(from.warmBulbIntensity, to.warmBulbIntensity);
    bloomPass.strength = mix(from.bloomStrength, to.bloomStrength);
    interiorKeyLight.intensity = mix(from.interiorKeyIntensity, to.interiorKeyIntensity);
    lightScale = mix(from.lightScale, to.lightScale);
  }

  function setCinematicMood(mode, duration = 1.5) {
    const previousMode = currentLightingMode;
    const from = captureCinematicLighting();
    setLightingMode(mode, { rebake: false });
    const to = captureCinematicLighting();
    if (duration <= 0) {
      cinematicMoodTransition = null;
      return previousMode;
    }
    applyCinematicLighting(from, from, 1);
    cinematicMoodTransition = { from, to, duration, elapsed: 0 };
    return previousMode;
  }

  function updateCinematicMood(dt) {
    if (!cinematicMoodTransition) return;
    const transition = cinematicMoodTransition;
    transition.elapsed += dt;
    const t = THREE.MathUtils.clamp(transition.elapsed / transition.duration, 0, 1);
    const eased = t * t * (3 - 2 * t);
    applyCinematicLighting(transition.from, transition.to, eased);
    if (t >= 1) cinematicMoodTransition = null;
  }

  setLightingMode('golden');

  let hudControls = null;
  let cinematicQualityState = null;
  function setRenderQuality(enabled) {
    cinematicRenderActive = enabled;
    if (enabled && !cinematicQualityState) {
      cinematicQualityState = {
        pixelRatio: Math.min(window.devicePixelRatio, 1.5),
        width: window.innerWidth,
        height: window.innerHeight,
        aspect: camera.aspect,
        shadowsEnabled: renderer.shadowMap.enabled,
        bloomEnabled: bloomPass.enabled,
        canvasWidth: canvas.style.width,
        canvasHeight: canvas.style.height,
        fixtureVisibility: fixtureSlots.map((slot) => slot.visible)
      };
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      bloomPass.enabled = false;
      renderer.setSize(800, 450, false);
      canvas.style.width = '100vw';
      canvas.style.height = '100vh';
      composer.setPixelRatio(1);
      composer.setSize(800, 450);
      bloomPass.setSize(800, 450);
      fixtureSlots.forEach((slot, index) => { slot.visible = index < 4; });
      camera.aspect = 16 / 9;
      camera.updateProjectionMatrix();
      return;
    }
    if (!enabled && cinematicQualityState) {
      renderer.setPixelRatio(cinematicQualityState.pixelRatio);
      renderer.shadowMap.enabled = cinematicQualityState.shadowsEnabled;
      bloomPass.enabled = cinematicQualityState.bloomEnabled;
      canvas.style.width = cinematicQualityState.canvasWidth;
      canvas.style.height = cinematicQualityState.canvasHeight;
      fixtureSlots.forEach((slot, index) => { slot.visible = cinematicQualityState.fixtureVisibility[index]; });
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setPixelRatio(cinematicQualityState.pixelRatio);
      composer.setSize(window.innerWidth, window.innerHeight);
      bloomPass.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      cinematicQualityState = null;
      rebakeReflectionProbes();
    }
  }

  const controller = new FirstPersonController(camera, canvas, registry, (hint) => {
    if (hudControls) hudControls.setInteractHint(hint);
  });
  let cinematicTour = null;
  hudControls = setupHUD(
    controller,
    setLightingMode,
    () => cinematicTour?.start(),
    () => cinematicTour?.cancel()
  );
  cinematicTour = createCinematicTour({
    canvas,
    renderer,
    composer,
    camera,
    bloomPass,
    controller,
    setLightingMode,
    setRenderQuality,
    onStatus: (message, progress) => hudControls.setCinematicStatus(message, progress)
  });

  let cinematicShowcase = null;
  if (import.meta.env.DEV) {
    import('./cinematic/cinematicShowcase.js').then(({ createCinematicShowcase }) => {
      cinematicShowcase = createCinematicShowcase({ canvas, renderer, composer, bloomPass, camera, controller, setLightingMode: setCinematicMood });
      window.addEventListener('keydown', (event) => {
        if (event.shiftKey && event.code === 'KeyR' && !event.repeat) {
          event.preventDefault();
          void cinematicShowcase.start();
        }
      });
    });
  }

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (cinematicQualityState || controller.cinematicOverride) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(w, h);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const elapsed = clock.elapsedTime;

    controller.update(dt);
    for (const d of registry.doors) d.update(dt);
    if (!controller.cinematicOverride) {
      for (const fn of registry.animatedItems) fn(elapsed, dt);
    }
    cinematicTour.update(dt);
    cinematicShowcase?.update(dt);
    updateCinematicMood(dt);

    assignFixtureSlots(camera.position, lightScale);

    if (controller.cinematicOverride) renderer.render(scene, camera);
    else {
      hudControls.updateHUD();
      composer.render();
    }
    cinematicTour.captureFrame();
  }

  animate();
}

init();
