let cachedVersion: string | null = null;

export async function getDdragonVersion(): Promise<string> {
  if (cachedVersion) return cachedVersion;
  try {
    const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
    const versions = await res.json() as string[];
    cachedVersion = versions[0];
    return cachedVersion;
  } catch {
    return '14.24.1';
  }
}

// Algunos campeones tienen nombre distinto en ddragon vs match-v5
const CHAMP_OVERRIDES: Record<string, string> = {
  'Wukong': 'MonkeyKing',
  'Nunu & Willump': 'Nunu',
  "Renata Glasc": 'Renata',
};

export function championIconUrl(championName: string, version: string): string {
  const name = CHAMP_OVERRIDES[championName] ?? championName;
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${name}.png`;
}

export function profileIconUrl(iconId: number, version: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${iconId}.png`;
}

// Splash art full-width (no requiere version, ~1215×717px)
export function championSplashUrl(championName: string): string {
  const name = CHAMP_OVERRIDES[championName] ?? championName;
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${name}_0.jpg`;
}

export function itemIconUrl(itemId: number, version: string): string {
  if (!itemId) return '';
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

// Cache de datos de ítems: itemId (string) → nombre
let itemDataCache: Record<string, { name: string }> | null = null;
let itemDataPromise: Promise<Record<string, { name: string }>> | null = null;

export async function getItemNames(version: string): Promise<Record<string, string>> {
  if (!itemDataPromise) {
    itemDataPromise = fetch(
      `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/item.json`
    )
      .then((r) => r.json() as Promise<{ data: Record<string, { name: string }> }>)
      .then((json) => {
        itemDataCache = json.data;
        return json.data;
      })
      .catch(() => {
        itemDataCache = {};
        return {};
      });
  }
  const data = await itemDataPromise;
  return Object.fromEntries(Object.entries(data).map(([id, v]) => [id, v.name]));
}

// Mapping de summoner spell ID → nombre del archivo en ddragon
const SPELL_NAMES: Record<number, string> = {
  1:  'SummonerBoost',
  3:  'SummonerExhaust',
  4:  'SummonerFlash',
  6:  'SummonerHaste',
  7:  'SummonerHeal',
  11: 'SummonerSmite',
  12: 'SummonerTeleport',
  13: 'SummonerMana',
  14: 'SummonerDot',
  21: 'SummonerBarrier',
  32: 'SummonerSnowball',
  39: 'SummonerSnowURFSnowball_Mark',
  54: 'SummonerPlaceholder',
  55: 'SummonerPlaceholderDebuff',
  58: 'SummonerTeleportUpgrade',
  2201: 'SummonerFlash',
};

export function summonerSpellUrl(spellId: number, version: string): string {
  const name = SPELL_NAMES[spellId] ?? 'SummonerFlash';
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${name}.png`;
}

// Community Dragon — iconos de posición
// https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-clash/global/default/assets/images/position-selector/positions/
const POSITION_MAP: Record<string, { key: string; short: string; color: string }> = {
  TOP:     { key: 'top',     short: 'TOP', color: '#e2b96b' },
  JUNGLE:  { key: 'jungle',  short: 'JGL', color: '#6be29e' },
  MIDDLE:  { key: 'middle',  short: 'MID', color: '#6bb5e2' },
  BOTTOM:  { key: 'bottom',  short: 'ADC', color: '#e26b6b' },
  UTILITY: { key: 'utility', short: 'SUP', color: '#b06be2' },
};

const CDRAGON_BASE = 'https://raw.communitydragon.org/latest';

export function positionIconUrl(pos: string): string | null {
  const entry = POSITION_MAP[pos.toUpperCase()];
  if (!entry) return null;
  return `${CDRAGON_BASE}/plugins/rcp-fe-lol-clash/global/default/assets/images/position-selector/positions/icon-position-${entry.key}.png`;
}

export function positionLabel(pos: string): { short: string; color: string } {
  return POSITION_MAP[pos.toUpperCase()] ?? { short: '—', color: '#555' };
}

// Community Dragon — mini crests de rank
// https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/
export function rankIconUrl(tier: string): string {
  return `${CDRAGON_BASE}/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/${tier.toLowerCase()}.png`;
}

// Colores por tier para texto fallback
export const TIER_COLORS: Record<string, string> = {
  IRON:        '#8b7355',
  BRONZE:      '#cd7f32',
  SILVER:      '#c0c0c0',
  GOLD:        '#ffd700',
  PLATINUM:    '#4ec9b0',
  EMERALD:     '#2ecc71',
  DIAMOND:     '#a8d8ea',
  MASTER:      '#9b59b6',
  GRANDMASTER: '#e74c3c',
  CHALLENGER:  '#f0e68c',
};

export function topMultiKill(p: {
  pentaKills: number;
  quadraKills: number;
  tripleKills: number;
  doubleKills: number;
}): { count: number; color: string } | null {
  if (p.pentaKills > 0)  return { count: 5, color: '#ffd700' };
  if (p.quadraKills > 0) return { count: 4, color: '#ff6a00' };
  if (p.tripleKills > 0) return { count: 3, color: '#ff4d4d' };
  if (p.doubleKills > 0) return { count: 2, color: '#aaa' };
  return null;
}
