import { useCallback, useRef, useState } from 'react';
import { getMatchIds, getMatch } from '../services/api';
import type { Match } from '../types/riot';

const PAGE_SIZE = 3;

interface UseMatchesResult {
  matches: Match[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  fetchMatches: (puuid: string) => Promise<void>;
  loadMore: (puuid: string) => Promise<void>;
}

export function useMatches(): UseMatchesResult {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const offsetRef = useRef(0);

  const loadBatch = useCallback(async (puuid: string, start: number, append: boolean): Promise<void> => {
    setLoading(true);
    if (!append) setError(null);

    try {
      const ids = await getMatchIds(puuid, start, PAGE_SIZE);

      // Si Riot devolvió menos de PAGE_SIZE, no hay más páginas
      setHasMore(ids.length === PAGE_SIZE);

      const loaded: Match[] = [];
      for (const id of ids) {
        const match = await getMatch(id, puuid);
        loaded.push(match);
        // Update progresivo ordenado de más reciente a más vieja (descendente)
        if (append) {
          setMatches((prev) => [...prev, ...loaded.slice(-1)].sort((a, b) => b.gameCreation - a.gameCreation));
        } else {
          setMatches([...loaded].sort((a, b) => b.gameCreation - a.gameCreation));
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMatches = useCallback(async (puuid: string): Promise<void> => {
    offsetRef.current = 0;
    setMatches([]);
    setHasMore(false);
    await loadBatch(puuid, 0, false);
    offsetRef.current = PAGE_SIZE;
  }, [loadBatch]);

  const loadMore = useCallback(async (puuid: string): Promise<void> => {
    const start = offsetRef.current;
    await loadBatch(puuid, start, true);
    offsetRef.current = start + PAGE_SIZE;
  }, [loadBatch]);

  return { matches, loading, error, hasMore, fetchMatches, loadMore };
}
