// O mundo é uma grade de blocos. Cada bloco tem o mesmo tamanho e as próprias coordenadas locais
// (em metros, com o mesmo enquadramento da oficina). Você só vê o bloco em que está: ao cruzar a borda
// por uma abertura, a tela faz um corte e você entra no bloco vizinho, na mesma posição do outro lado.
//
// Grade: gx cresce para o leste, gz cresce para o sul (a câmera olha do sul, vindo de +z).
// Norte = -z, sul = +z, oeste = -x, leste = +x.
//
// Um tipo só de passagem: onde passa gente, passa carro, desde que caiba. A largura de cada abertura
// e os obstáculos do bloco é que decidem (um beco de 1,5 m barra qualquer carro; um de 4 m deixa passar).

/** Limites de todo bloco, em coordenadas locais. A oficina fica perto do centro. */
export const BLOCO = { minX: -32, maxX: 32, minZ: -28, maxZ: 36 };
export const LARGURA = BLOCO.maxX - BLOCO.minX;
export const PROFUNDIDADE = BLOCO.maxZ - BLOCO.minZ;

export type Direcao = 'norte' | 'sul' | 'leste' | 'oeste';
export const DIRECOES: Direcao[] = ['norte', 'sul', 'leste', 'oeste'];
export const OPOSTA: Record<Direcao, Direcao> = { norte: 'sul', sul: 'norte', leste: 'oeste', oeste: 'leste' };
const PASSO: Record<Direcao, [number, number]> = { norte: [0, -1], sul: [0, 1], leste: [1, 0], oeste: [-1, 0] };

/** Trecho aberto de uma borda: em x nas bordas norte e sul, em z nas bordas leste e oeste. */
export interface Abertura { de: number; ate: number }

export interface BlocoDef {
  id: string;
  nome: string;
  gx: number;
  gz: number;
  /** Falso enquanto o bloco não foi construído: a passagem para ele fica fechada. */
  pronto: boolean;
  /** Modelo 3D opcional em public/maps/ (se existir, substitui o bloco feito em código). */
  arquivo: string;
  aberturas: Record<Direcao, Abertura[]>;
}

// Aberturas compartilhadas: os dois lados de uma borda usam o mesmo valor, então sempre batem.
/** A rua de cada fileira, de calçada a calçada (corre de oeste a leste em todos os blocos). */
const RUA: Abertura = { de: 8.1, ate: 25.3 };
/** Portão no fundo do terreno da oficina, que dá na viela dos edifícios. */
const PORTAO_FUNDOS: Abertura = { de: -3, ate: 3 };
/** Transversal da oficina, que desce até a borracharia. */
const TRANSVERSAL: Abertura = { de: -2, ate: 8 };
/** Passagem entre o mercado e a Casa & Conforto, que dá na praça. */
const PASSAGEM_PRACA: Abertura = { de: -4, ate: 4 };
/** Alça que desce do mercado para o viaduto. */
const ALCA_VIADUTO: Abertura = { de: -2, ate: 8 };
/** Ligações norte-sul da coluna oeste: a avenida que corta a Industrial e a viela do ferro-velho. */
const VIELA_OESTE: Abertura = { de: -3, ate: 3 };

const nada: Abertura[] = [];

