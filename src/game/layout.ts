// Planta da oficina (metros). A porta fica em z = +8, o fundo em z = -8, e a rua passa na frente.
// A planta padrão abaixo vale para a oficina feita em código. Se existir public/maps/oficina.glb,
// os marcadores dentro dele substituem estes valores (ver scene/OficinaGlb.tsx).
//
// O mundo é uma grade de blocos (ver game/blocos.ts). Cada bloco tem o seu Layout:
// até onde se anda, o que bloqueia e onde ficam as coisas. A oficina é o bloco 'oficina'.
import { create } from 'zustand';
import type { NearbyId } from './store';
import { BLOCO } from './blocos';
import { ENTORNOS, PEGADA_PADRAO, collidersDoEntorno, entornoOficina } from './entorno';
import type { Entorno, Trecho } from './entorno';

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Bay { x: number; z: number; rot: number }
export interface InteractPoint { id: NearbyId; x: number; z: number; r: number; label: string; markerY: number }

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
  /** Bloco a que este layout pertence (ex.: 'oficina', 'mercado'). */
  area: string;
  origem: 'padrao' | 'glb';
  /** Até onde se anda (paredes e obstáculos ficam em colliders). */
  room: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Elevadores na ordem: o 1º é o de hoje, os outros a oficina ganha ao crescer. Vazio fora da oficina. */
  elevadores: Bay[];
  /** Vaga do carro-projeto. */
  bayB: Bay;
  /** De onde o carro do cliente vem entrando. */
  porta: { x: number; z: number };
  /** Onde o mecânico aparece ao abrir o jogo. */
  entrada: { x: number; z: number };
  /** Onde fica a cama (quarto dos fundos). Null enquanto não existe. */
  cama: Bay | null;
  colliders: Box[];
  interact: InteractPoint[];
  /** Caixa que a construção da oficina ocupa no chão (o entorno se encaixa em volta). Null fora da oficina. */
  pegada: Box | null;
  /** Portões que bloqueiam a passagem quando fechados. */
  portoes: { id: 'oficina' | 'garagem'; box: Box }[];
  /** Interruptores do portão da garagem. */
  interruptores: { x: number; z: number }[];
  /** Deslocamento aplicado ao oficina.glb dentro do bloco. Só existe com o GLB (e aí a casa existe). */
  deslocamento: { x: number; z: number } | null;
}

/** Trechos da calçada da oficina sem carro parado: os portões e a porta por onde o cliente entra. */
export function livresDaOficina(portoes: Layout['portoes'], porta: { x: number }): Trecho[] | undefined {
  if (!portoes.length) return undefined;
  return [...portoes.map((p): Trecho => [p.box.minX - 1.5, p.box.maxX + 1.5]), [porta.x - 3, porta.x + 3]];
}

/** O entorno a desenhar para um layout: na oficina, ele se encaixa em volta da construção. */
export function entornoDoLayout(l: Layout): Entorno | undefined {
  return l.area === 'oficina' && l.pegada ? entornoOficina(l.pegada, livresDaOficina(l.portoes, l.porta)) : ENTORNOS[l.area];
}

export const DEFAULT_LAYOUT: Layout = {
  area: 'oficina',
  origem: 'padrao',
  room: { ...BLOCO },
  elevadores: [BAY_A],
  bayB: BAY_B,
  porta: { x: BAY_A.x, z: ROOM.maxZ + 9 },
  entrada: { x: 0, z: 4 },
  cama: { x: CAMA.x, z: CAMA.z, rot: CAMA.rot },
  colliders: [...STATIC_COLLIDERS, ...WALL_COLLIDERS, ...collidersDoEntorno('oficina')],
  interact: INTERACT_POINTS,
  pegada: PEGADA_PADRAO,
  portoes: [],
  interruptores: [],
  deslocamento: null,
};

/** Layout de um bloco feito em código (fora a oficina, que tem o DEFAULT_LAYOUT). */
export function layoutDoBloco(id: string): Layout {
  if (id === 'oficina') return DEFAULT_LAYOUT;
  return {
    area: id,
    origem: 'padrao',
    room: { ...BLOCO },
    elevadores: [],
    bayB: BAY_B,
    porta: DEFAULT_LAYOUT.porta,
    entrada: ENTORNOS[id]?.entrada ?? { x: 0, z: 10 },
    cama: null,
    colliders: collidersDoEntorno(id),
    interact: [],
    pegada: null,
    portoes: [],
    interruptores: [],
    deslocamento: null,
  };
}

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
