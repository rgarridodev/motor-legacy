import { create } from 'zustand';
import {
  MAX_LEVEL, PARTS, PARTS_BY_ID, PAINT_COLORS, RESTAURACAO, SKILLS, SKILL_IDS, UPGRADES_BY_ID, xpToNext,
} from './data';
import type { SkillId } from './data';
import { AMIZADE_CONVERSA, CLIENTES, MORADORES, MORADORES_BY_ID, coracoes, temBeneficio } from './moradores';
import { CONSUMOS, LUGARES_BY_ID } from './lugares';
import type { LugarId } from './lugares';
import { MEMORIA_DA_RESTAURACAO } from './historia';
import { CORRIDAS_BY_ID } from './corridas';
import { useLayout } from './layout';
import { BLOCOS_BY_ID, FORA_DA_GRADE, posicaoDeChegada, vizinho } from './blocos';
import type { Direcao } from './blocos';
import { PARTES_BY_ID, casaToda, proximaParte } from './casa';

// O relógio conta minutos desde a meia-noite do dia atual e passa de 24:00 até você dormir
// (25:30 = 01:30 da madrugada). O dia só vira quando o sono passa da meia-noite, ou às 02:00.
export const DAY_START = 6 * 60;
export const DAY_END = 19 * 60;
/** Último horário em que chega cliente. */
export const LAST_CLIENT = 18 * 60;
export const MEIA_NOITE = 24 * 60;
/** 02:00 da madrugada: quem ainda está acordado apaga. */
export const APAGAO = 26 * 60;
export const ENERGIA_MAX = 100;
/** Energia recuperada por hora de sono. */
export const ENERGIA_POR_HORA = 25;
/** Energia para inspecionar, usar o scanner e correr. */
export const ENERGIA_INSPECAO = 1;
export const ENERGIA_SCAN = 3;
export const ENERGIA_RACHA = 15;
/** Energia para trocar uma peça ou instalar uma melhoria: cresce com o tempo do serviço. */
export const energiaDoServico = (minutos: number) => Math.max(2, Math.round(minutos / 12));
/** Quanto do caixa se perde ao apagar às 02:00. */
export const multaApagao = (money: number) => (money > 0 ? Math.min(500, Math.round(money * 0.1)) : 0);
export const oficinaAberta = (min: number) => min >= DAY_START && min < DAY_END;
/** Minutos de jogo por segundo real. */
const TIME_SCALE = 1;
const SAVE_KEY = 'motor-legacy-save-v3';
/** Save antigo: é lido uma vez, migrado e fica guardado como cópia. */
const SAVE_KEY_V2 = 'motor-legacy-save-v2';
const SAVE_VERSION = 3;

export type PanelId =
  | 'intro' | 'job' | 'entrega' | 'shop' | 'project' | 'skills' | 'summary' | 'diario' | 'cidade' | 'racha' | 'cama' | 'manha' | 'mapa' | 'limpeza'
  | 'conversa' | 'lugar';
export type NearbyId = 'clientCar' | 'projectCar' | 'computer' | 'shelf' | 'ponto' | 'cama' | 'interruptor' | 'limpeza' | 'morador' | 'lugar';
/** Como as paredes aparecem, como no The Sims. */
export type ModoParedes = 'altas' | 'baixas' | 'cortadas';
/** Cochilo de 1h ou 2h, ou dormir até as 06:00. */
export type Sono = 1 | 2 | 'ate6';
export interface DayStats { ganho: number; gasto: number; servicos: number; xp: number }
export type Qualidade = 'o' | 'p';
export type Cobranca = 'justa' | 'cortesia' | 'carregada';

export interface Job {
  id: number;
  /** Em qual elevador o carro está (0 = o primeiro). */
  elevador: number;
  moradorId: string;
  carId: string;
  queixa: string;
  fala: string;
  faults: string[];
  /** Estado atual de cada peça (0–100). */
  cond: Record<string, number>;
  /** Estado de cada peça quando o carro chegou. */
  original: Record<string, number>;
  revealed: Record<string, boolean>;
  replaced: { partId: string; q: Qualidade }[];
  /** Carro que voltou por causa de peça que quebrou: o serviço é de graça. */
  garantia: boolean;
}

interface Retorno { moradorId: string; partId: string; dia: number; declarada: boolean }

export interface Toast { id: number; text: string; kind: 'info' | 'good' | 'bad' | 'level' }

interface SaveData {
  versao: number;
  day: number;
  minutes: number;
  money: number;
  /** De 0 a ENERGIA_MAX. Trabalhar gasta, dormir recupera. */
  energia: number;
  reputation: number;
  /** De -100 (malandro) a 100 (íntegro). */
  honra: number;
  skills: Record<SkillId, { level: number; xp: number }>;
  inventory: Record<string, { o: number; p: number }>;
  /** Carros de clientes na oficina, um por elevador. */
  jobs: Job[];
  /** Quantos elevadores a oficina tem liberados. */
  elevadores: number;
  /** Bloco da grade onde o mecânico está (ver game/blocos.ts). */
  area: string;
  /** Blocos por onde o mecânico já passou (os outros aparecem apagados no mapa). */
  visitados: string[];
  /** O mapa do bairro (tecla M) é conquistado no jogo; até lá, só o minimapa. */
  temMapa: boolean;
  /** Modo das paredes da construção (altas, baixas ou cortadas). */
  paredes: ModoParedes;
  /** Portão da garagem aberto (abre e fecha pelo interruptor). */
  portaoGaragem: boolean;
  /** Partes da casa já limpas (ver game/casa.ts). */
  casaLimpa: string[];
  /** Moradores com quem você já conversou hoje (a primeira conversa do dia dá amizade). */
  conversas: string[];
  /** Lanches e descansos já usados hoje (cada um vale uma vez por dia). */
  consumosHoje: string[];
  jobCounter: number;
  lastMorador: string | null;
  nextClientAt: number;
  project: { owned: string[]; paint: string };
  amizade: Record<string, number>;
  memorias: string[];
  retornos: Retorno[];
  vitorias: string[];
  corridaFeitaHoje: boolean;
  dayStats: DayStats;
  /** Resumo do dia que acabou, mostrado de manhã. */
  ontem: (DayStats & { dia: number }) | null;
  avisos: string[];
  introSeen: boolean;
}

