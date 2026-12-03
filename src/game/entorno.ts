// O que tem em cada bloco feito em código: chão, prédios, muros e objetos, em formas simples.
// Serve de rascunho: Roberto pode trocar cada bloco por um .glb próprio (ver public/maps/LEIA-ME.txt).
// Daqui saem também as caixas de colisão e o desenho do minimapa.
import { BLOCO, BLOCOS_BY_ID, DIRECOES, vizinho } from './blocos';
import type { Direcao } from './blocos';
import type { Box } from './layout';
import { CARROS_DA_RUA, CARS_BY_ID } from './data';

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
  /** Altura de onde a peça começa (viaduto, cobertura do posto): por baixo se passa, então não tem colisão. */
  elevacao?: number;
}
export interface Muro { box: Box; altura: number; cor: string }
export type TipoObjeto =
  | 'arvore' | 'pneus' | 'carcaca' | 'frade' | 'poste' | 'barril' | 'banco' | 'lixeira'
  | 'pilha' | 'chafariz' | 'cone' | 'bomba' | 'container';
export interface Objeto { tipo: TipoObjeto; x: number; z: number; rot?: number; cor?: string }
/** Carro parado (meio-fio, pátio): o carro aponta para +z quando rot = 0. */
export interface Estacionado { carId: string; x: number; z: number; rot: number }
/** Faixa de trânsito ao longo de x: os carros andam no sentido dado, na altura y (o viaduto fica no alto). */
export interface Faixa { z: number; sentido: 1 | -1; y?: number }

