import { useState, useEffect } from 'react';

interface SearchBarProps {
  initialValue?: string;
  clearTrigger?: number;
  onSearch: (
    gameName: string,
    tagLine: string,
    saveAsDefault: boolean,
    addToFavorites: boolean,
    favoriteLabel?: string
  ) => void;
}

export function SearchBar({ initialValue = '', clearTrigger, onSearch }: SearchBarProps) {
  const [inputValue, setInputValue] = useState(initialValue);

  // Se limpia cuando el padre incrementa clearTrigger (ej: selección desde favoritos)
  useEffect(() => {
    if (clearTrigger !== undefined) setInputValue('');
  }, [clearTrigger]);
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [addToFavorites, setAddToFavorites] = useState(false);
  const [favoriteLabel, setFavoriteLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = inputValue.trim();
    const hashIndex = trimmed.indexOf('#');

    if (hashIndex === -1) {
      setError('Formato inválido. Usá gameName#tag (ej: Gótica Satánica#666)');
      return;
    }

    const gameName = trimmed.slice(0, hashIndex).trim();
    const tagLine = trimmed.slice(hashIndex + 1).trim();

    if (!gameName || !tagLine) {
      setError('Formato inválido. Usá gameName#tagLine (ej: Gótica Satánica#666)');
      return;
    }

    onSearch(
      gameName,
      tagLine,
      saveAsDefault,
      addToFavorites,
      addToFavorites ? favoriteLabel || `${gameName}#${tagLine}` : undefined
    );

    setInputValue('');
    setSaveAsDefault(false);
    setAddToFavorites(false);
    setFavoriteLabel('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="gameName#tag"
          style={{ flex: 1, padding: '8px 12px', fontSize: 16, borderRadius: 4, border: '1px solid #555', background: '#1a1a2e', color: '#eee' }}
        />
        <button type="submit" style={{ padding: '8px 16px', fontSize: 16, borderRadius: 4, background: '#c89b3c', color: '#000', border: 'none', cursor: 'pointer' }}>
          Buscar
        </button>
      </div>

      {error && <span style={{ color: '#ef4444', fontSize: 13 }}>{error}</span>}

      <div style={{ display: 'flex', gap: 16, fontSize: 13, color: '#aaa' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={saveAsDefault}
            onChange={(e) => setSaveAsDefault(e.target.checked)}
          />
          Guardar como default
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={addToFavorites}
            onChange={(e) => setAddToFavorites(e.target.checked)}
          />
          Agregar a favoritos
        </label>
      </div>

      {addToFavorites && (
        <input
          type="text"
          value={favoriteLabel}
          onChange={(e) => setFavoriteLabel(e.target.value)}
          placeholder="Etiqueta para favorito (opcional)"
          style={{ padding: '6px 10px', fontSize: 13, borderRadius: 4, border: '1px solid #555', background: '#1a1a2e', color: '#eee', width: 240 }}
        />
      )}
    </form>
  );
}
