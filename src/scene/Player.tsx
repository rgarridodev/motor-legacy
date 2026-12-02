import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import type { NearbyId } from '../game/store';
import { bayDoElevador, carBox, dentro, distToBox, useLayout } from '../game/layout';
import type { Box } from '../game/layout';
import { CARS_BY_ID, PROJECT_CAR } from '../game/data';
import { carDims } from './CarModel';

const SPEED = 4.2;
const RUN = 1.6;
const RADIUS = 0.35;
const CAM_OFFSET = new THREE.Vector3(0, 12.5, 10.5);

/** Posição do jogador compartilhada com o marcador de interação. */
export const playerPos = new THREE.Vector3(0, 0, 4);
export const markerTarget = { pos: new THREE.Vector3(), visible: false };

const keys = new Set<string>();

function hits(x: number, z: number, boxes: Box[]) {
  return boxes.some((b) => x > b.minX - RADIUS && x < b.maxX + RADIUS && z > b.minZ - RADIUS && z < b.maxZ + RADIUS);
}

export function Player() {
  const group = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Mesh>(null);
  const legR = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Mesh>(null);
  const armR = useRef<THREE.Mesh>(null);
  const heading = useRef(Math.PI);
  const walkT = useRef(0);
  const layoutAtual = useRef<string>('');
  /** Passagem por onde o mecânico saiu da última área. */
  const passagemUsada = useRef<string | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.add(e.code);
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const blur = () => keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    camera.position.copy(playerPos).add(CAM_OFFSET);
    camera.lookAt(playerPos);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [camera]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const g = group.current;
    if (!g) return;
    const state = useGame.getState();
    const layout = useLayout.getState().layout;
    const { room: ROOM, bayB: BAY_B, colliders, interact, entrada, origem, saidas, chegadas } = layout;
    // trocou a área ou a oficina: aparece na chegada da passagem usada, ou na entrada
    if (state.area !== layout.area) return;
    const chave = `${layout.area}:${origem}`;
    if (layoutAtual.current !== chave) {
      layoutAtual.current = chave;
      const chegada = (passagemUsada.current && chegadas[passagemUsada.current]) || entrada;
      playerPos.set(chegada.x, 0, chegada.z);
      passagemUsada.current = null;
      camera.position.copy(playerPos).add(CAM_OFFSET);
    }

    // carros também bloqueiam
    const boxes = [...colliders];
    const projDims = carDims(PROJECT_CAR);
    const projBox = carBox(BAY_B.x, BAY_B.z, BAY_B.rot, projDims.len, projDims.wid);
    boxes.push(projBox);
    const clientes = state.jobs.map((j) => {
      const bay = bayDoElevador(layout, j.elevador);
      const d = carDims(CARS_BY_ID[j.carId]);
      const box = carBox(bay.x, bay.z, bay.rot, d.len, d.wid);
      boxes.push(box);
      return { id: j.id, bay, box };
    });

    // movimento
    let mx = 0;
    let mz = 0;
    if (!state.panel && !state.transicao) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    }
    const moving = mx !== 0 || mz !== 0;
    if (moving) {
      const len = Math.hypot(mx, mz);
      const speed = SPEED * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : 1);
      const nx = playerPos.x + (mx / len) * speed * dt;
      const nz = playerPos.z + (mz / len) * speed * dt;
      const cx = THREE.MathUtils.clamp(nx, ROOM.minX, ROOM.maxX);
      const cz = THREE.MathUtils.clamp(nz, ROOM.minZ, ROOM.maxZ);
      if (!hits(cx, playerPos.z, boxes)) playerPos.x = cx;
      if (!hits(playerPos.x, cz, boxes)) playerPos.z = cz;

      // passagem para outra área
      const saida = saidas.find((sd) => dentro(playerPos.x, playerPos.z, sd.box));
      if (saida) {
        if (state.irPara(saida.passagem)) passagemUsada.current = saida.passagem;
        else {
          // fechada: dá um passo para trás
          playerPos.x -= (mx / len) * 1.2;
          playerPos.z -= (mz / len) * 1.2;
          keys.clear();
        }
      }

      const target = Math.atan2(mx, mz);
      let diff = target - heading.current;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      heading.current += diff * Math.min(1, dt * 14);
      walkT.current += dt * speed * 2.6;
    } else {
      walkT.current *= 0.85;
    }

    g.position.set(playerPos.x, 0, playerPos.z);
    g.rotation.y = heading.current;
    const swing = Math.sin(walkT.current) * (moving ? 0.7 : 0);
    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (armL.current) armL.current.rotation.x = -swing * 0.8;
    if (armR.current) armR.current.rotation.x = swing * 0.8;
    g.position.y = moving ? Math.abs(Math.sin(walkT.current)) * 0.05 : 0;

    // câmera
    const camTarget = playerPos.clone().add(CAM_OFFSET);
    const cx0 = (ROOM.minX + ROOM.maxX) / 2;
    const half = Math.max(0, (ROOM.maxX - ROOM.minX) / 2 - 4.5);
    camTarget.x = THREE.MathUtils.clamp(camTarget.x, cx0 - half, cx0 + half);
    camera.position.lerp(camTarget, Math.min(1, dt * 5));
    const look = new THREE.Vector3(camera.position.x - CAM_OFFSET.x, 0.8, camera.position.z - CAM_OFFSET.z);
    camera.lookAt(look);

    // o que está perto para interagir
    type Perto = { id: NearbyId; d: number; pos: THREE.Vector3; jobId: number | null };
    let best: Perto | null = null;
    const consider = (id: NearbyId, d: number, pos: THREE.Vector3, jobId: number | null = null) => {
      if (!best || d < best.d) best = { id, d, pos, jobId };
    };
    for (const c of clientes) {
      const d = distToBox(playerPos.x, playerPos.z, c.box);
      if (d < 1.7) consider('clientCar', d, new THREE.Vector3(c.bay.x, 2.4, c.bay.z), c.id);
    }
    if (distToBox(playerPos.x, playerPos.z, projBox) < 1.7) {
      consider('projectCar', distToBox(playerPos.x, playerPos.z, projBox), new THREE.Vector3(BAY_B.x, 2.3, BAY_B.z));
    }
    if (layout.cama) {
      const d = Math.hypot(playerPos.x - layout.cama.x, playerPos.z - layout.cama.z);
      if (d < 2.2) consider('cama', d - 1, new THREE.Vector3(layout.cama.x, 1.6, layout.cama.z));
    }
    for (const p of interact) {
      const d = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      if (d < p.r) consider(p.id, d - 0.5, new THREE.Vector3(p.x, p.markerY, p.z));
    }
    const found = best as Perto | null;
    state.setNearby(found?.id ?? null, found?.jobId ?? null);
    markerTarget.visible = !!found && !state.panel;
    if (found) markerTarget.pos.copy(found.pos);
  });

  const overall = '#2f5d8c';
  const skin = '#c98e62';
  return (
    <group ref={group}>
      {/* pernas (giram no quadril) */}
      {[
        { ref: legL, x: -0.13 },
        { ref: legR, x: 0.13 },
      ].map(({ ref, x }) => (
        <group key={x} position={[x, 0.78, 0]}>
          <mesh ref={ref} position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.2, 0.05, 0.2]} />
            <meshStandardMaterial color={overall} />
            <mesh position={[0, -0.38, 0]} castShadow>
              <boxGeometry args={[0.2, 0.72, 0.22]} />
              <meshStandardMaterial color={overall} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.74, 0.05]} castShadow>
              <boxGeometry args={[0.22, 0.12, 0.32]} />
              <meshStandardMaterial color="#2a1d14" />
            </mesh>
          </mesh>
        </group>
      ))}
      {/* tronco */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <boxGeometry args={[0.52, 0.7, 0.3]} />
        <meshStandardMaterial color={overall} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.2, 0.152]}>
        <planeGeometry args={[0.2, 0.14]} />
        <meshStandardMaterial color="#ff8a3d" />
      </mesh>
      {/* braços */}
      {[
        { ref: armL, x: -0.34 },
        { ref: armR, x: 0.34 },
      ].map(({ ref, x }) => (
        <group key={x} position={[x, 1.42, 0]}>
          <mesh ref={ref} castShadow>
            <boxGeometry args={[0.05, 0.05, 0.05]} />
            <meshStandardMaterial color={overall} />
            <mesh position={[0, -0.3, 0]} castShadow>
              <boxGeometry args={[0.15, 0.6, 0.17]} />
              <meshStandardMaterial color={overall} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.64, 0]}>
              <boxGeometry args={[0.13, 0.12, 0.14]} />
              <meshStandardMaterial color={skin} />
            </mesh>
          </mesh>
        </group>
      ))}
      {/* cabeça e boné */}
      <mesh position={[0, 1.68, 0]} castShadow>
        <boxGeometry args={[0.34, 0.36, 0.32]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.89, 0]} castShadow>
        <boxGeometry args={[0.37, 0.1, 0.35]} />
        <meshStandardMaterial color="#c0392b" />
      </mesh>
      <mesh position={[0, 1.86, 0.24]}>
        <boxGeometry args={[0.3, 0.03, 0.18]} />
        <meshStandardMaterial color="#c0392b" />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 1.71, 0.165]}>
          <boxGeometry args={[0.05, 0.05, 0.01]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
      ))}
    </group>
  );
}

/** Losango laranja que flutua sobre o que dá para usar. */
export function InteractMarker() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    m.visible = markerTarget.visible;
    m.position.set(markerTarget.pos.x, markerTarget.pos.y + Math.sin(clock.elapsedTime * 3) * 0.12, markerTarget.pos.z);
    m.rotation.y = clock.elapsedTime * 2;
  });
  return (
    <mesh ref={ref} visible={false}>
      <octahedronGeometry args={[0.22]} />
      <meshStandardMaterial color="#ff8a3d" emissive="#ff8a3d" emissiveIntensity={1.4} />
    </mesh>
  );
}

// Depuração no console (só em desenvolvimento): window.player.pos
if (import.meta.env?.DEV) (window as unknown as { player: object }).player = { pos: playerPos, keys };
