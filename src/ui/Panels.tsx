import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  useGame, fmtMoney, fmtClock, fmtDuration, inspectTime, replaceTime, SCAN_LEVEL, SCAN_TIME, DAY_END,
  calcOrcamento, precoPeca, tituloHonra, jobAtual, planoDeSono, energiaDoServico, multaApagao,
  ENERGIA_INSPECAO, ENERGIA_SCAN, ENERGIA_RACHA, ENERGIA_MAX, APAGAO, MEIA_NOITE,
} from '../game/store';
import type { Cobranca, Sono } from '../game/store';
import {
  CARS_BY_ID, MAX_LEVEL, PAINT_COLORS, PARTS, PROJECT_CAR, RESTAURACAO, SKILLS, SKILL_IDS, UPGRADES,
  projectStats, xpToNext,
} from '../game/data';
import type { SkillId, Upgrade } from '../game/data';
import { AMIZADE_CONVERSA, MORADORES, MORADORES_BY_ID, coracoes, naRua, temBeneficio, MAX_CORACOES } from '../game/moradores';
import { CONSUMOS, LUGARES_BY_ID, MANCHETES, VITRINE_MOVEIS } from '../game/lugares';
import { MEMORIAS, MEMORIAS_BY_ID } from '../game/historia';
import { CORRIDAS } from '../game/corridas';
import { BLOCOS, BLOCOS_BY_ID, FORA_DA_GRADE, blocoEm } from '../game/blocos';
import { PARTES_DA_CASA, proximaParte } from '../game/casa';

function Panel({ title, subtitle, children, footer, wide, onClose }: {
  title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; onClose?: () => void;
}) {
  return (
    <div className="overlay">
      <div className={`panel ${wide ? 'panel-wide' : ''}`}>
        <header className="panel-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <div className="panel-sub">{subtitle}</div>}
          </div>
          {onClose && <button className="btn-close" onClick={onClose} aria-label="Fechar">Esc</button>}
        </header>
        <div className="panel-body">{children}</div>
        {footer && <footer className="panel-foot">{footer}</footer>}
      </div>
    </div>
  );
}

const SkillTag = ({ id }: { id: SkillId }) => (
  <span className="tag" style={{ color: SKILLS[id].cor, borderColor: SKILLS[id].cor }}>{SKILLS[id].curto}</span>
);

function CondBar({ value }: { value: number }) {
  const cls = value < 30 ? 'bad' : value < 50 ? 'warn' : 'ok';
  return (
    <div className={`cond cond-${cls}`}>
      <div className="cond-bar"><span style={{ width: `${value}%` }} /></div>
      <span className="cond-num">{value}%</span>
    </div>
  );
}

export function Hearts({ pontos, small }: { pontos: number; small?: boolean }) {
  const c = coracoes(pontos);
  return (
    <span className={`hearts ${small ? 'small' : ''}`} aria-label={`${c} de ${MAX_CORACOES} corações`}>
      {Array.from({ length: MAX_CORACOES }).map((_, i) => <span key={i} className={i < c ? 'on' : ''}>♥</span>)}
    </span>
  );
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="stat"><span>{label}</span><b>{value}</b></div>
);

function HonraBar({ honra }: { honra: number }) {
  return (
    <div className="honra">
      <div className="honra-track">
        <span className="honra-mark" style={{ left: `${(honra + 100) / 2}%` }} />
      </div>
      <div className="honra-labels"><span>Malandro</span><b>{tituloHonra(honra)}</b><span>Íntegro</span></div>
    </div>
  );
}

// ------------------------------------------------------------ Introdução

