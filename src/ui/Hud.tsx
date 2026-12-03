import { useGame, fmtClock, fmtMoney, tituloHonra, oficinaAberta, APAGAO, ENERGIA_MAX } from '../game/store';
import { SKILLS, SKILL_IDS, MAX_LEVEL, xpToNext, CARS_BY_ID } from '../game/data';
import { MORADORES_BY_ID } from '../game/moradores';
import { INTERACT_LABELS } from '../game/layout';
import { LUGARES_BY_ID } from '../game/lugares';
import type { LugarId } from '../game/lugares';
import type { ModoParedes } from '../game/store';
import { PARTES_DA_CASA, casaToda, proximaParte } from '../game/casa';

function promptFor(nearby: string | null, carName: string | null) {
  if (nearby === 'clientCar') return carName ? `Atender: ${carName}` : 'Elevador vazio';
  if (nearby === 'projectCar') return 'Mexer no Opalus';
  if (nearby === 'cama') return 'Cama: dormir ou cochilar';
  if (nearby === 'interruptor') return useGame.getState().portaoGaragem ? 'Fechar o portão da garagem' : 'Abrir o portão da garagem';
  if (nearby === 'morador') {
    const id = useGame.getState().nearbyAlvo;
    return id ? `Conversar com ${MORADORES_BY_ID[id]?.nome ?? ''}` : null;
  }
  if (nearby === 'lugar') {
    const id = useGame.getState().nearbyAlvo;
    return id ? `Entrar: ${LUGARES_BY_ID[id as LugarId]?.nome ?? ''}` : null;
  }
  if (nearby === 'limpeza') {
    const parte = proximaParte(useGame.getState().casaLimpa);
    return parte ? `Limpar: ${parte.nome.toLowerCase()}` : null;
  }
  return nearby ? INTERACT_LABELS[nearby as keyof typeof INTERACT_LABELS] ?? null : null;
}

export function Hud() {
  const day = useGame((s) => s.day);
  const minute = useGame((s) => Math.floor(s.minutes));
  const money = useGame((s) => s.money);
  const energia = useGame((s) => Math.round(s.energia));
  const rep = useGame((s) => s.reputation);
  const honra = useGame((s) => s.honra);
  const skills = useGame((s) => s.skills);
  const nearby = useGame((s) => s.nearby);
  const panel = useGame((s) => s.panel);
  const jobs = useGame((s) => s.jobs);
  const nearbyJob = useGame((s) => s.nearbyJob);
  // de um morador para outro o tipo não muda, mas o nome sim
  useGame((s) => s.nearbyAlvo);
  const novas = useGame((s) => s.memorias.length);
  const openPanel = useGame((s) => s.openPanel);
  const perto = jobs.find((j) => j.id === nearbyJob);
  const carName = perto ? CARS_BY_ID[perto.carId].nome : null;
  const prompt = promptFor(nearby, carName);
  const aberta = oficinaAberta(minute);
  const late = minute >= APAGAO - 60;
  const pctEnergia = (energia / ENERGIA_MAX) * 100;

  return (
    <>
      <MenuPrincipal day={day} minute={minute} late={late} aberta={aberta} money={money} energia={energia} pctEnergia={pctEnergia} />

      <div className="hud-top">
        <div className="hud-card">
          <div className="hud-label">Reputação</div>
          <div className="rep-bar"><span style={{ width: `${rep}%` }} /></div>
          <div className={`hud-honra ${honra <= -20 ? 'bad' : honra >= 20 ? 'good' : ''}`}>{tituloHonra(honra)}</div>
        </div>
        {[...jobs].sort((a, b) => a.elevador - b.elevador).map((job) => (
          <div key={job.id} className="hud-card hud-job">
            <div className="hud-label">{jobs.length > 1 ? `Elevador ${job.elevador + 1}` : 'No elevador'}{job.garantia ? ' · garantia' : ''}</div>
            <div className="hud-jobname">{CARS_BY_ID[job.carId].nome} · {MORADORES_BY_ID[job.moradorId].nome}</div>
          </div>
        ))}
      </div>

      <div className="hud-right">
        <button className="hud-skills" onClick={() => openPanel('skills')} title="Habilidades (H)">
          {SKILL_IDS.map((id) => {
            const sk = skills[id];
            const pct = sk.level >= MAX_LEVEL ? 100 : (sk.xp / xpToNext(sk.level)) * 100;
            return (
              <div key={id} className="hud-skill">
                <span className="hud-skill-tag" style={{ color: SKILLS[id].cor }}>{SKILLS[id].curto}</span>
                <span className="hud-skill-lvl">{sk.level}</span>
                <div className="mini-bar"><span style={{ width: `${pct}%`, background: SKILLS[id].cor }} /></div>
              </div>
            );
          })}
        </button>
        <div className="hud-buttons">
          <button className="hud-btn" onClick={() => openPanel('cidade')}>Bairro <kbd>C</kbd></button>
          <button className="hud-btn" onClick={() => openPanel('diario')}>Diário{novas ? ` (${novas})` : ''} <kbd>J</kbd></button>
        </div>
      </div>

      {prompt && !panel && (
        <div className="hud-prompt">
          <kbd>E</kbd> {prompt}
        </div>
      )}

      <div className="hud-help">
        <span><kbd>WASD</kbd> andar</span>
        <span><kbd>←→</kbd> girar câmera</span>
        <span><kbd>↑↓</kbd> zoom</span>
        <span><kbd>Shift</kbd> correr</span>
        <span><kbd>E</kbd> usar</span>
        <span><kbd>H</kbd> habilidades</span>
        <span><kbd>C</kbd> bairro</span>
        <span><kbd>J</kbd> diário</span>
        <span><kbd>M</kbd> mapa</span>
        <span><kbd>Esc</kbd> fechar</span>
      </div>
    </>
  );
}

