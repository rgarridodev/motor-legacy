import { useEffect, useState } from 'react';
import { useGame, fmtMoney } from '../game/store';
import { CORRIDAS_BY_ID } from '../game/corridas';
import { DIST, GEARS, LAUNCH_MAX, LAUNCH_MIN, REDLINE, SHIFT_PERFECT, useRace } from './sim';

const ARC_START = 220; // graus (0 = direita, sentido horário na tela)
const ARC_SWEEP = 260;

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}
const rpmDeg = (rpm: number) => ARC_START + (Math.min(rpm, REDLINE) / REDLINE) * ARC_SWEEP;

function Tach() {
  const rpm = useRace((s) => s.rpm);
  const gear = useRace((s) => s.gear);
  const kmh = useRace((s) => s.kmh);
  const phase = useRace((s) => s.phase);
  const pre = phase === 'pre' || phase === 'countdown';
  const greenFrom = pre ? LAUNCH_MIN : REDLINE * SHIFT_PERFECT;
  const greenTo = pre ? LAUNCH_MAX : REDLINE * 0.995;
  const [nx, ny] = polar(110, 110, 82, rpmDeg(rpm));
  const inGreen = rpm >= greenFrom && rpm <= greenTo;
  return (
    <div className="tach">
      <svg viewBox="0 0 220 220" width="220" height="220">
        <path d={arc(110, 110, 92, ARC_START, ARC_START + ARC_SWEEP)} stroke="#2b3038" strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d={arc(110, 110, 92, rpmDeg(greenFrom), rpmDeg(greenTo))} stroke="#4cc27a" strokeWidth="14" fill="none" />
        <path d={arc(110, 110, 92, rpmDeg(REDLINE * 0.995), ARC_START + ARC_SWEEP)} stroke="#ef5a4c" strokeWidth="14" fill="none" />
        {Array.from({ length: 8 }).map((_, i) => {
          const [x, y] = polar(110, 110, 70, rpmDeg(i * 1000));
          return <text key={i} x={x} y={y + 4} textAnchor="middle" fontSize="12" fill="#9aa0a8" fontFamily="Chakra Petch">{i}</text>;
        })}
        <line x1="110" y1="110" x2={nx} y2={ny} stroke={inGreen ? '#4cc27a' : '#ff8a3d'} strokeWidth="4" strokeLinecap="round" />
        <circle cx="110" cy="110" r="8" fill="#ff8a3d" />
        <text x="110" y="160" textAnchor="middle" fontSize="40" fontWeight="700" fill="#ece8e1" fontFamily="Chakra Petch">{pre ? 'N' : gear + 1}</text>
        <text x="110" y="186" textAnchor="middle" fontSize="15" fill="#9aa0a8" fontFamily="Chakra Petch">{Math.round(kmh)} km/h</text>
      </svg>
    </div>
  );
}

function Lights() {
  const lights = useRace((s) => s.lights);
  const phase = useRace((s) => s.phase);
  if (phase === 'racing' && lights === 4) return null;
  return (
    <div className="tree">
      {[1, 2, 3].map((i) => <span key={i} className={`bulb ${lights >= i && lights < 4 ? 'amber' : ''}`} />)}
      <span className={`bulb ${lights === 4 ? 'green' : ''}`} />
    </div>
  );
}

function Message() {
  const msg = useRace((s) => s.msg);
  const [visible, setVisible] = useState<number | null>(null);
  useEffect(() => {
    if (!msg) return;
    setVisible(msg.id);
    const t = setTimeout(() => setVisible((v) => (v === msg.id ? null : v)), 1100);
    return () => clearTimeout(t);
  }, [msg]);
  if (!msg || visible !== msg.id) return null;
  return <div key={msg.id} className={`race-msg race-msg-${msg.kind}`}>{msg.text}</div>;
}

export function RaceHud() {
  const corridaId = useGame((s) => s.corridaId);
  const terminar = useGame((s) => s.terminarCorrida);
  const phase = useRace((s) => s.phase);
  const playerX = useRace((s) => s.playerX);
  const aiX = useRace((s) => s.aiX);
  const result = useRace((s) => s.result);
  if (!corridaId) return null;
  const c = CORRIDAS_BY_ID[corridaId];
  const pre = phase === 'pre' || phase === 'countdown';

  const press = () => {
    if (useRace.getState().phase === 'racing') useRace.setState({ shiftQueued: true });
    else useRace.setState({ hold: true });
  };
  const release = () => useRace.setState({ hold: false });

  return (
    <div className="race-hud">
      <div className="race-top">
        <div className="race-title">Racha da Av. Industrial · 402 m</div>
        <div className="race-bars">
          <div className="race-bar"><span className="who">Você · Opalus</span><div className="track"><span style={{ width: `${Math.min(100, (playerX / DIST) * 100)}%` }} className="me" /></div></div>
          <div className="race-bar"><span className="who">{c.apelido}</span><div className="track"><span style={{ width: `${Math.min(100, (aiX / DIST) * 100)}%` }} className="them" /></div></div>
        </div>
      </div>
      <Lights />
      <Message />
      <div className="race-hint">
        {pre
          ? <>Segure <kbd>Espaço</kbd> e deixe o ponteiro na faixa verde até a luz verde acender</>
          : phase === 'racing' ? <>Aperte <kbd>Espaço</kbd> para trocar de marcha com o ponteiro na faixa verde ({GEARS.length} marchas)</> : null}
      </div>
      <button className="race-pedal" onPointerDown={press} onPointerUp={release} onPointerLeave={release}>
        {pre ? 'ACELERAR' : 'TROCAR'}
      </button>
      <Tach />

      {phase === 'done' && result && (
        <div className="overlay">
          <div className="panel race-result">
            <h2 className={result.venceu ? 'win' : 'lose'}>{result.venceu ? 'Vitória!' : 'Derrota'}</h2>
            <div className="summary">
              <div className="stat"><span>Seu tempo</span><b>{result.tempo.toFixed(2)} s</b></div>
              <div className="stat"><span>{c.apelido}</span><b>{result.tempoAi.toFixed(2)} s</b></div>
              <div className="stat"><span>Velocidade final</span><b>{Math.round(result.topKmh)} km/h</b></div>
              {result.venceu && <div className="stat"><span>Prêmio</span><b>{fmtMoney(useGame.getState().vitorias.includes(c.id) ? c.premio * 0.3 : c.premio)}</b></div>}
            </div>
            <button className="btn btn-primary btn-big" onClick={() => terminar(result.venceu, result.tempo)}>Voltar para a oficina</button>
          </div>
        </div>
      )}
    </div>
  );
}
