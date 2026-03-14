import type { Match } from '../types/riot';
import { ParticipantRow } from './ParticipantRow';

interface MatchCardProps {
  match: Match;
  searchedPuuid: string;
  onSelectSummoner?: (gameName: string, tagLine: string) => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatDate(timestampMs: number): string {
  return new Date(timestampMs).toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

const GAME_MODE_LABELS: Record<string, string> = {
  CLASSIC:           'Ranked / Normal',
  ARAM:              'ARAM',
  CHERRY:            'Arena',
  URF:               'URF',
  NEXUSBLITZ:        'Nexus Blitz',
  TUTORIAL_MODULE_1: 'Tutorial',
  TUTORIAL_MODULE_2: 'Tutorial',
  TUTORIAL_MODULE_3: 'Tutorial',
};

export function MatchCard({ match, searchedPuuid, onSelectSummoner }: MatchCardProps) {
  const { matchId, gameMode, gameDuration, gameCreation, participants } = match;

  const searchedParticipant = participants.find((p) => p.puuid === searchedPuuid);
  const isWin = searchedParticipant?.win ?? false;

  const team100 = participants.filter((p) => p.teamId === 100);
  const team200 = participants.filter((p) => p.teamId === 200);

  const accentColor = isWin ? '#22c55e' : '#ef4444';
  const bgColor = isWin ? 'rgba(34,197,94,0.04)' : 'rgba(239,68,68,0.04)';
  const modeLabel = GAME_MODE_LABELS[gameMode] ?? gameMode;

  return (
    <div style={{
      borderLeft: `4px solid ${accentColor}`,
      background: isWin ? 'rgba(34,197,94,0.05)' : 'rgba(239,68,68,0.05)',
      borderRadius: 6,
      marginBottom: 8,
      border: '1px solid rgba(255,255,255,0.06)',
      borderLeftColor: accentColor,
      overflow: 'hidden',
      backdropFilter: 'blur(2px)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', gap: 10, alignItems: 'center',
        padding: '6px 12px',
        background: 'rgba(10,5,18,0.55)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        fontSize: 11, color: '#777', flexWrap: 'wrap',
      }}>
        <span style={{ color: accentColor, fontWeight: 700, fontSize: 12, minWidth: 58 }}>
          {isWin ? '✓ Victoria' : '✗ Derrota'}
        </span>
        <span style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 3, padding: '1px 6px', color: '#bbb' }}>
          {modeLabel}
        </span>
        <span>⏱ {formatDuration(gameDuration)}</span>
        <span>📅 {formatDate(gameCreation)}</span>
        <span style={{ marginLeft: 'auto', fontSize: 9, color: '#2a2a3a' }}>{matchId}</span>
      </div>

      {/* Teams — centrados con márgenes laterales elegantes */}
      <div style={{ padding: '4px 5%' }}>
        <div style={{ display: 'flex', alignItems: 'stretch', maxWidth: 1100, margin: '0 auto' }}>

          {/* Equipo azul */}
          <div style={{ flex: 1, minWidth: 0, padding: '4px 0', paddingRight: '2%' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#6aabff', padding: '1px 6px 4px', textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.8 }}>
              Equipo Azul
            </div>
            {team100.map((p) => (
              <ParticipantRow key={p.puuid} participant={p} isSearched={p.puuid === searchedPuuid} side="left" onSelectSummoner={onSelectSummoner} />
            ))}
          </div>

          {/* Separador VS */}
          <div style={{
            flexShrink: 0, width: 28,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            position: 'relative',
          }}>
            <div style={{
              position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1,
              background: 'rgba(255,255,255,0.06)', transform: 'translateX(-50%)',
            }} />
            <span style={{
              position: 'relative', zIndex: 1,
              fontSize: 9, fontWeight: 800, color: '#2a2a3a',
              background: '#160a22', padding: '4px 3px',
              letterSpacing: '0.08em',
            }}>
              VS
            </span>
          </div>

          {/* Equipo rojo */}
          <div style={{ flex: 1, minWidth: 0, padding: '4px 0', paddingLeft: '2%' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#ff6a6a', padding: '1px 6px 4px', textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.8 }}>
              Equipo Rojo
            </div>
            {team200.map((p) => (
              <ParticipantRow key={p.puuid} participant={p} isSearched={p.puuid === searchedPuuid} side="right" onSelectSummoner={onSelectSummoner} />
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
