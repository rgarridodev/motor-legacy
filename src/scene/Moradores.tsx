// Moradores parados perto de casa durante o dia e as portas dos lugares do bairro.
// Chegando perto, o morador vira para o mecânico e o nome aparece em cima da cabeça.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { useLayout } from '../game/layout';
import { moradoresNaRua } from '../game/moradores';
import type { Morador } from '../game/moradores';
import { LUGARES } from '../game/lugares';
import type { Lugar } from '../game/lugares';
import { playerPos } from './Player';

function useEtiqueta(texto: string) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const g = c.getContext('2d')!;
    g.font = '700 46px Arial, sans-serif';
    const w = Math.min(500, g.measureText(texto).width + 44);
    g.fillStyle = 'rgba(22, 24, 28, 0.85)';
    g.beginPath();
    g.roundRect((512 - w) / 2, 10, w, 76, 20);
    g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texto, 256, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [texto]);
}

function Vizinho({ m }: { m: Morador }) {
  const corpo = useRef<THREE.Group>(null);
  const nome = useRef<THREE.Sprite>(null);
  const giro = useRef(m.casa.rot ?? 0);
  const etiqueta = useEtiqueta(m.nome);
  const fase = useMemo(() => (m.id.charCodeAt(0) % 7) * 0.9, [m.id]);
  const [camisa, calca, pele] = m.visual;
  const farda = m.id === 'lucia' || m.id === 'tavares';

  useFrame(({ clock }, dt) => {
    const g = corpo.current;
    if (!g) return;
    const dx = playerPos.x - m.casa.x;
    const dz = playerPos.z - m.casa.z;
    const perto = Math.hypot(dx, dz) < 4;
    // vira para o mecânico quando ele chega perto; senão, volta a olhar para onde estava
    const alvo = perto ? Math.atan2(dx, dz) : (m.casa.rot ?? 0);
    let diff = alvo - giro.current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    giro.current += diff * Math.min(1, dt * 5);
    g.rotation.y = giro.current;
    // respiração
    g.scale.y = 1 + Math.sin(clock.elapsedTime * 1.6 + fase) * 0.012;
    if (nome.current) nome.current.visible = perto;
  });

  return (
    <group position={[m.casa.x, 0, m.casa.z]}>
      <group ref={corpo}>
        {[-0.13, 0.13].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.42, 0]} castShadow><boxGeometry args={[0.2, 0.74, 0.22]} /><meshStandardMaterial color={calca} roughness={0.85} /></mesh>
            <mesh position={[x, 0.05, 0.05]}><boxGeometry args={[0.22, 0.1, 0.32]} /><meshStandardMaterial color="#2a1d14" /></mesh>
          </group>
        ))}
        <mesh position={[0, 1.12, 0]} castShadow><boxGeometry args={[0.5, 0.7, 0.3]} /><meshStandardMaterial color={camisa} roughness={0.8} /></mesh>
        {[-0.33, 0.33].map((x) => (
          <group key={x}>
            <mesh position={[x, 1.12, 0]} castShadow><boxGeometry args={[0.14, 0.6, 0.16]} /><meshStandardMaterial color={camisa} roughness={0.8} /></mesh>
            <mesh position={[x, 0.77, 0]}><boxGeometry args={[0.12, 0.12, 0.13]} /><meshStandardMaterial color={pele} /></mesh>
          </group>
        ))}
        <mesh position={[0, 1.67, 0]} castShadow><boxGeometry args={[0.33, 0.35, 0.31]} /><meshStandardMaterial color={pele} roughness={0.7} /></mesh>
        {/* cabelo, ou o quepe da farda */}
        <mesh position={[0, 1.86, -0.02]}><boxGeometry args={[0.35, 0.08, 0.34]} /><meshStandardMaterial color={farda ? '#1a2236' : '#2a2018'} /></mesh>
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 1.7, 0.16]}><boxGeometry args={[0.05, 0.05, 0.01]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
        ))}
      </group>
      <sprite ref={nome} position={[0, 2.25, 0]} scale={[1.9, 0.36, 1]} visible={false}>
        <spriteMaterial map={etiqueta} depthTest={false} transparent />
      </sprite>
    </group>
  );
}

/** Porta na fachada: folha escura com batente claro. */
function Porta({ l }: { l: Lugar }) {
  const rot = l.porta.dir === 'sul' ? 0 : l.porta.dir === 'norte' ? Math.PI : l.porta.dir === 'leste' ? Math.PI / 2 : -Math.PI / 2;
  return (
    <group position={[l.porta.x, 0, l.porta.z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 1.2, 0.03]}><planeGeometry args={[1.6, 2.4]} /><meshStandardMaterial color="#e8e2d0" /></mesh>
      <mesh position={[0, 1.13, 0.04]}><planeGeometry args={[1.3, 2.25]} /><meshStandardMaterial color="#3a2a1e" roughness={0.7} /></mesh>
      <mesh position={[0.45, 1.1, 0.05]}><planeGeometry args={[0.08, 0.08]} /><meshStandardMaterial color="#d9b44a" metalness={0.8} /></mesh>
    </group>
  );
}

export function Moradores() {
  const area = useLayout((s) => s.layout.area);
  const origem = useLayout((s) => s.layout.origem);
  // a lista muda a cada 15 minutos de jogo (sai e volta para casa) ou quando um carro chega na oficina
  const quarto = useGame((s) => Math.floor(s.minutes / 15));
  const ocupados = useGame((s) => s.jobs.map((j) => j.moradorId).join(','));
  const lista = useMemo(() => moradoresNaRua(area, quarto * 15, ocupados.split(',')), [area, quarto, ocupados]);
  // as portas e as posições valem para os blocos feitos em código (e para o entorno da oficina)
  if (origem === 'glb' && area !== 'oficina') return null;
  return (
    <>
      {lista.map((m) => <Vizinho key={m.id} m={m} />)}
      {LUGARES.filter((l) => l.bloco === area).map((l) => <Porta key={l.id} l={l} />)}
    </>
  );
}