// As ruas das fileiras continuam para fora da grade nas bordas oeste e leste: o trânsito vem e vai por ali,
// mas o mecânico ainda não passa (aviso com o nome do que fica do lado de fora).
export const BLOCOS: BlocoDef[] = [
  // fileira norte
  { id: 'ferro-velho', nome: 'Ferro-velho do Nonato', gx: -1, gz: -1, pronto: true, arquivo: 'bloco-ferro-velho.glb',
    aberturas: { norte: nada, sul: [VIELA_OESTE], leste: [RUA], oeste: [RUA] } },
  { id: 'edificios', nome: 'Edifícios Aurora e Primavera', gx: 0, gz: -1, pronto: true, arquivo: 'bloco-edificios.glb',
    aberturas: { norte: nada, sul: [PORTAO_FUNDOS], leste: [RUA], oeste: [RUA] } },
  { id: 'praca', nome: 'Praça e Igreja', gx: 1, gz: -1, pronto: true, arquivo: 'bloco-praca.glb',
    aberturas: { norte: nada, sul: [PASSAGEM_PRACA], leste: [RUA], oeste: [RUA] } },
  // fileira do meio
  { id: 'industrial', nome: 'Av. Industrial (galpões)', gx: -1, gz: 0, pronto: true, arquivo: 'bloco-industrial.glb',
    aberturas: { norte: [VIELA_OESTE], sul: [VIELA_OESTE], leste: [RUA], oeste: [RUA] } },
  { id: 'oficina', nome: 'Oficina', gx: 0, gz: 0, pronto: true, arquivo: 'oficina.glb',
    aberturas: { norte: [PORTAO_FUNDOS], sul: [TRANSVERSAL], leste: [RUA], oeste: [RUA] } },
  { id: 'mercado', nome: 'Mercado do Zé e Casa & Conforto', gx: 1, gz: 0, pronto: true, arquivo: 'bloco-mercado.glb',
    aberturas: { norte: [PASSAGEM_PRACA], sul: [ALCA_VIADUTO], leste: [RUA], oeste: [RUA] } },
  // fileira sul
  { id: 'delegacia', nome: 'Delegacia (5º DP)', gx: -1, gz: 1, pronto: true, arquivo: 'bloco-delegacia.glb',
    aberturas: { norte: [VIELA_OESTE], sul: nada, leste: [RUA], oeste: [RUA] } },
  { id: 'borracharia', nome: 'Borracharia do Tião', gx: 0, gz: 1, pronto: true, arquivo: 'bloco-borracharia.glb',
    aberturas: { norte: [TRANSVERSAL], sul: nada, leste: [RUA], oeste: [RUA] } },
  { id: 'viaduto', nome: 'Viaduto / Contorno', gx: 1, gz: 1, pronto: true, arquivo: 'bloco-viaduto.glb',
    aberturas: { norte: [ALCA_VIADUTO], sul: nada, leste: [RUA], oeste: [RUA] } },
];

export const BLOCOS_BY_ID: Record<string, BlocoDef> = Object.fromEntries(BLOCOS.map((b) => [b.id, b]));

/** O que fica do lado de fora da grade, em cada borda (aparece no mapa e no aviso). */
export const FORA_DA_GRADE: Record<Direcao, string> = {
  norte: 'Rua de Trás',
  oeste: 'Av. Industrial',
  sul: 'a saída do bairro',
  leste: 'a saída do bairro',
};

export function blocoEm(gx: number, gz: number) {
  return BLOCOS.find((b) => b.gx === gx && b.gz === gz) ?? null;
}

export function vizinho(id: string, dir: Direcao) {
  const b = BLOCOS_BY_ID[id];
  if (!b) return null;
  const [dx, dz] = PASSO[dir];
  return blocoEm(b.gx + dx, b.gz + dz);
}

/** A abertura da borda em que está a coordenada (x nas bordas norte e sul, z nas outras). */
export function aberturaEm(id: string, dir: Direcao, coord: number) {
  return BLOCOS_BY_ID[id]?.aberturas[dir].find((a) => coord >= a.de && coord <= a.ate) ?? null;
}

/** Onde se chega no bloco vizinho: a mesma posição, do outro lado da borda. */
export function posicaoDeChegada(dir: Direcao, x: number, z: number, folga = 0.8) {
  if (dir === 'leste') return { x: BLOCO.minX + folga, z };
  if (dir === 'oeste') return { x: BLOCO.maxX - folga, z };
  if (dir === 'norte') return { x, z: BLOCO.maxZ - folga };
  return { x, z: BLOCO.minZ + folga };
}

// Conferência em desenvolvimento: as aberturas dos dois lados de cada borda precisam bater.
if (import.meta.env?.DEV) {
  for (const b of BLOCOS) {
    for (const dir of DIRECOES) {
      const v = vizinho(b.id, dir);
      if (!v) continue;
      const a = JSON.stringify(b.aberturas[dir]);
      const c = JSON.stringify(v.aberturas[OPOSTA[dir]]);
      if (a !== c) console.warn(`[Motor Legacy] borda ${b.id} (${dir}) não bate com ${v.id}: ${a} × ${c}`);
    }
  }
}
