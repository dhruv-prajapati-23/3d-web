import * as THREE from 'three';
import { getRoomLabel } from '../world/collisionSystem.js';

const OUTPUT_WIDTH = 1280;
const OUTPUT_HEIGHT = 720;
const TOUR_FRAME_RATE = 30;
const VIDEO_BITRATE = 8_000_000;
const AUDIO_BITRATE = 192_000;

// Deliberately slow character movement speeds for silky-smooth recording.
const WALK_SPEED = 0.68;
const STAIR_SPEED = 0.54;
const MOOD_FADE_SECONDS = 2.4;
const MAX_FRAME_DT = 0.04;

const MOOD_LABELS = {
  golden: 'Golden Hour',
  day: 'Daylight',
  night: 'Night LED'
};

// Unscaled house coordinates following the exact doorway & stair path:
// Entrance Steps -> Hall -> Kitchen -> Ground Bedroom -> Ground Bathroom -> Stair
// -> 2F Bedroom 1 -> Balcony -> 2F Bathroom 1 -> 2F Bedroom 2 -> 2F Bathroom 2 -> Terrace Stair -> Terrace
const START_POSITION = [-4.15, 0.0, 3.38];

const WALKTHROUGH_STOPS = [
  {
    id: 'entrance-steps',
    label: 'Entrance Steps & Verandah',
    expected: 'Exterior',
    position: [-3.52, 0.14, 3.18],
    lookAt: [-0.85, 1.48, 3.12],
    dwellSeconds: 7.5,
    mood: 'golden',
    midMood: 'day',
    panAngle: 0.28,
    routeIn: []
  },
  {
    id: 'hall',
    label: 'Hall & Drawing Room',
    expected: 'Drawing Room',
    position: [1.85, 0.3, 2.95],
    lookAt: [2.35, 1.55, 1.35],
    dwellSeconds: 7.5,
    mood: 'golden',
    panAngle: 0.36,
    routeIn: [
      [-3.15, 0.3, 3.16],
      [-1.5, 0.3, 3.1],
      [-0.45, 0.3, 3.06],
      [0.088, 0.3, 3.06],
      [0.85, 0.3, 3.05]
    ]
  },
  {
    id: 'kitchen',
    label: 'Kitchen & Dining',
    expected: 'Kitchen & Dining',
    position: [-1.25, 0.3, 0.95],
    lookAt: [-2.35, 1.45, 1.15],
    dwellSeconds: 7.5,
    mood: 'day',
    panAngle: 0.38,
    routeIn: [
      [1.45, 0.3, 2.15],
      [1.45, 0.3, 0.65],
      [0.65, 0.3, 0.45],
      [0.088, 0.3, 0.48],
      [-0.55, 0.3, 0.68]
    ]
  },
  {
    id: 'ground-bedroom',
    label: 'Ground Floor Bedroom',
    expected: 'Ground Bedroom',
    position: [-0.65, 0.3, -2.05],
    lookAt: [-2.15, 1.4, -2.65],
    dwellSeconds: 7.5,
    mood: 'night',
    panAngle: 0.34,
    routeIn: [
      [-0.55, 0.3, 0.68],
      [0.088, 0.3, 0.48],
      [0.55, 0.3, 0.25],
      [0.55, 0.3, -1.7],
      [0.088, 0.3, -1.7],
      [-0.35, 0.3, -1.75]
    ]
  },
  {
    id: 'ground-bathroom',
    label: 'Ground Floor Bathroom',
    expected: 'Spa Bathroom',
    position: [2.05, 0.3, -3.15],
    lookAt: [3.05, 1.45, -3.35],
    dwellSeconds: 7.0,
    mood: 'golden',
    panAngle: 0.3,
    routeIn: [
      [-0.35, 0.3, -1.75],
      [0.088, 0.3, -1.7],
      [0.65, 0.3, -1.85],
      [0.72, 0.3, -3.15],
      [1.16, 0.3, -3.15],
      [1.65, 0.3, -3.15]
    ]
  },
  {
    id: 'ground-stair',
    label: 'Grand Staircase',
    expected: 'U-Turn Stairwell',
    position: [3.42, 1.925, -1.55],
    lookAt: [1.85, 2.65, -1.05],
    dwellSeconds: 6.5,
    mood: 'day',
    panAngle: 0.32,
    isStair: true,
    routeIn: [
      [1.65, 0.3, -3.15],
      [1.16, 0.3, -3.15],
      [0.72, 0.3, -3.15],
      [0.72, 0.3, -1.8],
      [1.25, 0.3, -1.8],
      [2.25, 1.16, -1.8],
      [3.1, 1.925, -1.8]
    ]
  },
  {
    id: 'second-bedroom-1',
    label: 'Second Floor Front Bedroom',
    expected: 'Front Master Bedroom',
    position: [1.05, 3.55, 2.05],
    lookAt: [2.85, 4.9, 2.1],
    dwellSeconds: 7.5,
    mood: 'night',
    panAngle: 0.36,
    isStair: true,
    routeIn: [
      [3.35, 1.925, -0.8],
      [2.2, 2.74, -0.8],
      [1.25, 3.55, -0.8],
      [0.75, 3.55, -0.8],
      [0.74, 3.55, -0.25],
      [0.74, 3.55, 0.019],
      [0.78, 3.55, 0.55]
    ]
  },
  {
    id: 'balcony',
    label: 'Second Floor Balcony',
    expected: 'Front Lounge Balcony',
    position: [-1.95, 3.55, 3.85],
    lookAt: [-1.65, 4.75, 5.4],
    dwellSeconds: 7.5,
    mood: 'golden',
    panAngle: 0.38,
    routeIn: [
      [0.85, 3.55, 3.05],
      [0.65, 3.55, 3.45],
      [0.164, 3.55, 3.45],
      [-0.45, 3.55, 3.72]
    ]
  },
  {
    id: 'second-bathroom-1',
    label: 'Second Floor Front Bathroom',
    expected: 'Front Attached Bathroom',
    position: [-2.55, 3.55, 1.6],
    lookAt: [-3.45, 4.8, 1.45],
    dwellSeconds: 7.0,
    mood: 'day',
    panAngle: 0.3,
    routeIn: [
      [-0.45, 3.55, 3.72],
      [0.164, 3.55, 3.45],
      [0.65, 3.55, 3.25],
      [0.68, 3.55, 1.1],
      [0.164, 3.55, 1.1],
      [-0.75, 3.55, 1.6],
      [-1.2, 3.55, 2.02],
      [-1.58, 3.55, 2.02],
      [-2.05, 3.55, 1.88]
    ]
  },
  {
    id: 'second-bedroom-2',
    label: 'Second Floor Rear Bedroom',
    expected: 'Rear Master Bedroom',
    position: [-1.55, 3.55, -3.15],
    lookAt: [-2.45, 4.85, -1.45],
    dwellSeconds: 7.5,
    mood: 'night',
    panAngle: 0.36,
    routeIn: [
      [-2.05, 3.55, 1.88],
      [-1.58, 3.55, 2.02],
      [-0.75, 3.55, 1.6],
      [0.164, 3.55, 1.1],
      [0.68, 3.55, 0.9],
      [0.74, 3.55, 0.019],
      [0.65, 3.55, -0.35],
      [0.164, 3.55, -0.35],
      [-0.48, 3.55, -0.75],
      [-0.75, 3.55, -2.55]
    ]
  },
  {
    id: 'second-bathroom-2',
    label: 'Second Floor Rear Bathroom',
    expected: 'Rear Attached Bathroom',
    position: [2.75, 3.55, -3.15],
    lookAt: [3.45, 4.8, -3.45],
    dwellSeconds: 7.0,
    mood: 'golden',
    panAngle: 0.3,
    routeIn: [
      [-0.65, 3.55, -3.55],
      [0.164, 3.55, -3.7],
      [0.95, 3.55, -3.25],
      [1.45, 3.55, -2.9],
      [1.9, 3.55, -2.9],
      [2.35, 3.55, -3.05]
    ]
  },
  {
    id: 'terrace-stair',
    label: 'Terrace Staircase',
    expected: 'Stairwell (UP / DN)',
    position: [3.42, 5.175, -1.55],
    lookAt: [1.85, 5.95, -1.05],
    dwellSeconds: 6.5,
    mood: 'day',
    panAngle: 0.32,
    isStair: true,
    routeIn: [
      [2.35, 3.55, -3.05],
      [1.9, 3.55, -2.9],
      [1.15, 3.55, -3.25],
      [0.164, 3.55, -3.7],
      [-0.55, 3.55, -3.35],
      [-0.55, 3.55, -1.05],
      [0.164, 3.55, -0.35],
      [0.75, 3.55, -1.1],
      [1.25, 3.55, -1.8],
      [2.25, 4.41, -1.8],
      [3.1, 5.175, -1.8]
    ]
  },
  {
    id: 'terrace',
    label: 'Roof Terrace Lounge',
    expected: 'Open Pergola Lounge',
    position: [-1.55, 6.8, 0.65],
    lookAt: [-1.65, 8.05, -2.05],
    dwellSeconds: 8.5,
    mood: 'night',
    midMood: 'golden',
    panAngle: 0.42,
    isStair: true,
    routeIn: [
      [3.35, 5.175, -0.8],
      [2.2, 5.99, -0.8],
      [1.25, 6.8, -0.8],
      [1.0, 6.8, -0.35],
      [1.0, 6.8, 0.05],
      [0.85, 6.8, 1.25],
      [-0.75, 6.8, 1.25]
    ]
  }
];

