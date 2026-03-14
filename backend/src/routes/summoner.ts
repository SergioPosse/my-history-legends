import { Hono } from 'hono';
import { riotFetch } from '../lib/riotFetch';
import type {
  RiotAccountDTO,
  SummonerDTO,
  LeagueEntryDTO,
  RankInfo,
  SummonerResponse,
} from '../types/riot';

// LA2 = LAS (Latin America South: Argentina, Chile, Perú, etc.)
// LA1 = LAN (Latin America North: México, Colombia, etc.)
// REGIONAL americas cubre ambas para account-v1
const PLATFORM = 'la2';
const REGIONAL = 'americas';

type Env = {
  RIOT_API_KEY: string;
};

export const summonerRoute = new Hono<{ Bindings: Env }>();

summonerRoute.post('/', async (c) => {
  const body = await c.req.json<{ gameName?: string; tagLine?: string }>();
  const { gameName, tagLine } = body;

  if (!gameName || !tagLine) {
    return c.json({ error: 'gameName y tagLine son requeridos' }, 400);
  }

  const apiKey = c.env.RIOT_API_KEY;
  if (!apiKey) {
    return c.json({ error: 'RIOT_API_KEY no configurada en el entorno' }, 500);
  }

  // 1) account-v1 → PUUID
  const accountUrl = `https://${REGIONAL}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  console.log('[summoner] body recibido:', { gameName, tagLine });
  console.log('[summoner] account-v1 URL:', accountUrl);

  const accountRes = await riotFetch(accountUrl, apiKey);
  console.log('[summoner] account-v1 status:', accountRes.status);

  if (!accountRes.ok) {
    const errBody = await accountRes.text();
    console.log('[summoner] account-v1 error body:', errBody);
    if (accountRes.status === 404) {
      return c.json({ error: 'Invocador no encontrado' }, 404);
    }
    return c.json({ error: `Error en account-v1: ${accountRes.status}` }, 502);
  }

  const account = await accountRes.json<RiotAccountDTO>();

  console.log('[summoner] PUUID obtenido:', account.puuid);

  // 2) summoner-v4 → summonerId, level
  const summonerUrl = `https://${PLATFORM}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${account.puuid}`;
  console.log('[summoner] summoner-v4 URL:', summonerUrl);

  const summonerRes = await riotFetch(summonerUrl, apiKey);
  console.log('[summoner] summoner-v4 status:', summonerRes.status);

  if (!summonerRes.ok) {
    const errBody = await summonerRes.text();
    console.log('[summoner] summoner-v4 error body:', errBody);
    if (summonerRes.status === 404) {
      return c.json({ error: 'Summoner no encontrado para este PUUID' }, 404);
    }
    return c.json({ error: `Error en summoner-v4: ${summonerRes.status}` }, 502);
  }

  const summoner = await summonerRes.json<SummonerDTO>();
  console.log('[summoner] summoner-v4 body completo:', JSON.stringify(summoner));

  // 3) league-v4 by-puuid → soloQ y flex (no necesita summonerId)
  let soloEntry: LeagueEntryDTO | undefined;
  let flexEntry: LeagueEntryDTO | undefined;

  const leagueUrl = `https://${PLATFORM}.api.riotgames.com/lol/league/v4/entries/by-puuid/${account.puuid}`;
  console.log('[summoner] league-v4 URL:', leagueUrl);

  const leagueRes = await riotFetch(leagueUrl, apiKey);
  console.log('[summoner] league-v4 status:', leagueRes.status);

  if (leagueRes.ok) {
    const entries = await leagueRes.json<LeagueEntryDTO[]>();
    soloEntry = entries.find((e) => e.queueType === 'RANKED_SOLO_5x5');
    flexEntry = entries.find((e) => e.queueType === 'RANKED_FLEX_SR');
  } else {
    const errBody = await leagueRes.text();
    console.log('[summoner] league-v4 error (no-fatal):', leagueRes.status, errBody);
  }

  const toRankInfo = (entry: LeagueEntryDTO): RankInfo => ({
    tier: entry.tier,
    rank: entry.rank,
    lp: entry.leaguePoints,
    wins: entry.wins,
    losses: entry.losses,
  });

  const result: SummonerResponse = {
    puuid: account.puuid,
    summonerId: summoner.id ?? null,
    name: `${account.gameName}#${account.tagLine}`,
    level: summoner.summonerLevel,
    profileIconId: summoner.profileIconId,
    soloQ: soloEntry ? toRankInfo(soloEntry) : null,
    flex: flexEntry ? toRankInfo(flexEntry) : null,
  };

  console.log('[summoner] resultado final:', JSON.stringify(result));
  return c.json(result);
});
