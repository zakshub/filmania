import type { DimensionDefinition } from '@filmania/engine';

export interface FingerprintSeries {
  readonly id: string;
  readonly label: string;
  readonly scores: Readonly<Record<string, number | null>>;
  readonly color: string;
}

interface FilmFingerprintProps {
  readonly title: string;
  readonly dimensions: readonly DimensionDefinition[];
  readonly scores: Readonly<Record<string, number | null>>;
  readonly size?: number;
  readonly showLabels?: boolean;
  readonly compareSeries?: readonly FingerprintSeries[];
}

const COMPARE_DASHES = ['none', '4 3', '2 2', '6 2 2 2'];

function polar(cx: number, cy: number, r: number, index: number, total: number): [number, number] {
  const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
  return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
}

function scoreToRadius(value: number, minR: number, maxR: number): number {
  const normalized = (Math.max(-4, Math.min(4, value)) + 4) / 8; // 0..1
  return minR + normalized * (maxR - minR);
}

/**
 * Iconic, data-true 12-axis radial Film Fingerprint Glyph.
 * - Fixed clockwise axis order matching the 12 verified dimensions.
 * - Dotted middle ring marks 0.00 (neutral scale midpoint, not catalogue mean).
 * - Positive values radiate outward in ember accent; negative values draw inward in slate-cool.
 * - Missing (null) values render as explicit dashed voids — NEVER drawn as zero.
 */
export function FilmFingerprint({
  title,
  dimensions,
  scores,
  size = 68,
  showLabels = false,
  compareSeries,
}: FilmFingerprintProps) {
  const total = dimensions.length || 12;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = showLabels ? size * 0.31 : size * 0.44;
  const innerR = outerR * 0.18;
  const midR = (outerR + innerR) / 2;
  const padX = showLabels ? 64 : 0;
  const padY = showLabels ? 18 : 0;

  const knownSummary = dimensions
    .map((d) => ({ label: d.shortLabel, val: scores[d.key] }))
    .filter((x): x is { label: string; val: number } => typeof x.val === 'number')
    .sort((a, b) => Math.abs(b.val) - Math.abs(a.val))
    .slice(0, 3)
    .map((x) => `${x.label} ${x.val >= 0 ? '+' : ''}${x.val.toFixed(1)}`)
    .join(', ');

  const missingCount = dimensions.filter((d) => typeof scores[d.key] !== 'number').length;
  const ariaLabel = compareSeries
    ? `Overlay fingerprint comparing ${compareSeries.map((s) => s.label).join(', ')} across ${total} dimensions`
    : `${title} 12-dimension fingerprint: ${knownSummary || 'no scores'}${missingCount > 0 ? ` (${missingCount} unknown)` : ''}`;

  const renderPolygon = (
    seriesScores: Readonly<Record<string, number | null>>,
    stroke: string,
    fill: string,
    dash?: string,
  ) => {
    const pts: string[] = [];
    for (let i = 0; i < total; i++) {
      const dim = dimensions[i]!;
      const v = seriesScores[dim.key];
      if (typeof v !== 'number') continue;
      const r = scoreToRadius(v, innerR, outerR);
      const [x, y] = polar(cx, cy, r, i, total);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    if (pts.length < 3) return null;
    return (
      <polygon
        points={pts.join(' ')}
        fill={fill}
        stroke={stroke}
        strokeWidth={showLabels ? 1.8 : 1.25}
        strokeDasharray={dash && dash !== 'none' ? dash : undefined}
        strokeLinejoin="round"
      />
    );
  };

  return (
    <svg
      width={showLabels ? size + padX * 2 : size}
      height={showLabels ? size + padY * 2 : size}
      viewBox={`${-padX} ${-padY} ${size + padX * 2} ${size + padY * 2}`}
      role="img"
      aria-label={ariaLabel}
      style={{ display: 'block', flexShrink: 0, maxWidth: '100%', height: 'auto' }}
    >
      <title>{ariaLabel}</title>
      {/* Outer frame & zero-reference ring */}
      <circle
        cx={cx}
        cy={cy}
        r={outerR}
        fill="none"
        stroke="var(--border-subtle)"
        strokeWidth="1"
      />
      <circle
        cx={cx}
        cy={cy}
        r={midR}
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="0.8"
        strokeDasharray="2 3"
      />

      {compareSeries ? (
        <>
          {dimensions.map((dim, i) => {
            const [x2, y2] = polar(cx, cy, outerR, i, total);
            return (
              <line
                key={dim.key}
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke="var(--border-subtle)"
                strokeWidth="0.8"
              />
            );
          })}
          {compareSeries.map((series, sIdx) => (
            <g key={series.id}>
              {renderPolygon(
                series.scores,
                series.color,
                `${series.color}22`,
                COMPARE_DASHES[sIdx % COMPARE_DASHES.length],
              )}
            </g>
          ))}
        </>
      ) : (
        <>
          {/* Translucent shape fill */}
          {renderPolygon(scores, 'var(--accent)', 'var(--accent-soft)')}

          {/* Individual radial spokes showing positive (amber), negative (cool), or unknown (dashed void) */}
          {dimensions.map((dim, i) => {
            const v = scores[dim.key];
            if (typeof v !== 'number') {
              const [vx, vy] = polar(cx, cy, outerR * 0.92, i, total);
              return (
                <line
                  key={dim.key}
                  x1={cx}
                  y1={cy}
                  x2={vx}
                  y2={vy}
                  stroke="var(--warning)"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                  opacity="0.7"
                />
              );
            }
            const r = scoreToRadius(v, innerR, outerR);
            const [x1, y1] = polar(cx, cy, midR, i, total);
            const [x2, y2] = polar(cx, cy, r, i, total);
            const strokeColor = v >= 0 ? 'var(--accent)' : 'var(--cool)';
            return (
              <g key={dim.key}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={strokeColor}
                  strokeWidth={showLabels ? 2.4 : 1.7}
                  strokeLinecap="round"
                />
                <circle cx={x2} cy={y2} r={showLabels ? 2.6 : 1.6} fill={strokeColor} />
              </g>
            );
          })}
        </>
      )}

      {/* Optional editorial radial axis labels for large detail / comparison views */}
      {showLabels &&
        dimensions.map((dim, i) => {
          const [lx, ly] = polar(cx, cy, outerR + 18, i, total);
          const anchor = lx < cx - 8 ? 'end' : lx > cx + 8 ? 'start' : 'middle';
          return (
            <text
              key={`lbl-${dim.key}`}
              x={lx}
              y={ly + 3}
              textAnchor={anchor}
              fill="var(--ink-secondary)"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {dim.shortLabel}
            </text>
          );
        })}
    </svg>
  );
}