function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function toWorldPoint(rawPoint, scale, eyeHeight = 0) {
  return new THREE.Vector3(
    rawPoint[0] * scale,
    rawPoint[1] * scale + eyeHeight,
    rawPoint[2] * scale
  );
}

/**
 * Builds a G1-continuous path of straight segments and small corner fillets so
 * doorway centers stay aligned while turns arc smoothly without wall clipping.
 */
function buildSmoothFilletedPath(points, filletRadius) {
  const clean = [];
  for (const pt of points) {
    if (!clean.length || clean[clean.length - 1].distanceToSquared(pt) > 0.0004) {
      clean.push(pt.clone());
    }
  }
  const path = new THREE.CurvePath();
  if (clean.length < 2) {
    const p = clean[0] || new THREE.Vector3();
    path.add(new THREE.LineCurve3(p, p.clone()));
    return path;
  }
  if (clean.length === 2) {
    path.add(new THREE.LineCurve3(clean[0], clean[1]));
    return path;
  }

  let cursor = clean[0];
  for (let i = 1; i < clean.length - 1; i++) {
    const prev = clean[i - 1];
    const curr = clean[i];
    const next = clean[i + 1];
    const inVec = curr.clone().sub(prev);
    const outVec = next.clone().sub(curr);
    const inLen = inVec.length();
    const outLen = outVec.length();
    const trim = Math.min(filletRadius, inLen * 0.36, outLen * 0.36);

    if (trim > 0.02) {
      const entryPt = curr.clone().addScaledVector(inVec.normalize(), -trim);
      const exitPt = curr.clone().addScaledVector(outVec.normalize(), trim);
      if (cursor.distanceToSquared(entryPt) > 0.0001) {
        path.add(new THREE.LineCurve3(cursor, entryPt));
      }
      path.add(new THREE.QuadraticBezierCurve3(entryPt, curr, exitPt));
      cursor = exitPt;
    } else {
      if (cursor.distanceToSquared(curr) > 0.0001) {
        path.add(new THREE.LineCurve3(cursor, curr));
      }
      cursor = curr;
    }
  }

  const endPt = clean[clean.length - 1];
  if (cursor.distanceToSquared(endPt) > 0.0001) {
    path.add(new THREE.LineCurve3(cursor, endPt));
  }
  return path;
}

