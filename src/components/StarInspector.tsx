import { Crosshair, X } from 'lucide-react';
import type { StarEntry } from '../data/starCatalog';

interface StarInspectorProps {
  star: StarEntry;
  liveRelAzDeg: number;
  liveRelAltDeg: number;
  isNightVision: boolean;
  onCenter: (star: StarEntry) => void;
  onClose: () => void;
}

export function StarInspector({
  star,
  liveRelAzDeg,
  liveRelAltDeg,
  isNightVision,
  onCenter,
  onClose,
}: StarInspectorProps) {
  const starAzDeg = ((Math.round((star.yaw * 180) / Math.PI) % 360) + 360) % 360;
  const starAltDeg = Math.round((star.pitch * 180) / Math.PI);

  const deltaAz = Math.round(liveRelAzDeg);
  const deltaAlt = Math.round(liveRelAltDeg);

  return (
    <aside
      aria-label={`${star.name} star details`}
      className="obs-panel-strong animate-obs-in rounded-xl p-4 sm:p-5 w-[calc(100vw-2rem)] sm:w-[340px] max-w-[360px] pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] tracking-[0.06em] text-[var(--obs-text-muted)]">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: isNightVision ? '#ef4444' : star.color,
                boxShadow: isNightVision ? '0 0 8px rgba(239,68,68,0.6)' : `0 0 8px ${star.color}80`,
              }}
              aria-hidden="true"
            />
            <span>{star.constellationName}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{star.bayer}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-[26px] font-semibold leading-tight tracking-[0.01em] text-[var(--obs-text)] mt-0.5 truncate">
            {star.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Clear target lock"
          className="obs-focus w-8 h-8 rounded-lg flex items-center justify-center text-[var(--obs-text-muted)] hover:text-[var(--obs-text)] hover:bg-white/5 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Concise scientific note */}
      <p className="text-[12.5px] leading-relaxed text-[var(--obs-text-muted)] mt-2.5">
        {star.summary}
      </p>

      {/* Hairline divider */}
      <div className="h-px bg-[var(--obs-border)] my-3.5" />

      {/* Precision tabular metrics */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[11.5px]">
        <div>
          <dt className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">Magnitude</dt>
          <dd className="font-mono-tabular text-[var(--obs-text)] font-medium mt-0.5">
            {star.magnitude.toFixed(2)} <span className="text-[10px] text-[var(--obs-text-muted)]">m</span>
          </dd>
        </div>
        <div>
          <dt className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">Distance</dt>
          <dd className="font-mono-tabular text-[var(--obs-text)] font-medium mt-0.5">
            {star.distanceLy.toLocaleString()} <span className="text-[10px] text-[var(--obs-text-muted)]">ly</span>
          </dd>
        </div>
        <div>
          <dt className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">Right Ascension</dt>
          <dd className="font-mono-tabular text-[var(--obs-text)] mt-0.5">{star.ra}</dd>
        </div>
        <div>
          <dt className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">Declination</dt>
          <dd className="font-mono-tabular text-[var(--obs-text)] mt-0.5">{star.dec}</dd>
        </div>
        <div>
          <dt className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">Sky Bearing</dt>
          <dd className="font-mono-tabular text-[var(--obs-text)] mt-0.5">
            {String(starAzDeg).padStart(3, '0')}° / {starAltDeg >= 0 ? '+' : ''}{starAltDeg}°
          </dd>
        </div>
        <div>
          <dt className="text-[10px] tracking-[0.08em] text-[var(--obs-text-muted)]">Offset from Center</dt>
          <dd className="font-mono-tabular text-[var(--obs-gold)] font-medium mt-0.5">
            {deltaAz >= 0 ? '+' : ''}{deltaAz}° / {deltaAlt >= 0 ? '+' : ''}{deltaAlt}°
          </dd>
        </div>
      </dl>

      <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--obs-text-muted)] mt-3 pt-3 border-t border-[var(--obs-border)]">
        <span className="font-mono-tabular truncate">Class {star.spectral}</span>
        <button
          type="button"
          onClick={() => onCenter(star)}
          className="obs-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-medium whitespace-nowrap shrink-0 border border-[var(--obs-border-strong)] text-[var(--obs-text)] hover:bg-white/8 transition-colors cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>Center View</span>
        </button>
      </div>
    </aside>
  );
}
