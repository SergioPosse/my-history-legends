import { Hono } from 'hono';
import { riotFetch } from '../lib/riotFetch';

// match-v5 usa routing regional (no platform)
// americas cubre NA, LAN, LAS, BR
const REGIONAL = 'americas';

type Env = {
  RIOT_API_KEY: string;
};

export const matchesRoute = new Hono<{ Bindings: Env }>();

// GET /api/matches?puuid=X&count=20&start=0
matchesRoute.get('/', async (c) => {
  const puuid = c.req.query('puuid');
  const count = Number(c.req.query('count') ?? '3');
  const start = Number(c.req.query('start') ?? '0');

  if (!puuid) {
    return c.json({ error: 'puuid es requerido' }, 400);
  }

  const apiKey = c.env.RIOT_API_KEY;
  if (!apiKey) {
    return c.json({ error: 'RIOT_API_KEY no configurada' }, 500);
  }

  const url = `https://${REGIONAL}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?start=${start}&count=${count}`;
  console.log('[matches] URL:', url);

  const res = await riotFetch(url, apiKey);
  console.log('[matches] status:', res.status);

  if (!res.ok) {
    const errBody = await res.text();
    console.log('[matches] error:', errBody);
    return c.json({ error: `Error en match-v5: ${res.status}` }, 502);
  }

  const matchIds = await res.json<string[]>();
  console.log('[matches] IDs obtenidos:', matchIds.length);
  return c.json(matchIds);
});
