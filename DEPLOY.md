# Deploy & Infraestructura — My History Legends

## Stack recomendado

Todo dentro del ecosistema **Cloudflare** — una sola plataforma para frontend, backend y base de datos.

| Capa | Servicio | Tier gratuito |
|------|----------|---------------|
| Backend (Hono Worker) | Cloudflare Workers | ✅ Free |
| Frontend (React + Vite) | Cloudflare Pages | ✅ Free |
| Base de datos (SQLite) | Cloudflare D1 | ✅ Free |
| Polling programado | Cloudflare Cron Triggers | ✅ Free |

---

## Deploy del backend (Worker)

```bash
cd backend
npx wrangler deploy
```

Agregar la API key como secret (no en código):
```bash
wrangler secret put RIOT_API_KEY
```

## Deploy del frontend (Pages)

Conectar el repositorio en [dash.cloudflare.com](https://dash.cloudflare.com) → Pages → New Project.

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Variable de entorno:** `VITE_API_URL = https://tu-worker.tusubdomain.workers.dev`

---

## Base de datos: Cloudflare D1

D1 es SQLite serverless, nativo en Workers. Se bindea directo sin HTTP extra.

### Crear la base de datos

```bash
wrangler d1 create my-history-db
```

Agregar en `wrangler.toml`:
```toml
[[d1_databases]]
binding = "DB"
database_name = "my-history-db"
database_id = "PEGAR-EL-ID-QUE-DEVUELVE-EL-COMANDO"
```

### Schema

```sql
-- Invocadores conocidos (fuente de verdad)
CREATE TABLE summoners (
  puuid       TEXT PRIMARY KEY,
  game_name   TEXT NOT NULL,
  tag_line    TEXT NOT NULL,
  is_favorite INTEGER DEFAULT 0,  -- 1 = favorito a trackear
  first_seen  INTEGER NOT NULL,   -- unix ms
  updated_at  INTEGER NOT NULL
);

-- Historial de cambios de nombre
CREATE TABLE name_history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  puuid       TEXT NOT NULL REFERENCES summoners(puuid),
  game_name   TEXT NOT NULL,
  tag_line    TEXT NOT NULL,
  recorded_at INTEGER NOT NULL
);

-- Historial de rank (futuro)
CREATE TABLE rank_history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  puuid       TEXT NOT NULL REFERENCES summoners(puuid),
  queue       TEXT NOT NULL,  -- RANKED_SOLO_5x5 | RANKED_FLEX_SR
  tier        TEXT,
  rank        TEXT,
  lp          INTEGER,
  wins        INTEGER,
  losses      INTEGER,
  recorded_at INTEGER NOT NULL
);
```

---

## Polling con Cron Triggers

En `wrangler.toml`:
```toml
[[triggers]]
crons = ["0 6 * * *"]  # cada día a las 6 AM UTC (3 AM Argentina)
```

Handler en el Worker:
```typescript
export default {
  fetch: app.fetch,  // Hono app actual

  async scheduled(_event, env: Env, _ctx) {
    const favs = await env.DB.prepare(
      'SELECT puuid, game_name, tag_line FROM summoners WHERE is_favorite = 1'
    ).all();

    for (const s of favs.results) {
      // Consultar Riot account-v1 con el puuid
      const res = await riotFetch(
        `https://americas.api.riotgames.com/riot/account/v1/accounts/by-puuid/${s.puuid}`,
        env.RIOT_API_KEY
      );
      if (!res.ok) continue;
      const account = await res.json<{ gameName: string; tagLine: string }>();

      // Si cambió el nombre, guardar el anterior en historial
      if (account.gameName !== s.game_name || account.tagLine !== s.tag_line) {
        await env.DB.prepare(
          'INSERT INTO name_history (puuid, game_name, tag_line, recorded_at) VALUES (?, ?, ?, ?)'
        ).bind(s.puuid, s.game_name, s.tag_line, Date.now()).run();

        await env.DB.prepare(
          'UPDATE summoners SET game_name = ?, tag_line = ?, updated_at = ? WHERE puuid = ?'
        ).bind(account.gameName, account.tagLine, Date.now(), s.puuid).run();
      }
    }
  }
};
```

---

## Endpoints a agregar

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/summoners/track` | Registrar un invocador como favorito a trackear |
| `DELETE` | `/api/summoners/:puuid/track` | Dejar de trackear |
| `GET` | `/api/summoners/:puuid/history` | Ver historial de nombres |
| `GET` | `/api/summoners/:puuid/ranks` | Ver historial de ranks (futuro) |

---

## Hoja de ruta

1. `wrangler d1 create my-history-db` + aplicar el schema
2. Deploy Worker (`wrangler deploy`) + Pages (dashboard web)
3. Endpoint `POST /api/summoners/track` → guarda puuid + nombre en D1
4. Botón "Trackear" en la profile card del frontend
5. Activar cron diario
6. Endpoint + vista de historial de nombres
