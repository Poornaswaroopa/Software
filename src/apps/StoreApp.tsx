import React, { useMemo, useState } from 'react';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

const CATEGORIES = ['All', 'Spatial', 'Media', 'Productivity', 'Games', 'Utilities'] as const;

export const StoreApp: React.FC = () => {
  const { storeItems, toggleStoreInstall, openApp } = useOS();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      storeItems.filter((item) => {
        if (category !== 'All' && item.category !== category) return false;
        if (query && !item.name.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
      }),
    [storeItems, category, query],
  );

  const installedMb = useMemo(
    () => storeItems.filter((i) => i.installed).reduce((acc, i) => acc + i.sizeMb, 0),
    [storeItems],
  );

  const selected = storeItems.find((i) => i.id === selectedId) ?? null;

  return (
    <div className="app-root">
      <div className="app-banner">
        <span>Simulated Package Manager · Native signed installs require CURVEOS OS daemon.</span>
        <span className="mono">{installedMb} MB / 4915 MB (/apps)</span>
      </div>

      <div className="app-toolbar">
        <input
          id="store-search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search CURVEOS apps…"
          className="app-input"
          style={{ flex: 1, minWidth: 110 }}
        />
        {CATEGORIES.map((cat) => (
          <HoldAction
            key={cat}
            label={`Filter ${cat}`}
            onActivate={() => setCategory(cat)}
            showInlineBadge={false}
            className={`app-btn ${category === cat ? 'active' : ''}`}
            style={{ height: 24, fontSize: 10, padding: '0 8px' }}
          >
            {cat}
          </HoldAction>
        ))}
      </div>

      <div className="app-body-scroll">
        {selected ? (
          <div className="card-surface" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="display-font" style={{ fontSize: 15, fontWeight: 600 }}>{selected.name}</div>
                <div className="mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                  {selected.publisher} · v{selected.version} · {selected.sizeMb} MB · {selected.category}
                </div>
              </div>
              <HoldAction
                label="Back to Store"
                onActivate={() => setSelectedId(null)}
                showInlineBadge={false}
                className="app-btn"
              >
                ← Catalog
              </HoldAction>
            </div>
            <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {selected.description}
            </p>
            <div>
              <div className="section-label">Declared Permissions</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {selected.permissions.map((p) => (
                  <span key={p} className="window-badge">
                    {p}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7, marginTop: 4 }}>
              {selected.linkedAppId && selected.installed && (
                <HoldAction
                  label={`Launch ${selected.name}`}
                  onActivate={() => openApp(selected.linkedAppId!)}
                  showInlineBadge={false}
                  className="app-btn primary"
                >
                  Open App (5s)
                </HoldAction>
              )}
              {!selected.isCorePreinstalled ? (
                <HoldAction
                  label={selected.installed ? `Uninstall ${selected.name}` : `Install ${selected.name}`}
                  onActivate={() => toggleStoreInstall(selected.id)}
                  showInlineBadge={false}
                  className={`app-btn ${selected.installed ? 'danger' : 'primary'}`}
                >
                  {selected.installed ? 'Remove (Simulated)' : `Install ${selected.sizeMb} MB (Simulated)`}
                </HoldAction>
              ) : (
                <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)', alignSelf: 'center' }}>
                  Preinstalled Core Component
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="store-grid">
            {filtered.map((item) => (
              <article key={item.id} className="store-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: item.accent,
                      }}
                    />
                    <span className="mono" style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                      {item.sizeMb} MB
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 12 }}>{item.name}</div>
                  <div className="mono" style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 5 }}>
                    {item.category} · v{item.version}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                    {item.description}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  <HoldAction
                    label={`Details ${item.name}`}
                    onActivate={() => setSelectedId(item.id)}
                    showInlineBadge={false}
                    className="app-btn"
                    style={{ flex: 1, height: 24, fontSize: 10 }}
                  >
                    Details
                  </HoldAction>
                  {item.linkedAppId && item.installed ? (
                    <HoldAction
                      label={`Open ${item.name}`}
                      onActivate={() => openApp(item.linkedAppId!)}
                      showInlineBadge={false}
                      className="app-btn primary"
                      style={{ height: 24, fontSize: 10 }}
                    >
                      Open
                    </HoldAction>
                  ) : (
                    <HoldAction
                      label={item.installed ? `Remove ${item.name}` : `Install ${item.name}`}
                      onActivate={() => toggleStoreInstall(item.id)}
                      showInlineBadge={false}
                      className={`app-btn ${item.installed ? 'danger' : 'primary'}`}
                      style={{ height: 24, fontSize: 10 }}
                    >
                      {item.installed ? 'Installed' : 'Install*'}
                    </HoldAction>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
