import * as THREE from 'three';
import { getRoomLabel } from '../world/collisionSystem.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 60;
const VIDEO_BITRATE = 28_000_000;
const WALK_SPEED = 0.95;
const DWELL_SECONDS = 6.5;
const MOOD_FADE_SECONDS = 1.8;

// Unscaled house coordinates. Each stop holds for 6.5 seconds with a small,
 // smooth look sweep. Travel follows the doorway and stair waypoints below.
const SHOWCASE_STOPS = [
  {
    id: 'exterior', label: 'Exterior approach', expected: 'Front Elevation',
    position: [-0.4, 0, 9.8], lookAt: [0, 1.5, 4.6], mood: 'golden',
    routeIn: []
  },
  {
    id: 'entry', label: 'Main entrance', expected: 'Front Entrance Verandah',
    position: [-1.6, 0.3, 3.16], lookAt: [-0.1, 1.55, 3.0], mood: 'day',
    routeIn: [[-1.29, 0, 6.0], [-1.29, 0, 5.2]]
  },
  {
    id: 'hall', label: 'Hall and living room', expected: 'Drawing Room',
    position: [1.75, 0.3, 3.05], lookAt: [2.65, 1.7, 1.55], mood: 'golden',
    routeIn: [[0.45, 0.3, 3.05]]
  },
  {
    id: 'kitchen', label: 'Kitchen and dining', expected: 'Kitchen & Dining',
    position: [-0.65, 0.3, 0.9], lookAt: [-1.8, 1.45, 1.4], mood: 'day',
    routeIn: [[0.45, 0.3, 1.0], [0.45, 0.3, 0.5], [-0.05, 0.3, 0.5]]
  },
  {
    id: 'ground-bedroom', label: 'Ground floor bedroom', expected: 'Ground Bedroom',
    position: [-0.4, 0.3, -2.05], lookAt: [-1.55, 1.45, -3.05], mood: 'night',
    routeIn: [[0.45, 0.3, 0.2], [0.45, 0.3, -1.7], [-0.4, 0.3, -1.7]]
  },
  {
    id: 'ground-bathroom', label: 'Ground floor bathroom', expected: 'Spa Bathroom',
    position: [2.02, 0.3, -3.15], lookAt: [2.95, 1.45, -3.45], mood: 'golden',
    routeIn: [[-0.4, 0.3, -1.7], [0.45, 0.3, -1.7], [0.75, 0.3, -2.35], [1.16, 0.3, -3.15]]
  },
  {
    id: 'ground-stair', label: 'Ground floor staircase', expected: 'U-Turn Stairwell',
    position: [3.1, 1.925, -1.8], lookAt: [2.35, 2.85, -1.8], mood: 'day',
    routeIn: [[1.25, 0.3, -3.15], [1.25, 0.3, -1.8], [2.1, 1.05, -1.8]]
  },
  {
    id: 'first-floor-landing', label: 'First floor landing', expected: 'Stair Lobby',
    position: [0.75, 3.55, -1.2], lookAt: [0.15, 4.85, -0.45], mood: 'golden',
    routeIn: [[3.5, 1.925, -1.3], [2.4, 2.55, -0.8], [1.25, 3.55, -0.8]]
  },
  {
    id: 'rear-bedroom', label: 'Second floor bedroom one', expected: 'Rear Master Bedroom',
    position: [-1.8, 3.55, -2.85], lookAt: [-3.05, 4.95, -2.6], mood: 'day',
    routeIn: [[0.75, 3.55, -0.5], [0.164, 3.55, -0.35], [-0.1, 3.55, -0.35]]
  },
  {
    id: 'rear-bathroom', label: 'Bedroom one bathroom', expected: 'Rear Attached Bathroom',
    position: [2.8, 3.55, -3.15], lookAt: [3.35, 4.8, -3.55], mood: 'night',
    routeIn: [[-0.1, 3.55, -0.35], [0.75, 3.55, -0.35], [0.75, 3.55, -2.9], [1.9, 3.55, -2.9]]
  },
  {
    id: 'balcony', label: 'Front balcony', expected: 'Front Lounge Balcony',
    position: [-1.95, 3.55, 3.85], lookAt: [-0.1, 4.85, 5.1], mood: 'golden',
    routeIn: [[0.75, 3.55, -2.9], [0.75, 3.55, -1.2], [0.75, 3.55, 0.5], [0.75, 3.55, 2.0], [0.164, 3.55, 3.45], [-0.1, 3.55, 3.45]]
  },
  {
    id: 'front-bedroom', label: 'Second floor bedroom two', expected: 'Front Master Bedroom',
    position: [2.06, 3.55, 2.17], lookAt: [3.45, 4.9, 2.0], mood: 'day',
    routeIn: [[-0.1, 3.55, 3.45], [0.75, 3.55, 1.5], [0.74, 3.55, 0.019], [2.06, 3.55, 0.4]]
  },
  {
    id: 'front-bathroom', label: 'Bedroom two bathroom', expected: 'Front Attached Bathroom',
    position: [-2.75, 3.55, 1.5], lookAt: [-3.45, 4.8, 1.55], mood: 'night',
    routeIn: [[0.74, 3.55, 1.1], [-0.8, 3.55, 1.1], [-1.58, 3.55, 2.02]]
  },
  {
    id: 'terrace-stair', label: 'Staircase to the terrace', expected: 'Stairwell (UP / DN)',
    position: [3.1, 5.175, -1.8], lookAt: [2.25, 6.15, -1.8], mood: 'day',
    routeIn: [[-0.8, 3.55, 1.1], [0.75, 3.55, 1.1], [0.75, 3.55, -1.2], [1.25, 3.55, -1.8], [2.1, 4.3, -1.8]]
  },
  {
    id: 'roof-landing', label: 'Roof terrace landing', expected: 'Stairwell Mumty',
    position: [1.25, 6.8, -0.8], lookAt: [1.25, 8.0, 0.15], mood: 'golden',
    routeIn: [[3.5, 5.175, -1.3], [2.4, 5.85, -0.8]]
  },
  {
    id: 'terrace', label: 'Roof terrace and final overview', expected: 'Open Pergola Lounge',
    position: [-1.6, 6.8, -0.4], lookAt: [-0.3, 8.0, 2.2], mood: 'night',
    routeIn: [[-0.5, 6.8, -0.8]]
  }
];

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

