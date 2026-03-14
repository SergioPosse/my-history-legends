import { useState, useEffect, useRef } from 'react';
import type { MatchParticipant } from '../types/riot';
import { getRank, type RankData } from '../services/api';
import {
  getDdragonVersion,
  championIconUrl,
  summonerSpellUrl,
  itemIconUrl,
  getItemNames,
  positionLabel,
  positionIconUrl,
  rankIconUrl,
  TIER_COLORS,
  topMultiKill,
} from '../utils/ddragon';

interface ParticipantRowProps {
  participant: MatchParticipant;
  isSearched: boolean;
  side?: 'left' | 'right';
  onSelectSummoner?: (gameName: string, tagLine: string) => void;
}

// Anchos fijos de columna (px) — iguales en ambos equipos
const W = {
  lvrank: 68,
  champ:  32,
  spells: 15,
  pos:    20,
  name:   86,
  multi:  24,
  kda:    52,
  build:  24,
} as const;

/** Celda de ancho fijo para que las columnas siempre ocupen el mismo espacio */
function Cell({ w, jc = 'center', children }: {
  w: number; jc?: 'center' | 'flex-start' | 'flex-end'; children?: React.ReactNode;
}) {
  return (
    <div style={{ width: w, minWidth: w, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: jc }}>
      {children}
    </div>
  );
}

// ── Rank badge ────────────────────────────────────────────────────────────────
function RankBadge({ entry, label }: { entry: RankData['soloQ']; label: string }) {
  if (!entry) return null;
  const color = TIER_COLORS[entry.tier.toUpperCase()] ?? '#aaa';
  const tierCap = entry.tier.charAt(0).toUpperCase() + entry.tier.slice(1).toLowerCase();
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <span style={{ fontSize: 8, color: '#555' }}>{label}</span>
      <img src={rankIconUrl(entry.tier)} alt={entry.tier}
        style={{ width: 12, height: 12, objectFit: 'contain' }}
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
      <span style={{ fontSize: 8, color, fontWeight: 600 }}>{tierCap} {entry.rank}</span>
    </span>
  );
}

