// Rate limiter para dev key de Riot: 20 req/s, 100 req/2min
// El estado es por-isolate en Cloudflare Workers (no persiste entre requests distintos).
// Para este proyecto personal es suficiente para evitar ráfagas dentro de un mismo request.

const MIN_INTERVAL_MS = 1000 / 20; // 50ms entre requests

let lastRequestTime = 0;

async function throttle(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_INTERVAL_MS) {
    await new Promise<void>((resolve) =>
      setTimeout(resolve, MIN_INTERVAL_MS - elapsed)
    );
  }
  lastRequestTime = Date.now();
}

export async function riotFetch(
  url: string,
  apiKey: string,
  timeoutMs = 8000
): Promise<Response> {
  await throttle();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { 'X-Riot-Token': apiKey },
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}
