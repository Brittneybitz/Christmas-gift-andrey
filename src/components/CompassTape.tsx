import { useEffect, useRef } from 'react';
import { CAPRICORN_CENTER_YAW, PISCES_CENTER_YAW, STAR_MAP } from '../data/starCatalog';
import { wrapDegrees } from '../utils/skyMath';

interface CompassTapeProps {
  headingDegRef: React.MutableRefObject<number>;
  isNightVision: boolean;
  lockedStarId: string | null;
}

const CARDINAL_LABELS: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SW',
  270: 'W',
  315: 'NW',
};

/**
 * High-DPI scrolling precision azimuth compass tape.
 * Driven smoothly via its own RAF ref read so React never re-renders per frame.
 */
export function CompassTape({ headingDegRef, isNightVision, lockedStarId }: CompassTapeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const draw = () => {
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
      ctx.clearRect(0, 0, w, h);

      const heading = wrapDegrees(headingDegRef.current);
      const pxPerDeg = w < 260 ? 3.2 : 3.8;
      const halfSpanDeg = w / (2 * pxPerDeg) + 10;

      const startDeg = Math.floor((heading - halfSpanDeg) / 5) * 5;
      const endDeg = Math.ceil((heading + halfSpanDeg) / 5) * 5;

      // Render degree ticks & labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let d = startDeg; d <= endDeg; d += 5) {
        const delta = d - heading;
        const x = w * 0.5 + delta * pxPerDeg;
        if (x < -16 || x > w + 16) continue;

        const norm = wrapDegrees(d);
        const edgeDist = Math.abs(x - w * 0.5) / (w * 0.5);
        const fade = Math.max(0, 1 - Math.pow(edgeDist, 2.4));

        const isCardinal = norm % 45 === 0;
        const isMajor = norm % 30 === 0;
        const isMid = norm % 15 === 0;

        ctx.strokeStyle = isNightVision
          ? `rgba(248, 113, 113, ${(isMajor || isCardinal ? 0.7 : 0.3) * fade})`
          : `rgba(186, 214, 248, ${(isMajor || isCardinal ? 0.62 : 0.24) * fade})`;
        ctx.lineWidth = isCardinal ? 1.3 : 1;

        const tickH = isCardinal ? 7 : isMid ? 5.5 : 3.5;
        ctx.beginPath();
        ctx.moveTo(x, h - 1);
        ctx.lineTo(x, h - 1 - tickH);
        ctx.stroke();

        if (isCardinal || isMajor) {
          const label = CARDINAL_LABELS[norm] ?? String(norm).padStart(3, '0');
          const isPrimaryCardinal = norm % 90 === 0;
          ctx.font = isPrimaryCardinal
            ? '600 10.5px "IBM Plex Mono", monospace'
            : '500 9px "IBM Plex Mono", monospace';
          ctx.fillStyle = isNightVision
            ? `rgba(254, 202, 202, ${(isPrimaryCardinal ? 0.95 : 0.65) * fade})`
            : isPrimaryCardinal
              ? `rgba(233, 194, 120, ${0.95 * fade})`
              : `rgba(203, 219, 240, ${0.68 * fade})`;
          ctx.fillText(label, x, h * 0.42);
        }
      }

      // Constellation & locked-star azimuth marker diamonds along bottom edge
      const markers: Array<{ azDeg: number; color: string; size: number }> = [
        {
          azDeg: wrapDegrees((PISCES_CENTER_YAW * 180) / Math.PI),
          color: isNightVision ? '#f87171' : '#93c5fd',
          size: 3,
        },
        {
          azDeg: wrapDegrees((CAPRICORN_CENTER_YAW * 180) / Math.PI),
          color: isNightVision ? '#fca5a5' : '#e9c278',
          size: 3,
        },
      ];

      if (lockedStarId && STAR_MAP[lockedStarId]) {
        const star = STAR_MAP[lockedStarId];
        markers.push({
          azDeg: wrapDegrees((star.yaw * 180) / Math.PI),
          color: isNightVision ? '#fee2e2' : '#ffffff',
          size: 3.6,
        });
      }

      for (const m of markers) {
        let delta = m.azDeg - heading;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        const x = w * 0.5 + delta * pxPerDeg;
        if (x < 8 || x > w - 8) continue;

        ctx.save();
        ctx.translate(x, h - 1);
        ctx.rotate(Math.PI * 0.25);
        ctx.fillStyle = m.color;
        ctx.fillRect(-m.size * 0.5, -m.size * 0.5, m.size, m.size);
        ctx.restore();
      }

      // Crisp center lubber indicator
      const cx = w * 0.5;
      ctx.fillStyle = isNightVision ? '#fecaca' : '#e9c278';
      ctx.beginPath();
      ctx.moveTo(cx, 6);
      ctx.lineTo(cx - 4, 0);
      ctx.lineTo(cx + 4, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isNightVision ? 'rgba(254, 202, 202, 0.35)' : 'rgba(233, 194, 120, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 6);
      ctx.lineTo(cx, h - 1);
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [headingDegRef, isNightVision, lockedStarId]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Live azimuth compass tape"
      className="w-full h-7 block"
    />
  );
}
