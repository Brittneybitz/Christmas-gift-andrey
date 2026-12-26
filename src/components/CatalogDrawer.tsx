import { useMemo, useState } from 'react';
import { Compass, Search, X } from 'lucide-react';
import {
  CONSTELLATIONS,
  STARS,
  type ConstellationDef,
  type ConstellationId,
  type StarEntry,
} from '../data/starCatalog';

interface CatalogDrawerProps {
  open: boolean;
  lockedStarId: string | null;
  isNightVision: boolean;
  onClose: () => void;
  onSelectStar: (star: StarEntry) => void;
  onSelectConstellation: (constellation: ConstellationDef) => void;
}

const FILTER_OPTIONS: Array<{ id: 'all' | ConstellationId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pisces', label: 'Pisces' },
  { id: 'capricornus', label: 'Capricornus' },
  { id: 'aquarius', label: 'Aquarius' },
  { id: 'pegasus', label: 'Pegasus' },
];

export function CatalogDrawer({
  open,
  lockedStarId,
  isNightVision,
  onClose,
  onSelectStar,
  onSelectConstellation,
}: CatalogDrawerProps) {
  const [filter, setFilter] = useState<'all' | ConstellationId>('all');
  const [query, setQuery] = useState('');

  const filteredStars = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STARS.filter((star) => {
      if (filter !== 'all' && star.constellationId !== filter) return false;
      if (!q) return true;
      return (
        star.name.toLowerCase().includes(q) ||
        star.bayer.toLowerCase().includes(q) ||
        star.constellationName.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.magnitude - b.magnitude);
  }, [filter, query]);

  const activeConstellation = useMemo(
    () => (filter === 'all' ? null : CONSTELLATIONS.find((c) => c.id === filter) ?? null),
    [filter]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label="Sky Catalog"
    >
      <div
        className="pointer-events-auto obs-panel-strong animate-obs-in h-full w-full sm:w-[372px] flex flex-col border-l border-[var(--obs-border-strong)]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--obs-border)]">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[0.01em] text-[var(--obs-text)] leading-none">
              Sky Catalog
            </h2>
            <p className="text-[11.5px] text-[var(--obs-text-muted)] mt-1">
              {STARS.length} cataloged stars · {CONSTELLATIONS.length} constellations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close catalog"
            className="obs-focus w-9 h-9 rounded-lg flex items-center justify-center text-[var(--obs-text-muted)] hover:text-[var(--obs-text)] hover:bg-white/6 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Constellation quick-jump cards */}
        <div className="px-5 pt-4 pb-3 border-b border-[var(--obs-border)] space-y-3">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--obs-text-muted)] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search star or designation..."
              className="obs-focus w-full h-9 pl-9 pr-3 rounded-lg bg-white/[0.04] border border-[var(--obs-border)] text-[12.5px] text-[var(--obs-text)] placeholder:text-[var(--obs-text-muted)] transition-colors focus:border-[var(--obs-border-strong)]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`obs-focus px-2.5 py-1.5 rounded-md text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? isNightVision
                        ? 'bg-red-500/20 text-red-100 border border-red-400/40'
                        : 'bg-sky-300/14 text-[var(--obs-text)] border border-[var(--obs-border-strong)]'
                      : 'text-[var(--obs-text-muted)] hover:text-[var(--obs-text)] border border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Quick Jump Row */}
          {activeConstellation ? (
            <div className="pt-1 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11.5px] text-[var(--obs-text-muted)] leading-relaxed">
                  {activeConstellation.description}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectConstellation(activeConstellation)}
                className="obs-focus inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border border-[var(--obs-border-strong)] text-[var(--obs-text)] hover:bg-white/8 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Slew</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {CONSTELLATIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectConstellation(c)}
                  className="obs-focus text-left px-3 py-2 rounded-lg border border-[var(--obs-border)] hover:border-[var(--obs-border-strong)] hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <div className="font-display text-[15px] font-semibold text-[var(--obs-text)] leading-tight">
                    {c.name}
                  </div>
                  <div className="text-[10.5px] text-[var(--obs-text-muted)] mt-0.5 truncate">
                    {c.latinSubtitle}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable star list */}
        <div className="flex-1 overflow-y-auto obs-scroll divide-y divide-[var(--obs-border)]">
          {filteredStars.length === 0 ? (
            <div className="px-5 py-10 text-center text-[12.5px] text-[var(--obs-text-muted)]">
              No stars match “{query}”.
            </div>
          ) : (
            filteredStars.map((star) => {
              const isSelected = star.id === lockedStarId;
              return (
                <button
                  key={star.id}
                  type="button"
                  onClick={() => onSelectStar(star)}
                  className={`obs-focus w-full px-5 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? isNightVision
                        ? 'bg-red-500/15'
                        : 'bg-sky-300/10'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: isNightVision ? '#f87171' : star.color,
                        boxShadow: isNightVision ? '0 0 6px rgba(248,113,113,0.5)' : `0 0 6px ${star.color}80`,
                      }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[var(--obs-text)] truncate">
                        {star.name}
                      </div>
                      <div className="text-[11px] text-[var(--obs-text-muted)] truncate">
                        {star.bayer} · {star.constellationName}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-[11.5px] text-[var(--obs-text)]">
                      {star.magnitude.toFixed(2)}m
                    </div>
                    <div className="font-mono-tabular text-[10px] text-[var(--obs-text-muted)]">
                      {star.distanceLy} ly
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
