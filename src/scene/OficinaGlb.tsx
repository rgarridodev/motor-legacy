// Carrega uma oficina desenhada fora do código (public/maps/oficina.glb) e lê os marcadores dela.
//
// Marcadores (objetos com estes nomes; maiúsculas e sufixos como ".001" tanto faz):
//   piso          o chão: define até onde o jogador anda
//   entrada       onde o mecânico aparece
//   elevador      onde o carro do cliente para (o giro define para onde o carro aponta)
//   porta         de onde o carro do cliente vem
//   vaga-opalus   onde fica o Opalus (o giro também conta)
//   computador    loja de peças
//   prateleira    estoque de peças
//   ponto         relógio de ponto (encerrar o dia)
//   colisao-...   caixas onde ninguém anda (ficam invisíveis no jogo)
import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_LAYOUT, INTERACT_LABELS, useLayout } from '../game/layout';
import type { Box, InteractPoint, Layout } from '../game/layout';
import { useGame } from '../game/store';

export const OFICINA_URL = '/maps/oficina.glb';

const MARCADORES = ['entrada', 'elevador', 'porta', 'vaga-opalus', 'computador', 'prateleira', 'ponto'] as const;
type Marcador = (typeof MARCADORES)[number];

const nomeBase = (n: string) => n.toLowerCase().trim().replace(/[._]\d+$/, '').replace(/_/g, '-');

// eslint-disable-next-line react-refresh/only-export-components
export function extrairLayout(root: THREE.Object3D): { layout: Layout; faltando: string[] } {
  root.updateMatrixWorld(true);
  const achados: Partial<Record<Marcador, { x: number; y: number; z: number; rot: number }>> = {};
  const colliders: Box[] = [];
  let piso: THREE.Box3 | null = null;
  const tudo = new THREE.Box3();
  const ocultar: THREE.Object3D[] = [];

  root.traverse((o) => {
    const n = nomeBase(o.name);
    if (!n) return;
    if (n.startsWith('colisao')) {
      const b = new THREE.Box3().setFromObject(o);
      if (!b.isEmpty()) colliders.push({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z });
      ocultar.push(o);
      return;
    }
    if (n === 'piso' && !piso) {
      piso = new THREE.Box3().setFromObject(o);
      return;
    }
    if ((MARCADORES as readonly string[]).includes(n) && !achados[n as Marcador]) {
      const p = o.getWorldPosition(new THREE.Vector3());
      const e = new THREE.Euler().setFromQuaternion(o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ');
      achados[n as Marcador] = { x: p.x, y: p.y, z: p.z, rot: e.y };
      ocultar.push(o);
    }
  });
  for (const o of ocultar) o.visible = false;
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) tudo.expandByObject(o); });

  const area = (piso as THREE.Box3 | null) ?? tudo;
  const margem = piso ? 0.4 : 0.8;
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

  const layout: Layout = {
    origem: 'glb',
    room: { minX: area.min.x + margem, maxX: area.max.x - margem, minZ: area.min.z + margem, maxZ: area.max.z - margem },
    bayA: bay('elevador', d.bayA),
    bayB: bay('vaga-opalus', d.bayB),
    porta: pos('porta', d.porta),
    entrada: pos('entrada', d.entrada),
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