interface GameState extends SaveData {
  mode: 'oficina' | 'corrida';
  corridaId: string | null;
  panel: PanelId | null;
  nearby: NearbyId | null;
  /** Carro de cliente mais perto (quando nearby = 'clientCar'). */
  nearbyJob: number | null;
  /** Morador ou lugar mais perto (quando nearby = 'morador' ou 'lugar'). */
  nearbyAlvo: string | null;
  /** Conversa aberta: com quem, o que ele disse e se rendeu amizade. */
  conversa: { id: string; fala: string; ganhou: boolean } | null;
  /** Lugar aberto no painel. */
  lugarAberto: LugarId | null;
  /** Serviço aberto no painel. */
  jobAberto: number | null;
  /** Tela escurecendo para trocar de bloco. */
  transicao: boolean;
  /** Onde o mecânico aparece no bloco novo (null: na entrada do bloco). */
  chegada: { x: number; z: number } | null;
  toasts: Toast[];
  memoriaFila: string[];
  tick: (dt: number) => void;
  setNearby: (n: NearbyId | null, jobId?: number | null, alvo?: string | null) => void;
  conversar: (moradorId: string) => void;
  consumir: (consumoId: string) => void;
  /** Atravessa a borda do bloco na direção dada, a partir da posição (x, z). Falso se o caminho está fechado. */
  irPara: (dir: Direcao, x: number, z: number) => boolean;
  setParedes: (m: ModoParedes) => void;
  alternarPortaoGaragem: () => void;
  limparParte: () => void;
  modoConstrucao: () => void;
  openPanel: (p: PanelId) => void;
  closePanel: () => void;
  interact: () => void;
  inspect: (partId: string) => void;
  scan: () => void;
  replace: (partId: string, q: Qualidade) => void;
  entregar: (cobranca: Cobranca, declarar: boolean) => void;
  refuse: () => void;
  buyPart: (partId: string, q: Qualidade, qty: number) => void;
  buyUpgrade: (id: string) => void;
  setPaint: (cor: string) => void;
  dormir: (sono: Sono) => void;
  iniciarCorrida: (id: string) => void;
  terminarCorrida: (venceu: boolean, tempo: number) => void;
  fecharMemoria: () => void;
  resetGame: () => void;
  toast: (text: string, kind?: Toast['kind']) => void;
  /** Libera memórias e o mapa que a amizade já alcançou (roda também ao abrir o jogo). */
  conferirBeneficios: () => void;
}

const defaults = (): SaveData => ({
  versao: SAVE_VERSION,
  day: 1,
  minutes: DAY_START,
  money: 800,
  energia: ENERGIA_MAX,
  reputation: 10,
  honra: 0,
  skills: { mecanica: { level: 1, xp: 0 }, suspensao: { level: 1, xp: 0 }, eletrica: { level: 1, xp: 0 }, funilaria: { level: 1, xp: 0 } },
  inventory: {
    oleo: { o: 2, p: 0 }, velas: { o: 1, p: 1 }, filtro_ar: { o: 1, p: 0 }, pastilhas: { o: 1, p: 1 }, lampadas: { o: 2, p: 0 },
  },
  jobs: [],
  elevadores: 1,
  area: 'oficina',
  visitados: ['oficina'],
  temMapa: false,
  paredes: 'cortadas',
  portaoGaragem: false,
  casaLimpa: [],
  conversas: [],
  consumosHoje: [],
  jobCounter: 0,
  lastMorador: null,
  nextClientAt: DAY_START + 10,
  project: { owned: [], paint: PAINT_COLORS[0].cor },
  amizade: Object.fromEntries(MORADORES.map((m) => [m.id, 0])),
  memorias: [],
  retornos: [],
  vitorias: [],
  corridaFeitaHoje: false,
  dayStats: { ganho: 0, gasto: 0, servicos: 0, xp: 0 },
  ontem: null,
  avisos: [],
  introSeen: false,
});

/** Save v2 tinha um carro só (job). Vira a lista jobs, no 1º elevador. */
type SaveV2 = Partial<Omit<SaveData, 'jobs'>> & { job?: Omit<Job, 'elevador'> | null };
// Fase 4: quando a preparação mudar, entra aqui a migração v3 → v4 (upgrades antigos viram dinheiro).
function migrarV2(v2: SaveV2): Partial<SaveData> {
  const { job, ...resto } = v2;
  return { ...resto, versao: SAVE_VERSION, jobs: job ? [{ ...job, elevador: 0 }] : [] };
}

