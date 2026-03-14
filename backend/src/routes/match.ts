import { Hono } from 'hono';
import { riotFetch } from '../lib/riotFetch';
import type { MatchDTO, MatchResponse } from '../types/riot';

const REGIONAL = 'americas';

type Env = {
  RIOT_API_KEY: string;
};

export const matchRoute = new Hono<{ Bindings: Env }>();

// GET /api/match/:matchId?puuid=X
matchRoute.get('/:matchId', async (c) => {
  const matchId = c.req.param('matchId');
  const puuid = c.req.query('puuid');

  if (!puuid) {
    return c.json({ error: 'puuid es requerido' }, 400);
  }

  const apiKey = c.env.RIOT_API_KEY;
  if (!apiKey) {
    return c.json({ error: 'RIOT_API_KEY no configurada' }, 500);
  }

  const url = `https://${REGIONAL}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
  const res = await riotFetch(url, apiKey);

  if (!res.ok) {
    const errBody = await res.text();
    console.log(`[match] ${matchId} error ${res.status}:`, errBody);
    if (res.status === 404) {
      return c.json({ error: 'Partida no encontrada' }, 404);
    }
    return c.json({ error: `Error en match-v5: ${res.status}` }, 502);
  }

  const data = await res.json<MatchDTO>();
  const { info, metadata } = data;

  const result: MatchResponse = {
    matchId: metadata.matchId,
    gameMode: info.gameMode,
    gameDuration: info.gameDuration,
    gameCreation: info.gameCreation,
    participants: info.participants.map((p) => ({
      puuid: p.puuid,
      summonerId: p.summonerId,
      summonerName: p.riotIdGameName || p.summonerName || 'Desconocido',
      tagLine: p.riotIdTagline || '',
      championName: p.championName,
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      summonerLevel: p.summonerLevel,
      win: p.win,
      teamId: p.teamId,
      individualPosition: p.individualPosition,
      summoner1Id: p.summoner1Id,
      summoner2Id: p.summoner2Id,
      items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6],
      doubleKills: p.doubleKills,
      tripleKills: p.tripleKills,
      quadraKills: p.quadraKills,
      pentaKills: p.pentaKills,
      cs: p.totalMinionsKilled + p.neutralMinionsKilled,
    })),
  };

  return c.json(result);
});
