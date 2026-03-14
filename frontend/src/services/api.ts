import type { Match, RankEntry, SummonerProfile } from '../types/riot';

const BASE_URL = import.meta.env.VITE_API_URL as string | undefined;

if (!BASE_URL) {
  throw new Error(
    '[api.ts] VITE_API_URL no está definida. ' +
    'Creá frontend/.env.local con VITE_API_URL=http://localhost:8787 ' +
    'y reiniciá el servidor Vite (Ctrl+C → npm run dev).'
  );
}

// Shape que devuelve el backend en POST /api/summoner
interface BackendSummonerResponse {
  puuid: string;
  summonerId: string;
  name: string;
  level: number;
  profileIconId: number;
  soloQ: { tier: string; rank: string; lp: number; wins: number; losses: number } | null;
  flex: { tier: string; rank: string; lp: number; wins: number; losses: number } | null;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`[${res.status}] ${text}`);
  }
  return res.json() as Promise<T>;
}

export async function getSummonerProfile(
  gameName: string,
  tagLine: string
): Promise<SummonerProfile> {
  const res = await fetch(`${BASE_URL}/api/summoner`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gameName, tagLine }),
  });

  const data = await handleResponse<BackendSummonerResponse>(res);

  const toRankEntry = (
    raw: BackendSummonerResponse['soloQ'],
    queueType: string
  ): RankEntry | null => {
    if (!raw) return null;
    return {
      queueType,
      tier: raw.tier,
      rank: raw.rank,
      leaguePoints: raw.lp,
      wins: raw.wins,
      losses: raw.losses,
    };
  };

  return {
    account: { puuid: data.puuid, gameName, tagLine },
    summoner: {
      id: data.summonerId,
      puuid: data.puuid,
      name: data.name,
      profileIconId: data.profileIconId,
      summonerLevel: data.level,
    },
    soloQ: toRankEntry(data.soloQ, 'RANKED_SOLO_5x5'),
    flex: toRankEntry(data.flex, 'RANKED_FLEX_SR'),
  };
}

export async function getMatchIds(puuid: string, start = 0, count = 20): Promise<string[]> {
  const res = await fetch(
    `${BASE_URL}/api/matches?puuid=${encodeURIComponent(puuid)}&start=${start}&count=${count}`
  );
  return handleResponse<string[]>(res);
}

export async function getMatch(matchId: string, puuid: string): Promise<Match> {
  const res = await fetch(
    `${BASE_URL}/api/match/${encodeURIComponent(matchId)}?puuid=${encodeURIComponent(puuid)}`
  );
  return handleResponse<Match>(res);
}

export interface RankData {
  soloQ: { tier: string; rank: string; lp: number; wins: number; losses: number } | null;
  flex: { tier: string; rank: string; lp: number; wins: number; losses: number } | null;
  unavailable?: boolean;
}

export async function getRank(puuid: string): Promise<RankData> {
  const res = await fetch(`${BASE_URL}/api/rank/${encodeURIComponent(puuid)}`);
  return handleResponse<RankData>(res);
}
