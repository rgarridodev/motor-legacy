// O que tem em cada bloco feito em código: chão, prédios, muros e objetos, em formas simples.
// Serve de rascunho: Roberto pode trocar cada bloco por um .glb próprio (ver public/maps/LEIA-ME.txt).
// Daqui saem também as caixas de colisão e o desenho do minimapa.
import { BLOCO, BLOCOS_BY_ID, DIRECOES, vizinho } from './blocos';
import type { Direcao } from './blocos';
import type { Box } from './layout';

export type TipoChao = 'asfalto' | 'calcada' | 'terra' | 'grama' | 'cimento' | 'escada';
export interface Chao { box: Box; tipo: TipoChao; /** Faixa tracejada no meio, ao longo de x ou de z. */ faixa?: 'x' | 'z' }
export interface Predio {
  box: Box;
  altura: number;
  cor: string;
  nome?: string;
  /** Lado da fachada com a placa. */
  frente?: Direcao;
  placaCor?: string;
}
export interface Muro { box: Box; altura: number; cor: string }
export type TipoObjeto = 'arvore' | 'pneus' | 'carcaca' | 'frade' | 'poste' | 'barril' | 'banco' | 'lixeira';
export interface Objeto { tipo: TipoObjeto; x: number; z: number; rot?: number; cor?: string }

export interface Entorno {
  /** Chão que cobre o bloco inteiro, por baixo do resto. */
  base: TipoChao;
  chao: Chao[];
  predios: Predio[];
  muros: Muro[];
  objetos: Objeto[];
  /** Onde se aparece ao carregar o jogo neste bloco. */
  entrada: { x: number; z: number };
}

/** Cor de cada tipo de chão (cena e minimapa). */
export const COR_CHAO: Record<TipoChao, string> = {
  asfalto: '#2f3134',
  calcada: '#a8a39a',
  terra: '#7a6a52',
  grama: '#5f7a45',
  cimento: '#8d8a84',
  escada: '#b3ada2',
};

const b = (minX: number, maxX: number, minZ: number, maxZ: number): Box => ({ minX, maxX, minZ, maxZ });

/** A rua de cada fileira: calçada, asfalto e calçada, de borda a borda. */
const ruaDaFileira = (): Chao[] => [
  { box: b(BLOCO.minX, BLOCO.maxX, 8, 11.3), tipo: 'calcada' },
  { box: b(BLOCO.minX, BLOCO.maxX, 11.3, 22.3), tipo: 'asfalto', faixa: 'x' },
  { box: b(BLOCO.minX, BLOCO.maxX, 22.3, 25.3), tipo: 'calcada' },
];
const postesDaRua = (xs: number[]): Objeto[] => [
  ...xs.map((x) => ({ tipo: 'poste' as const, x, z: 10.7 })),
  ...xs.map((x) => ({ tipo: 'poste' as const, x: x + 9, z: 22.9 })),
];

// ------------------------------------------------------------ (0,0) Oficina
// A construção em si (oficina, garagem e casa) vem do oficina.glb de Roberto, ou da oficina feita em código.
// O entorno se encaixa em volta dela: a pegada é a caixa que a construção ocupa no chão.

/** Pegada da oficina feita em código (paredes incluídas). */
export const PEGADA_PADRAO: Box = { minX: -12.2, maxX: 12.2, minZ: -8.15, maxZ: 7.95 };

