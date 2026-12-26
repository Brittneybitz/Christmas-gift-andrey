import {
  BACKGROUND_STARS,
  CONSTELLATIONS,
  ECLIPTIC_POINTS,
  STAR_MAP,
  STARS,
  type StarEntry,
} from '../data/starCatalog';
import {
  mat3Transpose,
  projectSkyPoint,
  skyAnglesToWorldVec,
  type Mat3,
  type ProjectedPoint,
} from './skyMath';

export interface RenderOptions {
  width: number;
  height: number;
  timeSec: number;
  camMatrix: Mat3;
  fovScale: number;
  isArMode: boolean;
  hasCameraFeed: boolean;
  showCelestialGrid: boolean;
  showConstellationArt: boolean;
  isNightVision: boolean;
  lockedStarId: string | null;
  hoveredStarId: string | null;
  reducedMotion: boolean;
}

export interface ScreenStarHit {
  star: StarEntry;
  x: number;
  y: number;
  hitRadius: number;
}

/**
 * Helper to draw a smooth polyline (open or closed) through projected points,
 * lifting the pen whenever a point falls behind the camera plane.
 */
function strokeProjectedCurve(
  ctx: CanvasRenderingContext2D,
  pts: ProjectedPoint[],
  closed = false
): void {
  const segments: ProjectedPoint[][] = [];
  let current: ProjectedPoint[] = [];

  for (const p of pts) {
    if (p.visible) {
      current.push(p);
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  }
  if (current.length > 0) segments.push(current);

  const canClose = closed && segments.length === 1 && segments[0].length > 2;

  for (const seg of segments) {
    if (seg.length < 2) continue;
    ctx.beginPath();

    if (canClose) {
      const last = seg[seg.length - 1];
      const first = seg[0];
      ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
      for (let i = 0; i < seg.length; i++) {
        const curr = seg[i];
        const next = seg[(i + 1) % seg.length];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
      }
      ctx.closePath();
    } else {
      ctx.moveTo(seg[0].x, seg[0].y);
      if (seg.length === 2) {
        ctx.lineTo(seg[1].x, seg[1].y);
      } else {
        for (let i = 1; i < seg.length - 1; i++) {
          const midX = (seg[i].x + seg[i + 1].x) * 0.5;
          const midY = (seg[i].y + seg[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(seg[i].x, seg[i].y, midX, midY);
        }
        const tail = seg[seg.length - 1];
        ctx.lineTo(tail.x, tail.y);
      }
    }
    ctx.stroke();
  }
}

function drawSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  worldToCam: Mat3,
  fovScale: number,
  opts: RenderOptions
): void {
  const { isNightVision, hasCameraFeed } = opts;

  if (hasCameraFeed) {
    // Subtle dark scrim over live camera feed so stars & astrometry remain razor legible
    const scrim = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    if (isNightVision) {
      scrim.addColorStop(0, 'rgba(18, 2, 4, 0.28)');
      scrim.addColorStop(1, 'rgba(8, 1, 2, 0.62)');
    } else {
      scrim.addColorStop(0, 'rgba(4, 9, 18, 0.24)');
      scrim.addColorStop(1, 'rgba(2, 5, 12, 0.58)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  // Determine vertical orientation of horizon in screen space for natural zenith-to-horizon glow
  const zenithProj = projectSkyPoint(0, Math.PI * 0.499, worldToCam, w, h, fovScale);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (isNightVision) {
    bg.addColorStop(0, '#050101');
    bg.addColorStop(0.55, '#0b0203');
    bg.addColorStop(1, '#190406');
  } else {
    bg.addColorStop(0, '#03060c');
    bg.addColorStop(0.45, '#060c18');
    bg.addColorStop(0.82, '#0b1426');
    bg.addColorStop(1, '#111d33');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Deep-sky subtle radial luminosity behind the zenith / showcase region
  const coreX = zenithProj.visible ? Math.max(0, Math.min(w, zenithProj.x)) : w * 0.5;
  const coreY = zenithProj.visible ? Math.max(0, Math.min(h * 0.5, zenithProj.y)) : h * 0.22;
  const skyDome = ctx.createRadialGradient(coreX, coreY, 0, coreX, coreY, Math.max(w, h) * 0.78);
  if (isNightVision) {
    skyDome.addColorStop(0, 'rgba(90, 12, 16, 0.14)');
    skyDome.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    skyDome.addColorStop(0, 'rgba(34, 64, 112, 0.18)');
    skyDome.addColorStop(0.6, 'rgba(18, 36, 68, 0.08)');
    skyDome.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = skyDome;
  ctx.fillRect(0, 0, w, h);

  // Subtle Milky Way dust clouds anchored in 3D sky space
  ctx.save();
  const cloudCount = 18;
  for (let i = 0; i < cloudCount; i++) {
    const yaw = -Math.PI + (i / cloudCount) * Math.PI * 2;
    const pitch = Math.sin(yaw + 0.65) * 0.62;
    const p = projectSkyPoint(yaw, pitch, worldToCam, w, h, fovScale);
    if (!p.visible || p.x < -380 || p.x > w + 380 || p.y < -380 || p.y > h + 380) continue;

    const r = Math.min(w, h) * (0.28 + (i % 3) * 0.07) * (fovScale / 0.92);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    if (isNightVision) {
      g.addColorStop(0, 'rgba(140, 22, 26, 0.065)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      g.addColorStop(0, i % 2 === 0 ? 'rgba(96, 138, 206, 0.062)' : 'rgba(196, 178, 152, 0.036)');
      g.addColorStop(0.55, 'rgba(56, 86, 146, 0.024)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCelestialGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  worldToCam: Mat3,
  fovScale: number,
  isNightVision: boolean,
  hasCameraFeed: boolean
): void {
  const gridAlpha = hasCameraFeed ? 0.22 : 0.14;
  const lineColor = isNightVision
    ? `rgba(248, 113, 113, ${gridAlpha})`
    : `rgba(147, 197, 253, ${gridAlpha})`;
  const horizonColor = isNightVision
    ? `rgba(248, 113, 113, ${hasCameraFeed ? 0.5 : 0.36})`
    : `rgba(125, 211, 252, ${hasCameraFeed ? 0.48 : 0.32})`;

  ctx.save();
  ctx.lineWidth = 1;

  // Altitude circles (-30°, 0°, 15°, 30°, 45°, 60°, 75°)
  const altLevels = [-30, 0, 15, 30, 45, 60, 75];
  for (const deg of altLevels) {
    const pitch = (deg * Math.PI) / 180;
    const isHorizon = deg === 0;
    ctx.strokeStyle = isHorizon ? horizonColor : lineColor;
    ctx.lineWidth = isHorizon ? 1.25 : 0.85;
    if (!isHorizon && deg < 0) ctx.setLineDash([4, 6]);
    else ctx.setLineDash([]);

    const pts: ProjectedPoint[] = [];
    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const yaw = -Math.PI + (i / steps) * Math.PI * 2;
      pts.push(projectSkyPoint(yaw, pitch, worldToCam, w, h, fovScale));
    }
    strokeProjectedCurve(ctx, pts, false);
  }

  // Azimuth meridian lines every 30°
  ctx.setLineDash([]);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 0.8;
  for (let az = 0; az < 360; az += 30) {
    const yaw = (az * Math.PI) / 180;
    const pts: ProjectedPoint[] = [];
    for (let alt = -60; alt <= 84; alt += 4) {
      pts.push(projectSkyPoint(yaw, (alt * Math.PI) / 180, worldToCam, w, h, fovScale));
    }
    strokeProjectedCurve(ctx, pts, false);
  }

  // Ecliptic golden dashed line passing through Pisces & Capricornus
  ctx.strokeStyle = isNightVision
    ? 'rgba(239, 68, 68, 0.32)'
    : 'rgba(233, 194, 120, 0.28)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([6, 8]);
  const eclipticPts = ECLIPTIC_POINTS.map(([yaw, pitch]) =>
    projectSkyPoint(yaw, pitch, worldToCam, w, h, fovScale)
  );
  strokeProjectedCurve(ctx, eclipticPts, false);
  ctx.setLineDash([]);

  // World-locked cardinal compass markers along the horizon (0° altitude)
  const cardinals: Array<{ label: string; azDeg: number; major: boolean }> = [
    { label: 'N', azDeg: 0, major: true },
    { label: 'NE', azDeg: 45, major: false },
    { label: 'E', azDeg: 90, major: true },
    { label: 'SE', azDeg: 135, major: false },
    { label: 'S', azDeg: 180, major: true },
    { label: 'SW', azDeg: 225, major: false },
    { label: 'W', azDeg: 270, major: true },
    { label: 'NW', azDeg: 315, major: false },
  ];

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of cardinals) {
    const p = projectSkyPoint((c.azDeg * Math.PI) / 180, 0, worldToCam, w, h, fovScale);
    if (!p.visible || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;

    ctx.strokeStyle = isNightVision ? 'rgba(248, 113, 113, 0.55)' : 'rgba(186, 214, 248, 0.45)';
    ctx.lineWidth = c.major ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - (c.major ? 6 : 4));
    ctx.lineTo(p.x, p.y + (c.major ? 6 : 4));
    ctx.stroke();

    ctx.font = c.major
      ? '600 11px "IBM Plex Mono", monospace'
      : '500 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = isNightVision
      ? c.major ? 'rgba(254, 202, 202, 0.85)' : 'rgba(248, 113, 113, 0.55)'
      : c.major ? 'rgba(233, 194, 120, 0.88)' : 'rgba(186, 214, 248, 0.52)';
    ctx.fillText(c.label, p.x, p.y + (c.major ? 18 : 15));
  }

  // Altitude degree markers along North & East meridians
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = isNightVision ? 'rgba(248, 113, 113, 0.48)' : 'rgba(148, 184, 224, 0.45)';
  for (const deg of [15, 30, 45, 60]) {
    const p = projectSkyPoint(0, (deg * Math.PI) / 180, worldToCam, w, h, fovScale);
    if (!p.visible || p.x < 10 || p.x > w - 10 || p.y < 60 || p.y > h - 60) continue;
    ctx.fillText(`+${deg}°`, p.x + 18, p.y);
  }

  ctx.restore();
}

function drawBackgroundStars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  worldToCam: Mat3,
  fovScale: number,
  timeSec: number,
  isNightVision: boolean,
  reducedMotion: boolean
): void {
  ctx.save();
  for (let i = 0; i < BACKGROUND_STARS.length; i++) {
    const s = BACKGROUND_STARS[i];
    const p = projectSkyPoint(s.yaw, s.pitch, worldToCam, w, h, fovScale);
    if (!p.visible || p.x < -8 || p.x > w + 8 || p.y < -8 || p.y > h + 8) continue;

    const twinkle = reducedMotion
      ? 1
      : 0.78 + 0.22 * Math.sin(timeSec * s.twinkleSpeed + s.twinklePhase);
    const alpha = s.alpha * twinkle;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = isNightVision ? '#ef4444' : s.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawConstellationArt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  worldToCam: Mat3,
  fovScale: number,
  isNightVision: boolean,
  lockedConstellationId: string | null
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const c of CONSTELLATIONS) {
    const isFocused = lockedConstellationId === null || lockedConstellationId === c.id;
    const baseOpacity = isFocused ? 0.34 : 0.14;

    for (const art of c.artPaths) {
      const pts = art.points.map(([yaw, pitch]) =>
        projectSkyPoint(yaw, pitch, worldToCam, w, h, fovScale)
      );
      const anyVisible = pts.some((p) => p.visible && p.x >= -200 && p.x <= w + 200 && p.y >= -200 && p.y <= h + 200);
      if (!anyVisible) continue;

      const emphasis = art.emphasis ?? 0.8;
      ctx.strokeStyle = isNightVision
        ? `rgba(248, 113, 113, ${baseOpacity * emphasis})`
        : c.id === 'capricornus'
          ? `rgba(233, 194, 120, ${baseOpacity * emphasis})`
          : `rgba(147, 197, 253, ${baseOpacity * emphasis})`;
      ctx.lineWidth = 1.15 * emphasis;
      if (art.dashed) ctx.setLineDash([4, 5]);
      else ctx.setLineDash([]);

      // Soft delicate interior fill for closed copperplate shapes
      if (art.closed && pts.every((p) => p.visible)) {
        ctx.save();
        ctx.fillStyle = isNightVision
          ? `rgba(239, 68, 68, ${0.03 * emphasis})`
          : c.id === 'capricornus'
            ? `rgba(233, 194, 120, ${0.035 * emphasis})`
            : `rgba(125, 211, 252, ${0.03 * emphasis})`;
        ctx.beginPath();
        const last = pts[pts.length - 1];
        const first = pts[0];
        ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
        for (let i = 0; i < pts.length; i++) {
          const curr = pts[i];
          const next = pts[(i + 1) % pts.length];
          ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      strokeProjectedCurve(ctx, pts, art.closed);
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawConstellationLinesAndLabels(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  worldToCam: Mat3,
  fovScale: number,
  isNightVision: boolean,
  starProjMap: Map<string, ProjectedPoint>,
  lockedConstellationId: string | null
): void {
  ctx.save();
  ctx.lineCap = 'round';

  for (const c of CONSTELLATIONS) {
    const isFocused = lockedConstellationId === null || lockedConstellationId === c.id;
    const isShowcase = c.id === 'pisces' || c.id === 'capricornus';

    const lineAlpha = isFocused
      ? isShowcase ? 0.56 : 0.34
      : 0.16;

    // Pass 1: subtle luminous halo stroke
    ctx.strokeStyle = isNightVision
      ? `rgba(239, 68, 68, ${lineAlpha * 0.22})`
      : c.id === 'capricornus'
        ? `rgba(233, 194, 120, ${lineAlpha * 0.2})`
        : `rgba(125, 211, 252, ${lineAlpha * 0.2})`;
    ctx.lineWidth = 3.2;

    for (const [fromId, toId] of c.edges) {
      const a = starProjMap.get(fromId);
      const b = starProjMap.get(toId);
      if (!a || !b || (!a.visible && !b.visible)) continue;
      if (!a.visible || !b.visible) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Pass 2: crisp astrometric hairline
    ctx.strokeStyle = isNightVision
      ? `rgba(252, 165, 165, ${lineAlpha})`
      : c.id === 'capricornus'
        ? `rgba(243, 212, 148, ${lineAlpha})`
        : `rgba(186, 224, 255, ${lineAlpha})`;
    ctx.lineWidth = isShowcase ? 1.05 : 0.85;

    for (const [fromId, toId] of c.edges) {
      const a = starProjMap.get(fromId);
      const b = starProjMap.get(toId);
      if (!a || !b || !a.visible || !b.visible) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Refined Atlas Serif Constellation Title
    const center = projectSkyPoint(c.centerYaw, c.centerPitch, worldToCam, w, h, fovScale);
    if (center.visible && center.x > -80 && center.x < w + 80 && center.y > 40 && center.y < h - 40) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const titleSize = isShowcase ? 20 : 15;
      ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.letterSpacing = '0.22em';

      // Soft dark halo text stroke for crisp legibility over star dust
      ctx.strokeStyle = isNightVision ? 'rgba(10, 1, 2, 0.72)' : 'rgba(4, 8, 16, 0.75)';
      ctx.lineWidth = 4;
      ctx.strokeText(c.name.toUpperCase(), center.x, center.y - 4);

      ctx.fillStyle = isNightVision
        ? `rgba(254, 202, 202, ${isFocused ? (isShowcase ? 0.86 : 0.56) : 0.3})`
        : isShowcase
          ? `rgba(238, 244, 252, ${isFocused ? 0.88 : 0.36})`
          : `rgba(186, 214, 248, ${isFocused ? 0.56 : 0.25})`;
      ctx.fillText(c.name.toUpperCase(), center.x, center.y - 4);

      ctx.font = `italic 500 ${isShowcase ? 12.5 : 10.5}px "Cormorant Garamond", Georgia, serif`;
      ctx.letterSpacing = '0.08em';
      ctx.fillStyle = isNightVision
        ? `rgba(248, 113, 113, ${isFocused ? 0.62 : 0.25})`
        : c.id === 'capricornus'
          ? `rgba(233, 194, 120, ${isFocused ? 0.72 : 0.28})`
          : `rgba(147, 197, 253, ${isFocused ? 0.68 : 0.28})`;
      ctx.fillText(c.latinSubtitle, center.x, center.y + (isShowcase ? 12 : 10));
      ctx.letterSpacing = '0px';
    }
  }

  ctx.restore();
}

function drawReticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  timeSec: number,
  isNightVision: boolean,
  isLocked: boolean,
  reducedMotion: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  const color = isNightVision
    ? isLocked ? 'rgba(254, 202, 202, 0.92)' : 'rgba(248, 113, 113, 0.6)'
    : isLocked ? 'rgba(233, 194, 120, 0.92)' : 'rgba(125, 211, 252, 0.65)';

  ctx.strokeStyle = color;
  ctx.lineWidth = isLocked ? 1.3 : 1;

  // Rotating outer broken vernier ring
  const spin = reducedMotion || !isLocked ? 0 : timeSec * 0.42;
  ctx.save();
  ctx.rotate(spin);
  for (let i = 0; i < 4; i++) {
    const start = i * (Math.PI * 0.5) + 0.28;
    const end = (i + 1) * (Math.PI * 0.5) - 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp stationary cardinal ticks
  const tickInner = radius + 3;
  const tickOuter = radius + (isLocked ? 9 : 6);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * tickInner, Math.sin(a) * tickInner);
    ctx.lineTo(Math.cos(a) * tickOuter, Math.sin(a) * tickOuter);
    ctx.stroke();
  }

  ctx.restore();
}

function drawOffscreenTargetIndicator(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  star: StarEntry,
  worldToCam: Mat3,
  isNightVision: boolean
): void {
  const worldVec = skyAnglesToWorldVec(star.yaw, star.pitch);
  const cv = [
    worldToCam[0] * worldVec[0] + worldToCam[1] * worldVec[1] + worldToCam[2] * worldVec[2],
    worldToCam[3] * worldVec[0] + worldToCam[4] * worldVec[1] + worldToCam[5] * worldVec[2],
    worldToCam[6] * worldVec[0] + worldToCam[7] * worldVec[1] + worldToCam[8] * worldVec[2],
  ];

  // Angle from screen center toward star in camera X-Y plane
  let dx = cv[0];
  let dy = -cv[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    dx = 1;
    dy = 0;
  } else {
    dx /= len;
    dy /= len;
  }

  // Exact angular separation from current look axis (-Z)
  const sepRad = Math.acos(Math.max(-1, Math.min(1, -cv[2])));
  const sepDeg = Math.round((sepRad * 180) / Math.PI);

  const marginX = 56;
  const marginTop = 122;
  const marginBottom = 104;
  const cx = w * 0.5;
  const cy = h * 0.5;

  const halfW = Math.max(40, cx - marginX);
  const maxYUp = Math.max(40, cy - marginTop);
  const maxYDown = Math.max(40, h - marginBottom - cy);
  const halfH = dy < 0 ? maxYUp : maxYDown;

  const tX = Math.abs(dx) > 1e-4 ? halfW / Math.abs(dx) : Infinity;
  const tY = Math.abs(dy) > 1e-4 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(tX, tY);

  const px = cx + dx * t;
  const py = cy + dy * t;
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(px, py);

  // Clean directional chevron
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = isNightVision ? '#fecaca' : '#e9c278';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(2, 0);
  ctx.lineTo(-6, 6);
  ctx.stroke();
  ctx.restore();

  // Compact unboxed bearing label
  const labelOffset = 18;
  const lx = -dx * labelOffset;
  const ly = -dy * labelOffset;
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  ctx.textAlign = dx > 0.35 ? 'right' : dx < -0.35 ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isNightVision ? 'rgba(254, 202, 202, 0.9)' : 'rgba(233, 194, 120, 0.92)';
  ctx.fillText(`${star.name} · ${sepDeg}°`, lx, ly);

  ctx.restore();
}

export function renderSkyFrame(
  ctx: CanvasRenderingContext2D,
  opts: RenderOptions
): ScreenStarHit[] {
  const {
    width: w,
    height: h,
    timeSec,
    camMatrix,
    fovScale,
    showCelestialGrid,
    showConstellationArt,
    isNightVision,
    lockedStarId,
    hoveredStarId,
    isArMode,
    hasCameraFeed,
    reducedMotion,
  } = opts;

  ctx.clearRect(0, 0, w, h);

  const worldToCam = mat3Transpose(camMatrix);
  const lockedStar = lockedStarId ? STAR_MAP[lockedStarId] ?? null : null;
  const lockedConstellationId = lockedStar ? lockedStar.constellationId : null;

  // 1. Sky dome backdrop & Milky Way luminosity
  drawSkyBackdrop(ctx, w, h, worldToCam, fovScale, opts);

  // 2. Background procedural starfield
  drawBackgroundStars(ctx, w, h, worldToCam, fovScale, timeSec, isNightVision, reducedMotion);

  // 3. Celestial Alt-Az grid, horizon & ecliptic
  if (showCelestialGrid) {
    drawCelestialGrid(ctx, w, h, worldToCam, fovScale, isNightVision, hasCameraFeed);
  }

  // 4. Engraved constellation artwork overlay
  if (showConstellationArt) {
    drawConstellationArt(ctx, w, h, worldToCam, fovScale, isNightVision, lockedConstellationId);
  }

  // Pre-project all catalog stars once
  const starProjMap = new Map<string, ProjectedPoint>();
  const hits: ScreenStarHit[] = [];
  for (const star of STARS) {
    const p = projectSkyPoint(star.yaw, star.pitch, worldToCam, w, h, fovScale);
    starProjMap.set(star.id, p);
  }

  // 5. Constellation connecting vectors & Atlas serif names
  drawConstellationLinesAndLabels(
    ctx,
    w,
    h,
    worldToCam,
    fovScale,
    isNightVision,
    starProjMap,
    lockedConstellationId
  );

  // 6. Catalog stars with physical halo, diffraction spikes & clean labels
  ctx.save();
  for (const star of STARS) {
    const p = starProjMap.get(star.id);
    if (!p || !p.visible || p.x < -36 || p.x > w + 36 || p.y < -36 || p.y > h + 36) continue;

    const isLocked = star.id === lockedStarId;
    const isHovered = star.id === hoveredStarId;
    const brightness = Math.max(0.45, Math.min(1.4, (5.8 - star.magnitude) / 2.2));
    const coreRadius = Math.max(1.8, (star.isPrimary ? 2.8 : 1.9) * brightness);
    const haloRadius = coreRadius * (isLocked ? 8.2 : isHovered ? 7.2 : 5.4);

    // Subtle atmospheric radial glow
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloRadius);
    if (isNightVision) {
      halo.addColorStop(0, 'rgba(254, 202, 202, 0.85)');
      halo.addColorStop(0.28, 'rgba(239, 68, 68, 0.32)');
      halo.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else {
      halo.addColorStop(0, star.color);
      halo.addColorStop(0.22, `${star.color}66`);
      halo.addColorStop(1, 'rgba(125, 211, 252, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle 4-point diffraction spikes on bright primary stars
    if (star.isPrimary || isLocked || isHovered) {
      const spikeLen = coreRadius * (isLocked ? 6.8 : 5.2);
      ctx.strokeStyle = isNightVision
        ? 'rgba(254, 202, 202, 0.48)'
        : `${star.color}70`;
      ctx.lineWidth = isLocked ? 1.15 : 0.9;
      ctx.beginPath();
      ctx.moveTo(p.x - spikeLen, p.y);
      ctx.lineTo(p.x + spikeLen, p.y);
      ctx.moveTo(p.x, p.y - spikeLen);
      ctx.lineTo(p.x, p.y + spikeLen);
      ctx.stroke();
    }

    // Bright incandescent star core
    ctx.fillStyle = isNightVision ? '#fee2e2' : '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    // Hover / lock precision targeting reticle
    if (isLocked || isHovered) {
      drawReticle(
        ctx,
        p.x,
        p.y,
        isLocked ? 21 : 16,
        timeSec,
        isNightVision,
        isLocked,
        reducedMotion
      );
    }

    // Quiet, crisp star labels for primary stars, hovered, or locked
    if (star.isPrimary || isLocked || isHovered) {
      ctx.font = isLocked
        ? '600 11.5px "Plus Jakarta Sans", sans-serif'
        : '500 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const labelX = p.x + (isLocked ? 30 : 12);
      const labelY = p.y;

      ctx.strokeStyle = isNightVision ? 'rgba(10, 1, 2, 0.8)' : 'rgba(4, 8, 16, 0.82)';
      ctx.lineWidth = 3.2;
      ctx.strokeText(star.name, labelX, labelY);

      ctx.fillStyle = isNightVision
        ? isLocked ? '#fee2e2' : 'rgba(254, 202, 202, 0.78)'
        : isLocked ? '#e9c278' : 'rgba(226, 238, 252, 0.78)';
      ctx.fillText(star.name, labelX, labelY);
    }

    hits.push({
      star,
      x: p.x,
      y: p.y,
      hitRadius: Math.max(22, coreRadius * 4.5),
    });
  }
  ctx.restore();

  // 7. Subtle center optical reticle in AR mode
  if (isArMode) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.save();
    ctx.strokeStyle = isNightVision ? 'rgba(248, 113, 113, 0.34)' : 'rgba(186, 214, 248, 0.3)';
    ctx.lineWidth = 1;
    const inner = 10;
    const outer = 20;
    ctx.beginPath();
    ctx.moveTo(cx - outer, cy);
    ctx.lineTo(cx - inner, cy);
    ctx.moveTo(cx + inner, cy);
    ctx.lineTo(cx + outer, cy);
    ctx.moveTo(cx, cy - outer);
    ctx.lineTo(cx, cy - inner);
    ctx.moveTo(cx, cy + inner);
    ctx.lineTo(cx, cy + outer);
    ctx.stroke();

    ctx.fillStyle = isNightVision ? 'rgba(248, 113, 113, 0.55)' : 'rgba(233, 194, 120, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Off-screen guidance chevron for locked star
  if (lockedStar) {
    const p = starProjMap.get(lockedStar.id);
    const onScreen = p && p.visible && p.x >= 44 && p.x <= w - 44 && p.y >= 96 && p.y <= h - 92;
    if (!onScreen) {
      drawOffscreenTargetIndicator(ctx, w, h, lockedStar, worldToCam, isNightVision);
    }
  }

  return hits;
}
