# Guía de Deploy — My History Legends

Stack: **Cloudflare Workers** (backend) + **Cloudflare Pages** (frontend)  
Todo en una misma plataforma, todo gratuito para uso personal.

---

## ¿Necesito GitHub?

**Para el primer deploy: NO.**  
Cloudflare permite subir todo directamente desde la terminal sin tener un repositorio.

**Para deploys automáticos (recomendado a futuro): SÍ.**  
Si conectás GitHub, cada `git push` redespliega el frontend y backend automáticamente.

Esta guía cubre **ambos caminos**.

---

## Parte 1 — Crear cuenta en Cloudflare

1. Ir a [https://dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up)
2. Registrarse con email y contraseña
3. **No hace falta agregar un dominio ni una tarjeta de crédito**
4. Confirmar el email

---

## Parte 2 — Instalar / configurar Wrangler (CLI de Cloudflare)

Wrangler ya está instalado en el proyecto (`backend/node_modules/.bin/wrangler`).  
Hay que autenticarse con la cuenta de Cloudflare:

```bash
cd backend
npx wrangler login
```

Esto abre el navegador → autorizás el acceso → listo.  
Para verificar que funcionó:

```bash
npx wrangler whoami
```

Debería mostrar tu email y el Account ID.

---

## Parte 3 — Deploy del Backend (Worker)

### 3.1 — Primer deploy

```bash
cd backend
npm run deploy
```

Internamente ejecuta `wrangler deploy --minify`.  
Al terminar, la terminal muestra la URL del Worker, algo como:

```
https://backend.TU_USUARIO.workers.dev
```

**Copiá esa URL**, la vas a necesitar para el frontend.

### 3.2 — Cargar la API Key de Riot como Secret

Los secrets **nunca van al código** ni a GitHub. Se guardan encriptados en Cloudflare:

```bash
npx wrangler secret put RIOT_API_KEY
```

La terminal pide que escribas (o pegues) el valor. No se muestra mientras escribís.

Para verificar que quedó guardada:
```bash
npx wrangler secret list
```

### 3.3 — Verificar que el Worker funciona

Abrir en el navegador (o con curl):
```
https://backend.TU_USUARIO.workers.dev/api/summoner
```
Debería responder `{"error": "..."}` (no un error de red). Si responde, el Worker está vivo.

---

## Parte 4 — Deploy del Frontend (Pages)

### Opción A — Sin GitHub (Direct Upload)

```bash
cd frontend

# 1. Crear el build de producción
npm run build

# 2. Crear el proyecto en Pages y subir
npx wrangler pages deploy dist --project-name my-history-legends
```

La primera vez crea el proyecto automáticamente.  
Al terminar muestra la URL, algo como:

```
https://my-history-legends.pages.dev
```

Para deploys futuros (cuando hagas cambios):
```bash
cd frontend
npm run build
npx wrangler pages deploy dist --project-name my-history-legends
```

---

### Opción B — Con GitHub (deploy automático en cada push)

#### Paso 1 — Crear repositorio en GitHub

1. Ir a [https://github.com/new](https://github.com/new)
2. Nombre: `my-history-legends`
3. Privado (recomendado)
4. **No** inicializar con README (el proyecto ya tiene archivos)
5. Crear repositorio

#### Paso 2 — Subir el código

Desde la raíz del proyecto (`f:\my-history-legends`):

```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/my-history-legends.git
git push -u origin main
```

#### Paso 3 — Conectar Pages con el repo

1. Ir a [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages**
2. Elegir **Connect to Git** → autorizar GitHub → seleccionar el repo `my-history-legends`
3. Configurar el build:

| Campo | Valor |
|-------|-------|
| Project name | `my-history-legends` |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `frontend` |

4. Click **Save and Deploy**

Cloudflare construye y publica el frontend. URL: `https://my-history-legends.pages.dev`

---

## Parte 5 — Variable de entorno del Frontend (CRÍTICO)

El frontend necesita saber la URL del Worker. Esto se configura en el dashboard de Pages:

1. Ir a **Workers & Pages** → `my-history-legends` (el Pages)
2. **Settings** → **Environment variables** → **Production** → **Add variable**
3. Agregar:

| Variable | Valor |
|----------|-------|
| `VITE_API_URL` | `https://backend.TU_USUARIO.workers.dev` |

4. **Save**
5. Ir a **Deployments** → click en los `...` del último deploy → **Retry deployment**  
   (necesario para que el build tome la variable nueva)

> **Importante:** Las variables `VITE_*` se "queman" en el build, no se leen en runtime.
> Por eso hay que re-deployar después de agregarlas.

---

## Parte 6 — Actualizar el CORS del backend con la URL final

El backend ya acepta cualquier `*.pages.dev`. Si en algún momento usás un **dominio custom**
(ej: `miapp.com`), agregarlo en `backend/src/index.ts`:

```typescript
origin.endsWith('.pages.dev') ||
origin === 'https://miapp.com'   // ← agregar esta línea
```

Y re-deployar el Worker:
```bash
cd backend && npm run deploy
```

---

## Parte 7 — Verificar todo el flujo

1. Abrir `https://my-history-legends.pages.dev`
2. Buscar un invocador
3. Si aparecen los datos → todo funciona
4. Si hay error de red → revisar que `VITE_API_URL` esté bien en Pages y que se haya re-deploado

Para ver logs del Worker en tiempo real:
```bash
cd backend
npx wrangler tail
```

---

## Resumen de URLs del proyecto

| Servicio | URL |
|----------|-----|
| Frontend | `https://my-history-legends.pages.dev` |
| Backend | `https://backend.TU_USUARIO.workers.dev` |
| Dashboard | [dash.cloudflare.com](https://dash.cloudflare.com) |

---

## Cheat sheet — comandos útiles

```bash
# Re-deployar backend tras cambios
cd backend && npm run deploy

# Re-deployar frontend tras cambios (sin GitHub)
cd frontend && npm run build && npx wrangler pages deploy dist --project-name my-history-legends

# Ver secrets del Worker
cd backend && npx wrangler secret list

# Actualizar la API Key
cd backend && npx wrangler secret put RIOT_API_KEY

# Ver logs en vivo del Worker
cd backend && npx wrangler tail

# Ver deployments del frontend
cd frontend && npx wrangler pages deployment list --project-name my-history-legends
```

---

## Próximos pasos (cuando estés listo)

- [ ] Crear la base de datos D1 (ver `DEPLOY.md` sección base de datos)
- [ ] Implementar endpoint `POST /api/summoners/track`
- [ ] Agregar Cron Trigger para polling nocturno
- [ ] Conectar dominio custom (opcional, gratis con Cloudflare)