export function entornoOficina(p: Box): Entorno {
  // beco de 1,4 m entre o vizinho e a construção: gente passa, carro nenhum cabe
  const becoX = p.minX - 1.4;
  // corredor de 4 m do outro lado, até o terreno dos fundos: carro passa
  const corredorX = p.maxX + 4;
  const frente = Math.max(p.maxZ, 7.9);
  return {
    base: 'terra',
    chao: [
      ...ruaDaFileira(),
      { box: b(becoX, p.minX, p.minZ, 8), tipo: 'cimento' },
      { box: b(p.maxX, corredorX, p.minZ, 8), tipo: 'cimento' },
      // caminho até o portão dos fundos
      { box: b(-3, 3, BLOCO.minZ, p.minZ - 4), tipo: 'cimento' },
      { box: b(-24, -4, -26, p.minZ - 4), tipo: 'grama' },
      // transversal que desce para a borracharia
      { box: b(-2, 0, 25.3, BLOCO.maxZ), tipo: 'calcada' },
      { box: b(0, 6, 22.3, BLOCO.maxZ), tipo: 'asfalto', faixa: 'z' },
      { box: b(6, 8, 25.3, BLOCO.maxZ), tipo: 'calcada' },
    ],
    predios: [
      // vizinhos dos dois lados (só se sobrar espaço até a borda)
      ...(becoX - BLOCO.minX > 1 ? [{ box: b(BLOCO.minX, becoX, p.minZ, frente), altura: 4.4, cor: '#9fb0a6' }] : []),
      ...(BLOCO.maxX - corredorX > 1 ? [{ box: b(corredorX, BLOCO.maxX, p.minZ, frente), altura: 4.4, cor: '#b9a98f' }] : []),
      // do outro lado da rua
      { box: b(BLOCO.minX, -20.4, 25.6, 34.5), altura: 3.4, cor: '#c9b79a' },
      { box: b(-20, -2.4, 25.6, 34.5), altura: 4.6, cor: '#2b3a55', nome: 'OFICINA TURBO', frente: 'norte', placaCor: '#4fd1ff' },
      { box: b(8.4, 19.6, 25.6, 34.5), altura: 3, cor: '#d2c4ae' },
      { box: b(20, BLOCO.maxX, 25.6, 34.5), altura: 3.6, cor: '#a7b6bf' },
      // galpão de sucata no terreno dos fundos
      { box: b(18, 29, -26.5, -18), altura: 3.2, cor: '#7d6b55' },
    ],
    muros: [],
    objetos: ([
      // postes só nas pontas da calçada da frente, para não ficarem na frente dos portões
      { tipo: 'poste', x: BLOCO.minX + 3, z: 10.7 },
      { tipo: 'poste', x: BLOCO.maxX - 3, z: 10.7 },
      ...[-23, -5, 13, 29].map((x) => ({ tipo: 'poste' as const, x, z: 22.9 })),
      { tipo: 'carcaca', x: -19, z: -17.5, rot: 0.35, cor: '#6a7f8f' },
      { tipo: 'carcaca', x: 10, z: -21, rot: 1.3, cor: '#8a5a3a' },
      { tipo: 'pneus', x: 24, z: -13 },
      { tipo: 'pneus', x: -27, z: -12 },
      { tipo: 'pneus', x: 15, z: -12.5 },
      { tipo: 'barril', x: 13, z: -9.6 },
      { tipo: 'barril', x: 14, z: -9.4 },
      { tipo: 'arvore', x: -28, z: -24 },
      { tipo: 'arvore', x: 8, z: -25 },
      { tipo: 'arvore', x: -12, z: -22 },
    ] as Objeto[]).filter((o) => o.z > p.maxZ + 0.5 || o.z < p.minZ - 0.5 || o.x < p.minX - 0.5 || o.x > p.maxX + 0.5),
    entrada: { x: 0, z: 4 },
  };
}

// ------------------------------------------------------------ (1,0) Mercado do Zé e Casa & Conforto
const MERCADO: Entorno = {
  base: 'asfalto',
  chao: [
    ...ruaDaFileira(),
    { box: b(-4, 4, BLOCO.minZ, 8), tipo: 'calcada' },
    { box: b(-30, -4.5, 7.6, 8), tipo: 'calcada' },
    { box: b(4.5, 30, 7.6, 8), tipo: 'calcada' },
    // alça que desce para o viaduto
    { box: b(-2, 0, 25.3, BLOCO.maxZ), tipo: 'calcada' },
    { box: b(0, 6, 22.3, BLOCO.maxZ), tipo: 'asfalto', faixa: 'z' },
    { box: b(6, 8, 25.3, BLOCO.maxZ), tipo: 'calcada' },
  ],
  predios: [
    { box: b(-30, -4.5, -14, 7.6), altura: 4, cor: '#d8c27a', nome: 'MERCADO DO ZÉ', frente: 'sul', placaCor: '#c0392b' },
    { box: b(4.5, 30, -14, 7.6), altura: 4.6, cor: '#c9a6a0', nome: 'CASA & CONFORTO', frente: 'sul', placaCor: '#2f5d8c' },
    // casas do outro lado da rua
    { box: b(BLOCO.minX, -21, 25.6, 34.5), altura: 3.2, cor: '#b9c4a0' },
    { box: b(-20.6, -12, 25.6, 34.5), altura: 3.6, cor: '#d6b48c' },
    { box: b(-11.6, -2.4, 25.6, 34.5), altura: 3, cor: '#a7b6bf' },
    { box: b(8.4, 20, 25.6, 34.5), altura: 3.4, cor: '#c7a3b6' },
    { box: b(20.4, BLOCO.maxX, 25.6, 34.5), altura: 3.2, cor: '#9fb0a6' },
  ],
  muros: [],
  objetos: [
    ...postesDaRua([-26, 8, 22]),
    { tipo: 'banco', x: -2.8, z: -4 },
    { tipo: 'lixeira', x: 2.9, z: -1 },
    { tipo: 'arvore', x: -2.6, z: -18 },
    { tipo: 'arvore', x: 2.6, z: -24 },
    { tipo: 'barril', x: -8, z: -18 },
    { tipo: 'barril', x: -9, z: -18.4 },
    { tipo: 'lixeira', x: -6, z: 9.2 },
  ],
  entrada: { x: 0, z: 9.6 },
};

