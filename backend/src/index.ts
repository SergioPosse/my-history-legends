import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { summonerRoute } from './routes/summoner';
import { matchesRoute } from './routes/matches';
import { matchRoute } from './routes/match';
import { rankRoute } from './routes/rank';

type Env = {
  RIOT_API_KEY: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use(
  '/api/*',
  cors({
    origin: (origin) => {
      // Desarrollo local + Cloudflare Pages (*.pages.dev) + dominio custom si lo hay
      if (!origin) return null;
      if (
        origin.startsWith('http://localhost') ||
        origin.startsWith('http://127.0.0.1') ||
        origin.endsWith('.pages.dev')
      ) return origin;
      return null;
    },
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
  })
);

app.route('/api/summoner', summonerRoute);
app.route('/api/matches', matchesRoute);
app.route('/api/match', matchRoute);
app.route('/api/rank', rankRoute);

export default app;
