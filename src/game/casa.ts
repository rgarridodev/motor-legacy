// A casa do oficina.glb de Roberto: OFICINA | GARAGEM | CASA, da esquerda para a direita.
// O quarto e o banheiro (a suíte, com porta para a garagem) ficam liberados desde o começo.
// O resto da casa, a parte maior, está zoneado: quebrado, cheio de bagunça e com ratos.
// Limpar gasta energia, dinheiro e tempo, uma parte de cada vez, a partir da porta da rua.
//
// As medidas estão nas coordenadas do próprio GLB (sem o deslocamento que o jogo aplica no bloco).
// Se a planta da casa mudar no GLB, é aqui que as partes precisam ser ajustadas.
import type { Box } from './layout';

export interface ParteDaCasa {
  id: string;
  nome: string;
  /** Caixas que ficam bloqueadas enquanto a parte não for limpa. */
  caixas: Box[];
  /** De onde se limpa (um ponto já liberado, na beira da parte). */
  ponto: { x: number; z: number };
  /** Onde passa a fita de isolamento, de frente para quem chega. */
  fita: { x0: number; z0: number; x1: number; z1: number }[];
  energia: number;
  dinheiro: number;
  /** Horas de jogo que a limpeza leva. */
  horas: number;
}

const b = (minX: number, maxX: number, minZ: number, maxZ: number): Box => ({ minX, maxX, minZ, maxZ });

/** Partes na ordem de limpeza: cada uma só pode ser limpa depois da anterior. */
export const PARTES_DA_CASA: ParteDaCasa[] = [
  {
    id: 'sala',
    nome: 'Sala',
    // fica livre só um pedaço logo depois da porta da rua (x 29,5 a 30,5)
    caixas: [b(24.65, 28.6, 2.5, 7.6), b(31.4, 35.35, 2.5, 7.6), b(28.6, 31.4, 2.5, 6.2)],
    ponto: { x: 30, z: 6.9 },
    fita: [{ x0: 28.6, z0: 6.2, x1: 31.4, z1: 6.2 }, { x0: 28.6, z0: 6.2, x1: 28.6, z1: 7.6 }, { x0: 31.4, z0: 6.2, x1: 31.4, z1: 7.6 }],
    energia: 20,
    dinheiro: 150,
    horas: 2,
  },
  {
    id: 'cozinha',
    nome: 'Cozinha',
    caixas: [b(24.65, 35.35, -1.9, 2.5)],
    ponto: { x: 30, z: 3.2 },
    fita: [{ x0: 24.65, z0: 2.5, x1: 35.35, z1: 2.5 }],
    energia: 25,
    dinheiro: 200,
    horas: 2,
  },
  {
    id: 'fundos',
    nome: 'Fundos da casa',
    caixas: [b(24.65, 35.35, -7.7, -1.9), b(19.9, 24.65, -7.7, -1.9)],
    ponto: { x: 30, z: -1.2 },
    fita: [{ x0: 24.65, z0: -1.9, x1: 35.35, z1: -1.9 }],
    energia: 30,
    dinheiro: 300,
    horas: 3,
  },
];

export const PARTES_BY_ID: Record<string, ParteDaCasa> = Object.fromEntries(PARTES_DA_CASA.map((p) => [p.id, p]));

/** A próxima parte a limpar (null quando a casa está toda limpa). */
export const proximaParte = (limpas: string[]) => PARTES_DA_CASA.find((p) => !limpas.includes(p.id)) ?? null;

export const casaToda = (limpas: string[]) => PARTES_DA_CASA.every((p) => limpas.includes(p.id));

/** Desloca uma caixa das coordenadas do GLB para as do bloco. */
export const deslocar = (bx: Box, d: { x: number; z: number }): Box =>
  ({ minX: bx.minX + d.x, maxX: bx.maxX + d.x, minZ: bx.minZ + d.z, maxZ: bx.maxZ + d.z });
