// Carrega um bloco desenhado fora do código (public/maps/oficina.glb, public/maps/bloco-mercado.glb...)
// e lê os marcadores dele. Os marcadores de oficina (elevador, porta, vaga, cama...) só valem no bloco da oficina.
//
// Marcadores (objetos com estes nomes; maiúsculas e sufixos como ".001" tanto faz):
//   limite        caixa que define até onde o jogador anda (se faltar, vale o piso)
//   piso          o chão
//   entrada       onde o mecânico aparece
//   elevador      onde o carro do cliente para (o giro define para onde o carro aponta)
//   elevador-2    2º e 3º elevadores, que a oficina ganha ao crescer
//   elevador-3
//   porta         de onde o carro do cliente vem
//   vaga-opalus   onde fica o Opalus (o giro também conta)
//   cama          onde fica a cama, no quarto dos fundos
//   computador    loja de peças
//   prateleira    estoque de peças
//   ponto         relógio de ponto (encerrar o dia)
//   colisao-...   caixas onde ninguém anda (ficam invisíveis no jogo)
// As bordas do bloco e as aberturas para os vizinhos vêm de game/blocos.ts: o jogo põe sozinho
// uma colisão nas partes fechadas da borda. Marcadores antigos saida-... e chegada-... são ignorados.
import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { INTERACT_LABELS, entornoDoLayout, layoutDoBloco, livresDaOficina, useLayout } from '../game/layout';
import { BLOCO } from '../game/blocos';
import { Construcao } from './Construcao';
import { collidersDoEntorno, entornoOficina, murosDeBorda } from '../game/entorno';
import { Entorno } from './Entorno';
import type { Box, InteractPoint, Layout } from '../game/layout';
import { useGame } from '../game/store';
import { blocoNaTela } from './exportarOficina';

const MARCADORES = ['entrada', 'elevador', 'porta', 'vaga-opalus', 'computador', 'prateleira', 'ponto'] as const;
const OPCIONAIS = ['elevador-2', 'elevador-3', 'cama'] as const;
type Marcador = (typeof MARCADORES)[number] | (typeof OPCIONAIS)[number];
const TODOS: readonly string[] = [...MARCADORES, ...OPCIONAIS];

const nomeBase = (n: string) => n.toLowerCase().trim().replace(/[._]\d+$/, '').replace(/_/g, '-');

/** Nome do objeto e de todos os pais, em minúsculas (para saber se uma malha faz parte de uma porta, cama...). */
function caminho(o: THREE.Object3D) {
  const nomes: string[] = [];
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name) nomes.push(nomeBase(p.name));
  return nomes;
}