const MODOS: { id: ModoParedes; nome: string; dica: string }[] = [
  { id: 'altas', nome: 'Altas', dica: 'Paredes inteiras' },
  { id: 'cortadas', nome: 'Cortadas', dica: 'Só baixam as paredes entre a câmera e você' },
  { id: 'baixas', nome: 'Baixas', dica: 'Todas as paredes na altura do rodapé' },
];

/** Menu do canto: dia, hora, dinheiro, energia, modo das paredes e modo construção. */
function MenuPrincipal({ day, minute, late, aberta, money, energia, pctEnergia }: {
  day: number; minute: number; late: boolean; aberta: boolean; money: number; energia: number; pctEnergia: number;
}) {
  const paredes = useGame((s) => s.paredes);
  const setParedes = useGame((s) => s.setParedes);
  const modoConstrucao = useGame((s) => s.modoConstrucao);
  const limpas = useGame((s) => s.casaLimpa);
  const liberado = casaToda(limpas);
  const feitas = PARTES_DA_CASA.filter((p) => limpas.includes(p.id)).length;
  return (
    <div className="menu-principal">
      <div className="mp-linha">
        <div className="mp-relogio">
          <div className={`mp-hora ${late ? 'late' : ''}`}>{fmtClock(minute)}</div>
          <div className="mp-dia">Dia {day} · <span className={aberta ? 'open' : 'closed'}>{aberta ? 'oficina aberta' : 'oficina fechada'}</span></div>
        </div>
        <div className="mp-dinheiro">{fmtMoney(money)}</div>
      </div>
      <div className="mp-energia" title="Trabalhar e limpar gastam energia. Durma na cama, no quarto.">
        <span>Energia</span>
        <div className={`energia-bar ${pctEnergia <= 20 ? 'low' : ''}`}><span style={{ width: `${pctEnergia}%` }} /></div>
        <b>{energia}/{ENERGIA_MAX}</b>
      </div>
      <div className="mp-grupo">
        <span className="mp-rotulo">Paredes</span>
        <div className="mp-botoes">
          {MODOS.map((m) => (
            <button key={m.id} className={`mp-btn ${paredes === m.id ? 'on' : ''}`} title={m.dica} onClick={() => setParedes(m.id)}>{m.nome}</button>
          ))}
        </div>
      </div>
      <button className={`mp-construcao ${liberado ? '' : 'travado'}`} onClick={modoConstrucao}
        title={liberado ? 'Mexer em móveis e no layout da casa' : 'Limpe a casa inteira para liberar'}>
        <span>{liberado ? '🔨' : '🔒'} Modo construção</span>
        <small>{liberado ? 'liberado' : `casa limpa: ${feitas}/${PARTES_DA_CASA.length}`}</small>
      </button>
    </div>
  );
}

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>{t.text}</div>
      ))}
    </div>
  );
}