function selectRecordingMimeType() {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/mp4;codecs=avc1.64002A',
    'video/webm'
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || null;
}

export function createCinematicTour({
  canvas,
  renderer,
  camera,
  controller,
  setLightingMode,
  setRenderQuality,
  onStatus
}) {
  const captureCanvas = document.createElement('canvas');
  captureCanvas.width = OUTPUT_WIDTH;
  captureCanvas.height = OUTPUT_HEIGHT;
  const captureContext = captureCanvas.getContext('2d');

  const scale = controller.registry.worldScale || 1;
  const up = new THREE.Vector3(0, 1, 0);
  const tmpTarget = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpLookAhead = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const targetQuat = new THREE.Quaternion();

  let segments = [];
  let segmentIndex = 0;
  let segmentElapsed = 0;
  let active = false;
  let recording = false;
  let finishing = false;
  let recorder = null;
  let stream = null;
  let chunks = [];
  let stopResolve = null;
  let audioContext = null;
  let audioDestination = null;
  let musicTimer = null;

  let activeMood = 'golden';
  let visitMoodApplied = false;
  let midMoodApplied = false;
  let previousMood = null;
  let previousState = null;
  let previousDoorStates = [];
  let currentTitle = '';
  let totalDuration = 0;
  let elapsedTotal = 0;

  function report(message, progress = null) {
    onStatus?.(message, progress);
  }

  function validateStops() {
    const issues = [];
    for (const stop of WALKTHROUGH_STOPS) {
      const [x, y, z] = stop.position;
      if (![x, y, z, ...stop.lookAt].every(Number.isFinite)) {
        issues.push(`${stop.label}: invalid coordinates`);
        continue;
      }
      const actual = getRoomLabel(x * scale, y * scale, z * scale, scale);
      if (!actual.includes(stop.expected)) {
        issues.push(`${stop.label}: expected ${stop.expected}, got ${actual}`);
      }
    }
    return issues;
  }

  function buildSegments() {
    const built = [];
    const filletRadius = 0.24 * scale;

    for (let i = 0; i < WALKTHROUGH_STOPS.length; i++) {
      const stop = WALKTHROUGH_STOPS[i];
      const prev = i > 0 ? WALKTHROUGH_STOPS[i - 1] : null;
      const rawPoints = prev
        ? [prev.position, ...stop.routeIn, stop.position]
        : [START_POSITION, stop.position];
      const worldPoints = rawPoints.map((pt) => toWorldPoint(pt, scale, controller.eyeHeight));
      const path = buildSmoothFilletedPath(worldPoints, filletRadius);
      const length = path.getLength();
      const speed = (stop.isStair ? STAIR_SPEED : WALK_SPEED) * scale;
      const travelDuration = Math.max(i === 0 ? 1.8 : 2.2, length / speed);

      built.push({
        type: 'travel',
        label: stop.label,
        path,
        duration: travelDuration,
        startLookAt: toWorldPoint(prev ? prev.lookAt : stop.lookAt, scale),
        endLookAt: toWorldPoint(stop.lookAt, scale)
      });

      built.push({
        type: 'visit',
        stop,
        duration: stop.dwellSeconds,
        position: toWorldPoint(stop.position, scale, controller.eyeHeight),
        lookAt: toWorldPoint(stop.lookAt, scale)
      });
    }

    return built;
  }

  function startAmbientMusic() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioContext = new AudioCtor();
      audioDestination = audioContext.createMediaStreamDestination();
      const master = audioContext.createGain();
      master.gain.value = 0.2;
      const filter = audioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1150;
      master.connect(filter);
      filter.connect(audioDestination);

      const progression = [
        [130.81, 164.81, 196.0, 246.94],
        [110.0, 130.81, 164.81, 196.0],
        [87.31, 110.0, 130.81, 174.61],
        [98.0, 123.47, 146.83, 196.0]
      ];
      let chordIndex = 0;
      const scheduleChord = () => {
        if (!audioContext || audioContext.state === 'closed') return;
        const now = audioContext.currentTime;
        const chord = progression[chordIndex];
        for (let i = 0; i < chord.length; i++) {
          const osc = audioContext.createOscillator();
          const env = audioContext.createGain();
          osc.type = i < 2 ? 'sine' : 'triangle';
          osc.frequency.value = chord[i];
          env.gain.setValueAtTime(0.0001, now);
          env.gain.exponentialRampToValueAtTime(i === 0 ? 0.032 : 0.016, now + 1.2);
          env.gain.setValueAtTime(i === 0 ? 0.032 : 0.016, now + 4.4);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 5.9);
          osc.connect(env);
          env.connect(master);
          osc.start(now);
          osc.stop(now + 6.0);
        }
        chordIndex = (chordIndex + 1) % progression.length;
      };
      scheduleChord();
      musicTimer = window.setInterval(scheduleChord, 5200);
      return audioContext.resume().catch(() => null);
    } catch {
      clearMusic();
      return null;
    }
  }

  function clearMusic() {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = null;
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close().catch(() => {});
    }
    audioContext = null;
    audioDestination = null;
  }

  function openNearbyDoors() {
    for (const door of controller.registry.doors) {
      const dx = door.position.x - controller.footPos.x;
      const dy = door.position.y - (controller.footPos.y + scale);
      const dz = door.position.z - controller.footPos.z;
      if (dx * dx + dy * dy + dz * dz < (3.4 * scale) ** 2) {
        door.setOpen(true);
      }
    }
  }

  function applyLookTarget(fromPos, lookTarget, dt, instant = false) {
    tmpMat.lookAt(fromPos, lookTarget, up);
    targetQuat.setFromRotationMatrix(tmpMat);
    if (instant) {
      camera.quaternion.copy(targetQuat);
    } else {
      const blend = 1 - Math.exp(-3.4 * dt);
      camera.quaternion.slerp(targetQuat, blend);
    }
  }

  function syncControllerPose() {
    controller.footPos.set(
      camera.position.x,
      camera.position.y - controller.eyeHeight,
      camera.position.z
    );
  }

  function drawCaptureFrame() {
    if (!recording || !captureContext) return;
    captureContext.clearRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    captureContext.drawImage(canvas, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

    if (currentTitle) {
      const gradient = captureContext.createLinearGradient(0, OUTPUT_HEIGHT - 128, 0, OUTPUT_HEIGHT);
      gradient.addColorStop(0, 'rgba(6, 8, 12, 0)');
      gradient.addColorStop(1, 'rgba(6, 8, 12, 0.72)');
      captureContext.fillStyle = gradient;
      captureContext.fillRect(0, OUTPUT_HEIGHT - 128, OUTPUT_WIDTH, 128);

      captureContext.fillStyle = 'rgba(235, 211, 171, 0.92)';
      captureContext.font = '600 18px Arial, sans-serif';
      captureContext.fillText(`VILLA LUMIÈRE  ·  ${MOOD_LABELS[activeMood] || 'Golden Hour'}`, 56, OUTPUT_HEIGHT - 64);

      captureContext.fillStyle = '#ffffff';
      captureContext.font = '500 32px Georgia, serif';
      captureContext.fillText(currentTitle, 56, OUTPUT_HEIGHT - 24);
    }
  }

  function downloadBlob(blob, extension) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `villa-lumiere-walkthrough.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function restore() {
    if (previousMood) setLightingMode?.(previousMood, 0);
    previousMood = null;

    for (const entry of previousDoorStates) {
      entry.door.setOpen(entry.isOpen);
    }
    previousDoorStates = [];

    controller.cinematicOverride = false;
    setRenderQuality(false);

    if (previousState) {
      controller.footPos.copy(previousState.footPos);
      controller.yaw = previousState.yaw;
      controller.pitch = previousState.pitch;
      controller.velY = 0;
      controller.onGround = true;
      controller.syncCamera();
      previousState = null;
    }

    canvas.classList.remove('cinematic-canvas');
    document.body.classList.remove('cinematic-recording');
  }

  async function finish(shouldSave, statusMessage = '') {
    if (finishing) return;
    finishing = true;
    active = false;
    recording = false;

    if (recorder && recorder.state !== 'inactive') {
      await new Promise((resolve) => {
        stopResolve = resolve;
        recorder.stop();
      });
    }
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    clearMusic();

    const mimeType = recorder?.mimeType || 'video/webm';
    const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const blob = shouldSave && chunks.length ? new Blob(chunks, { type: mimeType }) : null;
    chunks = [];
    recorder = null;
    stopResolve = null;

    restore();
    finishing = false;

    if (blob?.size) {
      downloadBlob(blob, extension);
      report(
        `Recording saved: ${OUTPUT_WIDTH}×${OUTPUT_HEIGHT} at ${TOUR_FRAME_RATE} fps (${Math.round(totalDuration)}s smooth walkthrough).`,
        1
      );
    } else if (statusMessage) {
      report(statusMessage, 0);
    }
  }

  async function start() {
    if (active || recording || finishing || controller.cinematicOverride) return;

    if (renderer.getContext().isContextLost()) {
      report('The 3D graphics context is unavailable. No recording was started.');
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !captureCanvas.captureStream) {
      report('Video recording is not supported in this browser.');
      return;
    }
    const mimeType = selectRecordingMimeType();
    if (!mimeType) {
      report('Recording stopped. No compatible video encoder is available in this browser.');
      return;
    }

    const issues = validateStops();
    if (issues.length) {
      report(`Recording stopped. Walkthrough route check failed: ${issues.join('; ')}`);
      return;
    }

    segments = buildSegments();
    totalDuration = segments.reduce((sum, seg) => sum + seg.duration, 0);
    elapsedTotal = 0;
    segmentIndex = 0;
    segmentElapsed = 0;
    visitMoodApplied = false;
    midMoodApplied = false;

    try {
      previousState = {
        footPos: controller.footPos.clone(),
        yaw: controller.yaw,
        pitch: controller.pitch
      };
      previousDoorStates = controller.registry.doors.map((door) => ({ door, isOpen: door.isOpen }));
      for (const entry of previousDoorStates) entry.door.setOpen(true);

      if (document.pointerLockElement) document.exitPointerLock?.();
      canvas.classList.add('cinematic-canvas');
      document.body.classList.add('cinematic-recording');
      controller.cinematicOverride = true;
      setRenderQuality(true);

      activeMood = WALKTHROUGH_STOPS[0].mood;
      previousMood = setLightingMode?.(activeMood, 0) ?? 'golden';
      currentTitle = WALKTHROUGH_STOPS[0].label;

      const startWorld = toWorldPoint(START_POSITION, scale, controller.eyeHeight);
      const startLook = toWorldPoint(WALKTHROUGH_STOPS[0].lookAt, scale);
      camera.position.copy(startWorld);
      applyLookTarget(startWorld, startLook, 0, true);
      syncControllerPose();

      await startAmbientMusic();
      // Let 4 frames settle at recording resolution before capturing frame 0.
      for (let f = 0; f < 4; f++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }

      const videoStream = captureCanvas.captureStream(TOUR_FRAME_RATE);
      const tracks = audioDestination
        ? [...videoStream.getVideoTracks(), ...audioDestination.stream.getAudioTracks()]
        : videoStream.getVideoTracks();
      stream = new MediaStream(tracks);

      chunks = [];
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: VIDEO_BITRATE,
        audioBitsPerSecond: AUDIO_BITRATE
      });
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data?.size) chunks.push(event.data);
      });
      recorder.addEventListener('stop', () => stopResolve?.(), { once: true });
      recorder.start(1000);

      active = true;
      recording = true;
      report(`Recording smooth walkthrough (~${Math.round(totalDuration)}s)…`, 0);
    } catch (error) {
      await finish(false, `Recording stopped. ${error?.message || 'Unable to start capture.'}`);
    }
  }

  function update(dt) {
    if (!active || finishing) return;

    const safeDt = Math.min(Math.max(dt, 0.001), MAX_FRAME_DT);
    const segment = segments[segmentIndex];
    if (!segment) {
      void finish(true);
      return;
    }

    segmentElapsed += safeDt;
    elapsedTotal += safeDt;
    const progress = Math.min(1, segmentElapsed / segment.duration);

    if (segment.type === 'travel') {
      const eased = easeInOutSine(progress);
      segment.path.getPointAt(eased, camera.position);
      currentTitle = `Walking to ${segment.label}`;

      if (progress < 0.2) {
        const blend = easeInOutSine(progress / 0.2);
        segment.path.getPointAt(Math.min(1, eased + 0.08), tmpLookAhead);
        tmpTarget.copy(segment.startLookAt).lerp(tmpLookAhead, blend);
      } else if (progress > 0.78) {
        const blend = easeInOutSine((progress - 0.78) / 0.22);
        segment.path.getPointAt(Math.min(1, eased + 0.08), tmpLookAhead);
        tmpTarget.copy(tmpLookAhead).lerp(segment.endLookAt, blend);
      } else {
        segment.path.getPointAt(Math.min(1, eased + 0.08), tmpTarget);
      }
      applyLookTarget(camera.position, tmpTarget, safeDt);
    } else {
      const { stop } = segment;
      currentTitle = stop.label;

      if (!visitMoodApplied) {
        visitMoodApplied = true;
        midMoodApplied = false;
        if (stop.mood !== activeMood) {
          activeMood = stop.mood;
          setLightingMode?.(activeMood, MOOD_FADE_SECONDS);
        }
      }
      if (stop.midMood && !midMoodApplied && progress >= 0.45) {
        midMoodApplied = true;
        if (stop.midMood !== activeMood) {
          activeMood = stop.midMood;
          setLightingMode?.(activeMood, MOOD_FADE_SECONDS);
        }
      }

      // Gentle zero-jerk pan sweep across the room during the 5-10s stay.
      const panEnvelope = Math.sin(progress * Math.PI);
      const panOffset = panEnvelope * Math.sin(progress * Math.PI * 2) * stop.panAngle;
      const swayOffset = Math.sin(progress * Math.PI * 2) * 0.05 * scale * panEnvelope;

      camera.position.copy(segment.position);
      camera.position.y += Math.sin(progress * Math.PI * 2) * 0.015;
      tmpDir.copy(segment.lookAt).sub(segment.position).applyAxisAngle(up, panOffset);
      camera.position.x -= Math.sin(panOffset) * swayOffset * 0.25;
      tmpTarget.copy(camera.position).add(tmpDir);
      applyLookTarget(camera.position, tmpTarget, safeDt);
    }

    syncControllerPose();
    openNearbyDoors();

    const overallProgress = totalDuration > 0 ? Math.min(1, elapsedTotal / totalDuration) : 0;
    report(`Recording: ${currentTitle} (${MOOD_LABELS[activeMood]})`, overallProgress);

    if (progress >= 1) {
      segmentIndex++;
      segmentElapsed = 0;
      visitMoodApplied = false;
      midMoodApplied = false;
      if (segmentIndex >= segments.length) {
        void finish(true);
      }
    }
  }

  function captureFrame() {
    if (!recording) return;
    if (renderer.getContext().isContextLost()) {
      void finish(false, 'The 3D graphics context was lost, so the recording was discarded.');
      return;
    }
    drawCaptureFrame();
  }

  function cancel() {
    if (!active && !recording) return;
    void finish(false, 'Recording cancelled. No video was saved.');
  }

  return { start, update, captureFrame, cancel, isActive: () => active };
}