/** Visível de verdade: o objeto e todos os pais (marcadores escondem o grupo, não cada peça). */
// eslint-disable-next-line react-refresh/only-export-components
export function visivel(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/** Peças que não são parede, mesmo sendo altas e finas. */
const NAO_PAREDE = /^(porta|portao|cama|box-chuveiro|pia|vaso|colisao)/;
/** Móveis do GLB que bloqueiam a passagem. */
const MOVEIS = ['cama-solteiro', 'vaso-sanitario', 'pia-banheiro'];

/**
 * Parede: malha alta (mais de 2,5 m), fina (15 a 50 cm) e comprida, fora de portas e móveis.
 * Os pedaços de parede em cima das portas também contam (só não bloqueiam a passagem).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function ehParede(m: THREE.Object3D, b: THREE.Box3) {
  if (!(m as THREE.Mesh).isMesh || !visivel(m)) return false;
  if (caminho(m).some((n) => NAO_PAREDE.test(n))) return false;
  const w = b.max.x - b.min.x;
  const d = b.max.z - b.min.z;
  const h = b.max.y - b.min.y;
  return h >= 2.5 && Math.min(w, d) >= 0.15 && Math.min(w, d) <= 0.5 && Math.max(w, d) >= 0.8;
}

/** Quanto o oficina.glb é deslocado para caber no bloco: centraliza os pisos em x. O arquivo não muda. */
function deslocamentoDaOficina(modelo: THREE.Object3D) {
  modelo.updateMatrixWorld(true);
  const pisos = new THREE.Box3();
  modelo.traverse((o) => { if (nomeBase(o.name).startsWith('piso')) pisos.expandByObject(o); });
  if (pisos.isEmpty()) return { x: 0, z: 0 };
  return { x: -(pisos.min.x + pisos.max.x) / 2, z: 0 };
}

// eslint-disable-next-line react-refresh/only-export-components
export function extrairLayout(root: THREE.Object3D, id = 'oficina', deslocamento: { x: number; z: number } | null = null): { layout: Layout; faltando: string[] } {
  const ehOficina = id === 'oficina';
  const portoes: { nome: string; box: Box }[] = [];
  let interruptor: { x: number; z: number } | null = null;
  root.updateMatrixWorld(true);
  const achados: Partial<Record<Marcador, { x: number; y: number; z: number; rot: number }>> = {};
  const colliders: Box[] = [];
  let piso: THREE.Box3 | null = null;
  let limite: THREE.Box3 | null = null;
  const caixa = (o: THREE.Object3D): Box | null => {
    const b = new THREE.Box3().setFromObject(o);
    return b.isEmpty() ? null : { minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z };
  };
  const tudo = new THREE.Box3();
  const ocultar: THREE.Object3D[] = [];

  root.traverse((o) => {
    const n = nomeBase(o.name);
    if (!n) return;
    // peças visuais dos marcadores exportados (ex.: chegada-x-base, chegada-x-seta) não são marcadores
    if (/^(chegada|saida)-.*-(base|seta)$/.test(n)) return;
    if (n.startsWith('colisao')) {
      const b = caixa(o);
      if (b) colliders.push(b);
      ocultar.push(o);
      return;
    }
    if (ehOficina && n.startsWith('portao-') && !n.endsWith('-folha')) {
      const b = caixa(o);
      if (b) portoes.push({ nome: n, box: b });
      return;
    }
    if (ehOficina && n === 'interruptor-garagem') {
      const p = o.getWorldPosition(new THREE.Vector3());
      interruptor = { x: p.x, z: p.z };
      ocultar.push(o);
      return;
    }
    if (ehOficina && MOVEIS.includes(n)) {
      const b = caixa(o);
      if (b) colliders.push(b);
      return;
    }
    if (n.startsWith('saida-') || n.startsWith('chegada-')) {
      ocultar.push(o);
      return;
    }
    if (n === 'limite' && !limite) {
      limite = new THREE.Box3().setFromObject(o);
      ocultar.push(o);
      return;
    }
    if (n === 'piso' && !piso) {
      piso = new THREE.Box3().setFromObject(o);
      return;
    }
    if (TODOS.includes(n) && !achados[n as Marcador]) {
      const p = o.getWorldPosition(new THREE.Vector3());
      const e = new THREE.Euler().setFromQuaternion(o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ');
      achados[n as Marcador] = { x: p.x, y: p.y, z: p.z, rot: e.y };
      ocultar.push(o);
    }
  });
  // na oficina, chão plano que sobrou fora dos pisos (a rua antiga exportada junto) não aparece:
  // a rua agora vem do código. O arquivo continua igual; só não é desenhado.
  if (ehOficina) {
    const pisos = new THREE.Box3();
    root.traverse((o) => { if (nomeBase(o.name).startsWith('piso')) pisos.expandByObject(o); });
    if (!pisos.isEmpty()) {
      pisos.expandByScalar(0.6);
      root.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        const b = new THREE.Box3().setFromObject(o);
        const plano = b.max.y - b.min.y < 0.05 && b.max.y <= 0.02;
        const fora = b.min.x < pisos.min.x || b.max.x > pisos.max.x || b.min.z < pisos.min.z || b.max.z > pisos.max.z;
        if (plano && fora) ocultar.push(o);
      });
    }
  }
  for (const o of ocultar) o.visible = false;
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && visivel(o)) tudo.expandByObject(o); });
  // paredes viram colisão (as que vão até o chão; os pedaços sobre as portas, não)
  if (ehOficina) {
    root.traverse((o) => {
      const b = new THREE.Box3().setFromObject(o);
      if (ehParede(o, b) && b.min.y < 0.5) colliders.push({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z });
    });
  }

  const lim = limite as THREE.Box3 | null;
  const area = lim ?? (piso as THREE.Box3 | null) ?? tudo;
  const margem = lim ? 0 : piso ? 0.4 : 0.8;
  const d = layoutDoBloco(id);
  const pos = (m: Marcador, fb: { x: number; z: number }) => (achados[m] ? { x: achados[m]!.x, z: achados[m]!.z } : fb);
  const bay = (m: Marcador, fb: { x: number; z: number; rot: number }) => (achados[m] ? { x: achados[m]!.x, z: achados[m]!.z, rot: achados[m]!.rot } : fb);

  const interact: InteractPoint[] = [];
  const pontos: [Marcador, InteractPoint['id'], number][] = [['computador', 'computer', 1.6], ['prateleira', 'shelf', 1.6], ['ponto', 'ponto', 1.4]];
  const elevadores: Layout['elevadores'] = [];
  if (ehOficina) {
    for (const [m, pid, r] of pontos) {
      const a = achados[m];
      const fb = d.interact.find((p) => p.id === pid)!;
      interact.push(a
        ? { id: pid, x: a.x, z: a.z, r, label: INTERACT_LABELS[pid as keyof typeof INTERACT_LABELS], markerY: a.y + 1.4 }
        : fb);
    }
    elevadores.push(bay('elevador', d.elevadores[0]));
    for (const m of ['elevador-2', 'elevador-3'] as const) if (achados[m]) elevadores.push(bay(m, d.elevadores[0]));
  }

  // portões: o mais perto da porta por onde entram os clientes é o da oficina; o outro, o da garagem
  const porta = pos('porta', d.porta);
  const centroX = (b: Box) => (b.minX + b.maxX) / 2;
  portoes.sort((a, c) => Math.abs(centroX(a.box) - porta.x) - Math.abs(centroX(c.box) - porta.x));
  const listaPortoes: Layout['portoes'] = portoes.slice(0, 2).map((p, i) => ({
    id: i === 0 ? 'oficina' : 'garagem',
    // a caixa do portão vai de um pilar ao outro, numa faixa fina na linha da parede
    box: { minX: p.box.minX, maxX: p.box.maxX, minZ: (p.box.minZ + p.box.maxZ) / 2 - 0.2, maxZ: (p.box.minZ + p.box.maxZ) / 2 + 0.2 },
  }));
  // interruptor da garagem: o do GLB, se houver; senão, um do lado de dentro e outro do lado de fora do portão
  const pg = listaPortoes.find((p) => p.id === 'garagem');
  const interruptores = interruptor ? [interruptor]
    : pg ? [{ x: pg.box.maxX - 0.6, z: pg.box.minZ - 0.9 }, { x: pg.box.maxX + 0.3, z: pg.box.maxZ + 0.9 }] : [];
  const pegada: Box | null = ehOficina && !tudo.isEmpty()
    ? { minX: tudo.min.x, maxX: tudo.max.x, minZ: tudo.min.z, maxZ: tudo.max.z } : null;

  const layout: Layout = {
    area: id,
    origem: 'glb',
    // na oficina, o GLB traz só a construção: anda-se pelo bloco inteiro e o entorno vem do código
    room: ehOficina ? { ...BLOCO }
      : { minX: area.min.x + margem, maxX: area.max.x - margem, minZ: area.min.z + margem, maxZ: area.max.z - margem },
    elevadores,
    bayB: bay('vaga-opalus', d.bayB),
    porta,
    entrada: pos('entrada', d.entrada),
    cama: ehOficina && achados.cama ? bay('cama', { x: 0, z: 0, rot: 0 }) : null,
    colliders: ehOficina && pegada
      ? [...colliders, ...collidersDoEntorno(id, entornoOficina(pegada, livresDaOficina(listaPortoes, porta)))]
      : [...colliders, ...murosDeBorda(id).map((m) => m.box)],
    interact,
    pegada,
    portoes: listaPortoes,
    interruptores,
    deslocamento: ehOficina ? deslocamento ?? { x: 0, z: 0 } : null,
  };
  const faltando = ehOficina ? [...MARCADORES.filter((m) => !achados[m]), ...(piso ? [] : ['piso'])] : [];
  return { layout, faltando };
}