function toWorldPoint(rawPoint, scale, eyeHeight = 0) {
  return new THREE.Vector3(
    rawPoint[0] * scale,
    rawPoint[1] * scale + eyeHeight,
    rawPoint[2] * scale
  );
}

function curveThrough(points) {
  return new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.35);
}

function preferredRecordingType() {
  const candidates = [
    { type: 'video/webm;codecs=vp9', extension: 'webm' },
    { type: 'video/mp4;codecs=avc1.64002A', extension: 'mp4' },
    { type: 'video/webm;codecs=vp8', extension: 'webm' },
    { type: 'video/webm', extension: 'webm' }
  ];
  return candidates.find(({ type }) => MediaRecorder.isTypeSupported(type));
}

export function createCinematicShowcase({ canvas, renderer, composer, bloomPass, camera, controller, setLightingMode }) {
  let active = false;
  let finishing = false;
  let elapsed = 0;
  let slowFrames = 0;
  let measuredFrames = 0;
  let lastFrameTime = 0;
  let recorder = null;
  let stream = null;
  let chunks = [];
  let stopResolve = null;
  let previousState = null;
  let previousMood = null;
  let previousDoorStates = [];
  let enteredFullscreen = false;
  let activeMood = '';
  let segmentIndex = 0;
  let segmentElapsed = 0;
  let segments = [];
  let totalDuration = 0;

  const scale = controller.registry.worldScale || 1;
  const up = new THREE.Vector3(0, 1, 0);

  function validateStops() {
    const issues = [];
    for (const stop of SHOWCASE_STOPS) {
      const [x, y, z] = stop.position;
      if (![x, y, z, ...stop.lookAt].every(Number.isFinite)) {
        issues.push(stop.label + ': camera coordinates are invalid');
        continue;
      }
      const actual = getRoomLabel(x * scale, y * scale, z * scale, scale);
      if (!actual.includes(stop.expected)) issues.push(stop.label + ': expected ' + stop.expected + '; route lands in ' + actual);
    }
    return issues;
  }

  function buildSegments() {
    const result = [];
    for (let index = 0; index < SHOWCASE_STOPS.length; index++) {
      const stop = SHOWCASE_STOPS[index];
      if (index > 0) {
        const previous = SHOWCASE_STOPS[index - 1];
        const rawPath = [previous.position, ...stop.routeIn, stop.position];
        const worldPath = rawPath.map((point) => toWorldPoint(point, scale, controller.eyeHeight));
        const positionCurve = curveThrough(worldPath);
        const lookPath = worldPath.map((point, pointIndex) => {
          if (pointIndex === 0) return toWorldPoint(previous.lookAt, scale);
          if (pointIndex === worldPath.length - 1) return toWorldPoint(stop.lookAt, scale);
          const next = worldPath[pointIndex + 1];
          const direction = next.clone().sub(point).normalize();
          return point.clone().addScaledVector(direction, 3.4).addScaledVector(up, 0.18);
        });
        const lookCurve = curveThrough(lookPath);
        const duration = Math.max(2.2, positionCurve.getLength() / (WALK_SPEED * scale));
        result.push({ type: 'travel', label: stop.label, duration, positionCurve, lookCurve });
      }
      result.push({
        type: 'visit',
        stop,
        duration: DWELL_SECONDS,
        position: toWorldPoint(stop.position, scale, controller.eyeHeight),
        lookAt: toWorldPoint(stop.lookAt, scale)
      });
    }
    return result;
  }

  function restore() {
    if (previousMood) setLightingMode?.(previousMood, 0);
    previousMood = null;
    for (const state of previousDoorStates) state.door.setOpen(state.isOpen);
    previousDoorStates = [];

    if (previousState) {
      controller.cinematicOverride = false;
      controller.footPos.copy(previousState.footPos);
      controller.yaw = previousState.yaw;
      controller.pitch = previousState.pitch;
      controller.syncCamera();

      renderer.setPixelRatio(previousState.pixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setPixelRatio(previousState.pixelRatio);
      composer.setSize(window.innerWidth, window.innerHeight);
      bloomPass.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      canvas.style.width = previousState.canvasWidth;
      canvas.style.height = previousState.canvasHeight;
      previousState = null;
    }

    canvas.classList.remove('cinematic-canvas');
    document.body.classList.remove('cinematic-showcase');
    if (enteredFullscreen && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    enteredFullscreen = false;
  }

  function download(blob, extension) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'villa-lumiere-cinematic-showcase.' + extension;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function finish(shouldSave, message = '') {
    if (finishing) return;
    finishing = true;
    active = false;

    if (recorder && recorder.state !== 'inactive') {
      await new Promise((resolve) => {
        stopResolve = resolve;
        recorder.stop();
      });
    }
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;

    const blob = shouldSave && chunks.length
      ? new Blob(chunks, { type: recorder?.mimeType || 'video/webm' })
      : null;
    const extension = recorder?.mimeType?.includes('mp4') ? 'mp4' : 'webm';
    chunks = [];
    recorder = null;
    restore();
    finishing = false;

    if (blob?.size) download(blob, extension);
    if (message) console.info('[Cinematic Showcase] ' + message);
    else if (blob?.size) {
      console.info('[Cinematic Showcase] Saved 1920x1080 at 60 fps; ' + Math.round(totalDuration) + ' second room-by-room tour.');
    }
  }

  async function start() {
    if (!import.meta.env.DEV || active || finishing || controller.cinematicOverride) return;
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      console.error('[Cinematic Showcase] This browser does not support canvas recording.');
      return;
    }
    const recordingType = preferredRecordingType();
    if (!recordingType) {
      console.error('[Cinematic Showcase] No VP9 or H.264 MediaRecorder encoder is available.');
      return;
    }

    const issues = validateStops();
    if (issues.length) {
      console.error('[Cinematic Showcase] Route validation failed; no video was recorded.', issues);
      return;
    }
    segments = buildSegments();
    totalDuration = segments.reduce((sum, segment) => sum + segment.duration, 0);

    try {
      previousMood = setLightingMode?.(SHOWCASE_STOPS[0].mood, 0) ?? null;
      activeMood = SHOWCASE_STOPS[0].mood;
      const fullscreenRequest = document.documentElement.requestFullscreen?.().catch(() => null);
      if (fullscreenRequest) {
        await fullscreenRequest;
        enteredFullscreen = document.fullscreenElement === document.documentElement;
      }

      previousState = {
        footPos: controller.footPos.clone(),
        yaw: controller.yaw,
        pitch: controller.pitch,
        pixelRatio: Math.min(window.devicePixelRatio, 1.5),
        canvasWidth: canvas.style.width,
        canvasHeight: canvas.style.height
      };
      previousDoorStates = controller.registry.doors.map((door) => ({ door, isOpen: door.isOpen }));
      for (const state of previousDoorStates) state.door.setOpen(true);

      if (document.pointerLockElement) document.exitPointerLock?.();
      document.body.classList.add('cinematic-showcase');
      canvas.classList.add('cinematic-canvas');
      canvas.style.width = '100vw';
      canvas.style.height = '100vh';
      renderer.setPixelRatio(1);
      renderer.setSize(WIDTH, HEIGHT, false);
      composer.setPixelRatio(1);
      composer.setSize(WIDTH, HEIGHT);
      bloomPass.setSize(WIDTH, HEIGHT);
      camera.aspect = WIDTH / HEIGHT;
      camera.updateProjectionMatrix();
      controller.cinematicOverride = true;
      camera.position.copy(toWorldPoint(SHOWCASE_STOPS[0].position, scale, controller.eyeHeight));
      camera.lookAt(toWorldPoint(SHOWCASE_STOPS[0].lookAt, scale));

      stream = canvas.captureStream(FPS);
      recorder = new MediaRecorder(stream, {
        mimeType: recordingType.type,
        videoBitsPerSecond: VIDEO_BITRATE
      });
      chunks = [];
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data?.size) chunks.push(event.data);
      });
      recorder.addEventListener('stop', () => stopResolve?.(), { once: true });
      recorder.start(1000);

      elapsed = 0;
      slowFrames = 0;
      measuredFrames = 0;
      segmentIndex = 0;
      segmentElapsed = 0;
      lastFrameTime = performance.now();
      active = true;
    } catch (error) {
      await finish(false, 'Could not start: ' + (error?.message || 'unknown recording error'));
    }
  }

  function update(dt) {
    if (!active) return;

    const now = performance.now();
    const frameMs = now - lastFrameTime;
    lastFrameTime = now;
    elapsed += dt;
    measuredFrames++;

    if (elapsed > 1 && frameMs > 1000 / 45) slowFrames++;
    if (elapsed > 3 && measuredFrames > 120 && slowFrames / (measuredFrames - 60) > 0.08) {
      void finish(false, 'Discarded because the render loop did not sustain a smooth 60 fps capture.');
      return;
    }
    if (frameMs > 180) {
      void finish(false, 'Discarded after a long frame pause.');
      return;
    }

    const segment = segments[segmentIndex];
    if (!segment) {
      void finish(true);
      return;
    }

    segmentElapsed += dt;
    const progress = Math.min(1, segmentElapsed / segment.duration);
    const eased = easeInOut(progress);

    if (segment.type === 'travel') {
      camera.position.copy(segment.positionCurve.getPointAt(eased));
      camera.lookAt(segment.lookCurve.getPointAt(eased));
    } else {
      if (segment.stop.mood !== activeMood) {
        activeMood = segment.stop.mood;
        setLightingMode?.(activeMood, MOOD_FADE_SECONDS);
      }
      camera.position.copy(segment.position);
      const pan = Math.sin(progress * Math.PI * 2) * 0.12;
      const direction = segment.lookAt.clone().sub(segment.position).applyAxisAngle(up, pan);
      camera.lookAt(segment.position.clone().add(direction));
    }

    if (progress >= 1) {
      segmentIndex++;
      segmentElapsed = 0;
      if (segmentIndex >= segments.length) void finish(true);
    }
  }

  return { start, update, isActive: () => active };
}
