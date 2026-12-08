import { useState } from 'react';
import type { ContentDomain, DimensionDefinition } from '@filmania/engine';
import { Compass, Download, Plus, Shield, Trash2 } from 'lucide-react';
import type { TasteResponse } from '../api.js';

interface TasteProfileViewProps {
  readonly domain: ContentDomain;
  readonly dimensions: readonly DimensionDefinition[];
  readonly taste: TasteResponse | null;
  readonly onApplyTasteToDiscover: (targets: Record<string, number>) => void;
  readonly onCreateContext: (name: string, description: string, targets: Record<string, number>) => Promise<void>;
  readonly onDeleteContext: (id: string) => Promise<void>;
  readonly onDeleteEvent: (eventId: string) => Promise<void>;
  readonly onExportData: () => Promise<void>;
  readonly onDeleteAllData: () => Promise<void>;
}

export function TasteProfileView({
  domain,
  dimensions,
  taste,
  onApplyTasteToDiscover,
  onCreateContext,
  onDeleteContext,
  onDeleteEvent,
  onExportData,
  onDeleteAllData,
}: TasteProfileViewProps) {
  const [ctxName, setCtxName] = useState('');
  const [ctxDesc, setCtxDesc] = useState('');
  const [ctxDim1, setCtxDim1] = useState(dimensions[0]?.key ?? 'scifi');
  const [ctxVal1, setCtxVal1] = useState(2.5);
  const [ctxDim2, setCtxDim2] = useState(dimensions[1]?.key ?? 'intellectual');
  const [ctxVal2, setCtxVal2] = useState(2.0);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const profile = taste?.profile ?? null;
  const contexts = taste?.contexts ?? [];
  const events = taste?.recentEvents ?? [];

  const enduringTargets: Record<string, number> = {};
  if (profile) {
    for (const d of profile.dimensions) {
      if (d.enduringTarget !== null) enduringTargets[d.key] = d.enduringTarget;
    }
  }

  return (
    <section aria-label="Evolving taste profile" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="section-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <span className="eyebrow">Longitudinal Taste Intelligence</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', marginTop: 4 }}>
            Your Evolving Taste Profile
          </h1>
          <p style={{ color: 'var(--ink-secondary)', marginTop: 6, maxWidth: '64ch' }}>
            {profile?.transparencyNote ??
              'Your taste profile is computed transparently from your explicit ratings, likes, dislikes, watchlist saves, and dismissals.'}
          </p>
        </div>

        {Object.keys(enduringTargets).length > 0 && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onApplyTasteToDiscover(enduringTargets)}
          >
            <Compass size={16} /> Discover from Enduring Taste
          </button>
        )}
      </div>

      {/* Enduring vs Recent Taste Divergence */}
      <div className="editorial-panel">
        <div className="section-head" style={{ flexWrap: 'wrap' }}>
          <div>
            <span className="eyebrow">
              Enduring (180-day half-life) vs Recent Drift (21-day half-life) · {domain}
            </span>
            <h2 className="section-title">Twelve-dimension signature</h2>
          </div>
          {profile && (
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {profile.positiveSignals} positive · {profile.negativeSignals} negative signals
            </span>
          )}
        </div>

        {!profile || profile.totalSignalEvents === 0 ? (
          <div className="empty-state">
            <p>
              No taste signals recorded yet. Like, rate, save to watchlist, or dismiss a few {domain}s to see your
              enduring cinematic signature and recent shifts emerge here.
            </p>
          </div>
        ) : (
          <div>
            {profile.dimensions.map((d) => {
              const ePos = d.enduringTarget !== null ? ((d.enduringTarget + 4) / 8) * 100 : null;
              const rPos = d.recentTarget !== null ? ((d.recentTarget + 4) / 8) * 100 : null;
              return (
                <div key={d.key} className="dim-bar-row" style={{ gridTemplateColumns: '170px minmax(0,1fr) 115px' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.86rem' }}>{d.label}</div>
                    <div className="mono" style={{ fontSize: '0.66rem', color: 'var(--ink-muted)' }}>
                      {d.lowLabel} ↔ {d.highLabel}
                    </div>
                  </div>

                  <div className="compare-bar-rail" title="Amber dot = enduring taste; teal dot = recent 3-week drift">
                    <div className="bipolar-mid" />
                    {ePos !== null && (
                      <span
                        className="compare-dot"
                        style={{ left: `${ePos}%`, background: 'var(--accent)', zIndex: 2 }}
                        title={`Enduring: ${d.enduringTarget! >= 0 ? '+' : ''}${d.enduringTarget!.toFixed(2)}`}
                      />
                    )}
                    {rPos !== null && (
                      <span
                        className="compare-dot"
                        style={{
                          left: `${rPos}%`,
                          background: 'var(--match)',
                          width: 10,
                          height: 10,
                          zIndex: 3,
                        }}
                        title={`Recent: ${d.recentTarget! >= 0 ? '+' : ''}${d.recentTarget!.toFixed(2)}`}
                      />
                    )}
                  </div>

                  <div className="mono" style={{ textAlign: 'right', fontSize: '0.74rem' }}>
                    {d.enduringTarget !== null ? (
                      <>
                        <span style={{ color: 'var(--accent)' }}>
                          {d.enduringTarget >= 0 ? '+' : ''}
                          {d.enduringTarget.toFixed(1)}
                        </span>
                        {d.drift !== null && Math.abs(d.drift) >= 0.15 && (
                          <span
                            style={{
                              display: 'block',
                              fontSize: '0.66rem',
                              color: d.drift > 0 ? 'var(--match)' : 'var(--cool)',
                            }}
                          >
                            drift {d.drift > 0 ? '+' : ''}
                            {d.drift.toFixed(1)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span style={{ color: 'var(--ink-muted)' }}>—</span>
                    )}
                  </div>
                </div>
              );
            })}
            <p className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 12 }}>
              Legend: Large amber marker = Enduring taste · Small celadon marker = Recent 21-day drift.
            </p>
          </div>
        )}
      </div>

      {/* Longitudinal Monthly Taste Timeline */}
      {profile && profile.timeline.length > 0 && (
        <div className="editorial-panel">
          <div className="section-head" style={{ flexWrap: 'wrap' }}>
            <div>
              <span className="eyebrow">Longitudinal Evolution</span>
              <h2 className="section-title">Monthly taste timeline</h2>
            </div>
            <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
              {profile.timeline.length} active {profile.timeline.length === 1 ? 'month' : 'months'}
            </span>
          </div>
          <ol
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
            }}
          >
            {profile.timeline.map((point) => (
              <li
                key={point.month}
                style={{
                  padding: '12px 14px',
                  background: 'var(--surface-3)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-xs)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong className="mono" style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>
                    {point.month}
                  </strong>
                  <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                    +{point.positiveCount} / −{point.negativeCount} ({point.eventCount})
                  </span>
                </div>
                {point.topDimensions.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {point.topDimensions.map((td) => (
                      <span
                        key={td.key}
                        className="mono"
                        style={{
                          fontSize: '0.68rem',
                          padding: '2px 6px',
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-subtle)',
                          color: td.value >= 0 ? 'var(--accent)' : 'var(--cool)',
                        }}
                      >
                        {td.label} {td.value >= 0 ? '+' : ''}
                        {td.value.toFixed(1)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                    No dominant positive dimensions recorded
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Optional Saved Viewing Contexts (User-Controlled, Never Auto-Inferred) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
        <div className="editorial-panel">
          <span className="eyebrow">Optional Viewing Contexts</span>
          <h2 className="section-title">Temporary situational moods</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Save named contexts (e.g. "Late-night slow burn" or "Weekend family watch") to blend temporarily inside
            Discover. Contextual choices never rewrite your enduring taste.
          </p>

          <form
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ctxName.trim()) return;
              const targets: Record<string, number> = { [ctxDim1]: ctxVal1 };
              if (ctxDim2 !== ctxDim1) targets[ctxDim2] = ctxVal2;
              await onCreateContext(ctxName.trim(), ctxDesc.trim(), targets);
              setCtxName('');
              setCtxDesc('');
            }}
          >
            <input
              type="text"
              className="text-input"
              placeholder="Context name (e.g. Late-Night Atmospheric)"
              value={ctxName}
              onChange={(e) => setCtxName(e.target.value)}
            />
            <input
              type="text"
              className="text-input"
              placeholder="Optional description"
              value={ctxDesc}
              onChange={(e) => setCtxDesc(e.target.value)}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
              <select
                className="text-input"
                aria-label="Primary context dimension"
                value={ctxDim1}
                onChange={(e) => setCtxDim1(e.target.value)}
              >
                {dimensions.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="text-input mono"
                min={-4}
                max={4}
                step={0.5}
                value={ctxVal1}
                onChange={(e) => setCtxVal1(Number(e.target.value))}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
              <select
                className="text-input"
                aria-label="Secondary context dimension"
                value={ctxDim2}
                onChange={(e) => setCtxDim2(e.target.value)}
              >
                {dimensions.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="text-input mono"
                min={-4}
                max={4}
                step={0.5}
                value={ctxVal2}
                onChange={(e) => setCtxVal2(Number(e.target.value))}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Plus size={14} /> Save Viewing Context
            </button>
          </form>

          {contexts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              {contexts.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: 10,
                    background: 'var(--surface-3)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-xs)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <strong>{c.name}</strong>
                    <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      {Object.entries(c.targets)
                        .map(([k, v]) => `${k}: ${v >= 0 ? '+' : ''}${v}`)
                        .join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    aria-label={`Delete context ${c.name}`}
                    onClick={() => onDeleteContext(c.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Inspectable Taste Event History + Privacy Controls */}
        <div className="editorial-panel">
          <span className="eyebrow">Inspectable Signal Ledger & Privacy</span>
          <h2 className="section-title">Control your data</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Every library action is stored privately under your anonymous httpOnly session. Remove any individual
            signal below, export your full archive, or erase everything at once.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={onExportData}>
              <Download size={14} /> Export My Data (JSON)
            </button>
            {!confirmWipe ? (
              <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirmWipe(true)}>
                <Shield size={14} /> Erase All Personal Data
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={async () => {
                    await onDeleteAllData();
                    setConfirmWipe(false);
                  }}
                >
                  Confirm Full Erase
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setConfirmWipe(false)}>
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div style={{ maxHeight: 320, overflowY: 'auto', marginTop: 8 }}>
            {events.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>No recorded events yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                {events.map((ev) => (
                  <li
                    key={ev.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      background: 'var(--surface-3)',
                      borderRadius: 'var(--radius-xs)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div>
                      <strong>{ev.contentTitle}</strong>{' '}
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent)' }}>
                        {ev.eventType}
                        {ev.value !== null ? ` (${ev.value}/5)` : ''}
                      </span>
                      <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
                        {ev.createdAt.replace('T', ' ').slice(0, 16)} UTC
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      aria-label={`Delete event for ${ev.contentTitle}`}
                      onClick={() => onDeleteEvent(ev.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