export function BlocoGlb({ id, url }: { id: string; url: string }) {
  const { scene } = useGLTF(url);
  const { root, layout, faltando } = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    // a oficina é deslocada dentro do bloco por um grupo em volta do modelo: o modelo em si fica intacto
    const grupo = new THREE.Group();
    grupo.add(clone);
    const desloc = id === 'oficina' ? deslocamentoDaOficina(clone) : null;
    if (desloc) grupo.position.set(desloc.x, 0, desloc.z);
    return { root: grupo, ...extrairLayout(grupo, id, desloc) };
  }, [scene, id]);

  useEffect(() => {
    useLayout.getState().setLayout(layout);
    if (faltando.length) {
      console.warn(`[Motor Legacy] ${url} sem os marcadores:`, faltando.join(', '));
      useGame.getState().toast(`Oficina nova carregada. Faltam marcadores: ${faltando.join(', ')}.`, 'bad');
    }
  }, [layout, faltando, url]);

  return (
    <>
      <primitive ref={(o: THREE.Object3D | null) => { blocoNaTela.atual = o; }} object={root} />
      {id === 'oficina' && <Construcao root={root} />}
      {id === 'oficina' && layout.pegada && <Entorno id={id} entorno={entornoDoLayout(layout)} />}
    </>
  );
}