// ------------------------------------------------------------ (0,-1) Edifícios Aurora e Primavera
const EDIFICIOS: Entorno = {
  base: 'grama',
  chao: [
    ...ruaDaFileira(),
    // estacionamento entre os prédios
    { box: b(-6, 6, BLOCO.minZ, 8), tipo: 'asfalto' },
    { box: b(-28, 28, 4, 8), tipo: 'calcada' },
    // viela que desce até o portão dos fundos da oficina
    { box: b(-3, 3, 25.3, BLOCO.maxZ), tipo: 'cimento' },
  ],
  predios: [
    { box: b(-28, -6.5, -22, 4), altura: 14, cor: '#d9c7a7', nome: 'EDIFÍCIO AURORA', frente: 'sul', placaCor: '#8a5a2b' },
    { box: b(6.5, 28, -22, 4), altura: 12, cor: '#a9c2b5', nome: 'EDIFÍCIO PRIMAVERA', frente: 'sul', placaCor: '#2f6b4f' },
    // fundos de casas, entre a rua e a oficina
    { box: b(BLOCO.minX, -14, 27, 35), altura: 3, cor: '#c9b79a' },
    { box: b(12, BLOCO.maxX, 27, 35), altura: 3.2, cor: '#b9a98f' },
  ],
  muros: [
    // muros da viela
    { box: b(-3.4, -3, 25.3, BLOCO.maxZ), altura: 1.6, cor: '#b8b0a2' },
    { box: b(3, 3.4, 25.3, BLOCO.maxZ), altura: 1.6, cor: '#b8b0a2' },
  ],
  objetos: [
    ...postesDaRua([-22, 2, 20]),
    { tipo: 'arvore', x: -10, z: 30 },
    { tipo: 'arvore', x: 8, z: 31 },
    { tipo: 'banco', x: -4.5, z: 6 },
    { tipo: 'banco', x: 4.5, z: 6 },
    { tipo: 'arvore', x: -30, z: 2 },
    { tipo: 'arvore', x: 30, z: 0 },
    { tipo: 'lixeira', x: 7, z: 5.5 },
  ],
  entrada: { x: 0, z: 30 },
};

// ------------------------------------------------------------ (0,1) Borracharia do Tião
// A transversal que vem da oficina acaba numa escadaria que desce até a rua de baixo.
// Os frades no alto da escada deixam gente passar e barram carro.
const FRADES_Z = -5.6;
const BORRACHARIA: Entorno = {
  base: 'grama',
  chao: [
    ...ruaDaFileira(),
    { box: b(-2, 0, BLOCO.minZ, -5), tipo: 'calcada' },
    { box: b(0, 6, BLOCO.minZ, -5), tipo: 'asfalto', faixa: 'z' },
    { box: b(6, 8, BLOCO.minZ, -5), tipo: 'calcada' },
    { box: b(-2, 8, -5, 8), tipo: 'escada' },
    // pátio da borracharia, aberto para a transversal
    { box: b(8, 12, BLOCO.minZ, -8), tipo: 'cimento' },
    { box: b(12, BLOCO.maxX, -10, -8), tipo: 'cimento' },
  ],
  predios: [
    { box: b(12, 26, -24, -10), altura: 3.6, cor: '#3f6fa8', nome: 'BORRACHARIA DO TIÃO', frente: 'oeste', placaCor: '#f2c230' },
    { box: b(-30, -16, -26, -12), altura: 3.2, cor: '#d2c4ae' },
    { box: b(-14, -4, -26, -14), altura: 3, cor: '#c7a3b6' },
    { box: b(-30, -18, -6, 4), altura: 3.4, cor: '#a7b6bf' },
    { box: b(14, 30, -2, 6), altura: 3, cor: '#b9c4a0' },
    // casas do outro lado da rua de baixo
    { box: b(BLOCO.minX, -12, 26, 34.5), altura: 3.2, cor: '#c9b79a' },
    { box: b(-11.6, 6, 26, 34.5), altura: 3.6, cor: '#9fb0a6' },
    { box: b(6.4, BLOCO.maxX, 26, 34.5), altura: 3, cor: '#d6b48c' },
  ],
  muros: [
    // muro do lado oeste da transversal e da escadaria, de ponta a ponta
    { box: b(-2.4, -2, BLOCO.minZ, 8), altura: 1, cor: '#9a948a' },
    // parede leste da escadaria e muro do pátio da borracharia:
    // da transversal só se desce para a rua de baixo pela escada
    { box: b(8, 8.4, -7.6, 8), altura: 1, cor: '#9a948a' },
    { box: b(8.4, BLOCO.maxX, -8, -7.6), altura: 1.6, cor: '#b8b0a2' },
  ],
  objetos: [
    ...postesDaRua([-24, 12, 26]),
    // frades no alto da escada, a cada 1,4 m
    ...[-1.3, 0.1, 1.5, 2.9, 4.3, 5.7, 7.1].map((x) => ({ tipo: 'frade' as const, x, z: FRADES_Z })),
    { tipo: 'pneus', x: 14, z: -9 },
    { tipo: 'pneus', x: 15.4, z: -9.1 },
    { tipo: 'pneus', x: 28, z: -20 },
    { tipo: 'carcaca', x: 29, z: -14, rot: 0, cor: '#4f6a4a' },
    { tipo: 'arvore', x: -8, z: -8 },
    { tipo: 'arvore', x: 12, z: 2 },
  ],
  entrada: { x: 3, z: -24 },
};

