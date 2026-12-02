// Exporta o bloco feito em código onde o mecânico está como .glb, já com os marcadores e as caixas
// de colisão, para servir de ponto de partida de um bloco novo. Uso: abra o jogo com ?exportar na URL.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { useLayout } from '../game/layout';
import type { Box } from '../game/layout';
import { BLOCOS_BY_ID } from '../game/blocos';
import { murosDeBorda } from '../game/entorno';

/** O bloco na tela se registra aqui quando aparece. */
export const blocoNaTela: { atual: THREE.Object3D | null } = { atual: null };

function marcador(nome: string, x: number, z: number, rot: number, cor: string) {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const mat = new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 20), mat);
  base.position.y = 0.03;
  base.name = `${nome}-base`;
  // seta apontando para +z local (para onde o carro aponta)
  const seta = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 12), mat);
  seta.rotation.x = Math.PI / 2;
  seta.position.set(0, 0.25, 0.35);
  seta.name = `${nome}-seta`;
  g.add(base, seta);
  return g;
}

/** Gera o .glb do bloco na tela (feito em código) com marcadores e colisões. */
export async function gerarBlocoGlb(): Promise<ArrayBuffer> {
  const origem = blocoNaTela.atual;
  const d = useLayout.getState().layout;
  if (!origem || d.origem !== 'padrao') throw new Error('O bloco feito em código não está na tela.');
  const cena = new THREE.Group();
  cena.name = d.area;
  cena.add(origem.clone(true));

  cena.add(marcador('entrada', d.entrada.x, d.entrada.z, Math.PI, '#3dff7a'));
  if (d.area === 'oficina') {
    d.elevadores.forEach((b, i) => cena.add(marcador(i ? `elevador-${i + 1}` : 'elevador', b.x, b.z, b.rot, '#ff8a3d')));
    cena.add(marcador('porta', d.porta.x, d.porta.z, d.elevadores[0].rot, '#ff8a3d'));
    cena.add(marcador('vaga-opalus', d.bayB.x, d.bayB.z, d.bayB.rot, '#ff3d6e'));
    if (d.cama) cena.add(marcador('cama', d.cama.x, d.cama.z, d.cama.rot, '#b07ae0'));
  }
  for (const p of d.interact) {
    const nome = p.id === 'computer' ? 'computador' : p.id === 'shelf' ? 'prateleira' : 'ponto';
    cena.add(marcador(nome, p.x, p.z, 0, '#4fb3e8'));
  }
  const matColisao = new THREE.MeshStandardMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.35 });
  const caixa = (nome: string, b: Box, mat: THREE.Material, h = 1.5) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.maxX - b.minX, h, b.maxZ - b.minZ), mat);
    m.name = nome;
    m.position.set((b.minX + b.maxX) / 2, h / 2, (b.minZ + b.maxZ) / 2);
    cena.add(m);
  };
  // as colisões das bordas o jogo põe sozinho: não vão para o arquivo
  const bordas = new Set(murosDeBorda(d.area).map((m) => JSON.stringify(m.box)));
  d.colliders.filter((b) => !bordas.has(JSON.stringify(b))).forEach((b, i) => caixa(`colisao-${i + 1}`, b, matColisao));
  caixa('limite', d.room, new THREE.MeshStandardMaterial({ color: '#4fb3e8', transparent: true, opacity: 0.08 }), 0.05);

  return (await new GLTFExporter().parseAsync(cena, { binary: true })) as ArrayBuffer;
}

/** Baixa o .glb gerado (vai para a pasta Downloads do navegador). */
export async function exportarBlocoAtual() {
  const glb = await gerarBlocoGlb();
  const area = useLayout.getState().layout.area;
  const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = BLOCOS_BY_ID[area]?.arquivo ?? `bloco-${area}.glb`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Teste de ida e volta: gera o .glb, lê de novo e extrai os marcadores. */
async function testarIdaEVolta() {
  const [{ GLTFLoader }, { extrairLayout }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('./OficinaGlb'),
  ]);
  const glb = await gerarBlocoGlb();
  const gltf = await new GLTFLoader().parseAsync(glb, '');
  return { bytes: glb.byteLength, ...extrairLayout(gltf.scene, useLayout.getState().layout.area) };
}

// Depuração no console (só em desenvolvimento)
if (import.meta.env?.DEV) (window as unknown as { bloco: object }).bloco = { gerarBlocoGlb, testarIdaEVolta };
