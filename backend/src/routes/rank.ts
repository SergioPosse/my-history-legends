import { Hono } from 'hono';
import { riotFetch } from '../lib/riotFetch';
import type { LeagueEntryDTO, RankInfo } from '../types/riot';

const PLATFORM = 'la2';

type Env = {
  RIOT_API_KEY: string;
};

export const rankRoute = new Hono<{ Bindings: Env }>();

// GET /api/rank/:puuid
rankRoute.get('/:puuid', async (c) => {
  const puuid = c.req.param('puuid');

  const apiKey = c.env.RIOT_API_KEY;
  if (!apiKey) {
    return c.json({ error: 'RIOT_API_KEY no configurada' }, 500);
  }

  console.log('[rank] puuid recibido:', puuid);
  const url = `https://${PLATFORM}.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`;
  console.log('[rank] URL:', url);

  const res = await riotFetch(url, apiKey);
  console.log('[rank] status:', res.status);

  if (!res.ok) {
    const errBody = await res.text();
    console.log('[rank] error body:', errBody);
    return c.json({ soloQ: null, flex: null, unavailable: res.status !== 404 });
  }

  const entries = await res.json<LeagueEntryDTO[]>();

  const toRankInfo = (entry: LeagueEntryDTO): RankInfo => ({
    tier: entry.tier,
    rank: entry.rank,
    lp: entry.leaguePoints,
    wins: entry.wins,
    losses: entry.losses,
  });

  const soloEntry = entries.find((e) => e.queueType === 'RANKED_SOLO_5x5');
  const flexEntry = entries.find((e) => e.queueType === 'RANKED_FLEX_SR');

  return c.json({
    soloQ: soloEntry ? toRankInfo(soloEntry) : null,
    flex: flexEntry ? toRankInfo(flexEntry) : null,
  });
});
