import { TOUR_SPOTS } from '../player/firstPersonController.js';
import { getRoomLabel } from '../world/collisionSystem.js';

export function setupHUD(controller, onLightingModeChange, onStartCinematic, onCancelCinematic) {
  const welcomeOverlay = document.getElementById('welcome-overlay');
  const btnEnterFps = document.getElementById('btn-enter-fps');
  const btnBrowseRooms = document.getElementById('btn-browse-rooms');
  const roomIndicator = document.getElementById('room-indicator');
  const interactPrompt = document.getElementById('interact-prompt');
  const interactText = document.getElementById('interact-text');
  const crosshair = document.getElementById('crosshair');
  const tourDrawer = document.getElementById('tour-drawer');
  const btnTourToggle = document.getElementById('btn-tour-toggle');
  const btnCloseTour = document.getElementById('btn-close-tour');
  const btnAutoDoors = document.getElementById('btn-auto-doors');
  const lightingSwitcher = document.getElementById('lighting-switcher');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const btnCinematicTour = document.getElementById('btn-cinematic-tour');
  const btnStopCinematic = document.getElementById('btn-stop-cinematic');
  const cinematicStatus = document.getElementById('cinematic-status');
  const cinematicStatusText = document.getElementById('cinematic-status-text');
  const mctx = minimapCanvas.getContext('2d');

  // Populate Tour Buttons
  const containers = {
    exterior: document.getElementById('tour-exterior'),
    floor1: document.getElementById('tour-floor1'),
    floor2: document.getElementById('tour-floor2')
  };

  const spotButtons = new Map();

  for (const spot of TOUR_SPOTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tour-btn';
    btn.innerHTML = `${spot.name}<small>${spot.sub}</small>`;
    btn.addEventListener('click', () => {
      controller.teleportTo(spot);
      for (const b of spotButtons.values()) b.classList.remove('current');
      btn.classList.add('current');
    });
    containers[spot.group].appendChild(btn);
    spotButtons.set(spot.id, btn);
  }

  // Welcome Buttons
  btnEnterFps.addEventListener('click', () => {
    welcomeOverlay.classList.add('hidden');
    controller.requestLock();
  });

  btnBrowseRooms.addEventListener('click', () => {
    welcomeOverlay.classList.add('hidden');
    tourDrawer.classList.remove('hidden');
  });

  // Clicking canvas locks pointer when welcome screen is dismissed
  controller.domElement.addEventListener('dblclick', () => {
    if (welcomeOverlay.classList.contains('hidden')) {
      controller.requestLock();
    }
  });

  // Drawer Toggle
  const toggleTourDrawer = () => {
    tourDrawer.classList.toggle('hidden');
    if (!tourDrawer.classList.contains('hidden') && document.pointerLockElement) {
      document.exitPointerLock();
    }
  };
  btnTourToggle.addEventListener('click', toggleTourDrawer);
  btnCloseTour.addEventListener('click', () => tourDrawer.classList.add('hidden'));
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') toggleTourDrawer();
  });

  // Auto-doors Toggle
  btnAutoDoors.addEventListener('click', () => {
    controller.autoOpenDoors = !controller.autoOpenDoors;
    btnAutoDoors.textContent = `Auto-Doors: ${controller.autoOpenDoors ? 'ON' : 'OFF'}`;
    btnAutoDoors.classList.toggle('active', controller.autoOpenDoors);
  });

  // Lighting Mode Switcher
  lightingSwitcher.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      lightingSwitcher.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onLightingModeChange(btn.dataset.mode);
    });
  });

  btnCinematicTour.addEventListener('click', () => {
    btnCinematicTour.disabled = true;
    btnStopCinematic.classList.remove('hidden');
    cinematicStatus.classList.remove('hidden');
    onStartCinematic?.();
  });
  btnStopCinematic.addEventListener('click', () => {
    onCancelCinematic?.();
    btnStopCinematic.classList.add('hidden');
  });

  function setCinematicStatus(message, progress = null) {
    cinematicStatusText.textContent = message;
    cinematicStatus.classList.toggle('hidden', !message);
    const finished = !message || /^(Recording saved|Recording stopped|Recording cancelled|Preflight found|The 3D graphics context|Video recording is not supported)/.test(message);
    if (finished) {
      btnCinematicTour.disabled = false;
      btnStopCinematic.classList.add('hidden');
    } else {
      btnStopCinematic.classList.remove('hidden');
    }
    btnCinematicTour.textContent = message?.startsWith('Recording saved') ? 'Record Again' : 'Record Cinematic Tour';
    if (progress !== null) cinematicStatus.dataset.progress = String(progress);
  }

  function setInteractHint(label) {
    if (label) {
      interactText.textContent = label;
      interactPrompt.classList.remove('hidden');
      crosshair.classList.add('active');
    } else {
      interactPrompt.classList.add('hidden');
      crosshair.classList.remove('active');
    }
  }

  function drawMinimap() {
    if (tourDrawer.classList.contains('hidden')) return;
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    mctx.clearRect(0, 0, w, h);

    const s = controller.registry.worldScale || 1;
    // Map ALT-01 unscaled plan X:[-6.8..+5.2] -> [10..w-10], Z:[-5.8..+7.2] -> [10..h-10]
    const toPx = (wx, wz) => [
      ((wx + 6.8) / 12.0) * (w - 20) + 10,
      ((wz + 5.8) / 13.0) * (h - 20) + 10
    ];

    const footY = controller.footPos.y / s;
    const isTerrace = footY >= 6.0;
    const isFirst = !isTerrace && footY >= 2.8;

    // Ground walkable exterior lot (Ground floor view)
    if (!isFirst && !isTerrace) {
      const [gx1, gz1] = toPx(-6.35, -5.65);
      const [gx2, gz2] = toPx(6.15, 7.0);
      mctx.fillStyle = 'rgba(42, 92, 68, 0.24)';
      mctx.fillRect(gx1, gz1, gx2 - gx1, gz2 - gz1);
    }

    // Walkable Floor Zones at current elevation
    for (const f of controller.registry.floorZones) {
      const fy = f.yTop / s;
      const onCurrent = isTerrace
        ? fy >= 6.0
        : isFirst
          ? fy >= 2.8 && fy < 6.0
          : fy < 2.8;
      if (!onCurrent) continue;
      const [fx1, fz1] = toPx(f.minX / s, f.minZ / s);
      const [fx2, fz2] = toPx(f.maxX / s, f.maxZ / s);
      mctx.fillStyle = fy >= 0.25 ? 'rgba(66, 178, 126, 0.28)' : 'rgba(72, 145, 168, 0.25)';
      mctx.fillRect(fx1, fz1, fx2 - fx1, fz2 - fz1);
    }

    // Stair / Step Ramps (Walkable connections)
    for (const r of controller.registry.rampZones) {
      const [rx1, rz1] = toPx(r.minX / s, r.minZ / s);
      const [rx2, rz2] = toPx(r.maxX / s, r.maxZ / s);
      mctx.fillStyle = 'rgba(230, 194, 131, 0.34)';
      mctx.fillRect(rx1, rz1, rx2 - rx1, rz2 - rz1);
    }

    // Actual active physics colliders at player's current floor height!
    const testMinY = footY + 0.35;
    const testMaxY = footY + 1.55;
    mctx.fillStyle = 'rgba(235, 92, 92, 0.72)';
    for (const c of controller.registry.colliders) {
      if (!c.enabled) continue;
      const b = c.box;
      if (testMaxY <= b.min.y / s || testMinY >= b.max.y / s) continue;
      const [cx1, cz1] = toPx(b.min.x / s, b.min.z / s);
      const [cx2, cz2] = toPx(b.max.x / s, b.max.z / s);
      mctx.fillRect(cx1, cz1, Math.max(1.5, cx2 - cx1), Math.max(1.5, cz2 - cz1));
    }

    // Room labels
    const drawRoomLabel = (x1, z1, x2, z2, label) => {
      const [px1, pz1] = toPx(x1, z1);
      const [px2, pz2] = toPx(x2, z2);
      mctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
      mctx.font = 'bold 8.5px sans-serif';
      mctx.textAlign = 'center';
      mctx.fillText(label, (px1 + px2) / 2, (pz1 + pz2) / 2 + 3);
    };

    if (isTerrace) {
      drawRoomLabel(-4.1, -4.4, 4.1, 4.4, 'Open Roof Terrace');
      drawRoomLabel(1.1, -2.3, 4.0, -0.1, 'Mumty');
    } else if (!isFirst) {
      drawRoomLabel(-6.0, -4.2, -3.3, -1.5, 'Wash');
      drawRoomLabel(-6.0, -0.5, -3.3, 3.2, 'Parking');
      drawRoomLabel(-3.2, 2.46, 0.08, 3.85, 'Verandah');
      drawRoomLabel(-3.0, -4.25, 0.08, -1.15, 'Bedroom');
      drawRoomLabel(1.56, -4.25, 3.9, -2.37, 'Spa Bath');
      drawRoomLabel(1.25, -2.3, 3.88, -0.3, 'UP ▲');
      drawRoomLabel(-3.0, -1.1, 0.08, 2.36, 'Kitchen/Dining');
      drawRoomLabel(0.14, -1.1, 3.9, 3.66, 'Drawing Room');
    } else {
      drawRoomLabel(-3.93, -4.25, 0.11, 0.4, 'Rear M-Bed');
      drawRoomLabel(0.22, -4.25, 2.0, -2.42, 'Dress');
      drawRoomLabel(2.06, -4.25, 3.9, -2.42, 'Spa Bath');
      drawRoomLabel(1.25, -2.3, 3.88, -0.3, 'UP/DN');
      drawRoomLabel(-3.93, 0.51, -1.74, 2.49, 'Spa Bath');
      drawRoomLabel(-1.69, 0.51, 0.11, 2.49, 'Dress');
      drawRoomLabel(-3.21, 2.6, 0.11, 4.22, 'Balcony');
      drawRoomLabel(0.22, 0.07, 3.9, 4.26, 'Front M-Bed');
    }

    // Player Marker + View Cone
    const [px, pz] = toPx(controller.footPos.x / s, controller.footPos.z / s);
    const dirX = -Math.sin(controller.yaw);
    const dirZ = -Math.cos(controller.yaw);

    mctx.fillStyle = 'rgba(230, 194, 131, 0.35)';
    mctx.beginPath();
    mctx.moveTo(px, pz);
    const coneLen = 16;
    const angle = Math.atan2(dirZ, dirX);
    mctx.arc(px, pz, coneLen, angle - 0.45, angle + 0.45);
    mctx.closePath();
    mctx.fill();

    mctx.fillStyle = '#f8d88a';
    mctx.beginPath();
    mctx.arc(px, pz, 4, 0, Math.PI * 2);
    mctx.fill();

    // Map Legend
    mctx.fillStyle = 'rgba(66, 178, 126, 0.9)';
    mctx.fillRect(10, h - 13, 8, 8);
    mctx.fillStyle = '#d8d4cc';
    mctx.font = '8px sans-serif';
    mctx.textAlign = 'left';
    mctx.fillText('Walkable', 21, h - 6);

    mctx.fillStyle = 'rgba(235, 92, 92, 0.9)';
    mctx.fillRect(72, h - 13, 8, 8);
    mctx.fillStyle = '#d8d4cc';
    mctx.fillText('Solid/Wall', 83, h - 6);

    mctx.fillStyle = 'rgba(230, 194, 131, 0.9)';
    mctx.fillRect(138, h - 13, 8, 8);
    mctx.fillStyle = '#d8d4cc';
    mctx.fillText('Stairs/Steps', 149, h - 6);
  }

  function updateHUD() {
    roomIndicator.textContent = getRoomLabel(
      controller.footPos.x,
      controller.footPos.y,
      controller.footPos.z,
      controller.registry.worldScale || 1
    );
    drawMinimap();
  }

  return { setInteractHint, updateHUD, setCinematicStatus };
}
