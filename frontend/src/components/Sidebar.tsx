import { useEffect, useState } from 'react';
import {
  getFavorites,
  removeFavorite,
  getDefaultSummoner,
} from '../utils/localStorage';
import type { FavoriteSummoner } from '../utils/localStorage';

interface SidebarProps {
  onSelectSummoner: (gameName: string, tagLine: string) => void;
}

export function Sidebar({ onSelectSummoner }: SidebarProps) {
  const [favorites, setFavorites] = useState<FavoriteSummoner[]>([]);
  const defaultSummoner = getDefaultSummoner();

  // Re-lee favoritos cuando el componente monta o cuando se llama a refresh
  useEffect(() => {
    setFavorites(getFavorites());
  }, []);

  const handleRemove = (gameName: string, tagLine: string) => {
    removeFavorite(gameName, tagLine);
    setFavorites(getFavorites());
  };

  return (
    <aside
      style={{
        width: 160,
        minWidth: 160,
        padding: '16px 10px',
        background: '#0f0f1a',
        borderRight: '1px solid #222',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {defaultSummoner && (
        <div>
          <div style={{ fontSize: 11, color: '#555', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
            Default
          </div>
          <button
            onClick={() => onSelectSummoner(defaultSummoner.gameName, defaultSummoner.tagLine)}
            style={summonerButtonStyle}
          >
            {defaultSummoner.gameName}#{defaultSummoner.tagLine}
          </button>
        </div>
      )}

      <div>
        <div style={{ fontSize: 11, color: '#555', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
          Favoritos
        </div>
        {favorites.length === 0 && (
          <span style={{ fontSize: 12, color: '#444' }}>Sin favoritos aún</span>
        )}
        {favorites.map((fav) => (
          <div key={`${fav.gameName}#${fav.tagLine}`} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
            <button
              onClick={() => onSelectSummoner(fav.gameName, fav.tagLine)}
              style={summonerButtonStyle}
              title={`${fav.gameName}#${fav.tagLine}`}
            >
              {fav.label}
            </button>
            <button
              onClick={() => handleRemove(fav.gameName, fav.tagLine)}
              style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontSize: 14, lineHeight: 1 }}
              title="Eliminar favorito"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}

const summonerButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#c89b3c',
  cursor: 'pointer',
  fontSize: 13,
  textAlign: 'left',
  padding: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: 160,
};
