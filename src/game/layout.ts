// Planta da oficina (metros). A porta fica em z = +8, o fundo em z = -8, e a rua passa na frente.
// A planta padrão abaixo vale para a oficina feita em código. Se existir public/maps/oficina.glb,
// os marcadores dentro dele substituem estes valores (ver scene/OficinaGlb.tsx).
//
// O mundo é dividido em áreas separadas (oficina, bairro...). Cada área tem o seu Layout:
// até onde se anda, o que bloqueia, onde ficam as coisas e as saídas para outras áreas.
import { create } from 'zustand';
import type { NearbyId } from './store';

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Bay { x: number; z: number; rot: number }
export interface InteractPoint { id: NearbyId; x: number; z: number; r: number; label: string; markerY: number }
/** Faixa do chão que leva para outra área pela passagem indicada (ver game/areas.ts). */
export interface Saida { box: Box; passagem: string }

export const ROOM = { minX: -11.5, maxX: 11.5, minZ: -7.4, maxZ: 7.3, height: 6 };
export const DOOR = { minX: -8, maxX: -2 };

/** Elevador do cliente e vaga do carro-projeto. Os carros apontam para -z (entraram de frente). */
export const BAY_A: Bay = { x: -5, z: 1, rot: Math.PI };
export const BAY_B: Bay = { x: 5.2, z: -0.6, rot: Math.PI + 0.32 };

const box = (x: number, z: number, w: number, d: number): Box => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });

export const PROPS = {
  bench: { x: -6, z: -7.1, w: 4.2, d: 1 },
  desk: { x: 1.8, z: -7.05, w: 2.4, d: 1.1 },
  shelf: { x: 11.1, z: 2.5, w: 0.9, d: 4.4 },
  toolbox: { x: -10.9, z: -2.5, w: 0.8, d: 1.6 },
  sofa: { x: 8.6, z: 6.6, w: 2.6, d: 1 },
  tires: { x: -10.6, z: 4.6, w: 1.4, d: 1.4 },
  drums: { x: -10.7, z: -6.2, w: 1.4, d: 1.4 },
  ponto: { x: 0.2, z: 7.75 },
};

/** Quarto nos fundos, no canto direito: paredes baixas (a câmera enxerga por cima) e porta virada para a oficina. */
export const QUARTO = { minX: 7.4, maxX: ROOM.maxX, minZ: ROOM.minZ, maxZ: -3.2, portaMinX: 8.5, portaMaxX: 9.9, alturaParede: 1.3 };
export const CAMA = { x: 10.55, z: -5.9, w: 1.5, d: 2.2, rot: 0 };
const PAREDE = 0.15;
const QUARTO_COLLIDERS: Box[] = [
  // parede do lado da oficina
  { minX: QUARTO.minX - PAREDE, maxX: QUARTO.minX + PAREDE, minZ: QUARTO.minZ - 0.4, maxZ: QUARTO.maxZ + PAREDE },
  // parede da frente, com o vão da porta
  { minX: QUARTO.minX - PAREDE, maxX: QUARTO.portaMinX, minZ: QUARTO.maxZ - PAREDE, maxZ: QUARTO.maxZ + PAREDE },
  { minX: QUARTO.portaMaxX, maxX: QUARTO.maxX + 0.4, minZ: QUARTO.maxZ - PAREDE, maxZ: QUARTO.maxZ + PAREDE },
  // cama
  { minX: CAMA.x - CAMA.w / 2, maxX: CAMA.x + CAMA.w / 2, minZ: CAMA.z - CAMA.d / 2, maxZ: CAMA.z + CAMA.d / 2 },
];

/** Colunas do elevador, em volta do BAY_A. */
export const LIFT_POSTS = [
  { x: BAY_A.x - 1.75, z: BAY_A.z - 0.2 },
  { x: BAY_A.x + 1.75, z: BAY_A.z - 0.2 },
];

/** Paredes da oficina padrão (a frente é baixa e tem o vão da porta). */
const FRONT_Z = ROOM.maxZ + 0.5;
const BACK_Z = ROOM.minZ - 0.45;
const SIDE_X = ROOM.maxX + 0.35;
const WALL_COLLIDERS: Box[] = [
  { minX: -SIDE_X - 0.35, maxX: SIDE_X + 0.35, minZ: BACK_Z - 0.3, maxZ: ROOM.minZ - 0.35 },
  { minX: SIDE_X, maxX: SIDE_X + 0.35, minZ: BACK_Z - 0.3, maxZ: FRONT_Z + 0.15 },
  { minX: -SIDE_X - 0.35, maxX: -SIDE_X, minZ: BACK_Z - 0.3, maxZ: FRONT_Z + 0.15 },
  { minX: -SIDE_X - 0.35, maxX: DOOR.minX, minZ: FRONT_Z - 0.15, maxZ: FRONT_Z + 0.15 },
  { minX: DOOR.maxX, maxX: SIDE_X + 0.35, minZ: FRONT_Z - 0.15, maxZ: FRONT_Z + 0.15 },
];

/** Rua e calçada na frente da oficina: até onde se anda lá fora. */
export const RUA = { minX: -29.5, maxX: 29.5, calcadaZ: FRONT_Z + 0.3, maxZ: FRONT_Z + 14.2 };
/** Os terrenos dos vizinhos, dos dois lados da oficina. */
export const VIZINHOS: Box[] = [
  { minX: SIDE_X + 0.35, maxX: RUA.maxX + 12, minZ: BACK_Z - 4, maxZ: RUA.calcadaZ },
  { minX: RUA.minX - 12, maxX: -SIDE_X - 0.35, minZ: BACK_Z - 4, maxZ: RUA.calcadaZ },
];

