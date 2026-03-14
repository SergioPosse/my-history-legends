const KEY_DEFAULT = 'default_summoner';
const KEY_FAVORITES = 'favorite_summoners';

export interface DefaultSummoner {
  gameName: string;
  tagLine: string;
}

export interface FavoriteSummoner {
  gameName: string;
  tagLine: string;
  label: string;
  puuid?: string; // estable aunque cambie el Riot ID
}

export function isFavorite(gameName: string, tagLine: string): boolean {
  return getFavorites().some((f) => f.gameName === gameName && f.tagLine === tagLine);
}

export function getDefaultSummoner(): DefaultSummoner | null {
  try {
    const raw = localStorage.getItem(KEY_DEFAULT);
    if (!raw) return null;
    return JSON.parse(raw) as DefaultSummoner;
  } catch {
    return null;
  }
}

export function setDefaultSummoner(gameName: string, tagLine: string): void {
  localStorage.setItem(KEY_DEFAULT, JSON.stringify({ gameName, tagLine }));
}

export function getFavorites(): FavoriteSummoner[] {
  try {
    const raw = localStorage.getItem(KEY_FAVORITES);
    if (!raw) return [];
    return JSON.parse(raw) as FavoriteSummoner[];
  } catch {
    return [];
  }
}

export function addFavorite(gameName: string, tagLine: string, label: string, puuid?: string): void {
  const current = getFavorites();
  const exists = current.some(
    (f) => f.gameName === gameName && f.tagLine === tagLine
  );
  if (!exists) {
    current.push({ gameName, tagLine, label, puuid });
    localStorage.setItem(KEY_FAVORITES, JSON.stringify(current));
  }
}

export function removeFavorite(gameName: string, tagLine: string): void {
  const updated = getFavorites().filter(
    (f) => !(f.gameName === gameName && f.tagLine === tagLine)
  );
  localStorage.setItem(KEY_FAVORITES, JSON.stringify(updated));
}
