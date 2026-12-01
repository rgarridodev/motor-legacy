// Planta da oficina (metros). A porta fica em z = +8, o fundo em z = -8.
// A planta padrão abaixo vale para a oficina feita em código. Se existir public/maps/oficina.glb,
// os marcadores dentro dele substituem estes valores (ver scene/OficinaGlb.tsx).
import { create } from 'zustand';
import type { NearbyId } from './store';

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
  drums: { x: 10.7, z: -6.4, w: 1.4, d: 1.4 },
  ponto: { x: 0.2, z: 7.75 },
};

/** Colunas do elevador, em volta do BAY_A. */
export const LIFT_POSTS = [
  { x: BAY_A.x - 1.75, z: BAY_A.z - 0.2 },
  { x: BAY_A.x + 1.75, z: BAY_A.z - 0.2 },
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
];

export const INTERACT_LABELS: Record<'computer' | 'shelf' | 'ponto', string> = {
  computer: 'Computador: comprar peças',
  shelf: 'Prateleira: estoque de peças',
  ponto: 'Relógio de ponto: encerrar o dia',
};

export const INTERACT_POINTS: InteractPoint[] = [
  { id: 'computer', x: PROPS.desk.x, z: PROPS.desk.z + 0.9, r: 1.5, label: INTERACT_LABELS.computer, markerY: 2.2 },
  { id: 'shelf', x: PROPS.shelf.x - 0.9, z: PROPS.shelf.z, r: 1.6, label: INTERACT_LABELS.shelf, markerY: 3.4 },
  { id: 'ponto', x: PROPS.ponto.x, z: PROPS.ponto.z - 0.8, r: 1.3, label: INTERACT_LABELS.ponto, markerY: 2.4 },
];

/** Carro-projeto, onde o jogador aparece e de onde o carro do cliente vem. */
export interface Layout {
  origem: 'padrao' | 'glb';
  room: { minX: number; maxX: number; minZ: number; maxZ: number };
  bayA: Bay;
  bayB: Bay;
  porta: { x: number; z: number };
  entrada: { x: number; z: number };
  colliders: Box[];
  interact: InteractPoint[];
}

export const DEFAULT_LAYOUT: Layout = {
  origem: 'padrao',
  room: { minX: ROOM.minX, maxX: ROOM.maxX, minZ: ROOM.minZ, maxZ: ROOM.maxZ },
  bayA: BAY_A,
  bayB: BAY_B,
  porta: { x: BAY_A.x, z: ROOM.maxZ + 9 },
  entrada: { x: 0, z: 4 },
  colliders: STATIC_COLLIDERS,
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

export function distToBox(px: number, pz: number, b: Box) {
  const dx = Math.max(b.minX - px, 0, px - b.maxX);
  const dz = Math.max(b.minZ - pz, 0, pz - b.maxZ);
  return Math.hypot(dx, dz);
}