export interface Entorno {
  /** Chão que cobre o bloco inteiro, por baixo do resto. */
  base: TipoChao;
  chao: Chao[];
  predios: Predio[];
  muros: Muro[];
  objetos: Objeto[];
  /** Carros parados no meio-fio e nos pátios (bloqueiam a passagem). */
  estacionados: Estacionado[];
  /** Faixas de trânsito além das duas da rua da fileira, que todo bloco tem. */
  faixas?: Faixa[];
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
/** As duas faixas da rua da fileira: mão para o oeste do lado norte, para o leste do lado sul. */
export const FAIXAS_DA_RUA: Faixa[] = [
  { z: 14.9, sentido: -1 },
  { z: 18.7, sentido: 1 },
];
/** Centro dos carros parados junto ao meio-fio, dos dois lados da rua. */
const MEIO_FIO_NORTE = 12.45;
const MEIO_FIO_SUL = 21.15;

/** Número pseudoaleatório que se repete (o mesmo bloco tem sempre os mesmos carros parados). */
function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Trecho = [number, number];
const cruza = (a: number, c: number, livres: Trecho[]) => livres.some(([de, ate]) => c > de && a < ate);

/**
 * Carros parados em paralelo ao meio-fio, dos dois lados da rua da fileira. Os trechos livres
 * (portões, ruas que cruzam, entradas) ficam sem carro. Cada lado aponta no sentido da sua mão.
 */
export function estacionadosDaRua(semente: number, livresNorte: Trecho[], livresSul: Trecho[], ocupacao = 0.55): Estacionado[] {
  const r = sorteio(semente);
  const carros: Estacionado[] = [];
  const lado = (z: number, rot: number, livres: Trecho[]) => {
    for (let x = BLOCO.minX + 3.5; x <= BLOCO.maxX - 3.5; x += 6.2) {
      const carId = CARROS_DA_RUA[Math.floor(r() * CARROS_DA_RUA.length)];
      const meio = CARS_BY_ID[carId].comprimento / 2 + 0.4;
      const cx = x + (r() - 0.5) * 0.8;
      if (r() > ocupacao || cruza(cx - meio, cx + meio, livres)) continue;
      carros.push({ carId, x: cx, z: z + (r() - 0.5) * 0.2, rot });
    }
  };
  lado(MEIO_FIO_NORTE, -Math.PI / 2, livresNorte);
  lado(MEIO_FIO_SUL, Math.PI / 2, livresSul);
  return carros;
}

const postesDaRua = (xs: number[]): Objeto[] => [
  ...xs.map((x) => ({ tipo: 'poste' as const, x, z: 10.7 })),
  ...xs.map((x) => ({ tipo: 'poste' as const, x: x + 9, z: 22.9 })),
];

// ------------------------------------------------------------ (0,0) Oficina
// A construção em si (oficina, garagem e casa) vem do oficina.glb de Roberto, ou da oficina feita em código.
// O entorno se encaixa em volta dela: a pegada é a caixa que a construção ocupa no chão.

/** Pegada da oficina feita em código (paredes incluídas). */
export const PEGADA_PADRAO: Box = { minX: -12.2, maxX: 12.2, minZ: -8.15, maxZ: 7.95 };

/** Trechos da calçada da oficina padrão sem carro parado: a porta por onde o cliente entra. */
export const LIVRES_OFICINA_PADRAO: Trecho[] = [[-11, 1]];

export function entornoOficina(p: Box, livres: Trecho[] = LIVRES_OFICINA_PADRAO): Entorno {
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
    // alguns na frente da oficina (fora dos portões) e do outro lado da rua, menos na boca da transversal
    estacionados: estacionadosDaRua(11, livres, [[-3, 9]], 0.6),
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
  estacionados: estacionadosDaRua(21, [[-5, 5]], [[-3, 9]]),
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
  estacionados: estacionadosDaRua(31, [[-7, 7]], [[-4, 4]]),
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
  estacionados: estacionadosDaRua(41, [[-3, 9]], []),
  entrada: { x: 3, z: -24 },
};

// ------------------------------------------------------------ (-1,-1) Ferro-velho do Nonato
// Pátio murado ao norte da rua, com um portão largo no meio (o caminhão de sucata entra por ali).
// Ao sul, casas e a viela que desce para a Av. Industrial.
const FERRO_VELHO: Entorno = {
  base: 'terra',
  chao: [
    ...ruaDaFileira(),
    // entrada do portão
    { box: b(-8, 0, 1, 8), tipo: 'cimento' },
    // viela para a Av. Industrial
    { box: b(-3, 3, 25.3, BLOCO.maxZ), tipo: 'cimento' },
  ],
  predios: [
    { box: b(-30, -17, -6, 4.6), altura: 3.4, cor: '#8c5a3c', nome: 'FERRO-VELHO DO NONATO', frente: 'sul', placaCor: '#2d2d2d' },
    { box: b(12, 30, -26, -14), altura: 4.6, cor: '#7d6b55', nome: 'PEÇAS USADAS', frente: 'sul', placaCor: '#8a3b1c' },
    // casas do outro lado da rua, com a viela no meio
    { box: b(BLOCO.minX, -17, 26, 34.5), altura: 3.2, cor: '#c9b79a' },
    { box: b(-16.6, -3.4, 26, 34.5), altura: 3.6, cor: '#a7b6bf' },
    { box: b(3.4, 16, 26, 34.5), altura: 3, cor: '#d6b48c' },
    { box: b(16.4, BLOCO.maxX, 26, 34.5), altura: 3.4, cor: '#9fb0a6' },
  ],
  muros: [
    // muro do pátio, com o portão de 8 m
    { box: b(BLOCO.minX, -8, 7.4, 7.8), altura: 2, cor: '#8b8378' },
    { box: b(0, BLOCO.maxX, 7.4, 7.8), altura: 2, cor: '#8b8378' },
  ],
  objetos: [
    ...postesDaRua([-24, 6, 22]),
    { tipo: 'carcaca', x: -12, z: -4, rot: 0.3, cor: '#6a7f8f' },
    { tipo: 'carcaca', x: -6, z: -12, rot: 1.2, cor: '#8a5a3a' },
    { tipo: 'carcaca', x: 5, z: -6, rot: 0.2, cor: '#4f6a4a' },
    { tipo: 'carcaca', x: 6, z: -18, rot: 1.6, cor: '#9a8a5a' },
    { tipo: 'carcaca', x: -21, z: -15, rot: 0.9, cor: '#7a5236' },
    { tipo: 'carcaca', x: 20, z: -6, rot: 0.1, cor: '#5a5f7a' },
    { tipo: 'carcaca', x: 27, z: -8, rot: 1.5, cor: '#8a3b2a' },
    { tipo: 'carcaca', x: -26, z: -23, rot: 0.4, cor: '#6f6a5a' },
    { tipo: 'pilha', x: -13, z: -21, rot: 0 },
    { tipo: 'pilha', x: 1, z: -24, rot: Math.PI / 2 },
    { tipo: 'pilha', x: 16, z: 0, rot: 0.4 },
    { tipo: 'pilha', x: -28, z: -14, rot: 0 },
    { tipo: 'pneus', x: 6, z: 2 },
    { tipo: 'pneus', x: 7.4, z: 2.5 },
    { tipo: 'pneus', x: -4, z: -24 },
    { tipo: 'pneus', x: 24, z: 2 },
    { tipo: 'pneus', x: 28, z: -12 },
    { tipo: 'barril', x: -10, z: 3, cor: '#8a3b1c' },
    { tipo: 'barril', x: -9.2, z: 3.5 },
    { tipo: 'barril', x: 10, z: -10, cor: '#4f6a4a' },
    { tipo: 'arvore', x: -30, z: -26 },
  ],
  estacionados: [
    ...estacionadosDaRua(51, [[-10, 2]], [[-4, 4]]),
    { carId: 'strado', x: -4, z: -2, rot: 0 },
  ],
  entrada: { x: 10, z: 9.6 },
};

// ------------------------------------------------------------ (1,-1) Praça e Igreja
// A igreja do Pastor Elias no fundo, a praça com chafariz na frente e a banca de jornal na esquina.
const PRACA: Entorno = {
  base: 'grama',
  chao: [
    ...ruaDaFileira(),
    // caminhos da praça, em cruz, e o adro da igreja
    { box: b(-1.5, 1.5, -12, 8), tipo: 'calcada' },
    { box: b(-26, 26, -3, 0), tipo: 'calcada' },
    { box: b(-12, 12, -14, -10), tipo: 'cimento' },
    // passagem para o Mercado do Zé
    { box: b(-4, 4, 25.3, BLOCO.maxZ), tipo: 'calcada' },
  ],
  predios: [
    { box: b(-9, 9, -26, -14), altura: 8, cor: '#efe9dc', nome: 'IGREJA DA PAZ', frente: 'sul', placaCor: '#5a3d8c' },
    // torre do sino, num canto da fachada
    { box: b(6.5, 10.5, -17, -13), altura: 13, cor: '#e6dfcf' },
    { box: b(21, 24.5, 2.4, 5.6), altura: 2.6, cor: '#2f6b4f', nome: 'BANCA', frente: 'sul', placaCor: '#f2c230' },
    // casas dos dois lados da igreja
    { box: b(BLOCO.minX, -14, -26, -14), altura: 3.4, cor: '#d2c4ae' },
    { box: b(14, BLOCO.maxX, -26, -14), altura: 3.2, cor: '#b9c4a0' },
    // casas do outro lado da rua, com a passagem no meio
    { box: b(BLOCO.minX, -17, 26, 34.5), altura: 3.2, cor: '#c7a3b6' },
    { box: b(-16.6, -4.4, 26, 34.5), altura: 3.6, cor: '#a7b6bf' },
    { box: b(4.4, 17, 26, 34.5), altura: 3, cor: '#d6b48c' },
    { box: b(17.4, BLOCO.maxX, 26, 34.5), altura: 3.4, cor: '#9fb0a6' },
  ],
  muros: [],
  objetos: [
    ...postesDaRua([-26, -12, 12]),
    { tipo: 'chafariz', x: 0, z: -1.5 },
    { tipo: 'arvore', x: -20, z: -8 },
    { tipo: 'arvore', x: -12, z: 4 },
    { tipo: 'arvore', x: -24, z: 4 },
    { tipo: 'arvore', x: 12, z: -7 },
    { tipo: 'arvore', x: 20, z: -8 },
    { tipo: 'arvore', x: 10, z: 4 },
    { tipo: 'arvore', x: -6, z: -7 },
    { tipo: 'banco', x: -8, z: -3.6 },
    { tipo: 'banco', x: 8, z: -3.6 },
    { tipo: 'banco', x: -8, z: 0.6, rot: Math.PI },
    { tipo: 'banco', x: 8, z: 0.6, rot: Math.PI },
    { tipo: 'banco', x: -2.4, z: 4, rot: Math.PI / 2 },
    { tipo: 'lixeira', x: 2.4, z: 5 },
    { tipo: 'lixeira', x: -14, z: 0.6 },
  ],
  estacionados: estacionadosDaRua(61, [[-6, 6]], [[-5, 5]]),
  entrada: { x: 0, z: 6 },
};

// ------------------------------------------------------------ (-1,0) Av. Industrial (galpões)
// A avenida corta o bloco de norte a sul. Galpões dos dois lados e o pátio do Atacadão,
// onde à noite tem racha (fase 5).
const INDUSTRIAL: Entorno = {
  base: 'cimento',
  chao: [
    ...ruaDaFileira(),
    { box: b(-3, 3, BLOCO.minZ, 8), tipo: 'asfalto', faixa: 'z' },
    { box: b(-3, 3, 25.3, BLOCO.maxZ), tipo: 'asfalto', faixa: 'z' },
    // pátio do Atacadão
    { box: b(5, BLOCO.maxX - 0.4, -12, 8), tipo: 'asfalto' },
  ],
  predios: [
    { box: b(-30, -6, -25, 3), altura: 6.5, cor: '#8a8f96', nome: 'METALÚRGICA SANTA RITA', frente: 'leste', placaCor: '#1c4f7a' },
    { box: b(6, 30, -26, -14), altura: 6, cor: '#c84b31', nome: 'ATACADÃO', frente: 'sul', placaCor: '#f2c230' },
    { box: b(BLOCO.minX, -3.6, 26, 34.5), altura: 5, cor: '#9a8f80', nome: 'TRANSPORTADORA BH', frente: 'norte', placaCor: '#2d2d2d' },
    { box: b(3.6, BLOCO.maxX, 26, 34.5), altura: 4.5, cor: '#7f8a7a' },
  ],
  muros: [],
  objetos: [
    ...postesDaRua([-26, 8, 22]),
    { tipo: 'container', x: -18, z: 5.4, cor: '#2f6fb0' },
    { tipo: 'container', x: -10, z: 5.4, cor: '#b0472f' },
    ...[10, 14, 18, 22, 26].map((x) => ({ tipo: 'cone' as const, x, z: 4 })),
    { tipo: 'pneus', x: 28, z: -10 },
    { tipo: 'barril', x: -4.6, z: -20 },
    { tipo: 'barril', x: -4.6, z: -19.1, cor: '#c0392b' },
    { tipo: 'carcaca', x: 27, z: 1.5, rot: 0.2, cor: '#6a6a6a' },
  ],
  estacionados: [
    ...estacionadosDaRua(71, [[-4, 4], [8, 14]], [[-4, 4]]),
    { carId: 'strado', x: 10, z: -6, rot: 0 },
    { carId: 'kombo', x: 14, z: -6, rot: 0 },
    { carId: 'sandor', x: 22, z: -6, rot: 0 },
  ],
  entrada: { x: 8, z: 9.6 },
};

// ------------------------------------------------------------ (-1,1) Delegacia (5º DP)
// A avenida desce da Industrial e acaba na rua da fileira. A delegacia fica de frente para ela,
// com o pátio das viaturas.
const DELEGACIA: Entorno = {
  base: 'grama',
  chao: [
    ...ruaDaFileira(),
    { box: b(-3, 3, BLOCO.minZ, 8), tipo: 'asfalto', faixa: 'z' },
    // pátio das viaturas e calçada do outro lado
    { box: b(-9, -3, -24, 8), tipo: 'cimento' },
    { box: b(3, 5, BLOCO.minZ, 8), tipo: 'calcada' },
  ],
  predios: [
    { box: b(-28, -9, -22, -4), altura: 4.4, cor: '#d9d4c4', nome: 'DELEGACIA · 5º DP', frente: 'leste', placaCor: '#1f3d7a' },
    { box: b(-28, -12, 0, 6), altura: 2.8, cor: '#b8b2a4' },
    { box: b(6, 18, -26, -14), altura: 3.2, cor: '#c7a3b6' },
    { box: b(18.4, 30, -26, -14), altura: 3.6, cor: '#b9c4a0' },
    { box: b(6, 30, -8, 4), altura: 3.4, cor: '#d2c4ae' },
    // casas do outro lado da rua
    { box: b(BLOCO.minX, -12, 26, 34.5), altura: 3.2, cor: '#c9b79a' },
    { box: b(-11.6, 8, 26, 34.5), altura: 3.6, cor: '#9fb0a6' },
    { box: b(8.4, BLOCO.maxX, 26, 34.5), altura: 3, cor: '#d6b48c' },
  ],
  muros: [],
  objetos: [
    ...postesDaRua([-24, 8, 20]),
    { tipo: 'arvore', x: -30.5, z: -2 },
    { tipo: 'arvore', x: 20, z: -11 },
    { tipo: 'arvore', x: 10, z: -11 },
    { tipo: 'cone', x: -4.4, z: -2 },
    { tipo: 'cone', x: -4.4, z: 0 },
  ],
  estacionados: [
    ...estacionadosDaRua(81, [[-4, 4]], []),
    { carId: 'viatura', x: -6, z: -16, rot: 0 },
    { carId: 'viatura', x: -6, z: -9, rot: Math.PI },
  ],
  entrada: { x: 6, z: 9.6 },
};

// ------------------------------------------------------------ (1,1) Viaduto / Contorno
// A alça desce do Mercado e passa por baixo do viaduto do Contorno até a rua de baixo. Lá em cima corre o
// trânsito da via expressa; embaixo, pilares e muros pichados. Do outro lado da rua, o posto.
const VIADUTO_Z = { de: -20, ate: -11 };
const VIADUTO_ALTURA = 6;
const VIADUTO: Entorno = {
  base: 'grama',
  chao: [
    ...ruaDaFileira(),
    { box: b(-2, 0, BLOCO.minZ, 8), tipo: 'calcada' },
    { box: b(0, 6, BLOCO.minZ, 8), tipo: 'asfalto', faixa: 'z' },
    { box: b(6, 8, BLOCO.minZ, 8), tipo: 'calcada' },
    // terra batida embaixo do viaduto
    { box: b(BLOCO.minX, -2, VIADUTO_Z.de - 1, VIADUTO_Z.ate + 1), tipo: 'terra' },
    { box: b(8, BLOCO.maxX, VIADUTO_Z.de - 1, VIADUTO_Z.ate + 1), tipo: 'terra' },
    // pátio do posto
    { box: b(8, 30, 25.3, 34.5), tipo: 'cimento' },
  ],
  predios: [
    { box: b(BLOCO.minX, BLOCO.maxX, VIADUTO_Z.de, VIADUTO_Z.ate), elevacao: VIADUTO_ALTURA, altura: VIADUTO_ALTURA + 1.2, cor: '#9c9a94', nome: 'CONTORNO', frente: 'sul', placaCor: '#1f6b3a' },
    // pilares, fora da alça
    ...[-24, -12, 14, 26].map((x) => ({ box: b(x - 0.7, x + 0.7, -16.2, -14.8), altura: VIADUTO_ALTURA, cor: '#8f8d87' })),
    // posto do outro lado da rua: loja e cobertura das bombas
    { box: b(22, 30, 27, 34.5), altura: 3.2, cor: '#e8e4d8', nome: 'POSTO CONTORNO', frente: 'oeste', placaCor: '#c0392b' },
    { box: b(9, 20, 27, 33), elevacao: 4.2, altura: 4.7, cor: '#f2f0ea' },
    // casas
    { box: b(BLOCO.minX, -16, 26, 34.5), altura: 3.2, cor: '#a7b6bf' },
    { box: b(-15.6, -2.4, 26, 34.5), altura: 3.4, cor: '#c9b79a' },
    { box: b(BLOCO.minX, -14, -5, 5), altura: 3.2, cor: '#d6b48c' },
    { box: b(14, 30, -5, 5), altura: 3.4, cor: '#b9a98f' },
  ],
  muros: [
    // muros pichados embaixo do viaduto
    { box: b(-30, -20, -19, -18.6), altura: 2.2, cor: '#6c5a8a' },
    { box: b(16, 30, -19, -18.6), altura: 2.2, cor: '#3f7a6a' },
  ],
  objetos: [
    ...postesDaRua([-26, -10, 14]),
    { tipo: 'bomba', x: 12, z: 30 },
    { tipo: 'bomba', x: 17, z: 30 },
    { tipo: 'cone', x: -8, z: -12.5 },
    { tipo: 'cone', x: -6.5, z: -12.5 },
    { tipo: 'pneus', x: 20, z: -16 },
    { tipo: 'carcaca', x: -18, z: -14, rot: 1.4, cor: '#5a4a3a' },
    { tipo: 'arvore', x: -26, z: -25 },
    { tipo: 'arvore', x: -10, z: -25 },
    { tipo: 'arvore', x: 16, z: -25 },
    { tipo: 'arvore', x: 28, z: -25 },
    { tipo: 'arvore', x: -6, z: 0 },
  ],
  estacionados: estacionadosDaRua(91, [[-3, 9]], [[7, 31]]),
  // via expressa em cima do viaduto
  faixas: [
    { z: -17.8, sentido: -1, y: VIADUTO_ALTURA + 1.2 },
    { z: -13.2, sentido: 1, y: VIADUTO_ALTURA + 1.2 },
  ],
  entrada: { x: 10, z: 9.6 },
};

export const ENTORNOS: Record<string, Entorno> = {
  oficina: entornoOficina(PEGADA_PADRAO),
  mercado: MERCADO,
  edificios: EDIFICIOS,
  borracharia: BORRACHARIA,
  'ferro-velho': FERRO_VELHO,
  praca: PRACA,
  industrial: INDUSTRIAL,
  delegacia: DELEGACIA,
  viaduto: VIADUTO,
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
    // para fora da grade não tem cavalete: a rua continua e o trânsito vem de lá
    if (!v || v.pronto) return [];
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
  pilha: [4.4, 2],
  chafariz: [2.6, 2.6],
  cone: [0.4, 0.4],
  bomba: [0.8, 0.6],
  container: [6, 2.5],
};

function caixaDoObjeto(o: Objeto): Box | null {
  const t = TAMANHO_OBJETO[o.tipo];
  if (!t) return null;
  const rot = o.rot ?? 0;
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  // carcaça e pilha: o comprimento fica em z quando rot = 0, como os carros
  const [w, d] = o.tipo === 'carcaca' || o.tipo === 'pilha' ? [t[1], t[0]] : t;
  const hw = (w * c + d * s) / 2;
  const hd = (w * s + d * c) / 2;
  return b(o.x - hw, o.x + hw, o.z - hd, o.z + hd);
}

/** Caixas de colisão do entorno de um bloco: prédios, muros, muros de borda e objetos. */
export function collidersDoEntorno(id: string, e: Entorno | undefined = ENTORNOS[id]): Box[] {
  const caixas: Box[] = murosDeBorda(id).map((m) => m.box);
  if (!e) return caixas;
  caixas.push(...e.predios.filter((p) => !p.elevacao).map((p) => p.box), ...e.muros.map((m) => m.box));
  for (const o of e.objetos) {
    const c = caixaDoObjeto(o);
    if (c) caixas.push(c);
  }
  caixas.push(...e.estacionados.map(caixaDoCarro));
  return caixas;
}

/** Caixa no chão de um carro parado. */
export function caixaDoCarro(c: Estacionado): Box {
  const len = CARS_BY_ID[c.carId]?.comprimento ?? 4.2;
  const wid = 1.8;
  const cs = Math.abs(Math.cos(c.rot));
  const sn = Math.abs(Math.sin(c.rot));
  const hw = ((wid * cs + len * sn) / 2) * 0.95;
  const hd = ((wid * sn + len * cs) / 2) * 0.95;
  return b(c.x - hw, c.x + hw, c.z - hd, c.z + hd);
}
