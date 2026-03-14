# Riot API — Documentación de endpoints usados

> Referencia oficial: https://developer.riotgames.com/apis  
> Autenticación: header `X-Riot-Token: <RIOT_API_KEY>` en todas las requests.

---

## Routing

### Clusters regionales
Usados en `account-v1` y `match-v5`.

| Cluster | Cubre |
|---------|-------|
| `americas` | NA, LAN (LA1), LAS (LA2), Brasil |
| `asia` | KR, JP |
| `europe` | EUW, EUNE, TR, RU |
| `esports` | Torneos oficiales |

### Plataformas (servidores)
Usados en `summoner-v4` y `league-v4`.

| Plataforma | Región |
|------------|--------|
| `la1` | LAN — Latin America North (México, Colombia…) |
| `la2` | LAS — Latin America South (Argentina, Chile, Perú…) |
| `na1` | North America |
| `euw1` | Europe West |
| `eun1` | Europe Nordic & East |
| `br1` | Brasil |
| `kr` | Korea |
| `jp1` | Japan |
| `oc1` | Oceania |

---

## Rate Limits (dev key)

| Límite | Ventana |
|--------|---------|
| 20 requests | por segundo |
| 100 requests | por 2 minutos |

Con una **Personal key** (aprobada por Riot): 2400 req/min.

---

## Endpoints usados en el proyecto

---

### 1. `account-v1` — Obtener PUUID por Riot ID

```
GET https://americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}
```

**Cuándo usarlo:** Primer paso del flujo. Convierte `gameName#tagLine` (ej: `Faker#KR1`) en `puuid`.

**Parámetros de ruta:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `gameName` | string | Nombre del juego (antes del `#`). Soporta tildes y espacios — URL-encode con `encodeURIComponent`. |
| `tagLine` | string | Tag (después del `#`). |

**Response — `AccountDto`:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `puuid` | string | Encrypted PUUID, exactamente 78 caracteres. Identificador universal del jugador. |
| `gameName` | string | Puede no venir si la cuenta no tiene nombre. |
| `tagLine` | string | Puede no venir si la cuenta no tiene tag. |

**Errores comunes:**
- `404` — Riot ID no existe.
- `403` — API key inválida o expirada.

**Archivo:** `backend/src/routes/summoner.ts`

---

### 2. `summoner-v4` — Obtener datos del invocador por PUUID

```
GET https://{platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/{encryptedPUUID}
```

**Cuándo usarlo:** Segundo paso. Con el `puuid` obtenemos el nivel del invocador e ícono de perfil.

**Response — `SummonerDTO`:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `puuid` | string | PUUID del invocador. |
| `summonerLevel` | long | Nivel actual. |
| `profileIconId` | int | ID del ícono de perfil. Usar con Data Dragon para mostrar la imagen. |
| `revisionDate` | long | Epoch ms de la última modificación del perfil. |

> ⚠️ **Nota importante:** Los campos `id` (summonerId) y `accountId` **ya no se devuelven** para API keys que no usan RSO (OAuth). No depender de ellos. Usar `puuid` como identificador principal.

**Archivo:** `backend/src/routes/summoner.ts`

---

### 3. `league-v4` — Obtener rango por PUUID

```
GET https://{platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/{encryptedPUUID}
```

**Cuándo usarlo:** Tercer paso. Devuelve todas las ligas rankeadas del jugador (SoloQ, Flex, etc.).

> ✅ Este endpoint usa `puuid` directamente — **no requiere `summonerId`**. Es el correcto para dev keys.  
> ❌ Evitar `league-v4/entries/by-summoner/{summonerId}` — devuelve 500 para dev keys porque `summoner-v4` ya no provee el `id`.

**Response — `Set[LeagueEntryDTO]`:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `queueType` | string | `RANKED_SOLO_5x5` o `RANKED_FLEX_SR` |
| `tier` | string | `IRON`, `BRONZE`, `SILVER`, `GOLD`, `PLATINUM`, `EMERALD`, `DIAMOND`, `MASTER`, `GRANDMASTER`, `CHALLENGER` |
| `rank` | string | División: `I`, `II`, `III`, `IV` |
| `leaguePoints` | int | LP actuales |
| `wins` | int | Victorias en la temporada |
| `losses` | int | Derrotas en la temporada |
| `hotStreak` | boolean | ¿En racha ganadora? |
| `veteran` | boolean | ¿Veterano en esa división? |
| `freshBlood` | boolean | ¿Recién ascendido? |
| `miniSeries` | MiniSeriesDTO | Datos de promoción (si está en series) |

**Otros endpoints útiles de `league-v4`:**

