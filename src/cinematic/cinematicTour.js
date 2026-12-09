import { TOUR_SPOTS } from '../player/firstPersonController.js';
import { getRoomLabel } from '../world/collisionSystem.js';

const OUTPUT_WIDTH = 800;
const OUTPUT_HEIGHT = 450;
const TOUR_FRAME_RATE = 24;

const EXPECTED_LABELS = {
  'ext-front': 'Front Elevation',
  'ext-parking': 'Car Parking',
  'ext-wash': 'West Wash Area',
  'gf-otta': 'Front Entrance Verandah',
  'gf-drg': 'Drawing Room',
  'gf-kitchen': 'Kitchen & Dining',
  'gf-bed': 'Ground Bedroom',
  'gf-toilet': 'Spa Bathroom',
  'ff-lobby': 'Stair Lobby',
  'ff-mbed-r': 'Rear Master Bedroom',
  'ff-dress-r': 'Rear Dressing Room',
  'ff-mbed-f': 'Front Master Bedroom',
  'ff-dress-f': 'Front Dressing Room',
  'ff-balcony': 'Front Lounge Balcony',
  'rf-terrace': 'Open Pergola Lounge',
  'rf-skydeck': 'Roof Sky Deck'
};

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

function shortestAngle(from, to) {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

function setPose(controller, pose) {
  const s = controller.registry.worldScale || 1;
  controller.footPos.set(pose.x * s, pose.y * s, pose.z * s);
  controller.yaw = pose.yaw;
  controller.pitch = pose.pitch;
  controller.velY = 0;
  controller.onGround = true;
  controller.syncCamera();
}

export function createCinematicTour({
  canvas,
  renderer,
  composer,
  camera,
  bloomPass,
  controller,
  setLightingMode,
  setRenderQuality,
  onStatus
}) {
  const captureCanvas = document.createElement('canvas');
  captureCanvas.width = OUTPUT_WIDTH;
  captureCanvas.height = OUTPUT_HEIGHT;
  const captureContext = captureCanvas.getContext('2d');
  const spotById = new Map(TOUR_SPOTS.map((spot) => [spot.id, spot]));

  let timeline = [];
  let eventIndex = 0;
  let eventElapsed = 0;
  let activeEvent = null;
  let active = false;
  let recording = false;
  let preflight = false;
  let warmup = false;
  let recorder = null;
  let audioContext = null;
  let audioDestination = null;
  let musicTimer = null;
  let resolveTimeline = null;
  let rejectTimeline = null;
  let abortReason = '';
  let fadeAlpha = 0;
  let currentTitle = '';
  let performanceStalls = 0;
  let longFrames = 0;
  let totalFrames = 0;

  function report(message, progress = null) {
    onStatus?.(message, progress);
  }

  function validateTourStops() {
    const issues = [];
    const s = controller.registry.worldScale || 1;
    for (const stop of TOUR_SPOTS) {
      const expected = EXPECTED_LABELS[stop.id];
      const actual = getRoomLabel(
        stop.x * s,
        stop.y * s,
        stop.z * s,
        s
      );
      if (!expected || !actual.includes(expected)) issues.push(`${stop.name}: ${actual}`);
      if (![stop.x, stop.y, stop.z, stop.yaw, stop.pitch].every(Number.isFinite)) {
        issues.push(`${stop.name}: invalid camera coordinates`);
      }
    }
    return issues;
  }

  function makeTimeline(isPreflight) {
    const t = [];
    const scaleDuration = (seconds) => Math.max(0.06, seconds);
    const mood = (mode) => t.push({ type: 'mood', mode, duration: scaleDuration(isPreflight ? 0.2 : 1.05) });
    const cutTo = (spotId) => {
      const spot = typeof spotId === 'string' ? spotById.get(spotId) : spotId;
      if (!spot) return;
      t.push({ type: 'cut', spot, duration: scaleDuration(isPreflight ? 0.06 : 0.7) });
    };
    const walkTo = (x, y, z, yaw, pitch = 0) => {
      t.push({
        type: 'travel',
        pose: { x, y, z, yaw, pitch },
        duration: scaleDuration(isPreflight ? 0.08 : 1)
      });
    };
    const shots = (spotId) => {
      const spot = spotById.get(spotId);
      if (!spot) return;
      t.push({ type: 'pan', spot, targetYaw: spot.yaw - 0.4, duration: scaleDuration(isPreflight ? 0.08 : 1.2) });
      t.push({ type: 'pan', spot, targetYaw: spot.yaw + 0.55, duration: scaleDuration(isPreflight ? 0.08 : 1.45) });
      t.push({ type: 'pan', spot, targetYaw: spot.yaw, duration: scaleDuration(isPreflight ? 0.08 : 1.05) });
    };

    mood('golden');
    cutTo('ext-front');
    shots('ext-front');
    mood('day');
    shots('ext-front');
    mood('night');
    shots('ext-front');
    mood('day');
    cutTo('ext-parking');
    shots('ext-parking');
    mood('golden');
    cutTo('ext-wash');
    shots('ext-wash');

    // One continuous outdoor return, gate approach, porch and main entry.
    walkTo(-3.65, 0, -1.7, 0.05);
    walkTo(-3.65, 0, 6.0, 0.05);
    walkTo(-1.29, 0, 6.0, 0.03);
    walkTo(-1.29, 0, 5.2, 0.02);
    walkTo(-1.6, 0.3, 3.16, -Math.PI / 2);
    shots('gf-otta');
    walkTo(0.45, 0.3, 3.05, 0.15);
    shots('gf-drg');
    mood('day');
    cutTo('gf-kitchen');
    shots('gf-kitchen');
    cutTo('gf-bed');
    shots('gf-bed');
    cutTo('gf-toilet');
    shots('gf-toilet');

    // Cut to the ground-floor stair foot, then follow both real stair flights.
    cutTo({ x: 1.25, y: 0.3, z: -1.8, yaw: 0.2, pitch: 0, name: 'Ground Staircase' });
    walkTo(2.1, 1.05, -1.8, 0.25);
    walkTo(3.1, 1.925, -1.8, 0.2);
    walkTo(3.5, 1.925, -1.3, -0.6);
    walkTo(2.4, 2.55, -0.8, -1.2);
    walkTo(1.25, 3.55, -0.8, -1.5);
    walkTo(0.75, 3.55, -1.2, -1.5);
    shots('ff-lobby');
    mood('golden');
    for (const id of ['ff-mbed-r', 'ff-dress-r', 'ff-mbed-f', 'ff-dress-f', 'ff-balcony']) {
      cutTo(id);
      shots(id);
    }

    // Rise to the accessible roof terrace, then follow the open stair to the sky deck.
    cutTo('ff-lobby');
    walkTo(1.25, 3.55, -1.8, 0.1);
    walkTo(2.1, 4.3, -1.8, 0.15);
    walkTo(3.1, 5.175, -1.8, 0.1);
    walkTo(3.5, 5.175, -1.3, -0.5);
    walkTo(2.4, 5.85, -0.8, -1.1);
    walkTo(1.25, 6.8, -0.8, -1.5);
    walkTo(-1.6, 6.8, -0.4, 0);
    mood('night');
    shots('rf-terrace');
    walkTo(1.8, 6.8, 2.9, 0.3);
    walkTo(3.26, 7.55, 2.1, 0);
    walkTo(3.26, 8.35, 1.3, 0);
    walkTo(3.26, 9.5, 0.12, 0);
    cutTo('rf-skydeck');
    shots('rf-skydeck');
    return t;
  }

  function openDoorsNearCamera() {
    const s = controller.registry.worldScale || 1;
    for (const door of controller.registry.doors) {
      const dx = door.position.x - controller.footPos.x;
      const dy = door.position.y - (controller.footPos.y + s);
      const dz = door.position.z - controller.footPos.z;
      if (dx * dx + dy * dy + dz * dz < (3.1 * s) ** 2) door.setOpen(true);
    }
  }

  function startEvent(event) {
    activeEvent = event;
    eventElapsed = 0;
    if (event.type === 'mood') {
      fadeAlpha = 1;
      setLightingMode(event.mode);
      currentTitle = `Villa Lumière · ${event.mode === 'day' ? 'Daylight' : event.mode === 'night' ? 'Night LED' : 'Golden Hour'}`;
      return;
    }
    if (event.type === 'cut') {
      event.fromPose = {
        x: controller.footPos.x,
        y: controller.footPos.y,
        z: controller.footPos.z,
        yaw: controller.yaw,
        pitch: controller.pitch
      };
      event.applied = false;
      fadeAlpha = 0;
      currentTitle = event.spot.name || 'Architectural Tour';
      return;
    }
    if (event.type === 'pan') {
      currentTitle = event.spot.name;
      event.fromYaw = controller.yaw;
      event.fromPitch = controller.pitch;
      event.fromPosition = controller.footPos.clone();
      event.toPose = { ...event.spot, yaw: event.targetYaw };
      return;
    }
    if (event.type === 'travel') {
      event.fromPose = {
        x: controller.footPos.x,
        y: controller.footPos.y,
        z: controller.footPos.z,
        yaw: controller.yaw,
        pitch: controller.pitch
      };
      event.toPose = event.pose;
      if (!preflight) {
        const s = controller.registry.worldScale || 1;
        const dist = Math.hypot(
          (event.toPose.x - event.fromPose.x) * s,
          (event.toPose.y - event.fromPose.y) * s,
          (event.toPose.z - event.fromPose.z) * s
        );
        event.duration = Math.max(0.8, dist / 1.7);
      }
    }
  }

  function finishTimeline(error = '') {
    active = false;
    if (error) rejectTimeline?.(new Error(error));
    else resolveTimeline?.();
    resolveTimeline = null;
    rejectTimeline = null;
  }

  function runTimeline(isPreflight, isWarmup = false) {
    return new Promise((resolve, reject) => {
      preflight = isPreflight;
      warmup = isWarmup;
      timeline = makeTimeline(isPreflight);
      eventIndex = 0;
      activeEvent = null;
      fadeAlpha = 0;
      active = true;
      resolveTimeline = resolve;
      rejectTimeline = reject;
      startEvent(timeline[0]);
    });
  }

  function playAmbientMusic() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) throw new Error('Audio recording is not supported by this browser.');
    audioContext = new AudioCtor();
    audioDestination = audioContext.createMediaStreamDestination();
    const master = audioContext.createGain();
    master.gain.value = 0.22;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.value = -28;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.35;
    compressor.release.value = 0.7;
    master.connect(filter);
    filter.connect(compressor);
    compressor.connect(audioDestination);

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
      for (let index = 0; index < chord.length; index++) {
        const frequency = chord[index];
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = index < 2 ? 'sine' : 'triangle';
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.0001, now);
        envelope.gain.exponentialRampToValueAtTime(index === 0 ? 0.035 : 0.018, now + 1.1);
        envelope.gain.setValueAtTime(index === 0 ? 0.035 : 0.018, now + 4.3);
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + 5.8);
        oscillator.connect(envelope);
        envelope.connect(master);
        oscillator.start(now);
        oscillator.stop(now + 5.9);
      }
      chordIndex = (chordIndex + 1) % progression.length;
    };
    scheduleChord();
    musicTimer = window.setInterval(scheduleChord, 5200);
  }

  function clearMusic() {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = null;
    if (audioContext && audioContext.state !== 'closed') audioContext.close();
    audioContext = null;
    audioDestination = null;
  }

  function captureStream() {
    if (!captureCanvas.captureStream) throw new Error('This browser cannot capture the walkthrough canvas.');
    const canvasStream = captureCanvas.captureStream(TOUR_FRAME_RATE);
    const tracks = [...canvasStream.getVideoTracks(), ...audioDestination.stream.getAudioTracks()];
    return new MediaStream(tracks);
  }

  function drawCaptureFrame() {
    if (!recording || !captureContext) return;
    captureContext.clearRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    captureContext.drawImage(canvas, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    if (currentTitle) {
      const gradient = captureContext.createLinearGradient(0, OUTPUT_HEIGHT - 116, 0, OUTPUT_HEIGHT);
      gradient.addColorStop(0, 'rgba(4, 6, 10, 0)');
      gradient.addColorStop(1, 'rgba(4, 6, 10, 0.76)');
      captureContext.fillStyle = gradient;
      captureContext.fillRect(0, OUTPUT_HEIGHT - 116, OUTPUT_WIDTH, 116);
      captureContext.fillStyle = 'rgba(235, 211, 171, 0.92)';
      captureContext.font = '600 18px Arial, sans-serif';
      captureContext.letterSpacing = '3px';
      captureContext.fillText('VILLA LUMIÈRE  /  ARCHITECTURAL TOUR', 64, OUTPUT_HEIGHT - 56);
      captureContext.fillStyle = '#ffffff';
      captureContext.font = '500 28px Georgia, serif';
      captureContext.letterSpacing = '0px';
      captureContext.fillText(currentTitle, 64, OUTPUT_HEIGHT - 22);
    }
    if (fadeAlpha > 0) {
      captureContext.fillStyle = `rgba(0, 0, 0, ${Math.min(1, fadeAlpha)})`;
      captureContext.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    }
  }

  function downloadBlob(blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'villa-lumiere-cinematic-tour.webm';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function saveRecording(blob) {
    downloadBlob(blob);
  }

  function stopRecorder() {
    return new Promise((resolve) => {
      if (!recorder || recorder.state === 'inactive') return resolve(null);
      recorder.addEventListener('stop', () => resolve(null), { once: true });
      recorder.stop();
    });
  }

  function startRecorder() {
    const stream = captureStream();
    const mimeType = [
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9,opus',
      'video/webm'
    ].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('This browser cannot encode a WebM video.');

    const chunks = [];
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 4_500_000,
      audioBitsPerSecond: 192_000
    });
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data?.size) chunks.push(event.data);
    });
    recorder.start(1000);
    recording = true;
    return async (shouldSave) => {
      recording = false;
      await stopRecorder();
      stream.getTracks().forEach((track) => track.stop());
      if (!shouldSave) return null;
      return new Blob(chunks, { type: mimeType });
    };
  }

  function update(dt) {
    if (!active || !activeEvent) {
      if (recording) totalFrames++;
      return;
    }
    const safeDt = Math.min(dt, 0.1);
    if (recording || (preflight && !warmup)) {
      totalFrames++;
      if (dt > 0.1) longFrames++;
      if (dt > 0.18) performanceStalls++;
      else performanceStalls = Math.max(0, performanceStalls - 1);
      if (performanceStalls >= 4) {
        abortReason = preflight
          ? 'The route check detected repeated slow frames. No video was recorded.'
          : 'The recording paused repeatedly during playback, so it was stopped and discarded.';
        finishTimeline(abortReason);
        return;
      }
    }

    eventElapsed += safeDt;
    const t = Math.min(1, eventElapsed / activeEvent.duration);
    const eased = easeInOut(t);
    if (activeEvent.type === 'mood') {
      fadeAlpha = 1 - eased;
    } else if (activeEvent.type === 'cut') {
      if (t >= 0.32 && !activeEvent.applied) {
        setPose(controller, activeEvent.spot);
        activeEvent.applied = true;
      }
      fadeAlpha = t < 0.32 ? t / 0.32 : t > 0.68 ? (1 - t) / 0.32 : 1;
    } else if (activeEvent.type === 'pan') {
      controller.yaw = activeEvent.fromYaw + shortestAngle(activeEvent.fromYaw, activeEvent.toPose.yaw) * eased;
      controller.pitch = activeEvent.fromPitch + (activeEvent.toPose.pitch - activeEvent.fromPitch) * eased;
      const s = controller.registry.worldScale || 1;
      const offset = Math.sin(eased * Math.PI) * 0.08 * s;
      controller.footPos.set(
        activeEvent.fromPosition.x - Math.sin(controller.yaw) * offset,
        activeEvent.fromPosition.y,
        activeEvent.fromPosition.z - Math.cos(controller.yaw) * offset
      );
      fadeAlpha = 0;
    } else if (activeEvent.type === 'travel') {
      const from = activeEvent.fromPose;
      const to = activeEvent.toPose;
      const s = controller.registry.worldScale || 1;
      controller.footPos.set(
        (from.x + (to.x - from.x) * eased) * s,
        (from.y + (to.y - from.y) * eased) * s,
        (from.z + (to.z - from.z) * eased) * s
      );
      controller.yaw = from.yaw + shortestAngle(from.yaw, to.yaw) * eased;
      controller.pitch = from.pitch + (to.pitch - from.pitch) * eased;
      openDoorsNearCamera();
      fadeAlpha = 0;
    }
    controller.syncCamera();

    if (t >= 1) {
      eventIndex++;
      if (eventIndex >= timeline.length) {
        if (preflight && totalFrames > 120 && longFrames / totalFrames > 0.035) {
          finishTimeline('The route check detected repeated slow frames. No video was recorded.');
          return;
        }
        finishTimeline();
      } else {
        startEvent(timeline[eventIndex]);
        if ((recording || preflight) && totalFrames > 120 && longFrames / totalFrames > 0.035) {
          abortReason = 'The preview detected repeated slow frames, so the recording was stopped and discarded.';
          finishTimeline(abortReason);
        }
      }
    }
  }

  async function start() {
    if (active || recording) return;
    abortReason = '';
    performanceStalls = 0;
    longFrames = 0;
    totalFrames = 0;

    const issues = validateTourStops();
    if (issues.length) {
      report(`Preflight found a route inconsistency: ${issues.join('; ')}`);
      return;
    }
    if (renderer.getContext().isContextLost()) {
      report('The 3D graphics context is unavailable. No recording was started.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      report('Video recording is not supported in this browser.');
      return;
    }

    let finishRecording = null;
    let enteredFullscreen = false;
    try {
      // The record button supplies the browser gesture required for fullscreen.
      const fullscreenRequest = document.documentElement.requestFullscreen?.().catch(() => null);
      if (fullscreenRequest) {
        await fullscreenRequest;
        enteredFullscreen = document.fullscreenElement === document.documentElement;
      }
      setRenderQuality(true);
      canvas.classList.add('cinematic-canvas');
      document.body.classList.add('cinematic-recording');
      controller.cinematicOverride = true;
      report('Checking the full route before recording…');
      setPose(controller, spotById.get('ext-front'));
      await playAmbientMusic();
      await audioContext.resume();
      report('Warming the rooms and materials before the smoothness check…');
      await runTimeline(true, true);
      performanceStalls = 0;
      longFrames = 0;
      totalFrames = 0;
      setPose(controller, spotById.get('ext-front'));
      setLightingMode('golden');
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await runTimeline(true);
      if (renderer.getContext().isContextLost()) throw new Error('The 3D graphics context was lost during route check.');

      // Keep route preflight timing out of the actual capture quality score.
      performanceStalls = 0;
      longFrames = 0;
      totalFrames = 0;
      setPose(controller, spotById.get('ext-front'));
      setLightingMode('golden');
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      finishRecording = startRecorder();
      report('Recording the cinematic walkthrough…');
      await runTimeline(false);
      const blob = await finishRecording(!abortReason);
      clearMusic();
      controller.cinematicOverride = false;
      setRenderQuality(false);
      canvas.classList.remove('cinematic-canvas');
      document.body.classList.remove('cinematic-recording');
      if (enteredFullscreen && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      if (abortReason) {
        report(abortReason);
        return;
      }
      await saveRecording(blob);
      report(`Recording saved: ${OUTPUT_WIDTH}×${OUTPUT_HEIGHT} at ${TOUR_FRAME_RATE} fps, with original ambient music.`);
    } catch (error) {
      const wasCancelled = error?.name === 'AbortError';
      if (finishRecording) await finishRecording(false).catch(() => null);
      clearMusic();
      controller.cinematicOverride = false;
      setRenderQuality(false);
      canvas.classList.remove('cinematic-canvas');
      document.body.classList.remove('cinematic-recording');
      if (enteredFullscreen && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      report(wasCancelled ? 'Recording cancelled. No video was saved.' : `Recording stopped. No video was saved. ${error?.message || ''}`);
    }
  }

  function captureFrame() {
    if (!recording) return;
    if (renderer.getContext().isContextLost()) {
      abortReason = 'The 3D graphics context was lost, so the recording was discarded.';
      finishTimeline(abortReason);
      return;
    }
    drawCaptureFrame();
  }

  function cancel() {
    abortReason = 'Recording cancelled. No video was saved.';
    if (active) finishTimeline(abortReason);
  }

  return { start, update, captureFrame, cancel };
}