// ── Build popover ─────────────────────────────────────────────────────────────
function BuildPopover({ items, cs, ver, itemNames }: {
  items: number[]; cs: number; ver: string | null; itemNames: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        popRef.current && !popRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const toggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 6, left: Math.max(8, r.left - 120) });
    }
    setOpen(v => !v);
  };

  const filledItems = items.filter(Boolean);

  return (
    <>
      <button ref={btnRef} onClick={toggle} title="Ver build y CS" style={{
        background: open ? 'rgba(160,196,255,0.15)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${open ? '#a0c4ff44' : '#2a2a3a'}`,
        color: open ? '#a0c4ff' : '#444',
        borderRadius: 4, width: 20, height: 20,
        cursor: 'pointer', fontSize: 12, lineHeight: 1,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, transition: 'all 0.15s',
      }}>
        ⊞
      </button>

      {open && (
        <div ref={popRef} style={{
          position: 'fixed', top: pos.top, left: pos.left,
          zIndex: 9999, background: '#12121f',
          border: '1px solid #2a2a3a', borderRadius: 8,
          padding: '12px 14px', boxShadow: '0 8px 32px rgba(0,0,0,0.7)',
          minWidth: 220,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <span style={{ fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: '0.08em' }}>CS</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#7aab55' }}>{cs}</span>
          </div>
          <div style={{ fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Build</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {items.map((id, i) =>
              ver && id
                ? <img key={i} src={itemIconUrl(id, ver)} alt=""
                    title={itemNames[String(id)] ?? `Item ${id}`}
                    style={{ width: 28, height: 28, borderRadius: 4, objectFit: 'cover', background: '#1a1a2e', border: '1px solid #2a2a3a' }}
                    onError={(e) => { (e.target as HTMLImageElement).style.opacity = '0.15'; }} />
                : <div key={i} style={{ width: 28, height: 28, borderRadius: 4, background: '#0d0d1a', border: '1px solid #1e1e2e', opacity: 0.3 }} />
            )}
          </div>
          {filledItems.length > 0 && (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {filledItems.map((id) => {
                const name = itemNames[String(id)];
                return name ? <span key={id} style={{ fontSize: 10, color: '#555' }}>· {name}</span> : null;
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}

// ── Level + Show rank ─────────────────────────────────────────────────────────
function LevelRank({
  summonerLevel, puuid, align,
}: { summonerLevel: number; puuid: string; align: 'left' | 'right' }) {
  const [rank, setRank] = useState<RankData | null>(null);
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const handleReveal = async () => {
    if (revealed || loading) return;
    setLoading(true);
    try {
      const data = await getRank(puuid);
      if (mounted.current) { setRank(data); setRevealed(true); }
    } catch {
      if (mounted.current) setRevealed(true);
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const itemAlign: 'flex-start' | 'flex-end' = align === 'right' ? 'flex-start' : 'flex-end';

  return (
    <div style={{
      width: '100%',
      display: 'flex', flexDirection: 'column', gap: 2,
      alignItems: itemAlign,
    }}>
      <span style={{
        fontSize: 9, color: '#6a7fa8',
        background: 'rgba(0,0,0,0.3)', borderRadius: 3, padding: '1px 5px',
        fontWeight: 600, width: '100%', textAlign: 'center', boxSizing: 'border-box',
      }}>
        Lv {summonerLevel}
      </span>

      {!revealed ? (
        <button onClick={() => void handleReveal()} disabled={loading} style={{
          background: 'rgba(120,80,180,0.1)', border: '1px solid #7a5caa33',
          color: loading ? '#333' : '#7a5caa', borderRadius: 3,
          padding: '1px 3px', fontSize: 8, cursor: loading ? 'default' : 'pointer',
          whiteSpace: 'nowrap', width: '100%', letterSpacing: '0.02em', boxSizing: 'border-box',
        }}>
          {loading ? '…' : 'Show rank'}
        </button>
      ) : rank?.unavailable ? (
        <span style={{ color: '#2e2e3e', fontSize: 8, textAlign: 'center', width: '100%' }} title="Requiere production key">No disp.</span>
      ) : !rank?.soloQ && !rank?.flex ? (
        <span style={{ color: '#333', fontSize: 8, textAlign: 'center', width: '100%' }}>Unranked</span>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: itemAlign, width: '100%' }}>
          <RankBadge entry={rank.soloQ} label="SQ" />
          <RankBadge entry={rank.flex} label="Fx" />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export function ParticipantRow({ participant, isSearched, side = 'left', onSelectSummoner }: ParticipantRowProps) {
  const {
    puuid, summonerName, tagLine, championName,
    kills, deaths, assists, summonerLevel,
    summoner1Id, summoner2Id, items,
    individualPosition, cs,
  } = participant;

  const [ver, setVer] = useState<string | null>(null);
  const [itemNames, setItemNames] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    getDdragonVersion().then((v) => {
      if (cancelled) return;
      setVer(v);
      getItemNames(v).then((names) => { if (!cancelled) setItemNames(names); });
    });
    return () => { cancelled = true; };
  }, []);

  const multiKill = topMultiKill(participant);
  const position = positionLabel(individualPosition);
  const posIcon = positionIconUrl(individualPosition);
  const isRight = side === 'right';

  // ── Contenidos de celdas ──

  const champContent = ver
    ? <img
        src={championIconUrl(championName, ver)}
        alt={championName} title={championName}
        style={{
          width: 28, height: 28, borderRadius: 5, objectFit: 'cover',
          border: '2px solid rgba(200,155,60,0.55)',
          boxShadow: '0 0 0 1px rgba(200,155,60,0.18), 0 0 7px rgba(200,155,60,0.28)',
        }}
        onError={(e) => { (e.target as HTMLImageElement).style.opacity = '0.2'; }}
      />
    : <div style={{
        width: 28, height: 28, borderRadius: 5, background: '#1a1a2e',
        border: '2px solid rgba(200,155,60,0.2)',
      }} />;

  const spellsContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {ver
        ? <>
            <img src={summonerSpellUrl(summoner1Id, ver)} alt="" style={{ width: 11, height: 11, borderRadius: 2 }} />
            <img src={summonerSpellUrl(summoner2Id, ver)} alt="" style={{ width: 11, height: 11, borderRadius: 2 }} />
          </>
        : <>
            <div style={{ width: 11, height: 11, background: '#1a1a2e', borderRadius: 2 }} />
            <div style={{ width: 11, height: 11, background: '#1a1a2e', borderRadius: 2 }} />
          </>
      }
    </div>
  );

  const posContent = (
    <div title={individualPosition} style={{ lineHeight: 0 }}>
      {posIcon
        ? <img src={posIcon} alt={position.short}
            style={{ width: 16, height: 16, objectFit: 'contain', opacity: 0.8 }}
            onError={(e) => {
              const el = e.currentTarget;
              el.style.display = 'none';
              if (el.nextSibling) (el.nextSibling as HTMLElement).style.display = 'inline';
            }} />
        : null
      }
      <span style={{
        display: posIcon ? 'none' : 'inline',
        fontSize: 8, fontWeight: 700, color: position.color,
        background: 'rgba(0,0,0,0.35)', borderRadius: 3, padding: '1px 3px',
      }}>
        {position.short}
      </span>
    </div>
  );

  // El nombre ocupa todo el ancho de su celda, alineado hacia el VS
  const nameContent = (
    <span
      onClick={() => onSelectSummoner && tagLine && onSelectSummoner(summonerName, tagLine)}
      title={tagLine ? `${summonerName}#${tagLine} — ver historial` : summonerName}
      style={{
        display: 'block', width: '100%',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        color: isSearched ? '#c89b3c' : '#ccc', fontSize: 10,
        fontWeight: isSearched ? 600 : 400,
        cursor: onSelectSummoner && tagLine ? 'pointer' : 'default',
        transition: 'color 0.15s',
        // Izquierdo: texto pegado a la derecha (hacia VS). Derecho: pegado a la izquierda (hacia VS).
        textAlign: isRight ? 'left' : 'right',
      }}
      onMouseEnter={(e) => { if (onSelectSummoner && tagLine) (e.target as HTMLElement).style.color = '#a0c4ff'; }}
      onMouseLeave={(e) => { (e.target as HTMLElement).style.color = isSearched ? '#c89b3c' : '#ccc'; }}
    >
      {summonerName}
    </span>
  );

  const kdaContent = (
    <span style={{
      fontSize: 10, fontFamily: 'monospace',
      color: deaths === 0 ? '#f0e040' : '#9ecbff',
    }}>
      {kills}/{deaths}/{assists}
    </span>
  );

  const multiContent = multiKill
    ? <span
        className={multiKill.count === 5 ? 'multikill-penta' : multiKill.count === 4 ? 'multikill-quadra' : undefined}
        style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 18, height: 18, borderRadius: '50%',
          border: `1.5px solid ${multiKill.color}`,
          color: multiKill.color, fontSize: 10, fontWeight: 800,
          background: `${multiKill.color}18`,
          boxShadow: `0 0 4px ${multiKill.color}55`,
        }}
      >
        {multiKill.count}
      </span>
    : null;

  const buildContent = <BuildPopover items={items} cs={cs} ver={ver} itemNames={itemNames} />;

  const lvRankContent = <LevelRank summonerLevel={summonerLevel} puuid={puuid} align={side} />;

  // ── Filas: equipo izquierdo se empuja a la derecha (flex-end = contenido hacia VS)
  //          equipo derecho se empuja a la izquierda (flex-start = contenido hacia VS)
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: isRight ? 'flex-start' : 'flex-end',
      padding: '2px 4px',
      background: isSearched ? 'rgba(200,155,60,0.1)' : 'transparent',
      borderRadius: 3,
      borderLeft: !isRight && isSearched ? '2px solid #c89b3c' : '2px solid transparent',
      borderRight: isRight && isSearched ? '2px solid #c89b3c' : '2px solid transparent',
    }}>
      {isRight ? (
        // Derecho: [LvRank | Champ | Spells | Pos | Name | Multi | KDA | Build]
        <>
          <Cell w={W.lvrank} jc="flex-start">{lvRankContent}</Cell>
          <Cell w={W.champ}  jc="flex-start">{champContent}</Cell>
          <Cell w={W.spells}>{spellsContent}</Cell>
          <Cell w={W.pos}>{posContent}</Cell>
          <Cell w={W.name}   jc="flex-start">{nameContent}</Cell>
          <Cell w={W.multi}>{multiContent}</Cell>
          <Cell w={W.kda}>{kdaContent}</Cell>
          <Cell w={W.build}>{buildContent}</Cell>
        </>
      ) : (
        // Izquierdo: [Build | KDA | Multi | Name | Pos | Spells | Champ | LvRank]
        <>
          <Cell w={W.build}>{buildContent}</Cell>
          <Cell w={W.kda}>{kdaContent}</Cell>
          <Cell w={W.multi}>{multiContent}</Cell>
          <Cell w={W.name}   jc="flex-end">{nameContent}</Cell>
          <Cell w={W.pos}>{posContent}</Cell>
          <Cell w={W.spells}>{spellsContent}</Cell>
          <Cell w={W.champ}  jc="flex-end">{champContent}</Cell>
          <Cell w={W.lvrank} jc="flex-end">{lvRankContent}</Cell>
        </>
      )}
    </div>
  );
}