function load(): SaveData {
  const base = defaults();
  try {
    let data: Partial<SaveData> | null = null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) data = JSON.parse(raw) as Partial<SaveData>;
    else {
      const rawV2 = localStorage.getItem(SAVE_KEY_V2);
      if (rawV2) data = migrarV2(JSON.parse(rawV2) as SaveV2);
    }
    if (!data) return base;
    const merged: SaveData = {
      ...base, ...data,
      versao: SAVE_VERSION,
      skills: { ...base.skills, ...data.skills },
      project: { ...base.project, ...data.project },
      amizade: { ...base.amizade, ...data.amizade },
    };
    // bloco que deixou de existir ou fechou (ou a área antiga 'bairro'): volta para a oficina
    if (!BLOCOS_BY_ID[merged.area]?.pronto) merged.area = 'oficina';
    if (!merged.visitados.includes(merged.area)) merged.visitados = [...merged.visitados, merged.area];
    return merged;
  } catch {
    return base;
  }
}

function persist(s: SaveData) {
  const keys: (keyof SaveData)[] = [
    'versao', 'day', 'minutes', 'money', 'reputation', 'honra', 'skills', 'inventory', 'jobs', 'elevadores', 'area', 'jobCounter', 'lastMorador',
    'nextClientAt', 'project', 'amizade', 'memorias', 'retornos', 'vitorias', 'corridaFeitaHoje', 'dayStats', 'avisos', 'introSeen', 'visitados', 'temMapa', 'paredes', 'portaoGaragem', 'casaLimpa',
    'energia', 'ontem', 'conversas', 'consumosHoje',
  ];
  const data = Object.fromEntries(keys.map((k) => [k, s[k]]));
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    /* sem armazenamento: o jogo segue sem salvar */
  }
}

