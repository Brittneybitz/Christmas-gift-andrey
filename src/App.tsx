import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Compass,
  Grid,
  Moon,
  RotateCcw,
  Shapes,
  SunMedium,
  Telescope,
} from 'lucide-react';
import {
  BASE_SHOWCASE_PITCH,
  STAR_MAP,
  type ConstellationDef,
  type StarEntry,
} from './data/starCatalog';
import { CompassTape } from './components/CompassTape';
import { StarInspector } from './components/StarInspector';
import { CatalogDrawer } from './components/CatalogDrawer';
import {
  cardinalFromAzimuth,
  computeStarRelativeAzAlt,
  deviceOrientationToMatrix,
  getCameraAzAlt,
  getScreenOrientationRad,
  lerpMatrix,
  mat3Identity,
  mat3Multiply,
  mat3Transpose,
  rotAxisAngle,
  wrapAngle,
  wrapDegrees,
  type Mat3,
} from './utils/skyMath';
import { renderSkyFrame, type ScreenStarHit } from './utils/skyRenderer';

type SensorModeLabel = 'DRAG / PAN' | 'GYRO LOCK' | 'ABS GYRO' | 'GYRO + COMPASS';

interface OrientationEventWithWebkit extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationStaticWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const PREFS_KEY = 'astrometry_obs_prefs_v1';

function loadPrefs(): { grid: boolean; art: boolean; night: boolean } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { grid: true, art: true, night: false };
    const parsed = JSON.parse(raw) as Partial<{ grid: boolean; art: boolean; night: boolean }>;
    return {
      grid: typeof parsed.grid === 'boolean' ? parsed.grid : true,
      art: typeof parsed.art === 'boolean' ? parsed.art : true,
      night: typeof parsed.night === 'boolean' ? parsed.night : false,
    };
  } catch {
    return { grid: true, art: true, night: false };
  }
}

