// account-v1
export interface RiotAccount {
  puuid: string;
  gameName: string;
  tagLine: string;
}

// summoner-v4
export interface Summoner {
  id: string;
  puuid: string;
  name: string;
  profileIconId: number;
  summonerLevel: number;
}

// league-v4
export interface RankEntry {
  queueType: 'RANKED_SOLO_5x5' | 'RANKED_FLEX_SR' | string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
}

// match-v5 participant (un jugador dentro de una partida)
// teamId 100 = equipo azul, 200 = equipo rojo
export interface MatchParticipant {
  puuid: string;
  summonerId: string;
  summonerName: string;
  tagLine: string;
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  summonerLevel: number;
  win: boolean;
  individualPosition: string;
  teamId: 100 | 200;
  summoner1Id: number;
  summoner2Id: number;
  items: number[];
  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;
  cs: number;
}

// match-v5 — shape del endpoint GET /api/match/:id
export interface Match {
  matchId: string;
  gameMode: string;
  gameDuration: number;   // segundos
  gameCreation: number;   // timestamp ms
  participants: MatchParticipant[];
}

// Shape compuesto que devuelve POST /api/summoner (mapeado en api.ts)
export interface SummonerProfile {
  account: RiotAccount;
  summoner: Summoner;
  soloQ: RankEntry | null;
  flex: RankEntry | null;
}