function IntroPanel() {
  const close = useGame((s) => s.closePanel);
  return (
    <Panel title="Motor Legacy" subtitle="Uma oficina, um Opalus parado e uma corrida que não terminou">
      <div className="intro">
        <p>Seu avô, o Toninho, deixou para você a oficina da família, fechada há anos. No fundo, debaixo de uma lona, está o <b>Opalus SS 4.1 de 1979</b> que ele nunca terminou. Do outro lado da rua, a <b>Oficina Turbo</b> não para de crescer.</p>
        <ul className="intro-list">
          <li><b>Os moradores</b> trazem os carros deles. Leia a queixa, inspecione e troque o que estiver ruim.</li>
          <li><b>Original ou paralela:</b> a paralela custa metade e às vezes quebra. Na hora de cobrar, você decide se conta a verdade.</li>
          <li><b>A cobrança é com você:</b> justa, cortesia ou "carregar a conta". Cada escolha mexe com a amizade, a reputação e a sua honra.</li>
          <li><b>Restaure o Opalus:</b> cada etapa revela uma memória do seu avô. Fique amigo do Kleber para conhecer o racha da noite.</li>
          <li><b>Expediente</b> das 06:00 às 19:00. O relógio para enquanto um painel está aberto, mas cada serviço gasta tempo.</li>
          <li><b>Energia:</b> trabalhar cansa. Durma na cama do quarto dos fundos. Quem ainda está acordado às 02:00 apaga e perde dinheiro.</li>
        </ul>
        <button className="btn btn-primary btn-big" onClick={close}>Abrir a oficina</button>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Serviço do cliente

function JobPanel() {
  const job = useGame(jobAtual);
  const skills = useGame((s) => s.skills);
  const inventory = useGame((s) => s.inventory);
  const minutes = useGame((s) => s.minutes);
  const amizade = useGame((s) => s.amizade);
  const energia = useGame((s) => s.energia);
  const { inspect, replace, scan, refuse, closePanel, openPanel } = useGame.getState();
  if (!job) return null;
  const car = CARS_BY_ID[job.carId];
  const m = MORADORES_BY_ID[job.moradorId];
  const visiveis = PARTS.filter((p) => skills[p.skill].level >= p.minLevel);
  const podeScanner = skills.eletrica.level >= SCAN_LEVEL;

  return (
    <Panel
      wide
      title={`${car.nome} ${car.ano}`}
      subtitle={<><b>{m.nome}</b> <Hearts pontos={amizade[m.id] ?? 0} small /> · {fmtClock(minutes)}{job.garantia && <span className="pill-bad">Garantia: serviço de graça</span>}</>}
      onClose={closePanel}
      footer={
        <>
          <button className="btn btn-ghost" onClick={refuse}>Recusar serviço</button>
          <div className="foot-info">Peças trocadas: <b>{job.replaced.length}</b></div>
          <button className="btn btn-primary" onClick={() => openPanel('entrega')}>Ir para o balcão</button>
        </>
      }
    >
      <div className="fala">“{job.fala}”</div>
      <blockquote className="queixa">“{job.queixa}”</blockquote>
      <div className="job-tools">
        <button className="btn btn-small" disabled={!podeScanner} onClick={scan}
          title={podeScanner ? '' : `Requer Elétrica nível ${SCAN_LEVEL}`}>
          Scanner da injeção · {SCAN_TIME} min · ⚡{ENERGIA_SCAN} {podeScanner ? '' : `(Elétrica ${SCAN_LEVEL})`}
        </button>
        <span className="hint">Peça abaixo de 50% o cliente paga para trocar. Paralela custa metade, mas pode voltar quebrada. Energia: <b>{Math.round(energia)}</b></span>
      </div>
      {SKILL_IDS.map((sid) => {
        const parts = visiveis.filter((p) => p.skill === sid);
        if (!parts.length) return null;
        return (
          <section key={sid} className="part-group">
            <h3 style={{ color: SKILLS[sid].cor }}>{SKILLS[sid].nome} <small>nível {skills[sid].level}</small></h3>
            {parts.map((p) => {
              const revealed = job.revealed[p.id];
              const troca = job.replaced.find((r) => r.partId === p.id);
              const stock = inventory[p.id] ?? { o: 0, p: 0 };
              const minutosTroca = replaceTime(p.tempo, skills[p.skill].level);
              const tempo = `${fmtDuration(minutosTroca)} · ⚡${energiaDoServico(minutosTroca)}`;
              return (
                <div key={p.id} className={`part-row ${troca ? 'done' : ''}`}>
                  <div className="part-name">{p.nome}</div>
                  <div className="part-cond">{revealed ? <CondBar value={job.cond[p.id]} /> : <span className="unknown">não inspecionada</span>}</div>
                  <div className="part-actions">
                    {!revealed && (
                      <button className="btn btn-small" onClick={() => inspect(p.id)}>Inspecionar · {inspectTime(skills[p.skill].level)} min · ⚡{ENERGIA_INSPECAO}</button>
                    )}
                    {troca ? (
                      <span className="badge-ok">Trocada ({troca.q === 'o' ? 'original' : 'paralela'})</span>
                    ) : (
                      <>
                        <button className="btn btn-small btn-accent" disabled={stock.o <= 0} onClick={() => replace(p.id, 'o')}
                          title={`Original · ${tempo}`}>Original ({stock.o})</button>
                        <button className="btn btn-small btn-shady" disabled={stock.p <= 0} onClick={() => replace(p.id, 'p')}
                          title={`Paralela · ${tempo}`}>Paralela ({stock.p})</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
      {minutes >= DAY_END && <p className="warn-text">A oficina fechou às 19:00: você está fazendo hora extra.</p>}
    </Panel>
  );
}

// ------------------------------------------------------------ Balcão: a hora de cobrar

function EntregaPanel() {
  const s = useGame();
  const [cobranca, setCobranca] = useState<Cobranca>('justa');
  const [declarar, setDeclarar] = useState(true);
  const job = jobAtual(s);
  if (!job) return null;
  const m = MORADORES_BY_ID[job.moradorId];
  const orc = calcOrcamento(job, s, cobranca, declarar);
  const ruinsNaoTrocadas = PARTS.filter((p) => job.revealed[p.id] && job.cond[p.id] < 50 && !job.replaced.some((r) => r.partId === p.id));

  const opcoes: { id: Cobranca; titulo: string; desc: string }[] = [
    { id: 'justa', titulo: 'Conta justa', desc: 'Cobra só o que foi feito.' },
    { id: 'cortesia', titulo: 'Cortesia', desc: 'Não cobra a mão de obra. Ganha muita amizade.' },
    { id: 'carregada', titulo: 'Carregar a conta', desc: 'Cobra serviço que não fez e peça que não precisava. Mais dinheiro, mas pode ser pego.' },
  ];

  return (
    <Panel wide title="Balcão" subtitle={<>Entregando o carro para <b>{m.nome}</b></>} onClose={s.closePanel}
      footer={
        <>
          <button className="btn btn-ghost" onClick={s.closePanel}>Voltar ao carro</button>
          <div className="foot-total">Total: <b>{fmtMoney(orc.total)}</b></div>
          <button className="btn btn-primary" onClick={() => s.entregar(cobranca, declarar)}>Entregar e cobrar</button>
        </>
      }
    >
      {job.garantia ? (
        <p className="hint">É garantia: o conserto sai por sua conta. Use peça original para não ter outro retorno.</p>
      ) : (
        <div className="cobranca">
          {opcoes.map((o) => (
            <button key={o.id} className={`cob ${cobranca === o.id ? 'on' : ''} cob-${o.id}`} onClick={() => setCobranca(o.id)}>
              <b>{o.titulo}</b><span>{o.desc}</span>
            </button>
          ))}
        </div>
      )}
      {orc.paralelas > 0 && !job.garantia && (
        <label className="declarar">
          <input type="checkbox" checked={declarar} onChange={(e) => setDeclarar(e.target.checked)} />
          <span>Avisar que {orc.paralelas > 1 ? `${orc.paralelas} peças são paralelas` : 'uma peça é paralela'} (cobra o preço da paralela)</span>
        </label>
      )}
      <div className="recibo">
        {orc.linhas.length === 0 && <p className="hint">Nenhuma peça trocada.</p>}
        {orc.linhas.map((l, i) => (
          <div key={i} className={`recibo-linha ${l.mentira ? 'mentira' : ''}`}>
            <span>{l.texto}</span><b>{fmtMoney(l.valor)}</b>
          </div>
        ))}
        {s.reputation > 0 && <div className="recibo-linha nota"><span>Fama da oficina (+{Math.round(s.reputation / 2)}%)</span></div>}
        {s.honra >= 40 && <div className="recibo-linha nota"><span>Gorjeta pela confiança (+10%)</span></div>}
      </div>
      {!orc.resolvido && (
        <p className="warn-text">
          O defeito que o cliente reclamou ainda não foi resolvido. Ele vai pagar só metade e sair bravo.
          {ruinsNaoTrocadas.length > 0 && <> Peças ruins que você viu e não trocou: {ruinsNaoTrocadas.map((p) => p.nome).join(', ')}.</>}
        </p>
      )}
      {(cobranca === 'carregada' || (!declarar && orc.paralelas > 0)) && !job.garantia && (
        <p className="shady-text">Isso baixa a sua honra. Se o cliente descobrir, perde amizade e reputação.</p>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------ Loja de peças

function ShopPanel() {
  const s = useGame();
  const desconto = temBeneficio(s.amizade, 'desconto');
  return (
    <Panel wide title="Fornecedor de peças" subtitle={<>Caixa: <b>{fmtMoney(s.money)}</b>{desconto && ' · 15% de desconto do Seu Nonato'}</>} onClose={s.closePanel}>
      <div className="shop-grid">
        {PARTS.map((p) => {
          const locked = s.skills[p.skill].level < p.minLevel;
          const stock = s.inventory[p.id] ?? { o: 0, p: 0 };
          const po = precoPeca(s, p.id, 'o');
          const pp = precoPeca(s, p.id, 'p');
          return (
            <div key={p.id} className={`shop-item ${locked ? 'locked' : ''}`}>
              <div className="shop-top">
                <SkillTag id={p.skill} />
                <span className="shop-stock">{stock.o} orig. · {stock.p} paral.</span>
              </div>
              <div className="shop-name">{p.nome}</div>
              {locked ? (
                <div className="lock-text">Requer {SKILLS[p.skill].nome} nível {p.minLevel}</div>
              ) : (
                <div className="shop-buttons">
                  <button className="btn btn-small btn-accent" disabled={s.money < po} onClick={() => s.buyPart(p.id, 'o', 1)}>Original {fmtMoney(po)}</button>
                  <button className="btn btn-small btn-shady" disabled={s.money < pp} onClick={() => s.buyPart(p.id, 'p', 1)}>Paralela {fmtMoney(pp)}</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Carro-projeto

function upgradeStatus(u: Upgrade, owned: string[], level: number, money: number) {
  if (owned.includes(u.id)) return { ok: false, text: 'Instalado' };
  if (!u.restauracao && !RESTAURACAO.every((r) => owned.includes(r))) return { ok: false, text: 'Termine a restauração' };
  const falta = u.requer?.find((r) => !owned.includes(r));
  if (falta) return { ok: false, text: `Requer: ${UPGRADES.find((x) => x.id === falta)?.nome}` };
  if (level < u.minLevel) return { ok: false, text: `Requer ${SKILLS[u.skill].nome} nível ${u.minLevel}` };
  if (money < u.preco) return { ok: false, text: 'Dinheiro insuficiente' };
  return { ok: true, text: 'Comprar e instalar' };
}

function effects(u: Upgrade) {
  const e: string[] = [];
  if (u.cv) e.push(`+${u.cv} cv`);
  if (u.peso) e.push(`${u.peso} kg`);
  if (u.aderencia) e.push(`+${Math.round(u.aderencia * 100)} aderência`);
  if (u.estilo) e.push(`+${u.estilo} estilo`);
  return e;
}

function ProjectPanel() {
  const owned = useGame((s) => s.project.owned);
  const paint = useGame((s) => s.project.paint);
  const money = useGame((s) => s.money);
  const skills = useGame((s) => s.skills);
  const { buyUpgrade, setPaint, closePanel } = useGame.getState();
  const st = projectStats(owned);
  const restauradas = RESTAURACAO.filter((r) => owned.includes(r)).length;
  const visiveis = UPGRADES.filter((u) => !u.oculto);

  return (
    <Panel wide title={PROJECT_CAR.nome} subtitle={<>O carro do seu avô · Caixa: <b>{fmtMoney(money)}</b></>} onClose={closePanel}>
      <div className="project">
        <aside className="project-stats">
          {st.restaurado ? (
            <>
              <Stat label="Potência" value={`${st.cv} cv`} />
              <Stat label="Peso" value={`${st.peso} kg`} />
              <Stat label="Relação" value={`${Math.round(st.cvPorTon)} cv/t`} />
              <Stat label="0 a 100 km/h" value={`${st.zeroACem!.toFixed(1)} s`} />
              <Stat label="Aderência" value={`${Math.round(st.aderencia * 100)}`} />
              <Stat label="Estilo" value={`${st.estilo}`} />
            </>
          ) : (
            <div className="restore">
              <div className="restore-title">Restauração</div>
              <div className="restore-bar"><span style={{ width: `${(restauradas / RESTAURACAO.length) * 100}%` }} /></div>
              <p>{restauradas} de {RESTAURACAO.length} etapas. O Opalus ainda não liga. Cada etapa pode revelar algo do seu avô.</p>
            </div>
          )}
          {owned.includes('acerto_toninho') && <p className="hint">Com o acerto do Toninho (+12 cv).</p>}
          {owned.includes('pintura_nova') && (
            <div className="paint">
              <div className="restore-title">Cor</div>
              <div className="swatches">
                {PAINT_COLORS.map((c) => (
                  <button key={c.cor} className={`swatch ${paint === c.cor ? 'on' : ''}`} style={{ background: c.cor }}
                    title={c.nome} aria-label={c.nome} onClick={() => setPaint(c.cor)} />
                ))}
              </div>
            </div>
          )}
        </aside>
        <div className="upgrades">
          {[{ titulo: 'Restauração', list: visiveis.filter((u) => u.restauracao) },
            ...SKILL_IDS.map((sid) => ({ titulo: SKILLS[sid].nome, list: visiveis.filter((u) => !u.restauracao && u.skill === sid) }))]
            .map(({ titulo, list }) => (
              <section key={titulo} className="part-group">
                <h3>{titulo}</h3>
                {list.map((u) => {
                  const st2 = upgradeStatus(u, owned, skills[u.skill].level, money);
                  const instalado = owned.includes(u.id);
                  return (
                    <div key={u.id} className={`up-row ${instalado ? 'done' : ''}`}>
                      <div className="up-info">
                        <div className="up-name"><SkillTag id={u.skill} /> {u.nome}</div>
                        <div className="up-desc">{u.desc}</div>
                        <div className="up-fx">{effects(u).map((e) => <span key={e}>{e}</span>)}</div>
                      </div>
                      <div className="up-buy">
                        {instalado ? <span className="badge-ok">Instalado</span> : (
                          <>
                            <div className="up-price">{fmtMoney(u.preco)} · {fmtDuration(u.tempo)} · ⚡{energiaDoServico(u.tempo)}</div>
                            <button className="btn btn-small btn-accent" disabled={!st2.ok} onClick={() => buyUpgrade(u.id)}>{st2.text}</button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            ))}
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Habilidades

function SkillsPanel() {
  const skills = useGame((s) => s.skills);
  const closePanel = useGame((s) => s.closePanel);
  return (
    <Panel wide title="Habilidades" subtitle="Sobem com o uso: inspecionar, trocar peças e instalar melhorias" onClose={closePanel}>
      <div className="skills-grid">
        {SKILL_IDS.map((sid) => {
          const sk = skills[sid];
          const max = sk.level >= MAX_LEVEL;
          const next = sk.level + 1;
          const libera = [
            ...PARTS.filter((p) => p.skill === sid && p.minLevel === next).map((p) => `Peça: ${p.nome}`),
            ...UPGRADES.filter((u) => !u.oculto && u.skill === sid && u.minLevel === next).map((u) => `Opalus: ${u.nome}`),
            ...(sid === 'eletrica' && next === SCAN_LEVEL ? ['Scanner da injeção'] : []),
          ];
          return (
            <div key={sid} className="skill-card" style={{ borderColor: SKILLS[sid].cor }}>
              <div className="skill-head">
                <span style={{ color: SKILLS[sid].cor }}>{SKILLS[sid].nome}</span>
                <b>Nível {sk.level}</b>
              </div>
              <div className="cond-bar big"><span style={{ width: `${max ? 100 : (sk.xp / xpToNext(sk.level)) * 100}%`, background: SKILLS[sid].cor }} /></div>
              <div className="skill-xp">{max ? 'Nível máximo' : `${sk.xp} / ${xpToNext(sk.level)} XP`}</div>
              {!max && (
                <div className="skill-next">
                  <div className="restore-title">No nível {next}</div>
                  {libera.length ? <ul>{libera.map((l) => <li key={l}>{l}</li>)}</ul> : <p className="hint">Serviço mais rápido.</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Cidade

function CidadePanel() {
  const amizade = useGame((s) => s.amizade);
  const honra = useGame((s) => s.honra);
  const reputation = useGame((s) => s.reputation);
  const closePanel = useGame((s) => s.closePanel);
  return (
    <Panel wide title="O bairro" subtitle={<>Reputação da oficina: <b>{reputation}/100</b> · {MORADORES.length} moradores · converse com eles na rua (E)</>} onClose={closePanel}>
      <HonraBar honra={honra} />
      <div className="moradores">
        {MORADORES.map((m) => {
          const pts = amizade[m.id] ?? 0;
          const c = coracoes(pts);
          return (
            <div key={m.id} className="morador">
              <div className="morador-head">
                <b>{m.nome}</b>
                <span className="morador-car">{m.cliente === false ? 'não traz carro' : CARS_BY_ID[m.carId].nome}</span>
              </div>
              <div className="morador-casa">{BLOCOS_BY_ID[m.casa.bloco]?.nome}{m.historia ? <span className="morador-tag">história</span> : null}</div>
              <Hearts pontos={pts} />
              <p className="morador-perfil">{m.perfil}</p>
              {m.beneficios.map((b) => (
                <div key={b.id} className={`beneficio ${c >= b.coracoes ? 'on' : ''}`}>
                  <span>{b.coracoes}♥</span> {c >= b.coracoes ? b.texto : '???'}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Diário do avô

function DiarioPanel() {
  const memorias = useGame((s) => s.memorias);
  const closePanel = useGame((s) => s.closePanel);
  const [aberta, setAberta] = useState<string | null>(memorias[memorias.length - 1] ?? null);
  const mem = aberta ? MEMORIAS_BY_ID[aberta] : null;
  return (
    <Panel wide title="Diário do Toninho" subtitle={`${memorias.length} de ${MEMORIAS.length} memórias`} onClose={closePanel}>
      <div className="diario">
        <ul className="diario-lista">
          {MEMORIAS.map((m) => {
            const tem = memorias.includes(m.id);
            return (
              <li key={m.id}>
                <button disabled={!tem} className={aberta === m.id ? 'on' : ''} onClick={() => setAberta(m.id)}>
                  {tem ? m.titulo : '· · ·'}
                </button>
              </li>
            );
          })}
        </ul>
        <article className="diario-texto">
          {mem ? (
            <>
              <div className="restore-title">{mem.origem}</div>
              <h3>{mem.titulo}</h3>
              {mem.texto.map((t, i) => <p key={i}>{t}</p>)}
            </>
          ) : <p className="hint">Restaure o Opalus e converse com o bairro para descobrir a história do seu avô.</p>}
        </article>
      </div>
    </Panel>
  );
}

export function MemoriaPopup() {
  const fila = useGame((s) => s.memoriaFila);
  const fechar = useGame((s) => s.fecharMemoria);
  if (!fila.length) return null;
  const m = MEMORIAS_BY_ID[fila[0]];
  return (
    <div className="overlay overlay-top">
      <div className="panel memoria">
        <div className="restore-title">Nova memória · {m.origem}</div>
        <h2>{m.titulo}</h2>
        {m.texto.map((t, i) => <p key={i}>{t}</p>)}
        <button className="btn btn-primary" onClick={fechar}>Guardar no diário</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ Racha

function RachaPanel() {
  const s = useGame();
  const st = projectStats(s.project.owned);
  return (
    <Panel wide title="Racha da noite" subtitle={`Av. Industrial · arrancada de 402 m · cada corrida gasta ⚡${ENERGIA_RACHA} de energia`} onClose={s.closePanel}>
      <div className="racha-me">
        <Stat label="Seu Opalus" value={`${st.cv} cv · ${st.peso} kg · ${Math.round(st.cvPorTon)} cv/t`} />
      </div>
      <div className="racha-lista">
        {CORRIDAS.map((c) => {
          const venceu = s.vitorias.includes(c.id);
          const liberada = !c.requer || s.vitorias.includes(c.requer);
          return (
            <div key={c.id} className={`racha-item ${c.chefe ? 'chefe' : ''} ${liberada ? '' : 'locked'}`}>
              <div>
                <div className="up-name">{c.apelido} {venceu && <span className="badge-ok">Vencido</span>}</div>
                <div className="up-desc">{liberada ? c.texto : 'Vença o anterior para ser desafiado.'}</div>
                {liberada && <div className="up-fx"><span>{CARS_BY_ID[c.carId].nome}</span><span>{c.cv} cv</span><span>{c.peso} kg</span><span>{Math.round((c.cv / c.peso) * 1000)} cv/t</span></div>}
              </div>
              <div className="up-buy">
                <div className="up-price">Prêmio {fmtMoney(venceu ? c.premio * 0.3 : c.premio)}</div>
                <button className="btn btn-small btn-accent" disabled={!liberada} onClick={() => s.iniciarCorrida(c.id)}>Correr</button>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Fim do dia

function SummaryPanel() {
  const s = useGame();
  const restaurado = RESTAURACAO.every((r) => s.project.owned.includes(r));
  const racha = temBeneficio(s.amizade, 'racha');
  const noite = s.minutes >= DAY_END;
  let rachaMsg: string | null = null;
  if (!racha) rachaMsg = 'O Kleber fala de um racha à noite. Fique amigo dele (2♥) para ser convidado.';
  else if (!restaurado) rachaMsg = 'O racha te espera, mas o Opalus ainda não anda. Termine a restauração.';
  else if (s.corridaFeitaHoje) rachaMsg = 'Já correu hoje. Descansa.';
  else if (!noite) rachaMsg = 'O racha só começa depois que a oficina fecha, às 19:00.';

  return (
    <Panel title={`Resumo do dia ${s.day}`} subtitle={`Relógio de ponto · ${fmtClock(s.minutes)}`} onClose={s.closePanel}>
      <div className="summary">
        <Stat label="Serviços entregues" value={`${s.dayStats.servicos}`} />
        <Stat label="Recebido hoje" value={fmtMoney(s.dayStats.ganho)} />
        <Stat label="Gasto hoje" value={fmtMoney(s.dayStats.gasto)} />
        <Stat label="XP ganho" value={`${s.dayStats.xp}`} />
        <Stat label="Caixa" value={fmtMoney(s.money)} />
        <Stat label="Energia" value={`${Math.round(s.energia)}/${ENERGIA_MAX}`} />
        <Stat label="Reputação" value={`${s.reputation}/100`} />
        <HonraBar honra={s.honra} />
        {s.jobs.length > 0 && (
          <p className="hint">
            {s.jobs.length === 1 ? 'Na oficina: o carro' : 'Na oficina: os carros'} de {s.jobs.map((j) => MORADORES_BY_ID[j.moradorId].nome).join(' e ')}.
          </p>
        )}
      </div>
      <div className="summary-actions">
        <button className="btn btn-ghost" onClick={s.closePanel}>Voltar ao trabalho</button>
        {racha && restaurado && !s.corridaFeitaHoje && noite && (
          <button className="btn btn-race" onClick={() => s.openPanel('racha')}>Ir ao racha da noite</button>
        )}
      </div>
      <p className="hint racha-hint">O dia só acaba quando você dorme. A cama fica no quarto dos fundos.</p>
      {rachaMsg && <p className="hint racha-hint">{rachaMsg}</p>}
      <button className="link-reset" onClick={() => { if (confirm('Apagar o progresso e começar do zero?')) s.resetGame(); }}>
        Recomeçar o jogo do zero
      </button>
    </Panel>
  );
}

// ------------------------------------------------------------ Cama: cochilo ou noite de sono

/** Mapa do bairro (tecla M): a grade inteira, com o nome de cada bloco e "você está aqui". */
function MapaPanel() {
  const s = useGame();
  const xs = [...new Set(BLOCOS.map((b) => b.gx))].sort((a, b) => a - b);
  const zs = [...new Set(BLOCOS.map((b) => b.gz))].sort((a, b) => a - b);
  return (
    <Panel title="Mapa do bairro" subtitle="Desenhado à mão pelo Tião. Os blocos aparecem no papel conforme você passa por eles." onClose={s.closePanel}>
      <div className="mapa">
        <div className="mapa-fora mapa-norte">{FORA_DA_GRADE.norte}</div>
        <div className="mapa-fora mapa-oeste">{FORA_DA_GRADE.oeste}</div>
        <div className="mapa-grade" style={{ gridTemplateColumns: `repeat(${xs.length}, 1fr)` }}>
          {zs.flatMap((gz) => xs.map((gx) => {
            const b = blocoEm(gx, gz);
            if (!b) return <div key={`${gx},${gz}`} className="mapa-bloco vazio" />;
            const aqui = b.id === s.area;
            const visto = s.visitados.includes(b.id);
            return (
              <div key={b.id} className={`mapa-bloco ${aqui ? 'aqui' : ''} ${visto ? '' : 'apagado'}`}>
                <span>{visto || aqui ? b.nome : '?'}</span>
                {aqui && <em>você está aqui</em>}
                {visto && !b.pronto && <small>em obras</small>}
              </div>
            );
          }))}
        </div>
      </div>
    </Panel>
  );
}

/** Limpar a próxima parte da casa: mostra o custo em energia, dinheiro e tempo. */
function LimpezaPanel() {
  const s = useGame();
  const parte = proximaParte(s.casaLimpa);
  if (!parte) return null;
  const n = PARTES_DA_CASA.indexOf(parte) + 1;
  const semEnergia = s.energia < parte.energia;
  const semDinheiro = s.money < parte.dinheiro;
  return (
    <Panel title={`Limpar: ${parte.nome}`} subtitle={`Parte ${n} de ${PARTES_DA_CASA.length} da casa`} onClose={s.closePanel}
      footer={(
        <>
          <button className="btn" onClick={s.closePanel}>Agora não</button>
          <button className="btn btn-primary" disabled={semEnergia || semDinheiro} onClick={s.limparParte}>Limpar</button>
        </>
      )}>
      <p>Entulho, móveis quebrados e ratos por todo lado. Tirar tudo daqui libera a {parte.nome.toLowerCase()} para andar e, mais para a frente, mobiliar.</p>
      <ul className="limpeza-custos">
        <li className={semEnergia ? 'falta' : ''}>Energia: <b>{parte.energia}</b> (você tem {Math.round(s.energia)})</li>
        <li className={semDinheiro ? 'falta' : ''}>Caçamba e material: <b>{fmtMoney(parte.dinheiro)}</b></li>
        <li>Tempo: <b>{parte.horas} horas</b></li>
      </ul>
    </Panel>
  );
}

function CamaPanel() {
  const s = useGame();
  const opcoes: { sono: Sono; titulo: string }[] = [
    { sono: 1, titulo: 'Cochilo de 1 hora' },
    { sono: 2, titulo: 'Cochilo de 2 horas' },
    { sono: 'ate6', titulo: 'Dormir até as 06:00' },
  ];
  const faltaMeiaNoite = s.minutes < MEIA_NOITE;
  return (
    <Panel title="Cama" subtitle={<>Agora são <b>{fmtClock(s.minutes)}</b> · energia <b>{Math.round(s.energia)}/{ENERGIA_MAX}</b></>} onClose={s.closePanel}>
      <div className="sono-lista">
        {opcoes.map((o) => {
          const p = planoDeSono(s, o.sono);
          const ganho = p.energia - Math.round(s.energia);
          return (
            <button key={String(o.sono)} className="sono-op" onClick={() => s.dormir(o.sono)}>
              <b>{o.titulo}</b>
              <span>Acorda às {fmtClock(p.fim)} · energia {p.energia} (+{ganho})</span>
              {p.viraDia && <span className="sono-dia">Vira o dia: abre o dia {s.day + 1}</span>}
            </button>
          );
        })}
      </div>
      <p className="hint">Cada hora de sono recupera 25 de energia. Os carros esperam por você.</p>
      {faltaMeiaNoite && s.minutes >= APAGAO - 4 * 60 && (
        <p className="hint">Se ainda estiver acordado às 02:00, você apaga e perde {fmtMoney(multaApagao(s.money))}.</p>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------ Manhã: o dia que passou

function ManhaPanel() {
  const s = useGame();
  const o = s.ontem;
  return (
    <Panel title={`Dia ${s.day}`} subtitle={`${fmtClock(s.minutes)} · energia ${Math.round(s.energia)}/${ENERGIA_MAX}`} onClose={s.closePanel}>
      {s.avisos.map((a, i) => <p key={i} className="warn-text">{a}</p>)}
      {o && (
        <div className="summary">
          <h3 className="manha-titulo">Como foi o dia {o.dia}</h3>
          <Stat label="Serviços entregues" value={`${o.servicos}`} />
          <Stat label="Recebido" value={fmtMoney(o.ganho)} />
          <Stat label="Gasto" value={fmtMoney(o.gasto)} />
          <Stat label="XP ganho" value={`${o.xp}`} />
          <Stat label="Caixa agora" value={fmtMoney(s.money)} />
        </div>
      )}
      <div className="summary-actions">
        <button className="btn btn-primary" onClick={s.closePanel}>Começar o dia</button>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------ Conversa na rua

function ConversaPanel() {
  const s = useGame();
  const c = s.conversa;
  if (!c) return null;
  const m = MORADORES_BY_ID[c.id];
  const pts = s.amizade[m.id] ?? 0;
  const proximo = m.beneficios.find((b) => coracoes(pts) < b.coracoes);
  const primeiroNome = m.nome.replace(/^(Dona|Seu|Dr\.|Pastor|Sargento|Cabo|Professor) /, '').split(' ')[0];
  return (
    <Panel title={m.nome} subtitle={<>{m.casa.onde} · <Hearts pontos={pts} small /></>} onClose={s.closePanel}
      footer={<button className="btn btn-primary" onClick={s.closePanel}>Até mais</button>}>
      <p className="conversa-fala">“{c.fala}”</p>
      <p className="hint">
        {c.ganhou ? `Primeira conversa do dia: +${AMIZADE_CONVERSA} de amizade.` : 'Vocês já conversaram hoje. Amanhã tem mais.'}
        {proximo?.id.startsWith('memoria:') && ` Com ${proximo.coracoes} corações, ${m.nome} vai te contar uma coisa.`}
        {proximo?.id === 'mapa' && ` ${primeiroNome} conhece cada rua do bairro.`}
      </p>
      <p className="morador-perfil">{m.perfil}</p>
    </Panel>
  );
}

// ------------------------------------------------------------ Lugares do bairro

function LugarPanel() {
  const s = useGame();
  const l = s.lugarAberto ? LUGARES_BY_ID[s.lugarAberto] : null;
  if (!l) return null;
  const dono = l.dono ? MORADORES_BY_ID[l.dono] : null;
  const consumos = CONSUMOS.filter((c) => c.lugar === l.id);
  const predio = l.id === 'aurora' ? 'Aurora' : l.id === 'primavera' ? 'Primavera' : null;
  const quemMora = predio ? MORADORES.filter((m) => m.casa.bloco === 'edificios' && m.casa.onde.includes(predio)) : [];
  const ocupados = s.jobs.map((j) => j.moradorId);
  return (
    <Panel title={l.nome} subtitle={dono ? <>{dono.nome} · <Hearts pontos={s.amizade[dono.id] ?? 0} small /></> : BLOCOS_BY_ID[l.bloco]?.nome} onClose={s.closePanel}
      footer={<button className="btn" onClick={s.closePanel}>Sair</button>}>
      <p>{l.texto}</p>

      {consumos.length > 0 && (
        <div className="sono-lista">
          {consumos.map((c) => {
            const usado = s.consumosHoje.includes(c.id);
            const caro = s.money < c.preco;
            return (
              <button key={c.id} className="sono-op" disabled={usado || caro} onClick={() => s.consumir(c.id)}>
                <b>{c.nome}{c.preco ? ` · ${fmtMoney(c.preco)}` : ''}</b>
                <span>{c.desc} +{c.energia} de energia, {fmtDuration(c.minutos)}.</span>
                {usado && <span className="sono-dia">Já foi hoje. Amanhã tem de novo.</span>}
              </button>
            );
          })}
          <p className="hint">Energia agora: {Math.round(s.energia)}/{ENERGIA_MAX}. Cada um vale uma vez por dia.</p>
        </div>
      )}

      {quemMora.length > 0 && (
        <div className="lugar-lista">
          <h3>Quem mora aqui</h3>
          {quemMora.map((m) => (
            <div key={m.id} className="lugar-linha">
              <b>{m.nome}</b> <Hearts pontos={s.amizade[m.id] ?? 0} small />
              <span className="hint">{ocupados.includes(m.id) ? 'esperando o carro na sua oficina' : naRua(s.minutes) ? 'na calçada' : 'em casa'}</span>
            </div>
          ))}
        </div>
      )}

      {l.id === 'conforto' && (
        <div className="lugar-lista">
          <h3>Vitrine</h3>
          {VITRINE_MOVEIS.map((v) => (
            <div key={v.nome} className="lugar-linha"><b>{v.nome}</b><span className="hint">{fmtMoney(v.preco)}</span></div>
          ))}
          <p className="hint">“Entrega só quando a casa estiver pronta pra receber”, diz o vendedor. Limpe a casa toda primeiro.</p>
        </div>
      )}
      {l.id === 'turbo' && (
        <p className="hint">{s.vitorias.includes('vini') ? 'Desde o racha, o Vini te cumprimenta pelo nome.' : 'O Golo preto do Vini é o carro mais rápido do bairro. Todo mundo sabe.'}</p>
      )}
      {l.id === 'ferro-velho' && (
        <>
          <p className="hint">{temBeneficio(s.amizade, 'desconto') ? 'O Nonato faz 15% de desconto nas suas peças.' : 'Com 3 corações, o Nonato faz desconto nas suas peças.'}</p>
          <p className="hint">Sucatas à venda: o caminhão da semana ainda não chegou.</p>
        </>
      )}
      {l.id === 'delegacia' && <p className="hint">Atenção da polícia no bairro: tranquila. Por enquanto.</p>}
      {l.id === 'banca' && (
        <>
          <p className="conversa-fala">Manchete de hoje: “{MANCHETES[s.day % MANCHETES.length]}”</p>
          {!s.temMapa && <p className="hint">Mapa do bairro? “Esgotou faz anos. Pergunta pro Tião da borracharia, ele conhece cada buraco.”</p>}
        </>
      )}
      {l.id === 'borracharia' && <p className="hint">Calibragem é de graça para vizinho.{!s.temMapa ? ' O Tião diz que desenha um mapa para quem for camarada.' : ''}</p>}
    </Panel>
  );
}

export function Panels() {
  const panel = useGame((s) => s.panel);
  const mode = useGame((s) => s.mode);
  if (mode !== 'oficina') return null;
  switch (panel) {
    case 'intro': return <IntroPanel />;
    case 'job': return <JobPanel />;
    case 'entrega': return <EntregaPanel />;
    case 'shop': return <ShopPanel />;
    case 'project': return <ProjectPanel />;
    case 'skills': return <SkillsPanel />;
    case 'cidade': return <CidadePanel />;
    case 'diario': return <DiarioPanel />;
    case 'racha': return <RachaPanel />;
    case 'summary': return <SummaryPanel />;
    case 'cama': return <CamaPanel />;
    case 'manha': return <ManhaPanel />;
    case 'mapa': return <MapaPanel />;
    case 'limpeza': return <LimpezaPanel />;
    case 'conversa': return <ConversaPanel />;
    case 'lugar': return <LugarPanel />;
    default: return null;
  }
}