export const fmtMoney = (n: number) => `R$ ${Math.round(n).toLocaleString('pt-BR')}`;
export const fmtClock = (min: number) => {
  const m = Math.floor(min) % MEIA_NOITE;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const fmtDuration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}` : `${min} min`);

/** Minutos para inspecionar uma peça. */
export const inspectTime = (level: number) => Math.max(3, 12 - level);
/** Minutos para trocar uma peça, com desconto pelo nível. */
export const replaceTime = (base: number, level: number) => Math.round(base * Math.max(0.5, 1 - 0.06 * (level - 1)));
export const SCAN_TIME = 15;
export const SCAN_LEVEL = 3;
/** Peça paralela custa metade da original. */
export const PRECO_PARALELA = 0.5;
/** Chance de uma peça paralela quebrar e o carro voltar. */
const CHANCE_RETORNO = 0.45;
/** Chance de o cliente perceber o serviço inventado. */
const CHANCE_DESCOBRIR = 0.3;

export function precoPeca(s: Pick<SaveData, 'amizade'>, partId: string, q: Qualidade) {
  const base = PARTS_BY_ID[partId].preco * (q === 'p' ? PRECO_PARALELA : 1);
  return Math.round(base * (temBeneficio(s.amizade, 'desconto') ? 0.85 : 1));
}

export function tituloHonra(h: number) {
  if (h <= -60) return 'Malandro';
  if (h <= -20) return 'Esperto';
  if (h < 20) return 'Mecânico comum';
  if (h < 60) return 'Honesto';
  return 'Íntegro';
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface Orcamento {
  linhas: { texto: string; valor: number; mentira?: boolean }[];
  total: number;
  resolvido: boolean;
  paralelas: number;
  desnecessarias: number;
}

/** Serviço aberto no painel (ou null). */
export const jobAtual = (s: Pick<GameState, 'jobs' | 'jobAberto'>) => s.jobs.find((j) => j.id === s.jobAberto) ?? null;

/** Até que horas e quanta energia rende cada tipo de sono. */
export function planoDeSono(s: Pick<SaveData, 'minutes' | 'energia'>, sono: Sono) {
  const fim = sono === 'ate6'
    ? (s.minutes < DAY_START ? DAY_START : MEIA_NOITE + DAY_START)
    : s.minutes + sono * 60;
  const horas = (fim - s.minutes) / 60;
  const energia = Math.min(ENERGIA_MAX, s.energia + Math.round(horas * ENERGIA_POR_HORA));
  return { fim, horas, energia, viraDia: fim >= MEIA_NOITE };
}

/** Elevadores que existem no layout e já foram liberados. */
export const elevadoresAtivos = (s: Pick<SaveData, 'elevadores'>) =>
  Math.min(s.elevadores, useLayout.getState().layout.elevadores.length || 1);

/** Primeiro elevador livre, ou -1. */
export function elevadorLivre(s: Pick<SaveData, 'elevadores' | 'jobs'>) {
  for (let i = 0; i < elevadoresAtivos(s); i++) if (!s.jobs.some((j) => j.elevador === i)) return i;
  return -1;
}

/** Calcula a conta do cliente (usada na tela de entrega e na hora de cobrar). */
export function calcOrcamento(job: Job, s: Pick<SaveData, 'reputation' | 'honra'>, cobranca: Cobranca, declarar: boolean): Orcamento {
  const linhas: Orcamento['linhas'] = [];
  const resolvido = job.faults.every((f) => job.replaced.some((r) => r.partId === f));
  let desnecessarias = 0;
  let paralelas = 0;
  for (const r of job.replaced) {
    const p = PARTS_BY_ID[r.partId];
    if (r.q === 'p') paralelas++;
    const precisava = job.original[r.partId] < 50;
    if (!precisava) desnecessarias++;
    if (job.garantia) { linhas.push({ texto: `${p.nome} (garantia)`, valor: 0 }); continue; }
    if (!precisava && cobranca !== 'carregada') { linhas.push({ texto: `${p.nome} (não precisava, sem cobrança)`, valor: 0 }); continue; }
    const comoParalela = r.q === 'p' && declarar;
    const peca = p.preco * (comoParalela ? PRECO_PARALELA : 1) * 1.2;
    const mao = cobranca === 'cortesia' ? 0 : p.maoDeObra;
    const nome = `${p.nome}${r.q === 'p' ? (declarar ? ' (paralela)' : '') : ' (original)'}`;
    linhas.push({ texto: `${nome} + mão de obra`, valor: peca + mao, mentira: (!precisava) || (r.q === 'p' && !declarar) });
  }
  let subtotal = linhas.reduce((a, l) => a + l.valor, 0);
  if (cobranca === 'carregada' && !job.garantia) {
    const extra = Math.max(80, subtotal * 0.3);
    linhas.push({ texto: 'Limpeza de bicos e higienização (não feita)', valor: extra, mentira: true });
    subtotal += extra;
  }
  let total = subtotal * (1 + s.reputation / 200);
  if (s.honra >= 40) total *= 1.1;
  if (!resolvido) total *= 0.5;
  return { linhas, total: Math.round(total), resolvido, paralelas, desnecessarias };
}

let toastId = 0;

export const useGame = create<GameState>((set, get) => {
  const toast = (text: string, kind: Toast['kind'] = 'info') => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts, { id, text, kind }].slice(-5) }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), kind === 'level' ? 5000 : 3800);
  };

  const save = () => persist(get());

  const addXp = (skill: SkillId, amount: number) => {
    const s = get();
    const ganho = Math.round(amount * (temBeneficio(s.amizade, 'professor') ? 1.25 : 1));
    let { level, xp } = s.skills[skill];
    xp += ganho;
    while (level < MAX_LEVEL && xp >= xpToNext(level)) {
      xp -= xpToNext(level);
      level += 1;
      toast(`${SKILLS[skill].nome} subiu para o nível ${level}!`, 'level');
    }
    if (level >= MAX_LEVEL) xp = 0;
    set({ skills: { ...s.skills, [skill]: { level, xp } }, dayStats: { ...s.dayStats, xp: s.dayStats.xp + ganho } });
  };

  const spend = (min: number) => set((s) => ({ minutes: s.minutes + min }));

  const desbloquearMemoria = (id: string) => {
    const s = get();
    if (s.memorias.includes(id)) return;
    set({ memorias: [...s.memorias, id], memoriaFila: [...s.memoriaFila, id] });
    if (id === 'm_caderno') {
      const owned = get().project.owned;
      if (!owned.includes('acerto_toninho')) set({ project: { ...get().project, owned: [...owned, 'acerto_toninho'] } });
    }
    // alguma memória estava esperando por esta?
    conferirBeneficios();
  };

  /**
   * Libera o que a amizade já alcançou e ainda não foi dado: memórias (as que têm requisito esperam por ele)
   * e o mapa do bairro. Vale também para saves antigos, em que o coração foi alcançado antes da regra existir.
   */
  const conferirBeneficios = () => {
    const s = get();
    for (const m of MORADORES) {
      const c = coracoes(s.amizade[m.id] ?? 0);
      for (const b of m.beneficios) {
        if (c < b.coracoes) continue;
        if (b.id === 'mapa' && !get().temMapa) {
          set({ temMapa: true });
          toast(`${m.nome} desenhou um mapa do bairro para você. Aperte M para ver.`, 'level');
        }
        if (!b.id.startsWith('memoria:')) continue;
        const mem = b.id.slice(8);
        if (get().memorias.includes(mem)) continue;
        if (b.requer && !get().memorias.includes(b.requer)) continue;
        desbloquearMemoria(mem);
      }
    }
  };

  const mudarAmizade = (moradorId: string, delta: number) => {
    const s = get();
    const antes = s.amizade[moradorId] ?? 0;
    const depois = clamp(antes + delta, 0, 100);
    set({ amizade: { ...s.amizade, [moradorId]: depois } });
    const m = MORADORES_BY_ID[moradorId];
    const cA = coracoes(antes);
    const cD = coracoes(depois);
    if (cD > cA) {
      toast(`Amizade com ${m.nome}: ${cD} ${cD === 1 ? 'coração' : 'corações'}`, 'good');
      for (const b of m.beneficios) {
        if (b.coracoes > cA && b.coracoes <= cD && !b.id.startsWith('memoria:') && b.id !== 'mapa') toast(`${m.nome}: ${b.texto}`, 'level');
      }
      conferirBeneficios();
    }
  };

  const mudarHonra = (delta: number) => set((s) => ({ honra: clamp(s.honra + delta, -100, 100) }));

  const proximoIntervalo = () => (temBeneficio(get().amizade, 'indicacao') ? rand(5, 12) : rand(8, 20));

  /** Gasta energia; sem energia suficiente, avisa e não deixa trabalhar. */
  const cansar = (quanto: number) => {
    const s = get();
    if (s.energia < quanto) {
      toast('Sem energia para isso. Tire um cochilo na cama, no quarto dos fundos.', 'bad');
      return false;
    }
    set({ energia: s.energia - quanto });
    return true;
  };

  /** Fecha o dia (Procon, resumo) e abre o próximo no horário indicado. */
  const virarDia = (minutos: number, energia: number, avisosExtras: string[] = []) => {
    const s = get();
    const avisos = [...avisosExtras];
    let money = s.money;
    // fiscalização do Procon para quem anda malandro
    if (s.honra <= -30 && Math.random() < 0.3) {
      const multa = Math.round(400 + Math.abs(s.honra) * 15);
      if (temBeneficio(s.amizade, 'advogada')) {
        avisos.push(`O Procon apareceu com uma multa de ${fmtMoney(multa)}, mas a Marcela resolveu tudo.`);
      } else {
        avisos.push(`O Procon fiscalizou a oficina depois de reclamações: multa de ${fmtMoney(multa)}.`);
        money -= multa;
      }
    }
    set({
      day: s.day + 1,
      minutes: minutos,
      energia,
      money,
      nextClientAt: Math.max(minutos, DAY_START) + 10,
      ontem: { ...s.dayStats, dia: s.day },
      dayStats: { ganho: 0, gasto: 0, servicos: 0, xp: 0 },
      corridaFeitaHoje: false,
      conversas: [],
      consumosHoje: [],
      avisos,
      panel: 'manha',
      jobAberto: null,
    });
    save();
  };

  /** Altera o serviço aberto no painel. */
  const mudarJob = (fn: (j: Job) => Job) => set((st) => ({ jobs: st.jobs.map((j) => (j.id === st.jobAberto ? fn(j) : j)) }));

  /** Tira o serviço da oficina; o próximo cliente não chega colado. */
  const removerJob = (id: number) => set((st) => ({
    jobs: st.jobs.filter((j) => j.id !== id),
    jobAberto: null,
    nextClientAt: Math.max(st.nextClientAt, st.minutes + rand(5, 15)),
    panel: null,
  }));

  const newJob = (elevador: number): Job => {
    const s = get();
    const retorno = s.retornos.find((r) => r.dia <= s.day);
    if (retorno) {
      const m = MORADORES_BY_ID[retorno.moradorId];
      const part = PARTS_BY_ID[retorno.partId];
      set({ retornos: s.retornos.filter((r) => r !== retorno) });
      if (!retorno.declarada) {
        mudarAmizade(m.id, -12);
        set((st) => ({ reputation: Math.max(0, st.reputation - 4) }));
        toast(`${m.nome} descobriu que a peça era paralela, cobrada como original.`, 'bad');
      } else {
        mudarAmizade(m.id, -2);
      }
      const cond: Record<string, number> = {};
      for (const p of PARTS) cond[p.id] = p.id === part.id ? Math.round(rand(3, 15)) : Math.round(rand(55, 100));
      return {
        id: s.jobCounter + 1, elevador, moradorId: m.id, carId: m.carId, garantia: true,
        queixa: `${cap(part.nome.toLowerCase())} que você colocou já deu problema de novo.`,
        fala: retorno.declarada ? 'Você avisou que era paralela, né... mas já quebrou.' : pick(m.bravo),
        faults: [part.id], cond, original: { ...cond }, revealed: {}, replaced: [],
      };
    }

    const unlocked = PARTS.filter((p) => s.skills[p.skill].level >= p.minLevel);
    const totalLevels = SKILL_IDS.reduce((acc, id) => acc + s.skills[id].level, 0);
    const maxFaults = totalLevels >= 14 ? 3 : totalLevels >= 7 ? 2 : 1;
    const n = 1 + Math.floor(Math.random() * maxFaults);
    const faults = [...unlocked].sort(() => Math.random() - 0.5).slice(0, n).map((p) => p.id);
    const cond: Record<string, number> = {};
    for (const p of PARTS) {
      if (faults.includes(p.id)) cond[p.id] = Math.round(rand(4, 24));
      else if (Math.random() < 0.15) cond[p.id] = Math.round(rand(30, 49));
      else cond[p.id] = Math.round(rand(55, 100));
    }
    const frases = faults.map((f) => pick(PARTS_BY_ID[f].sintomas));
    const queixa =
      frases.length === 1 ? `${cap(frases[0])}.`
      : frases.length === 2 ? `${cap(frases[0])}. E também ${frases[1]}.`
      : `${cap(frases[0])}, ${frases[1]}. E ainda ${frases[2]}.`;
    // quem já está com o carro na oficina não chega de novo
    const ocupados = new Set(s.jobs.map((j) => j.moradorId));
    const livres = CLIENTES.filter((x) => x.id !== s.lastMorador && !ocupados.has(x.id));
    const m = pick(livres.length ? livres : CLIENTES.filter((x) => x.id !== s.lastMorador));
    const fala = pick(coracoes(s.amizade[m.id] ?? 0) >= 3 ? m.amigo : m.chegada);
    return {
      id: s.jobCounter + 1, elevador, moradorId: m.id, carId: m.carId, garantia: false, queixa, fala,
      faults, cond, original: { ...cond }, revealed: {}, replaced: [],
    };
  };

  return {
    ...load(),
    mode: 'oficina',
    corridaId: null,
    panel: null,
    nearby: null,
    nearbyJob: null,
    nearbyAlvo: null,
    conversa: null,
    lugarAberto: null,
    jobAberto: null,
    transicao: false,
    chegada: null,
    toasts: [],
    memoriaFila: [],
    toast,
    conferirBeneficios,

    tick: (dt) => {
      const s = get();
      if (s.panel !== null || s.mode !== 'oficina' || s.memoriaFila.length) return;
      const minutes = s.minutes + dt * TIME_SCALE;
      // 02:00 acordado: apaga e acorda às 06:00 com metade da energia e menos dinheiro
      if (minutes >= APAGAO) {
        const perda = multaApagao(s.money);
        set({ money: s.money - perda });
        virarDia(DAY_START, ENERGIA_MAX / 2, [
          `Você apagou de cansaço às 02:00 e acordou no chão da oficina.${perda ? ` Sumiram ${fmtMoney(perda)} do caixa.` : ''}`,
        ]);
        return;
      }
      const livre = elevadorLivre(s);
      if (livre >= 0 && minutes >= s.nextClientAt && minutes >= DAY_START && minutes < LAST_CLIENT) {
        const job = newJob(livre);
        set({ minutes, jobs: [...get().jobs, job], jobCounter: job.id, lastMorador: job.moradorId, nextClientAt: minutes + proximoIntervalo() });
        toast(`${MORADORES_BY_ID[job.moradorId].nome} chegou com o carro.`);
        save();
        return;
      }
      if (s.minutes < DAY_END && minutes >= DAY_END) toast('19:00: a oficina fechou. Dá para continuar trabalhando, mas sem cliente novo.');
      if (s.minutes < APAGAO - 60 && minutes >= APAGAO - 60) toast('01:00: o corpo está pedindo cama. Às 02:00 você apaga.', 'bad');
      set({ minutes });
    },

    setNearby: (n, jobId = null, alvo = null) => {
      const s = get();
      if (s.nearby !== n || s.nearbyJob !== jobId || s.nearbyAlvo !== alvo) set({ nearby: n, nearbyJob: jobId, nearbyAlvo: alvo });
    },

    conversar: (moradorId) => {
      const s = get();
      const m = MORADORES_BY_ID[moradorId];
      if (!m) return;
      const primeira = !s.conversas.includes(moradorId);
      const fala = m.conversa[(s.day + s.conversas.length + moradorId.length) % m.conversa.length];
      set({ panel: 'conversa', conversa: { id: moradorId, fala, ganhou: primeira }, conversas: primeira ? [...s.conversas, moradorId] : s.conversas });
      spend(5);
      if (primeira) mudarAmizade(moradorId, AMIZADE_CONVERSA);
      save();
    },

    consumir: (consumoId) => {
      const s = get();
      const c = CONSUMOS.find((x) => x.id === consumoId);
      if (!c || s.consumosHoje.includes(c.id)) return;
      if (s.money < c.preco) { toast('Dinheiro insuficiente.', 'bad'); return; }
      spend(c.minutos);
      const energia = Math.min(ENERGIA_MAX, get().energia + c.energia);
      set((st) => ({
        money: st.money - c.preco,
        energia,
        consumosHoje: [...st.consumosHoje, c.id],
        dayStats: { ...st.dayStats, gasto: st.dayStats.gasto + c.preco },
      }));
      toast(`${c.nome}: energia ${Math.round(energia)}.`, 'good');
      save();
    },

    irPara: (dir, x, z) => {
      const s = get();
      if (s.transicao) return true;
      const destino = vizinho(s.area, dir);
      if (!destino) {
        toast(`Daqui em diante é ${FORA_DA_GRADE[dir]}. Ainda não dá para ir.`);
        return false;
      }
      if (!destino.pronto) {
        toast(`${destino.nome}: ainda em obras.`);
        return false;
      }
      set({ transicao: true });
      setTimeout(() => {
        const visitados = s.visitados.includes(destino.id) ? s.visitados : [...get().visitados, destino.id];
        set({ area: destino.id, chegada: posicaoDeChegada(dir, x, z), visitados, nearby: null, nearbyJob: null });
        save();
        setTimeout(() => set({ transicao: false }), 200);
      }, 220);
      return true;
    },
    openPanel: (p) => set({ panel: p }),
    closePanel: () => {
      const s = get();
      if (s.panel === 'intro') set({ introSeen: true });
      if (s.panel === 'entrega') { set({ panel: 'job' }); return; }
      if (s.panel === 'racha') { set({ panel: 'summary' }); return; }
      set({ panel: null, jobAberto: null, conversa: null, lugarAberto: null });
      save();
    },

    interact: () => {
      const s = get();
      if (s.panel || s.mode !== 'oficina') return;
      switch (s.nearby) {
        case 'clientCar':
          if (s.jobs.some((j) => j.id === s.nearbyJob)) set({ panel: 'job', jobAberto: s.nearbyJob });
          else toast('Nenhum cliente no elevador agora.');
          break;
        case 'projectCar': set({ panel: 'project' }); break;
        case 'computer':
        case 'shelf': set({ panel: 'shop' }); break;
        case 'ponto': set({ panel: 'summary' }); break;
        case 'cama': set({ panel: 'cama' }); break;
        case 'interruptor': get().alternarPortaoGaragem(); break;
        case 'limpeza': if (proximaParte(s.casaLimpa)) set({ panel: 'limpeza' }); break;
        case 'morador': if (s.nearbyAlvo) get().conversar(s.nearbyAlvo); break;
        case 'lugar':
          if (s.nearbyAlvo && LUGARES_BY_ID[s.nearbyAlvo as LugarId]) set({ panel: 'lugar', lugarAberto: s.nearbyAlvo as LugarId });
          break;
      }
    },

    setParedes: (m) => { set({ paredes: m }); save(); },

    alternarPortaoGaragem: () => {
      const aberto = !get().portaoGaragem;
      set({ portaoGaragem: aberto });
      toast(aberto ? 'Portão da garagem abrindo.' : 'Portão da garagem fechando.');
      save();
    },

    limparParte: () => {
      const s = get();
      const parte = proximaParte(s.casaLimpa);
      if (!parte) return;
      if (s.money < parte.dinheiro) { toast(`Falta dinheiro: a limpeza da ${parte.nome.toLowerCase()} custa ${fmtMoney(parte.dinheiro)}.`, 'bad'); return; }
      if (!cansar(parte.energia)) return;
      spend(parte.horas * 60);
      const casaLimpa = [...get().casaLimpa, parte.id];
      set((st) => ({
        casaLimpa,
        money: st.money - parte.dinheiro,
        dayStats: { ...st.dayStats, gasto: st.dayStats.gasto + parte.dinheiro },
        panel: null,
      }));
      toast(`${PARTES_BY_ID[parte.id].nome} limpa. Os ratos sumiram dali.`, 'good');
      if (casaToda(casaLimpa)) toast('A casa está toda limpa! O modo construção foi liberado.', 'level');
      save();
    },

    modoConstrucao: () => {
      const s = get();
      if (!casaToda(s.casaLimpa)) { toast('Limpe a casa inteira para liberar o modo construção.'); return; }
      toast('Modo construção: mexer nos móveis e no layout da casa chega na fase 7.');
    },

    inspect: (partId) => {
      const s = get();
      const job = jobAtual(s);
      if (!job || job.revealed[partId]) return;
      const part = PARTS_BY_ID[partId];
      if (!cansar(ENERGIA_INSPECAO)) return;
      spend(inspectTime(s.skills[part.skill].level));
      mudarJob((j) => ({ ...j, revealed: { ...j.revealed, [partId]: true } }));
      addXp(part.skill, 2);
    },

    scan: () => {
      const s = get();
      const job = jobAtual(s);
      if (!job || s.skills.eletrica.level < SCAN_LEVEL) return;
      const revealed = { ...job.revealed };
      for (const p of PARTS) if (p.skill === 'eletrica' && s.skills.eletrica.level >= p.minLevel) revealed[p.id] = true;
      if (!cansar(ENERGIA_SCAN)) return;
      spend(SCAN_TIME);
      mudarJob((j) => ({ ...j, revealed }));
      addXp('eletrica', 4);
    },

    replace: (partId, q) => {
      const s = get();
      const job = jobAtual(s);
      if (!job || job.replaced.some((r) => r.partId === partId)) return;
      const stock = s.inventory[partId] ?? { o: 0, p: 0 };
      if (stock[q] <= 0) { toast('Sem essa peça no estoque. Compre no computador.', 'bad'); return; }
      const part = PARTS_BY_ID[partId];
      const tempo = replaceTime(part.tempo, s.skills[part.skill].level);
      if (!cansar(energiaDoServico(tempo))) return;
      spend(tempo);
      set({ inventory: { ...s.inventory, [partId]: { ...stock, [q]: stock[q] - 1 } } });
      mudarJob((j) => ({
        ...j,
        cond: { ...j.cond, [partId]: q === 'o' ? 100 : 85 },
        revealed: { ...j.revealed, [partId]: true },
        replaced: [...j.replaced, { partId, q }],
      }));
      addXp(part.skill, job.original[partId] < 50 ? part.xp : 3);
    },

    entregar: (cobranca, declarar) => {
      const s = get();
      const job = jobAtual(s);
      if (!job) return;
      const m = MORADORES_BY_ID[job.moradorId];
      const orc = calcOrcamento(job, s, cobranca, declarar);
      let valor = orc.total;
      let descoberto = false;

      // honestidade
      if (!job.garantia) {
        if (cobranca === 'justa') mudarHonra(1);
        if (cobranca === 'cortesia') mudarHonra(4);
        if (cobranca === 'carregada') {
          mudarHonra(-8);
          if (Math.random() < CHANCE_DESCOBRIR) {
            descoberto = true;
            valor = calcOrcamento(job, get(), 'justa', declarar).total;
            mudarAmizade(m.id, -15);
            set((st) => ({ reputation: Math.max(0, st.reputation - 5) }));
            toast(`${m.nome}: “Esse serviço aí eu não pedi!” Pegou mal.`, 'bad');
          }
        }
        if (!declarar) mudarHonra(-3 * orc.paralelas);
      }

      // peças paralelas podem voltar
      const retornos = [...get().retornos];
      for (const r of job.replaced) {
        if (r.q === 'p' && Math.random() < CHANCE_RETORNO) {
          retornos.push({ moradorId: m.id, partId: r.partId, dia: s.day + 2 + Math.floor(Math.random() * 4), declarada: declarar });
        }
      }

      // satisfação
      const multAmizade = get().honra >= 40 ? 1.5 : 1;
      if (orc.resolvido) {
        const ganho = (job.garantia ? 3 : 6) + (cobranca === 'cortesia' ? 6 : 0);
        if (!descoberto) mudarAmizade(m.id, Math.round(ganho * multAmizade));
        const extraRep = temBeneficio(get().amizade, 'boca_a_boca') ? 2 : 0;
        set((st) => ({ reputation: Math.min(100, st.reputation + 3 + extraRep) }));
        for (const f of job.faults) addXp(PARTS_BY_ID[f].skill, 8);
        if (!descoberto) toast(`${m.nome}: “${pick(m.satisfeito)}” +${fmtMoney(valor)}`, 'good');
      } else {
        mudarAmizade(m.id, -8);
        set((st) => ({ reputation: Math.max(0, st.reputation - 6) }));
        toast(`${m.nome}: “${pick(m.bravo)}” O defeito continua. +${fmtMoney(valor)}`, 'bad');
      }
      if (orc.desnecessarias > 0 && cobranca !== 'carregada') toast(`${orc.desnecessarias} peça(s) trocada(s) sem necessidade ficaram no seu prejuízo.`, 'bad');

      const after = get();
      set({
        money: after.money + valor,
        retornos,
        dayStats: { ...after.dayStats, ganho: after.dayStats.ganho + valor, servicos: after.dayStats.servicos + 1 },
      });
      removerJob(job.id);
      save();
    },

    refuse: () => {
      const s = get();
      const job = jobAtual(s);
      if (!job) return;
      mudarAmizade(job.moradorId, -4);
      set({ reputation: Math.max(0, s.reputation - 2) });
      removerJob(job.id);
      toast('Serviço recusado. A reputação caiu um pouco.', 'bad');
      save();
    },

    buyPart: (partId, q, qty) => {
      const s = get();
      const part = PARTS_BY_ID[partId];
      const total = precoPeca(s, partId, q) * qty;
      if (s.skills[part.skill].level < part.minLevel) return;
      if (s.money < total) { toast('Dinheiro insuficiente.', 'bad'); return; }
      const stock = s.inventory[partId] ?? { o: 0, p: 0 };
      set({
        money: s.money - total,
        inventory: { ...s.inventory, [partId]: { ...stock, [q]: stock[q] + qty } },
        dayStats: { ...s.dayStats, gasto: s.dayStats.gasto + total },
      });
      save();
    },

    buyUpgrade: (id) => {
      const s = get();
      const u = UPGRADES_BY_ID[id];
      if (!u || u.oculto || s.project.owned.includes(id)) return;
      if (!u.restauracao && !RESTAURACAO.every((r) => s.project.owned.includes(r))) { toast('Termine a restauração antes.', 'bad'); return; }
      if (u.requer?.some((r) => !s.project.owned.includes(r))) { toast('Falta instalar um item anterior.', 'bad'); return; }
      if (s.skills[u.skill].level < u.minLevel) return;
      if (s.money < u.preco) { toast('Dinheiro insuficiente.', 'bad'); return; }
      if (!cansar(energiaDoServico(u.tempo))) return;
      const owned = [...s.project.owned, id];
      const st = get();
      set({
        money: st.money - u.preco,
        project: { ...st.project, owned },
        dayStats: { ...st.dayStats, gasto: st.dayStats.gasto + u.preco },
      });
      spend(u.tempo);
      addXp(u.skill, Math.round(10 + u.preco / 80));
      toast(`${u.nome} instalado no Opalus.`, 'good');
      if (MEMORIA_DA_RESTAURACAO[id]) desbloquearMemoria(MEMORIA_DA_RESTAURACAO[id]);
      if (u.restauracao && RESTAURACAO.every((r) => owned.includes(r))) {
        toast('O Opalus ligou pela primeira vez em 40 anos!', 'level');
        desbloquearMemoria('m_ronco');
      }
      save();
    },

    setPaint: (cor) => {
      const s = get();
      if (!s.project.owned.includes('pintura_nova')) return;
      set({ project: { ...s.project, paint: cor } });
      save();
    },

    dormir: (sono) => {
      const s = get();
      const plano = planoDeSono(s, sono);
      if (plano.viraDia) {
        virarDia(plano.fim - MEIA_NOITE, plano.energia);
        toast(`Dia ${get().day}. ${oficinaAberta(get().minutes) ? 'A oficina abriu.' : 'Ainda está escuro lá fora.'}`);
      } else {
        set({ minutes: plano.fim, energia: plano.energia, panel: null });
        toast(`Você dormiu ${plano.horas === 1 ? '1 hora' : `${plano.horas} horas`}. Energia ${plano.energia}.`, 'good');
        save();
      }
    },

    iniciarCorrida: (id) => {
      const s = get();
      const c = CORRIDAS_BY_ID[id];
      if (!c || s.corridaFeitaHoje) return;
      if (!temBeneficio(s.amizade, 'racha')) return;
      if (!RESTAURACAO.every((r) => s.project.owned.includes(r))) return;
      if (c.requer && !s.vitorias.includes(c.requer)) return;
      if (!cansar(ENERGIA_RACHA)) return;
      set({ mode: 'corrida', corridaId: id, panel: null });
    },

    terminarCorrida: (venceu, tempo) => {
      const s = get();
      const c = s.corridaId ? CORRIDAS_BY_ID[s.corridaId] : null;
      if (!c) return;
      const primeira = !s.vitorias.includes(c.id);
      if (venceu) {
        const premio = primeira ? c.premio : Math.round(c.premio * 0.3);
        set({ money: s.money + premio, vitorias: primeira ? [...s.vitorias, c.id] : s.vitorias, reputation: Math.min(100, s.reputation + (primeira ? 4 : 1)) });
        mudarAmizade('kleber', 4);
        toast(`Você venceu ${c.apelido} em ${tempo.toFixed(2)} s! +${fmtMoney(premio)}`, 'level');
        if (c.chefe && primeira) desbloquearMemoria('m_final');
      } else {
        toast(`${c.apelido} levou essa. Volta mais forte.`, 'bad');
      }
      // a ida e a volta do racha levam meia hora
      set({ mode: 'oficina', corridaId: null, corridaFeitaHoje: true, panel: null, minutes: get().minutes + 30 });
      save();
    },

    fecharMemoria: () => {
      set((s) => ({ memoriaFila: s.memoriaFila.slice(1) }));
      save();
    },

    resetGame: () => {
      try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY_V2); } catch { /* ignora */ }
      set({ ...defaults(), mode: 'oficina', corridaId: null, memoriaFila: [], panel: 'intro', toasts: [], jobAberto: null, nearbyJob: null, nearbyAlvo: null, conversa: null, lugarAberto: null });
    },
  };
});

// Abre a introdução na primeira vez e salva periodicamente.
if (!useGame.getState().introSeen) useGame.setState({ panel: 'intro' });
// saves antigos: o que a amizade já alcançou e ganhou regra nova (memórias da 2b, mapa do Tião) é liberado
else setTimeout(() => useGame.getState().conferirBeneficios(), 1500);
setInterval(() => { if (useGame.getState().mode === 'oficina') persist(useGame.getState()); }, 10000);

// Atalho de depuração no console do navegador (só em desenvolvimento): window.game.getState()
if (import.meta.env?.DEV) (window as unknown as { game: typeof useGame }).game = useGame;
