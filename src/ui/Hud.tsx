import { useGame, fmtClock, fmtMoney, tituloHonra, oficinaAberta, APAGAO, ENERGIA_MAX } from '../game/store';
import { SKILLS, SKILL_IDS, MAX_LEVEL, xpToNext, CARS_BY_ID } from '../game/data';
import { MORADORES_BY_ID } from '../game/moradores';
import { INTERACT_LABELS } from '../game/layout';

function promptFor(nearby: string | null, carName: string | null) {
  if (nearby === 'clientCar') return carName ? `Atender: ${carName}` : 'Elevador vazio';
  if (nearby === 'projectCar') return 'Mexer no Opalus';
  if (nearby === 'cama') return 'Cama: dormir ou cochilar';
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
      <div className="hud-top">
        <div className="hud-card">
          <div className="hud-day">Dia {day}</div>
          <div className={`hud-clock ${late ? 'late' : ''}`}>{fmtClock(minute)}</div>
          <div className={`hud-status ${aberta ? 'open' : ''}`}>{aberta ? 'Aberta' : 'Fechada'}</div>
        </div>
        <div className="hud-card" title="Trabalhar gasta energia. Durma na cama, no quarto dos fundos.">
          <div className="hud-label">Energia</div>
          <div className={`energia-bar ${pctEnergia <= 20 ? 'low' : ''}`}><span style={{ width: `${pctEnergia}%` }} /></div>
          <div className="hud-energia">{energia}/{ENERGIA_MAX}</div>
        </div>
        <div className="hud-card">
          <div className="hud-label">Caixa</div>
          <div className="hud-money">{fmtMoney(money)}</div>
        </div>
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
        <span><kbd>Shift</kbd> correr</span>
        <span><kbd>E</kbd> usar</span>
        <span><kbd>H</kbd> habilidades</span>
        <span><kbd>C</kbd> bairro</span>
        <span><kbd>J</kbd> diário</span>
        <span><kbd>Esc</kbd> fechar</span>
      </div>
    </>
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
