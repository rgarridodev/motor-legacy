// Carrega uma oficina desenhada fora do código (public/maps/oficina.glb) e lê os marcadores dela.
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
//   saida-<passagem>    faixa que leva para outra área (ex.: saida-oficina-oeste)
//   chegada-<passagem>  onde o mecânico aparece ao voltar por essa passagem
import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_LAYOUT, INTERACT_LABELS, useLayout } from '../game/layout';
import type { Box, InteractPoint, Layout } from '../game/layout';
import { useGame } from '../game/store';

export const OFICINA_URL = '/maps/oficina.glb';

const MARCADORES = ['entrada', 'elevador', 'porta', 'vaga-opalus', 'computador', 'prateleira', 'ponto'] as const;
const OPCIONAIS = ['elevador-2', 'elevador-3', 'cama'] as const;
type Marcador = (typeof MARCADORES)[number] | (typeof OPCIONAIS)[number];
const TODOS: readonly string[] = [...MARCADORES, ...OPCIONAIS];

const nomeBase = (n: string) => n.toLowerCase().trim().replace(/[._]\d+$/, '').replace(/_/g, '-');

// eslint-disable-next-line react-refresh/only-export-components
export function extrairLayout(root: THREE.Object3D): { layout: Layout; faltando: string[] } {
  root.updateMatrixWorld(true);
  const achados: Partial<Record<Marcador, { x: number; y: number; z: number; rot: number }>> = {};
  const colliders: Box[] = [];
  const saidas: Layout['saidas'] = [];
  const chegadas: Layout['chegadas'] = {};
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
    if (n.startsWith('saida-')) {
      const b = caixa(o);
      if (b) saidas.push({ passagem: n.slice(6), box: b });
      ocultar.push(o);
      return;
    }
    if (n.startsWith('chegada-')) {
      const p = o.getWorldPosition(new THREE.Vector3());
      chegadas[n.slice(8)] = { x: p.x, z: p.z };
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
  for (const o of ocultar) o.visible = false;
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) tudo.expandByObject(o); });

  const lim = limite as THREE.Box3 | null;
  const area = lim ?? (piso as THREE.Box3 | null) ?? tudo;
  const margem = lim ? 0 : piso ? 0.4 : 0.8;
  const d = DEFAULT_LAYOUT;
  const pos = (m: Marcador, fb: { x: number; z: number }) => (achados[m] ? { x: achados[m]!.x, z: achados[m]!.z } : fb);
  const bay = (m: Marcador, fb: { x: number; z: number; rot: number }) => (achados[m] ? { x: achados[m]!.x, z: achados[m]!.z, rot: achados[m]!.rot } : fb);

  const interact: InteractPoint[] = [];
  const pontos: [Marcador, InteractPoint['id'], number][] = [['computador', 'computer', 1.6], ['prateleira', 'shelf', 1.6], ['ponto', 'ponto', 1.4]];
  for (const [m, id, r] of pontos) {
    const a = achados[m];
    const fb = d.interact.find((p) => p.id === id)!;
    interact.push(a
      ? { id, x: a.x, z: a.z, r, label: INTERACT_LABELS[id as keyof typeof INTERACT_LABELS], markerY: a.y + 1.4 }
      : fb);
  }

  const elevadores = [bay('elevador', d.elevadores[0])];
  for (const m of ['elevador-2', 'elevador-3'] as const) if (achados[m]) elevadores.push(bay(m, d.elevadores[0]));

  const layout: Layout = {
    area: 'oficina',
    origem: 'glb',
    room: { minX: area.min.x + margem, maxX: area.max.x - margem, minZ: area.min.z + margem, maxZ: area.max.z - margem },
    elevadores,
    bayB: bay('vaga-opalus', d.bayB),
    porta: pos('porta', d.porta),
    entrada: pos('entrada', d.entrada),
    cama: achados.cama ? bay('cama', { x: 0, z: 0, rot: 0 }) : null,
    chegadas,
    saidas,
    colliders,
    interact,
  };
  const faltando = [...MARCADORES.filter((m) => !achados[m]), ...(piso ? [] : ['piso'])];
  return { layout, faltando };
}

export function OficinaGlb() {
  const { scene } = useGLTF(OFICINA_URL);
  const { root, layout, faltando } = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    return { root: clone, ...extrairLayout(clone) };
  }, [scene]);

  useEffect(() => {
    useLayout.getState().setLayout(layout);
    if (faltando.length) {
      console.warn('[Motor Legacy] oficina.glb sem os marcadores:', faltando.join(', '));
      useGame.getState().toast(`Oficina nova carregada. Faltam marcadores: ${faltando.join(', ')}.`, 'bad');
    }
    return () => useLayout.getState().setLayout(DEFAULT_LAYOUT);
  }, [layout, faltando]);

  return <primitive object={root} />;
}