export const STATIC_COLLIDERS: Box[] = [
  box(PROPS.bench.x, PROPS.bench.z, PROPS.bench.w, PROPS.bench.d),
  box(PROPS.desk.x, PROPS.desk.z, PROPS.desk.w, PROPS.desk.d),
  box(PROPS.shelf.x, PROPS.shelf.z, PROPS.shelf.w, PROPS.shelf.d),
  box(PROPS.toolbox.x, PROPS.toolbox.z, PROPS.toolbox.w, PROPS.toolbox.d),
  box(PROPS.sofa.x, PROPS.sofa.z, PROPS.sofa.w, PROPS.sofa.d),
  box(PROPS.tires.x, PROPS.tires.z, PROPS.tires.w, PROPS.tires.d),
  box(PROPS.drums.x, PROPS.drums.z, PROPS.drums.w, PROPS.drums.d),
  ...LIFT_POSTS.map((p) => box(p.x, p.z, 0.4, 0.4)),
  ...QUARTO_COLLIDERS,
];

export const INTERACT_LABELS: Record<'computer' | 'shelf' | 'ponto', string> = {
  computer: 'Computador: comprar peças',
  shelf: 'Prateleira: estoque de peças',
  ponto: 'Relógio de ponto: resumo do dia',
};

export const INTERACT_POINTS: InteractPoint[] = [
  { id: 'computer', x: PROPS.desk.x, z: PROPS.desk.z + 0.9, r: 1.5, label: INTERACT_LABELS.computer, markerY: 2.2 },
  { id: 'shelf', x: PROPS.shelf.x - 0.9, z: PROPS.shelf.z, r: 1.6, label: INTERACT_LABELS.shelf, markerY: 3.4 },
  { id: 'ponto', x: PROPS.ponto.x, z: PROPS.ponto.z - 0.8, r: 1.3, label: INTERACT_LABELS.ponto, markerY: 2.4 },
];

export interface Layout {
  /** Área a que este layout pertence (ex.: 'oficina'). */
  area: string;
  origem: 'padrao' | 'glb';
  /** Até onde se anda (paredes e obstáculos ficam em colliders). */
  room: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Elevadores na ordem: o 1º é o de hoje, os outros a oficina ganha ao crescer. */
  elevadores: Bay[];
  /** Vaga do carro-projeto. */
  bayB: Bay;
  /** De onde o carro do cliente vem entrando. */
  porta: { x: number; z: number };
  /** Onde o mecânico aparece ao abrir o jogo. */
  entrada: { x: number; z: number };
  /** Onde fica a cama (quarto dos fundos). Null enquanto não existe. */
  cama: Bay | null;
  /** Onde o mecânico aparece quando chega por uma passagem: chegadas[passagem]. */
  chegadas: Record<string, { x: number; z: number }>;
  saidas: Saida[];
  colliders: Box[];
  interact: InteractPoint[];
}

export const DEFAULT_LAYOUT: Layout = {
  area: 'oficina',
  origem: 'padrao',
  room: { minX: RUA.minX, maxX: RUA.maxX, minZ: ROOM.minZ, maxZ: RUA.maxZ },
  elevadores: [BAY_A],
  bayB: BAY_B,
  porta: { x: BAY_A.x, z: ROOM.maxZ + 9 },
  entrada: { x: 0, z: 4 },
  cama: { x: CAMA.x, z: CAMA.z, rot: CAMA.rot },
  chegadas: {
    'oficina-oeste': { x: RUA.minX + 2, z: RUA.calcadaZ + 1.5 },
    'oficina-leste': { x: RUA.maxX - 2, z: RUA.calcadaZ + 1.5 },
  },
  saidas: [
    { passagem: 'oficina-oeste', box: { minX: RUA.minX - 1, maxX: RUA.minX + 0.6, minZ: RUA.calcadaZ, maxZ: RUA.maxZ + 1 } },
    { passagem: 'oficina-leste', box: { minX: RUA.maxX - 0.6, maxX: RUA.maxX + 1, minZ: RUA.calcadaZ, maxZ: RUA.maxZ + 1 } },
  ],
  colliders: [...STATIC_COLLIDERS, ...WALL_COLLIDERS, ...VIZINHOS],
  interact: INTERACT_POINTS,
};

export const useLayout = create<{ layout: Layout; setLayout: (l: Layout) => void }>((set) => ({
  layout: DEFAULT_LAYOUT,
  setLayout: (layout) => set({ layout }),
}));

/** Retângulo do carro girado, convertido em AABB (um pouco encolhido para não travar o jogador). */
export function carBox(x: number, z: number, rot: number, len: number, wid: number): Box {
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  const hw = ((wid * c + len * s) / 2) * 0.92;
  const hd = ((wid * s + len * c) / 2) * 0.92;
  return { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd };
}

/** Vaga de um elevador; se o layout não tiver esse elevador, usa o primeiro. */
export const bayDoElevador = (l: Layout, i: number) => l.elevadores[i] ?? l.elevadores[0];

export const dentro = (x: number, z: number, b: Box) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;

export function distToBox(px: number, pz: number, b: Box) {
  const dx = Math.max(b.minX - px, 0, px - b.maxX);
  const dz = Math.max(b.minZ - pz, 0, pz - b.maxZ);
  return Math.hypot(dx, dz);
}