| Endpoint | Descripción |
|----------|-------------|
| `GET /lol/league/v4/challengerleagues/by-queue/{queue}` | Liga Challenger completa |
| `GET /lol/league/v4/grandmasterleagues/by-queue/{queue}` | Liga Grandmaster completa |
| `GET /lol/league/v4/masterleagues/by-queue/{queue}` | Liga Master completa |
| `GET /lol/league/v4/entries/{queue}/{tier}/{division}` | Todos los jugadores de una división específica (paginado) |

**Valores de `queue`:** `RANKED_SOLO_5x5`, `RANKED_FLEX_SR`, `RANKED_TFT`

**Archivo:** `backend/src/routes/summoner.ts`

---

### 4. `match-v5` — Obtener lista de IDs de partidas

```
GET https://{regional}.api.riotgames.com/lol/match/v5/matches/by-puuid/{puuid}/ids
```

**Cuándo usarlo:** Para cargar el historial de partidas de un jugador.

**Query params opcionales:**
| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `start` | int | `0` | Índice de paginación (offset) |
| `count` | int | `20` | Cantidad de IDs a retornar (máx: `100`) |
| `queue` | int | — | Filtrar por tipo de cola (ej: `420` = SoloQ, `450` = ARAM, `440` = Flex) |
| `type` | string | — | `ranked`, `normal`, `tourney`, `tutorial` |
| `startTime` | long | — | Epoch en segundos — partidas desde esta fecha |
| `endTime` | long | — | Epoch en segundos — partidas hasta esta fecha |

> ⚠️ Partidas anteriores al 16 de junio de 2021 no están disponibles si se usa `startTime`.

**Response:** `string[]` — Array de matchIds (ej: `["LA2_1578444826", ...]`)

> ⚠️ Con dev key el límite de rate es el cuello de botella. Usar `count: 3` en desarrollo para no agotar los créditos.

**Archivo:** `backend/src/routes/matches.ts`

---

### 5. `match-v5` — Obtener detalle de una partida

```
GET https://{regional}.api.riotgames.com/lol/match/v5/matches/{matchId}
```

**Cuándo usarlo:** Para mostrar el detalle completo de una partida (participantes, KDA, ítems, etc.).

**Response — `MatchDto`:**

**`metadata`:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `matchId` | string | ID único de la partida |
| `participants` | List[string] | Lista de PUUIDs de los 10 participantes |

**`info`:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `gameMode` | string | `CLASSIC`, `ARAM`, `CHERRY` (Arena), `URF`, `NEXUSBLITZ`… |
| `gameDuration` | long | Duración en segundos (post-patch 11.20). En partidas antiguas puede estar en ms — verificar con `gameEndTimestamp`. |
| `gameCreation` | long | Epoch ms de inicio de la partida |
| `gameEndTimestamp` | long | Epoch ms del fin (disponible desde patch 11.20) |
| `queueId` | int | Ver tabla de IDs de cola |
| `participants` | List[ParticipantDto] | Los 10 participantes |

**Campos clave de `ParticipantDto` que usamos:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `puuid` | string | PUUID del participante |
| `riotIdGameName` | string | Nombre actual del jugador |
| `summonerName` | string | Nombre legacy (puede estar vacío en cuentas nuevas) |
| `championName` | string | Nombre del campeón (ej: `Jinx`, `MonkeyKing` para Wukong) |
| `teamId` | int | `100` = Equipo Azul, `200` = Equipo Rojo |
| `win` | boolean | ¿Ganó la partida? |
| `kills` / `deaths` / `assists` | int | KDA |
| `summonerLevel` | int | Nivel del invocador al momento de la partida |
| `individualPosition` | string | `TOP`, `JUNGLE`, `MIDDLE`, `BOTTOM`, `UTILITY` |
| `summoner1Id` / `summoner2Id` | int | IDs de hechizos de invocador (Flash=4, Ignite=14…) |
| `item0`–`item6` | int | IDs de ítems (0 = slot vacío). item6 = trinket |
| `totalMinionsKilled` | int | CS de minions |
| `neutralMinionsKilled` | int | CS de jungle |
| `doubleKills` / `tripleKills` / `quadraKills` / `pentaKills` | int | Multikills |

**Otros endpoints útiles de `match-v5`:**

| Endpoint | Descripción |
|----------|-------------|
| `GET /lol/match/v5/matches/{matchId}/timeline` | Timeline detallada: eventos por minuto, kills con posición, torres derribadas, items comprados. Útil para análisis profundo. |
| `GET /lol/match/v5/matches/by-puuid/{puuid}/replays` | IDs de replays disponibles para descargar. |

**Archivo:** `backend/src/routes/match.ts`