export default function App() {
  const initialPrefs = useRef(loadPrefs()).current;

  // Interactive UI state
  const [isArMode, setIsArMode] = useState(false);
  const [hasCameraFeed, setHasCameraFeed] = useState(false);
  const [hasGyroData, setHasGyroData] = useState(false);
  const [sensorModeLabel, setSensorModeLabel] = useState<SensorModeLabel>('DRAG / PAN');
  const [showCelestialGrid, setShowCelestialGrid] = useState(initialPrefs.grid);
  const [showConstellationArt, setShowConstellationArt] = useState(initialPrefs.art);
  const [isNightVision, setIsNightVision] = useState(initialPrefs.night);
  const [lockedStarId, setLockedStarId] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{
    star: StarEntry;
    x: number;
    y: number;
  } | null>(null);
  const [inspectorOffset, setInspectorOffset] = useState({ relAzDeg: 0, relAltDeg: 0 });
  const [fovDisplay, setFovDisplay] = useState(56);

  // DOM Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);
  const mobileTelemetryRef = useRef<HTMLSpanElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Mutable 60fps World-Locked 3D Camera Matrix State (no React re-render per frame)
  const isArModeRef = useRef(isArMode);
  const hasCameraFeedRef = useRef(hasCameraFeed);
  const hasGyroDataRef = useRef(false);
  const showGridRef = useRef(showCelestialGrid);
  const showArtRef = useRef(showConstellationArt);
  const nightVisionRef = useRef(isNightVision);
  const lockedStarIdRef = useRef<string | null>(lockedStarId);
  const hoveredStarIdRef = useRef<string | null>(null);

  const currentCamMatrixRef = useRef<Mat3>(
    mat3Multiply(rotAxisAngle(0, 1, 0, 0), rotAxisAngle(1, 0, 0, BASE_SHOWCASE_PITCH))
  );
  const targetCamMatrixRef = useRef<Mat3>(
    mat3Multiply(rotAxisAngle(0, 1, 0, 0), rotAxisAngle(1, 0, 0, BASE_SHOWCASE_PITCH))
  );
  const calibrationMatrixRef = useRef<Mat3>(mat3Identity());
  const latestSensorMatrixRef = useRef<Mat3 | null>(null);

  const dragYawDeltaRef = useRef(0);
  const dragPitchDeltaRef = useRef(0);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(BASE_SHOWCASE_PITCH);
  const headingDegRef = useRef(0);
  const pitchDegRef = useRef((BASE_SHOWCASE_PITCH * 180) / Math.PI);
  const fovScaleRef = useRef(0.92);
  const targetFovScaleRef = useRef(0.92);

  const hitTargetsRef = useRef<ScreenStarHit[]>([]);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const gyroBoundRef = useRef(false);
  const orientationHandlerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(null);
  const pointerStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    pointers: Map<number, { x: number; y: number }>;
    pinchStartDist: number;
    pinchStartFov: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    pointers: new Map(),
    pinchStartDist: 0,
    pinchStartFov: 0.92,
  });

  // Keep refs synced with React state
  useEffect(() => {
    isArModeRef.current = isArMode;
  }, [isArMode]);
  useEffect(() => {
    hasCameraFeedRef.current = hasCameraFeed;
  }, [hasCameraFeed]);
  useEffect(() => {
    showGridRef.current = showCelestialGrid;
  }, [showCelestialGrid]);
  useEffect(() => {
    showArtRef.current = showConstellationArt;
  }, [showConstellationArt]);
  useEffect(() => {
    nightVisionRef.current = isNightVision;
    document.documentElement.classList.toggle('night-vision', isNightVision);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isNightVision ? '#070102' : '#04070D');
  }, [isNightVision]);
  useEffect(() => {
    lockedStarIdRef.current = lockedStarId;
  }, [lockedStarId]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          grid: showCelestialGrid,
          art: showConstellationArt,
          night: isNightVision,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [showCelestialGrid, showConstellationArt, isNightVision]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  // DeviceOrientation listener — exact world-locked Z-X'-Y'' + iOS compass fusion
  const handleDeviceOrientation = useCallback((event: DeviceOrientationEvent) => {
    const e = event as OrientationEventWithWebkit;
    if (e.alpha == null && e.beta == null && e.webkitCompassHeading == null) return;

    if (!hasGyroDataRef.current) {
      hasGyroDataRef.current = true;
      setHasGyroData(true);
    }

    const screenAngle = getScreenOrientationRad();
    let rotMatrix: Mat3;

    if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
      const headingRad = (e.webkitCompassHeading * Math.PI) / 180;
      const betaRad = ((e.beta || 0) * Math.PI) / 180;
      const gammaRad = ((e.gamma || 0) * Math.PI) / 180;
      const rHeading = rotAxisAngle(0, 1, 0, -headingRad);
      const rTilt = mat3Multiply(
        rotAxisAngle(1, 0, 0, betaRad - Math.PI * 0.5),
        rotAxisAngle(0, 0, 1, -gammaRad)
      );
      rotMatrix = mat3Multiply(rHeading, rTilt);
      setSensorModeLabel('GYRO + COMPASS');
    } else {
      const rEarthDev = deviceOrientationToMatrix(e.alpha, e.beta, e.gamma);
      const rScreen = rotAxisAngle(0, 0, 1, -screenAngle);
      // Rear camera points along -Z in device frame
      const rCamInDev = rotAxisAngle(1, 0, 0, -Math.PI * 0.5);
      rotMatrix = mat3Multiply(rEarthDev, mat3Multiply(rScreen, rCamInDev));
      setSensorModeLabel(e.absolute ? 'ABS GYRO' : 'GYRO LOCK');
    }

    latestSensorMatrixRef.current = rotMatrix;
  }, []);

  orientationHandlerRef.current = handleDeviceOrientation;

  const bindGyroListeners = useCallback(() => {
    if (gyroBoundRef.current) return;
    const listener = (e: DeviceOrientationEvent) => {
      orientationHandlerRef.current?.(e);
    };
    window.addEventListener('deviceorientationabsolute', listener as EventListener, true);
    window.addEventListener('deviceorientation', listener, true);
    gyroBoundRef.current = true;
    // Save reference for cleanup
    (window as unknown as { __obsOrientListener?: EventListener }).__obsOrientListener =
      listener as EventListener;
  }, []);

  const unbindGyroListeners = useCallback(() => {
    const saved = (window as unknown as { __obsOrientListener?: EventListener })
      .__obsOrientListener;
    if (saved) {
      window.removeEventListener('deviceorientationabsolute', saved, true);
      window.removeEventListener('deviceorientation', saved, true);
      delete (window as unknown as { __obsOrientListener?: EventListener }).__obsOrientListener;
    }
    gyroBoundRef.current = false;
  }, []);

  const requestGyro = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return false;
    }
    try {
      const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationStaticWithPermission;
      if (typeof ctor.requestPermission === 'function') {
        const res = await ctor.requestPermission();
        if (res !== 'granted') return false;
      }
      bindGyroListeners();
      return true;
    } catch {
      return false;
    }
  }, [bindGyroListeners]);

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHasCameraFeed(false);
  }, []);

  const startCamera = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera unavailable — AR HUD active in Drag / Pan mode');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setHasCameraFeed(true);
      return true;
    } catch {
      setHasCameraFeed(false);
      showToast('Camera permission skipped — exploring in AR overlay mode');
      return false;
    }
  }, [showToast]);

  const recenterArView = useCallback(() => {
    dragYawDeltaRef.current = 0;
    dragPitchDeltaRef.current = 0;
    if (hasGyroDataRef.current && latestSensorMatrixRef.current) {
      // Align current device orientation so Pisces & Capricornus sit directly ahead in -Z
      calibrationMatrixRef.current = mat3Transpose(latestSensorMatrixRef.current);
      targetCamMatrixRef.current = mat3Identity();
      currentCamMatrixRef.current = mat3Identity();
      showToast('AR calibrated & recentered to your view');
    } else {
      targetYawRef.current = 0;
      targetPitchRef.current = BASE_SHOWCASE_PITCH;
      calibrationMatrixRef.current = mat3Identity();
      targetFovScaleRef.current = 0.92;
      showToast('Sky recentered on Pisces & Capricornus');
    }
  }, [showToast]);

  const enableArMode = useCallback(async () => {
    setIsArMode(true);
    dragYawDeltaRef.current = 0;
    dragPitchDeltaRef.current = 0;
    calibrationMatrixRef.current = mat3Identity();
    setSensorModeLabel('DRAG / PAN');

    const gyroOk = await requestGyro();
    if (gyroOk) {
      setSensorModeLabel('GYRO LOCK');
    }
    const camOk = await startCamera();
    if (camOk) {
      showToast('AR camera live — move device or drag to align');
    }
  }, [requestGyro, startCamera, showToast]);

  const disableArMode = useCallback(() => {
    setIsArMode(false);
    hasGyroDataRef.current = false;
    setHasGyroData(false);
    latestSensorMatrixRef.current = null;
    calibrationMatrixRef.current = mat3Identity();
    dragYawDeltaRef.current = 0;
    dragPitchDeltaRef.current = 0;
    setSensorModeLabel('DRAG / PAN');
    unbindGyroListeners();
    stopCamera();
    showToast('Returned to observatory sky view');
  }, [unbindGyroListeners, stopCamera, showToast]);

  const toggleArMode = useCallback(() => {
    if (isArMode) {
      disableArMode();
    } else {
      void enableArMode();
    }
  }, [isArMode, disableArMode, enableArMode]);

  const slewToYawPitch = useCallback((yaw: number, pitch: number, label: string) => {
    setHasInteracted(true);
    const clampedPitch = Math.max(-1.05, Math.min(1.05, pitch));
    if (hasGyroDataRef.current && latestSensorMatrixRef.current) {
      // Compute a gentle relative drag offset toward the requested direction
      const current = getCameraAzAlt(
        mat3Multiply(calibrationMatrixRef.current, latestSensorMatrixRef.current)
      );
      dragYawDeltaRef.current = wrapAngle(-(yaw - current.azRad));
      dragPitchDeltaRef.current = Math.max(-0.85, Math.min(0.85, clampedPitch - current.altRad));
    } else {
      targetYawRef.current = wrapAngle(yaw);
      targetPitchRef.current = clampedPitch;
    }
    showToast(`Centered on ${label}`);
  }, [showToast]);

  const handleSelectStarFromCatalog = useCallback(
    (star: StarEntry) => {
      setLockedStarId(star.id);
      slewToYawPitch(star.yaw, star.pitch, star.name);
      if (window.innerWidth < 768) {
        setCatalogOpen(false);
      }
    },
    [slewToYawPitch]
  );

  const handleSelectConstellationFromCatalog = useCallback(
    (constellation: ConstellationDef) => {
      slewToYawPitch(constellation.centerYaw, constellation.centerPitch, constellation.name);
      if (window.innerWidth < 768) {
        setCatalogOpen(false);
      }
    },
    [slewToYawPitch]
  );

  const handleCenterLockedStar = useCallback(
    (star: StarEntry) => {
      slewToYawPitch(star.yaw, star.pitch, star.name);
    },
    [slewToYawPitch]
  );

  // Main 60fps Sky Rendering & 3x3 Matrix Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastInspectorUpdate = 0;

    const frame = (nowMs: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = rect.width;
      const h = rect.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Update target camera matrix from gyro sensor fusion OR drag/pan angles
      if (hasGyroDataRef.current && latestSensorMatrixRef.current) {
        const dragRot = mat3Multiply(
          rotAxisAngle(0, 1, 0, dragYawDeltaRef.current),
          rotAxisAngle(1, 0, 0, dragPitchDeltaRef.current)
        );
        targetCamMatrixRef.current = mat3Multiply(
          mat3Multiply(calibrationMatrixRef.current, latestSensorMatrixRef.current),
          dragRot
        );
      } else {
        const yawMat = rotAxisAngle(0, 1, 0, -targetYawRef.current);
        const pitchMat = rotAxisAngle(1, 0, 0, targetPitchRef.current);
        targetCamMatrixRef.current = mat3Multiply(yawMat, pitchMat);
      }

      const smooth = reducedMotion ? 0.5 : 0.16;
      currentCamMatrixRef.current = lerpMatrix(
        currentCamMatrixRef.current,
        targetCamMatrixRef.current,
        smooth
      );

      // Smooth FOV zoom
      fovScaleRef.current += (targetFovScaleRef.current - fovScaleRef.current) * 0.18;

      // Derive forward look vector in world space for compass & telemetry
      const { azDeg, altDeg } = getCameraAzAlt(currentCamMatrixRef.current);
      headingDegRef.current = azDeg;
      pitchDegRef.current = altDeg;

      if (telemetryRef.current || mobileTelemetryRef.current) {
        const azInt = Math.round(wrapDegrees(azDeg)) % 360;
        const altInt = Math.round(altDeg);
        const cardinal = cardinalFromAzimuth(azInt);
        const formatted = `AZ ${String(azInt).padStart(3, '0')}° ${cardinal} · ALT ${altInt >= 0 ? '+' : ''}${String(altInt).padStart(2, '0')}°`;
        if (telemetryRef.current) telemetryRef.current.textContent = formatted;
        if (mobileTelemetryRef.current) mobileTelemetryRef.current.textContent = formatted;
      }

      // Update inspector live relative offset at ~12Hz to avoid unnecessary re-renders
      const lockedId = lockedStarIdRef.current;
      if (lockedId && nowMs - lastInspectorUpdate > 85) {
        const star = STAR_MAP[lockedId];
        if (star) {
          const { relAzDeg, relAltDeg } = computeStarRelativeAzAlt(
            star.yaw,
            star.pitch,
            currentCamMatrixRef.current
          );
          setInspectorOffset({ relAzDeg, relAltDeg });
        }
        lastInspectorUpdate = nowMs;
      }

      hitTargetsRef.current = renderSkyFrame(ctx, {
        width: w,
        height: h,
        timeSec: nowMs * 0.001,
        camMatrix: currentCamMatrixRef.current,
        fovScale: fovScaleRef.current,
        isArMode: isArModeRef.current,
        hasCameraFeed: hasCameraFeedRef.current,
        showCelestialGrid: showGridRef.current,
        showConstellationArt: showArtRef.current,
        isNightVision: nightVisionRef.current,
        lockedStarId: lockedId,
        hoveredStarId: hoveredStarIdRef.current,
        reducedMotion,
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  // Cleanup camera & sensor listeners on unmount
  useEffect(() => {
    return () => {
      unbindGyroListeners();
      stopCamera();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [unbindGyroListeners, stopCamera]);

  // Keyboard shortcuts for observatory ergonomics
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') target.blur();
        return;
      }
      if (e.key === 'Escape') {
        if (catalogOpen) setCatalogOpen(false);
        else if (lockedStarId) setLockedStarId(null);
      } else if (e.key === 'r' || e.key === 'R') {
        recenterArView();
      } else if (e.key === 'g' || e.key === 'G') {
        setShowCelestialGrid((v) => !v);
      } else if (e.key === 'a' || e.key === 'A') {
        setShowConstellationArt((v) => !v);
      } else if (e.key === 'n' || e.key === 'N') {
        setIsNightVision((v) => !v);
      } else if (e.key === 'c' || e.key === 'C') {
        setCatalogOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catalogOpen, lockedStarId, recenterArView]);

  // Pointer hit-testing helper
  const findStarAtPoint = useCallback((clientX: number, clientY: number): StarEntry | null => {
    const hits = hitTargetsRef.current;
    let best: StarEntry | null = null;
    let bestDist = Infinity;
    for (const h of hits) {
      const d = Math.hypot(clientX - h.x, clientY - h.y);
      if (d <= h.hitRadius && d < bestDist) {
        best = h.star;
        bestDist = d;
      }
    }
    return best;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const state = pointerStateRef.current;
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (state.pointers.size === 2) {
      const pts = Array.from(state.pointers.values());
      state.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      state.pinchStartFov = targetFovScaleRef.current;
      state.moved = true;
      return;
    }

    state.active = true;
    state.moved = false;
    state.startX = e.clientX;
    state.startY = e.clientY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = pointerStateRef.current;
    if (state.pointers.has(e.pointerId)) {
      state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger touch pinch zoom
    if (state.pointers.size === 2) {
      const pts = Array.from(state.pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const ratio = dist / state.pinchStartDist;
      const next = Math.max(0.62, Math.min(1.65, state.pinchStartFov * ratio));
      targetFovScaleRef.current = next;
      setFovDisplay(Math.round(52 / next));
      return;
    }

    if (state.active) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      if (Math.hypot(e.clientX - state.startX, e.clientY - state.startY) > 4) {
        state.moved = true;
        if (!hasInteracted) setHasInteracted(true);
      }

      const sensitivity = 0.0038 / Math.max(0.7, fovScaleRef.current);
      if (hasGyroDataRef.current) {
        // Fine manual offset on top of world-locked gyro matrix
        dragYawDeltaRef.current = wrapAngle(dragYawDeltaRef.current - dx * sensitivity);
        dragPitchDeltaRef.current = Math.max(
          -0.85,
          Math.min(0.85, dragPitchDeltaRef.current + dy * sensitivity)
        );
      } else {
        targetYawRef.current = wrapAngle(targetYawRef.current - dx * sensitivity);
        targetPitchRef.current = Math.max(
          -1.15,
          Math.min(1.15, targetPitchRef.current + dy * sensitivity)
        );
      }

      state.lastX = e.clientX;
      state.lastY = e.clientY;
      hoveredStarIdRef.current = null;
      if (tooltip) setTooltip(null);
      return;
    }

    // Desktop hover tooltip
    if (window.innerWidth >= 768) {
      const hit = findStarAtPoint(e.clientX, e.clientY);
      hoveredStarIdRef.current = hit ? hit.id : null;
      if (hit) {
        setTooltip({ star: hit, x: e.clientX, y: e.clientY });
      } else if (tooltip) {
        setTooltip(null);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = pointerStateRef.current;
    const wasTap = state.active && !state.moved && state.pointers.size === 1;
    state.pointers.delete(e.pointerId);
    if (state.pointers.size === 0) {
      state.active = false;
    }

    if (wasTap) {
      const hit = findStarAtPoint(e.clientX, e.clientY);
      if (hit) {
        setHasInteracted(true);
        setLockedStarId((prev) => (prev === hit.id ? null : hit.id));
        const { relAzDeg, relAltDeg } = computeStarRelativeAzAlt(
          hit.yaw,
          hit.pitch,
          currentCamMatrixRef.current
        );
        setInspectorOffset({ relAzDeg, relAltDeg });
      } else {
        setLockedStarId(null);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = -e.deltaY * 0.0012;
    const next = Math.max(0.62, Math.min(1.65, targetFovScaleRef.current + delta));
    targetFovScaleRef.current = next;
    setFovDisplay(Math.round(52 / next));
  };

  const lockedStar = lockedStarId ? STAR_MAP[lockedStarId] ?? null : null;

  return (
    <main className="relative w-screen h-screen overflow-hidden select-none bg-[var(--obs-bg)]">
      {/* Live Rear Camera Passthrough Feed (visible only when AR camera stream is active) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
          hasCameraFeed ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } ${isNightVision ? 'ar-video-night' : 'ar-video-normal'}`}
      />

      {/* World-Locked High-DPI Sky Sphere Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          hoveredStarIdRef.current = null;
          setTooltip(null);
        }}
        onWheel={handleWheel}
        aria-label="Interactive AR celestial sky sphere showing Pisces, Capricornus, Aquarius, and Pegasus"
        className={`absolute inset-0 w-full h-full block touch-none ${
          tooltip ? 'cursor-pointer' : 'cursor-crosshair'
        }`}
      />

      {/* Top Observatory Header & Live AR Compass Tape */}
      <header className="fixed top-0 left-0 right-0 z-20 pointer-events-none px-4 sm:px-6 pt-3 sm:pt-4">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Clean single-line Brand Wordmark */}
          <h1 className="pointer-events-auto font-display text-[22px] sm:text-[26px] font-semibold tracking-[0.04em] text-[var(--obs-text)] leading-none whitespace-nowrap shrink-0">
            Astrometry
          </h1>

          {/* Zone 2: Desktop Centered Live AR Telemetry & Compass Tape */}
          <div className="hidden md:flex flex-col items-center gap-1.5 flex-1 max-w-[440px] pointer-events-auto">
            <div className="flex items-center gap-2.5 text-[10.5px] font-mono-tabular tracking-[0.12em] text-[var(--obs-text)]">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                  hasGyroData
                    ? isNightVision
                      ? 'bg-red-400 shadow-[0_0_8px_#f87171]'
                      : 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : isNightVision
                      ? 'bg-red-400/50'
                      : 'bg-amber-300/75'
                }`}
                aria-hidden="true"
              />
              <span ref={telemetryRef}>AZ 000° N · ALT +08°</span>
              <span className="opacity-35" aria-hidden="true">·</span>
              <span
                className={`text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap ${
                  hasGyroData
                    ? isNightVision
                      ? 'text-red-200'
                      : 'text-emerald-300'
                    : isNightVision
                      ? 'text-red-300/80'
                      : 'text-amber-200/90'
                }`}
              >
                {sensorModeLabel}
              </span>
            </div>

            <div className="obs-panel rounded-lg w-full h-7 overflow-hidden">
              <CompassTape
                headingDegRef={headingDegRef}
                isNightVision={isNightVision}
                lockedStarId={lockedStarId}
              />
            </div>
          </div>

          {/* Zone 3: Single Primary Action */}
          <div className="pointer-events-auto flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleArMode}
              aria-pressed={isArMode}
              className={`obs-focus h-9 sm:h-10 px-3.5 sm:px-4 rounded-lg inline-flex items-center gap-2 text-[12px] sm:text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isArMode
                  ? isNightVision
                    ? 'bg-red-600/30 border border-red-400/55 text-red-100 hover:bg-red-600/40'
                    : 'bg-sky-400/20 border border-sky-300/50 text-sky-50 hover:bg-sky-400/28'
                  : 'obs-panel-strong text-[var(--obs-text)] hover:bg-white/10'
              }`}
            >
              {isArMode ? (
                <>
                  <CameraOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Exit AR</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span>AR Camera</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Compact Telemetry & Compass Strip */}
        <div className="md:hidden mt-2.5 flex flex-col items-center gap-1 pointer-events-auto">
          <div className="flex items-center gap-2 text-[10px] font-mono-tabular tracking-[0.1em] text-[var(--obs-text)]">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                hasGyroData
                  ? isNightVision
                    ? 'bg-red-400'
                    : 'bg-emerald-400'
                  : isNightVision
                    ? 'bg-red-400/50'
                    : 'bg-amber-300/75'
              }`}
              aria-hidden="true"
            />
            <span ref={mobileTelemetryRef}>AZ 000° N · ALT +08°</span>
            <span className="opacity-35" aria-hidden="true">·</span>
            <span>{sensorModeLabel}</span>
          </div>
          <div className="obs-panel rounded-lg w-full max-w-[340px] h-6 overflow-hidden">
            <CompassTape
              headingDegRef={headingDegRef}
              isNightVision={isNightVision}
              lockedStarId={lockedStarId}
            />
          </div>
        </div>
      </header>

      {/* Ephemeral Status Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[102px] md:top-[84px] left-1/2 -translate-x-1/2 z-30 pointer-events-none"
        >
          <div className="obs-panel-strong animate-obs-in px-3.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[var(--obs-text)] whitespace-nowrap">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Desktop Hover Tooltip */}
      {tooltip && tooltip.star.id !== lockedStarId && (
        <div
          style={{
            transform: `translate(${Math.min(window.innerWidth - 200, tooltip.x + 16)}px, ${Math.max(88, tooltip.y - 12)}px)`,
          }}
          className="fixed top-0 left-0 z-20 pointer-events-none hidden md:block"
        >
          <div className="obs-panel-strong rounded-lg px-3 py-2 min-w-[148px]">
            <div className="flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: isNightVision ? '#f87171' : tooltip.star.color }}
              />
              <span className="text-[12.5px] font-semibold text-[var(--obs-text)]">
                {tooltip.star.name}
              </span>
            </div>
            <div className="text-[10.5px] font-mono-tabular text-[var(--obs-text-muted)] mt-0.5">
              {tooltip.star.bayer} · {tooltip.star.magnitude.toFixed(2)}m
            </div>
          </div>
        </div>
      )}

      {/* Locked Star Precision Inspector */}
      {lockedStar && (
        <div className="fixed bottom-[76px] sm:bottom-[82px] left-4 sm:left-6 z-20 pointer-events-none">
          <StarInspector
            star={lockedStar}
            liveRelAzDeg={inspectorOffset.relAzDeg}
            liveRelAltDeg={inspectorOffset.relAltDeg}
            isNightVision={isNightVision}
            onCenter={handleCenterLockedStar}
            onClose={() => setLockedStarId(null)}
          />
        </div>
      )}

      {/* Bottom Precision Instrument Toolbar */}
      <nav
        aria-label="Observatory controls"
        className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-1.5rem)]"
      >
        <div className="obs-panel-strong rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto">
          <ToolbarButton
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            label="Recenter"
            onClick={recenterArView}
            title="Recenter & calibrate view (R)"
            isNightVision={isNightVision}
          />
          <ToolbarDivider />
          <ToolbarButton
            icon={<Grid className="w-3.5 h-3.5" />}
            label="Grid"
            active={showCelestialGrid}
            onClick={() => setShowCelestialGrid((v) => !v)}
            title="Toggle celestial grid (G)"
            isNightVision={isNightVision}
          />
          <ToolbarButton
            icon={<Shapes className="w-3.5 h-3.5" />}
            label="Artwork"
            active={showConstellationArt}
            onClick={() => setShowConstellationArt((v) => !v)}
            title="Toggle constellation artwork (A)"
            isNightVision={isNightVision}
          />
          <ToolbarButton
            icon={isNightVision ? <SunMedium className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            label="Night"
            active={isNightVision}
            onClick={() => {
              setIsNightVision((v) => {
                const next = !v;
                showToast(next ? 'Red night-vision mode enabled' : 'Standard observatory palette restored');
                return next;
              });
            }}
            title="Toggle red night vision (N)"
            isNightVision={isNightVision}
          />
          <ToolbarDivider />
          <ToolbarButton
            icon={<Telescope className="w-3.5 h-3.5" />}
            label="Catalog"
            active={catalogOpen}
            onClick={() => setCatalogOpen((v) => !v)}
            title="Open star catalog (C)"
            isNightVision={isNightVision}
          />
        </div>
      </nav>

      {/* Quiet bottom-right orientation hint & FOV readout (desktop only) */}
      <div className="hidden lg:flex items-center gap-3 fixed bottom-6 right-6 z-10 pointer-events-none text-[11px] font-mono-tabular text-[var(--obs-text-muted)]">
        <span className={`transition-opacity duration-700 ${hasInteracted ? 'opacity-0' : 'opacity-80'}`}>
          Drag to pan · Scroll to zoom · Click star to lock
        </span>
        <span className="flex items-center gap-1.5 opacity-80">
          <Compass className="w-3.5 h-3.5" />
          <span>FOV {fovDisplay}°</span>
        </span>
      </div>

      {/* Sky Catalog Slide-Over Drawer */}
      <CatalogDrawer
        open={catalogOpen}
        lockedStarId={lockedStarId}
        isNightVision={isNightVision}
        onClose={() => setCatalogOpen(false)}
        onSelectStar={handleSelectStarFromCatalog}
        onSelectConstellation={handleSelectConstellationFromCatalog}
      />
    </main>
  );
}

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
  title?: string;
  isNightVision: boolean;
}

function ToolbarButton({
  icon,
  label,
  active = false,
  onClick,
  title,
  isNightVision,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={`obs-focus h-9 sm:h-10 px-3 sm:px-3.5 rounded-lg inline-flex items-center gap-1.5 text-[11.5px] sm:text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
        active
          ? isNightVision
            ? 'bg-red-500/24 text-red-100 border border-red-400/40'
            : 'bg-sky-300/14 text-[var(--obs-text)] border border-[var(--obs-border-strong)]'
          : 'text-[var(--obs-text-muted)] border border-transparent hover:text-[var(--obs-text)] hover:bg-white/[0.06]'
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function ToolbarDivider() {
  return <span className="w-px h-5 bg-[var(--obs-border)] mx-0.5 shrink-0" aria-hidden="true" />;
}
