// Exporta a oficina feita em código como .glb, já com os marcadores e as caixas de colisão,
// para servir de ponto de partida de uma oficina nova. Uso: abra o jogo com ?exportar na URL.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { DEFAULT_LAYOUT } from '../game/layout';

/** A oficina padrão se registra aqui quando aparece na tela. */
export const oficinaPadrao: { atual: THREE.Object3D | null } = { atual: null };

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

/** Gera o .glb da oficina padrão com marcadores e colisões. */
export async function gerarOficinaGlb(): Promise<ArrayBuffer> {
  const origem = oficinaPadrao.atual;
  if (!origem) throw new Error('A oficina padrão não está na tela.');
  const cena = new THREE.Group();
  cena.name = 'oficina';
  cena.add(origem.clone(true));

  const d = DEFAULT_LAYOUT;
  cena.add(marcador('entrada', d.entrada.x, d.entrada.z, Math.PI, '#3dff7a'));
  cena.add(marcador('elevador', d.bayA.x, d.bayA.z, d.bayA.rot, '#ff8a3d'));
  cena.add(marcador('porta', d.porta.x, d.porta.z, d.bayA.rot, '#ff8a3d'));
  cena.add(marcador('vaga-opalus', d.bayB.x, d.bayB.z, d.bayB.rot, '#ff3d6e'));
  for (const p of d.interact) {
    const nome = p.id === 'computer' ? 'computador' : p.id === 'shelf' ? 'prateleira' : 'ponto';
    cena.add(marcador(nome, p.x, p.z, 0, '#4fb3e8'));
  }
  const matColisao = new THREE.MeshStandardMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.35 });
  d.colliders.forEach((b, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.maxX - b.minX, 1.5, b.maxZ - b.minZ), matColisao);
    m.name = `colisao-${i + 1}`;
    m.position.set((b.minX + b.maxX) / 2, 0.75, (b.minZ + b.maxZ) / 2);
    cena.add(m);
  });

  return (await new GLTFExporter().parseAsync(cena, { binary: true })) as ArrayBuffer;
}

/** Baixa o .glb gerado (vai para a pasta Downloads do navegador). */
export async function exportarOficinaPadrao() {
  const glb = await gerarOficinaGlb();
  const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'oficina.glb';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Teste de ida e volta: gera o .glb, lê de novo e extrai os marcadores. */
async function testarIdaEVolta() {
  const [{ GLTFLoader }, { extrairLayout }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('./OficinaGlb'),
  ]);
  const glb = await gerarOficinaGlb();
  const gltf = await new GLTFLoader().parseAsync(glb, '');
  return { bytes: glb.byteLength, ...extrairLayout(gltf.scene) };
}

// Depuração no console (só em desenvolvimento)
if (import.meta.env?.DEV) (window as unknown as { oficina: object }).oficina = { gerarOficinaGlb, testarIdaEVolta };