---

## Endpoints disponibles pero no implementados (potencial futuro)

| API | Endpoint | Para qué sirve |
|-----|----------|----------------|
| `champion-mastery-v4` | `GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}` | Maestría de campeones del jugador (puntos, nivel 7, etc.) |
| `champion-mastery-v4` | `GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}/top` | Top 3 (o N) campeones con más maestría |
| `lol-challenges-v1` | `GET /lol/challenges/v1/player-data/{puuid}` | Desafíos completados, percentil, nivel (Iron/Bronze/…/Challenger) |
| `spectator-v5` | `GET /lol/spectator/v5/active-games/by-summoner/{encryptedPUUID}` | Partida en curso de un jugador (live game). Útil para mostrar si está jugando ahora. |
| `match-v5` | `GET /lol/match/v5/matches/{matchId}/timeline` | Eventos detallados por minuto: kills con coordenadas, items comprados, torres, dragones. |
| `clash-v1` | `GET /lol/clash/v1/players/by-puuid/{encryptedPUUID}` | Equipos de Clash actuales del jugador |

---

## Data Dragon (imágenes — sin API key)

Base URL: `https://ddragon.leagueoflegends.com/cdn/{version}/`

```
# Versión más reciente
GET https://ddragon.leagueoflegends.com/api/versions.json
→ ["15.7.1", "15.6.1", ...]   (primer elemento = latest)
```

| Recurso | URL |
|---------|-----|
| Ícono de campeón | `/cdn/{version}/img/champion/{ChampionName}.png` |
| Ícono de ítem | `/cdn/{version}/img/item/{itemId}.png` |
| Ícono de hechizo de invocador | `/cdn/{version}/img/spell/{spellName}.png` |
| Ícono de perfil | `/cdn/{version}/img/profileicon/{iconId}.png` |
| Splash art (loading) | `/cdn/img/champion/loading/{ChampionName}_0.jpg` (sin versión) |
| Splash art full | `/cdn/img/champion/splash/{ChampionName}_0.jpg` (sin versión) |
| Datos de todos los ítems | `/cdn/{version}/data/en_US/item.json` |
| Datos de hechizos de invocador | `/cdn/{version}/data/en_US/summoner.json` |

> **Excepciones en nombres de campeones:**
> - Wukong → `MonkeyKing`
> - Nunu & Willump → `Nunu`
> - Renata Glasc → `Renata`
> Ver `frontend/src/utils/ddragon.ts` para el mapeo completo.

### IDs de Summoner Spells comunes

| ID | Nombre en ddragon | Hechizo |
|----|-------------------|---------|
| 4 | `SummonerFlash` | Flash |
| 14 | `SummonerDot` | Ignite |
| 11 | `SummonerSmite` | Smite |
| 12 | `SummonerTeleport` | Teleport |
| 3 | `SummonerExhaust` | Exhaust |
| 7 | `SummonerHeal` | Heal |
| 21 | `SummonerBarrier` | Barrier |
| 6 | `SummonerHaste` | Ghost |
| 1 | `SummonerBoost` | Cleanse |
| 13 | `SummonerMana` | Clarity |
| 32 | `SummonerSnowball` | Mark (ARAM) |

### IDs de colas (queueId) comunes

| ID | Modo |
|----|------|
| 420 | Ranked Solo/Duo |
| 440 | Ranked Flex |
| 450 | ARAM |
| 400 | Normal Draft |
| 430 | Normal Blind |
| 490 | Normal Quickplay |
| 1700 | Arena (Cherry) |
| 900 | URF |
| 1900 | URF (Pick) |
| 0 | Custom / Tutorial |

---

## Flujo completo implementado

```
[Usuario busca "gameName#tagLine"]
        │
        ▼
account-v1  →  /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}
        │      cluster: americas
        │      → { puuid, gameName, tagLine }
        │
        ├──► summoner-v4  →  /lol/summoner/v4/summoners/by-puuid/{puuid}
        │         platform: la2
        │         → { summonerLevel, profileIconId }
        │
        ├──► league-v4  →  /lol/league/v4/entries/by-puuid/{puuid}
        │         platform: la2
        │         → [ { queueType, tier, rank, lp, wins, losses }, ... ]
        │
        └──► match-v5 (IDs)  →  /lol/match/v5/matches/by-puuid/{puuid}/ids?start=0&count=3
                  cluster: americas
                  → ["LA2_xxx", "LA2_yyy", ...]
                         │
                         └──► match-v5 (detalle, por cada ID)
                                    /lol/match/v5/matches/{matchId}
                                    cluster: americas
                                    → { gameMode, gameDuration, participants[10] }
```
