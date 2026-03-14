import { useCallback, useState } from 'react';
import { getSummonerProfile } from '../services/api';
import type { SummonerProfile } from '../types/riot';

interface UseSummonerResult {
  profile: SummonerProfile | null;
  loading: boolean;
  error: string | null;
  search: (gameName: string, tagLine: string) => Promise<void>;
}

export function useSummoner(): UseSummonerResult {
  const [profile, setProfile] = useState<SummonerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // useCallback con [] para que la referencia sea estable entre renders.
  // setProfile/setLoading/setError son estables por garantía de React.
  const search = useCallback(async (gameName: string, tagLine: string): Promise<void> => {
    setLoading(true);
    setError(null);
    setProfile(null);
    try {
      const data = await getSummonerProfile(gameName, tagLine);
      setProfile(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, []);

  return { profile, loading, error, search };
}
