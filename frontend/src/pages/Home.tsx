import { useCallback, useEffect, useRef, useState } from 'react';
import { SearchBar } from '../components/SearchBar';
import { MatchCard } from '../components/MatchCard';
import { SettingsPanel } from '../components/SettingsPanel';
import { useSummoner } from '../hooks/useSummoner';
import { useMatches } from '../hooks/useMatches';
import {
  setDefaultSummoner, addFavorite, removeFavorite,
  isFavorite, getDefaultSummoner,
} from '../utils/localStorage';
import { getDdragonVersion, profileIconUrl, rankIconUrl, TIER_COLORS } from '../utils/ddragon';

export function Home() {
  const { profile, loading: loadingProfile, error: errorProfile, search } = useSummoner();
  const { matches, loading: loadingMatches, error: errorMatches, hasMore, fetchMatches, loadMore } = useMatches();

  const [settingsKey, setSettingsKey] = useState(0);
  const [searchClearTrigger, setSearchClearTrigger] = useState(0);
  const [ddragonVer, setDdragonVer] = useState<string | null>(null);
  const [favToggle, setFavToggle] = useState(0); // fuerza re-render de la estrella

  useEffect(() => { getDdragonVersion().then(setDdragonVer); }, []);

  const defaultSummoner = getDefaultSummoner();
  const initialSearchValue = defaultSummoner
    ? `${defaultSummoner.gameName}#${defaultSummoner.tagLine}`
    : '';

  useEffect(() => {
    if (defaultSummoner) {
      void search(defaultSummoner.gameName, defaultSummoner.tagLine);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchingForPuuidRef = useRef<string | null>(null);

  const puuid = profile?.account.puuid;
  useEffect(() => {
    if (!puuid) return;
    if (fetchingForPuuidRef.current === puuid) return;
    fetchingForPuuidRef.current = puuid;
    void fetchMatches(puuid);
  }, [puuid, fetchMatches]);

  const handleSearch = useCallback(
    (gameName: string, tagLine: string, saveAsDefault: boolean, addToFavs: boolean, favoriteLabel?: string) => {
      if (saveAsDefault) setDefaultSummoner(gameName, tagLine);
      if (addToFavs) addFavorite(gameName, tagLine, favoriteLabel ?? `${gameName}#${tagLine}`);
      if (saveAsDefault || addToFavs) setSettingsKey((k) => k + 1);
      fetchingForPuuidRef.current = null;
      void search(gameName, tagLine);
    },
    [search]
  );

  const handleSelectSummoner = useCallback(
    (gameName: string, tagLine: string) => {
      fetchingForPuuidRef.current = null;
      setSearchClearTrigger((k) => k + 1);
      void search(gameName, tagLine);
    },
    [search]
  );

  const toggleFavorite = () => {
    if (!profile) return;
    const { gameName, tagLine } = profile.account;
    if (isFavorite(gameName, tagLine)) {
      removeFavorite(gameName, tagLine);
    } else {
      addFavorite(gameName, tagLine, `${gameName}#${tagLine}`, profile.account.puuid);
    }
    setSettingsKey((k) => k + 1);
    setFavToggle((k) => k + 1);
  };

  const isLoading = loadingProfile || loadingMatches;

  const lastChamp = matches.length > 0 && profile
    ? matches[0].participants.find(p => p.puuid === profile.account.puuid)?.championName ?? null
    : null;

  const profileIsFav = profile ? isFavorite(profile.account.gameName, profile.account.tagLine) : false;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  void favToggle; // solo para forzar re-render

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(160deg, #1c0d28 0%, #0e1428 55%, #1a0b22 100%)',
      color: '#eee', fontFamily: 'sans-serif',
    }}>

      {/* ── Contenido principal ── */}
      <main style={{ maxWidth: 1600, margin: '0 auto', padding: '20px 24px' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
          <h1 style={{ color: '#c89b3c', margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '0.03em', flexShrink: 0 }}>
            My History Legends
          </h1>
          <div style={{ flex: 1 }}>
            <SearchBar initialValue={initialSearchValue} clearTrigger={searchClearTrigger} onSearch={handleSearch} />
          </div>
          <SettingsPanel onSelectSummoner={handleSelectSummoner} refreshKey={settingsKey} />
        </div>

        {/* Errores */}
        {(errorProfile ?? errorMatches) && (
          <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(239,68,68,0.15)', borderLeft: '3px solid #ef4444', borderRadius: 4, fontSize: 13, color: '#f87171' }}>
            {errorProfile ?? errorMatches}
          </div>
        )}

        {/* ── Profile card ── */}
        {profile && (
          <div style={{
            marginBottom: 16,
            borderRadius: 10,
            overflow: 'hidden',
            position: 'relative',
            border: '1px solid rgba(255,255,255,0.06)',
            minHeight: 90,
            background: 'rgba(20,10,32,0.72)',
            backdropFilter: 'blur(6px)',
          }}>
            {/* Estrella favorito — esquina superior derecha */}
            <button
              onClick={toggleFavorite}
              title={profileIsFav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              style={{
                position: 'absolute', top: 10, right: 12, zIndex: 2,
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 20, lineHeight: 1, padding: 2,
                color: profileIsFav ? '#f5c518' : '#333',
                filter: profileIsFav ? 'drop-shadow(0 0 4px #f5c51899)' : 'none',
                transition: 'color 0.2s, filter 0.2s',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = '#f5c518'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = profileIsFav ? '#f5c518' : '#333'; }}
            >
              {profileIsFav ? '★' : '☆'}
            </button>

            {/* Contenido */}
            <div style={{
              position: 'relative', zIndex: 1,
              display: 'flex', alignItems: 'center', gap: 16,
              padding: '14px 18px',
            }}>
              {/* Ícono de perfil */}
              {ddragonVer && (
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img
                    src={profileIconUrl(profile.summoner.profileIconId, ddragonVer)}
                    alt="Ícono de perfil"
                    style={{
                      width: 58, height: 58, borderRadius: 6,
                      border: '2px solid #c89b3c55', display: 'block',
                    }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <span style={{
                    position: 'absolute', bottom: -7, left: '50%', transform: 'translateX(-50%)',
                    background: '#0d0d1a', border: '1px solid #2a2a3a',
                    fontSize: 9, color: '#888', borderRadius: 4, padding: '1px 5px',
                    whiteSpace: 'nowrap',
                  }}>
                    Nv {profile.summoner.summonerLevel}
                  </span>
                </div>
              )}

              {/* Nombre + último champ */}
              <div style={{ flexShrink: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#eee', letterSpacing: '0.01em' }}>
                  {profile.summoner.name}
                </div>
                {lastChamp && (
                  <div style={{ fontSize: 11, color: '#555', marginTop: 3 }}>
                    último jugado: <span style={{ color: '#777' }}>{lastChamp}</span>
                  </div>
                )}
              </div>

              {/* Ranks */}
              <div style={{ display: 'flex', gap: 20, marginLeft: 8 }}>
                {[
                  { entry: profile.soloQ, label: 'Solo/Duo', labelColor: '#c89b3c' },
                  { entry: profile.flex,  label: 'Flex',     labelColor: '#6aabff' },
                ].filter(r => r.entry).map(({ entry, label, labelColor }) => {
                  if (!entry) return null;
                  const tierUp = entry.tier.toUpperCase();
                  const tierCap = entry.tier.charAt(0).toUpperCase() + entry.tier.slice(1).toLowerCase();
                  const color = TIER_COLORS[tierUp] ?? '#ccc';
                  return (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={rankIconUrl(entry.tier)}
                        alt={entry.tier}
                        style={{ width: 44, height: 44, objectFit: 'contain', flexShrink: 0 }}
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                      <div>
                        <div style={{ color: labelColor, fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 1 }}>{label}</div>
                        <div style={{ color, fontWeight: 700, fontSize: 14 }}>{tierCap} {entry.rank}</div>
                        <div style={{ color: '#666', fontSize: 11 }}>{entry.leaguePoints} LP · {entry.wins}W {entry.losses}L</div>
                      </div>
                    </div>
                  );
                })}
                {!profile.soloQ && !profile.flex && (
                  <div style={{ fontSize: 12, color: '#444', alignSelf: 'center' }}>Sin datos de rango</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Estado de carga */}
        {isLoading && (
          <div style={{ marginBottom: 12, color: '#555', fontSize: 13 }}>
            {loadingProfile ? 'Cargando perfil…' : `Cargando partidas… (${matches.length} cargadas)`}
          </div>
        )}

        {/* Lista de partidas */}
        {matches.length > 0 && profile && (
          <div>
            <div style={{ fontSize: 12, color: '#3a3a4a', marginBottom: 10 }}>
              {matches.length} {matches.length === 1 ? 'partida' : 'partidas'}
            </div>
            {matches.map((match) => (
              <MatchCard
                key={match.matchId}
                match={match}
                searchedPuuid={profile.account.puuid}
                onSelectSummoner={handleSelectSummoner}
              />
            ))}

            {(hasMore || loadingMatches) && (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                {loadingMatches ? (
                  <span style={{ color: '#444', fontSize: 13 }}>Cargando partidas…</span>
                ) : (
                  <button
                    onClick={() => void loadMore(profile.account.puuid)}
                    style={{ padding: '7px 24px', background: '#0f0f1e', border: '1px solid #2a2a3a', color: '#c89b3c', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}
                  >
                    Ver más partidas
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
