import { useState, useRef, useEffect } from 'react';
import { getFavorites, removeFavorite, getDefaultSummoner } from '../utils/localStorage';
import type { FavoriteSummoner } from '../utils/localStorage';

interface SettingsPanelProps {
  onSelectSummoner: (gameName: string, tagLine: string) => void;
  refreshKey: number;
}

export function SettingsPanel({ onSelectSummoner, refreshKey }: SettingsPanelProps) {
  const [open, setOpen] = useState(false);
  const [favorites, setFavorites] = useState<FavoriteSummoner[]>([]);
  const defaultSummoner = getDefaultSummoner();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFavorites(getFavorites());
  }, [refreshKey, open]);

  // Cierra el panel al hacer click fuera
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleRemove = (gameName: string, tagLine: string) => {
    removeFavorite(gameName, tagLine);
    setFavorites(getFavorites());
  };

  const handleSelect = (gameName: string, tagLine: string) => {
    onSelectSummoner(gameName, tagLine);
    setOpen(false);
  };

  return (
    <div ref={panelRef} style={{ position: 'relative' }}>
      {/* Gear button */}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Favoritos y default"
        style={{
          background: open ? 'rgba(200,155,60,0.15)' : 'rgba(255,255,255,0.05)',
          border: `1px solid ${open ? '#c89b3c55' : '#333'}`,
          color: open ? '#c89b3c' : '#777',
          borderRadius: 6,
          width: 36,
          height: 36,
          cursor: 'pointer',
          fontSize: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s',
          flexShrink: 0,
        }}
      >
        ⚙
      </button>

      {/* Dropdown panel */}
      {open && (
        <div style={{
          position: 'absolute',
          top: 42,
          right: 0,
          zIndex: 1000,
          background: '#111122',
          border: '1px solid #2a2a3a',
          borderRadius: 8,
          padding: '12px 14px',
          minWidth: 220,
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}>
          {/* Default */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, color: '#444', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
              Default
            </div>
            {defaultSummoner ? (
              <button onClick={() => handleSelect(defaultSummoner.gameName, defaultSummoner.tagLine)}
                style={itemBtnStyle}>
                <span style={{ color: '#c89b3c' }}>★</span>
                {' '}{defaultSummoner.gameName}#{defaultSummoner.tagLine}
              </button>
            ) : (
              <span style={{ fontSize: 12, color: '#333' }}>Sin invocador default</span>
            )}
          </div>

          <div style={{ height: 1, background: '#1e1e2e', margin: '0 -2px 12px' }} />

          {/* Favoritos */}
          <div>
            <div style={{ fontSize: 10, color: '#444', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
              Favoritos
            </div>
            {favorites.length === 0 ? (
              <span style={{ fontSize: 12, color: '#333' }}>Sin favoritos aún</span>
            ) : (
              favorites.map((fav) => (
                <div key={`${fav.gameName}#${fav.tagLine}`}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                  <button onClick={() => handleSelect(fav.gameName, fav.tagLine)}
                    style={{ ...itemBtnStyle, flex: 1 }}
                    title={`${fav.gameName}#${fav.tagLine}`}>
                    {fav.label}
                  </button>
                  <button onClick={() => handleRemove(fav.gameName, fav.tagLine)}
                    style={{ background: 'none', border: 'none', color: '#333', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 2px' }}
                    title="Eliminar favorito">
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const itemBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#bbb',
  cursor: 'pointer',
  fontSize: 12,
  textAlign: 'left',
  padding: '3px 0',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  width: '100%',
};
