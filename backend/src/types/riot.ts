// account-v1: GET /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}
export interface RiotAccountDTO {
  puuid: string;
  gameName: string;
  tagLine: string;
}

// summoner-v4: GET /lol/summoner/v4/summoners/by-puuid/{encryptedPUUID}
// Nota: Riot eliminó `id` y `accountId` del response para API keys no-RSO (2024+).
// Solo quedan: puuid, profileIconId, revisionDate, summonerLevel
export interface SummonerDTO {
  accountId?: string;
  profileIconId: number;
  revisionDate: number;
  id?: string;
  puuid: string;
  summonerLevel: number;
}

// league-v4: GET /lol/league/v4/entries/by-summoner/{encryptedSummonerId}
export interface LeagueEntryDTO {
  leagueId: string;
  summonerId: string;
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
  hotStreak: boolean;
  veteran: boolean;
  freshBlood: boolean;
  inactive: boolean;
}

export interface RankInfo {
  tier: string;
  rank: string;
  lp: number;
  wins: number;
  losses: number;
}

export interface SummonerResponse {
  puuid: string;
  summonerId: string | null;
  name: string;
  level: number;
  profileIconId: number;
  soloQ: RankInfo | null;
  flex: RankInfo | null;
}

// match-v5: GET /lol/match/v5/matches/{matchId}
// Solo los campos que usamos del response real de Riot
export interface MatchParticipantDTO {
  puuid: string;
  summonerId: string;
  riotIdGameName: string;
  riotIdTagline: string;
  summonerName: string;
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  summonerLevel: number;
  win: boolean;
  teamId: 100 | 200;
  individualPosition: string;
  summoner1Id: number;
  summoner2Id: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
}

export interface MatchInfoDTO {
  gameMode: string;
  gameDuration: number;
  gameCreation: number;
  participants: MatchParticipantDTO[];
}

export interface MatchDTO {
  metadata: { matchId: string };
  info: MatchInfoDTO;
}

// Shape que devuelve GET /api/match/:id al frontend
export interface MatchResponse {
  matchId: string;
  gameMode: string;
  gameDuration: number;
  gameCreation: number;
  participants: {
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
    teamId: 100 | 200;
    individualPosition: string;
    summoner1Id: number;
    summoner2Id: number;
    items: number[];
    doubleKills: number;
    tripleKills: number;
    quadraKills: number;
    pentaKills: number;
    cs: number;
  }[];
}