export const ENTORNOS: Record<string, Entorno> = {
  oficina: entornoOficina(PEGADA_PADRAO),
  mercado: MERCADO,
  edificios: EDIFICIOS,
  borracharia: BORRACHARIA,
};

// ------------------------------------------------------------ Bordas

const ESPESSURA_MURO = 0.4;

/** Muros nas partes fechadas das bordas (onde não há abertura), para ninguém sair do bloco por ali. */
export function murosDeBorda(id: string): Muro[] {
  const def = BLOCOS_BY_ID[id];
  if (!def) return [];
  const muros: Muro[] = [];
  for (const dir of DIRECOES) {
    const horizontal = dir === 'norte' || dir === 'sul';
    const [ini, fim] = horizontal ? [BLOCO.minX, BLOCO.maxX] : [BLOCO.minZ, BLOCO.maxZ];
    const abertas = [...def.aberturas[dir]].sort((a, c) => a.de - c.de);
    const trechos: [number, number][] = [];
    let cursor = ini;
    for (const a of abertas) {
      if (a.de > cursor) trechos.push([cursor, a.de]);
      cursor = Math.max(cursor, a.ate);
    }
    if (cursor < fim) trechos.push([cursor, fim]);
    // a borda sul fica de frente para a câmera: muro baixo
    const altura = dir === 'sul' ? 1 : 1.8;
    for (const [de, ate] of trechos) {
      const box = dir === 'norte' ? b(de, ate, BLOCO.minZ, BLOCO.minZ + ESPESSURA_MURO)
        : dir === 'sul' ? b(de, ate, BLOCO.maxZ - ESPESSURA_MURO, BLOCO.maxZ)
        : dir === 'oeste' ? b(BLOCO.minX, BLOCO.minX + ESPESSURA_MURO, de, ate)
        : b(BLOCO.maxX - ESPESSURA_MURO, BLOCO.maxX, de, ate);
      muros.push({ box, altura, cor: '#b8b0a2' });
    }
  }
  return muros;
}

/** Aberturas que dão num bloco ainda fechado (ou para fora da grade): ganham cavaletes. */
export function aberturasFechadas(id: string) {
  const def = BLOCOS_BY_ID[id];
  if (!def) return [];
  return DIRECOES.flatMap((dir) => {
    const v = vizinho(id, dir);
    if (v?.pronto) return [];
    return def.aberturas[dir].map((a) => ({ dir, ...a }));
  });
}

// ------------------------------------------------------------ Colisão

/** Tamanho que cada objeto ocupa no chão (largura em x, profundidade em z, antes de girar). */
export const TAMANHO_OBJETO: Record<TipoObjeto, [number, number] | null> = {
  arvore: [0.8, 0.8],
  pneus: [1.2, 1.2],
  carcaca: [4.2, 1.8],
  frade: [0.3, 0.3],
  poste: [0.3, 0.3],
  barril: [0.6, 0.6],
  banco: [1.6, 0.6],
  lixeira: [0.5, 0.5],
};

function caixaDoObjeto(o: Objeto): Box | null {
  const t = TAMANHO_OBJETO[o.tipo];
  if (!t) return null;
  const rot = o.rot ?? 0;
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  // carcaça: o comprimento fica em z quando rot = 0, como os carros
  const [w, d] = o.tipo === 'carcaca' ? [t[1], t[0]] : t;
  const hw = (w * c + d * s) / 2;
  const hd = (w * s + d * c) / 2;
  return b(o.x - hw, o.x + hw, o.z - hd, o.z + hd);
}

/** Caixas de colisão do entorno de um bloco: prédios, muros, muros de borda e objetos. */
export function collidersDoEntorno(id: string, e: Entorno | undefined = ENTORNOS[id]): Box[] {
  const caixas: Box[] = murosDeBorda(id).map((m) => m.box);
  if (!e) return caixas;
  caixas.push(...e.predios.map((p) => p.box), ...e.muros.map((m) => m.box));
  for (const o of e.objetos) {
    const c = caixaDoObjeto(o);
    if (c) caixas.push(c);
  }
  return caixas;
}
