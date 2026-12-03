import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { oficinaAberta, useGame } from '../game/store';
import type { NearbyId } from '../game/store';
import { bayDoElevador, carBox, distToBox, useLayout } from '../game/layout';
import { aberturaEm } from '../game/blocos';
import type { Direcao } from '../game/blocos';
import type { Box } from '../game/layout';
import { CARS_BY_ID, PROJECT_CAR } from '../game/data';
import { carDims } from './CarModel';
import { PARTES_DA_CASA, deslocar, proximaParte } from '../game/casa';
import { transitoAgora } from '../game/transito';
import { moradoresNaRua } from '../game/moradores';
import { LUGARES, pontoDoLugar } from '../game/lugares';

const SPEED = 4.2;
const RUN = 1.6;
const RADIUS = 0.35;
/** Câmera: altura e distância no zoom 1, quanto gira por segundo e os limites do zoom. */
const CAM_ALTURA = 12.5;
const CAM_DIST = 10.5;
const CAM_GIRO = 1.8;
const ZOOM_MIN = 0.45;
const ZOOM_MAX = 1.7;
/** Estado da câmera orbital (setas): ângulo em volta do mecânico e zoom. 0 = olhando do sul. */
export const cameraOrbita = { giro: 0, zoom: 1 };

/** Posição do jogador compartilhada com o marcador de interação. */
export const playerPos = new THREE.Vector3(0, 0, 4);
export const markerTarget = { pos: new THREE.Vector3(), visible: false };

const keys = new Set<string>();

/** Posição da câmera: em volta do mecânico, no ângulo e no zoom das setas. */
function cameraAlvo(p: THREE.Vector3) {
  const { giro, zoom } = cameraOrbita;
  return new THREE.Vector3(p.x + Math.sin(giro) * CAM_DIST * zoom, CAM_ALTURA * zoom, p.z + Math.cos(giro) * CAM_DIST * zoom);
}

/** Uma caixa de colisão que o mecânico está ocupando agora (ex.: o portão fechou em cima dele). */
const ocupando = (bx: Box) => playerPos.x > bx.minX - RADIUS && playerPos.x < bx.maxX + RADIUS && playerPos.z > bx.minZ - RADIUS && playerPos.z < bx.maxZ + RADIUS;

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
  const { camera } = useThree();

  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.add(e.code);
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const blur = () => keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    camera.position.copy(cameraAlvo(playerPos));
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
    const { room: ROOM, bayB: BAY_B, colliders, interact, entrada, origem } = layout;
    // trocou de bloco (ou a oficina trocou de arquivo): aparece do outro lado da borda, ou na entrada
    if (state.area !== layout.area) return;
    const chave = `${layout.area}:${origem}`;
    if (layoutAtual.current !== chave) {
      layoutAtual.current = chave;
      const chegada = state.chegada ?? entrada;
      playerPos.set(
        THREE.MathUtils.clamp(chegada.x, ROOM.minX, ROOM.maxX),
        0,
        THREE.MathUtils.clamp(chegada.z, ROOM.minZ, ROOM.maxZ),
      );
      if (state.chegada) useGame.setState({ chegada: null });
      camera.position.copy(cameraAlvo(playerPos));
    }

    // carros também bloqueiam (por enquanto, só os da oficina)
    const naOficina = layout.area === 'oficina';
    const boxes = [...colliders];
    const projDims = carDims(PROJECT_CAR);
    const projBox = carBox(BAY_B.x, BAY_B.z, BAY_B.rot, projDims.len, projDims.wid);
    if (naOficina) boxes.push(projBox);
    // portões fechados e partes da casa ainda sujas também bloqueiam
    for (const p of layout.portoes) {
      const aberto = p.id === 'oficina' ? oficinaAberta(state.minutes) : state.portaoGaragem;
      if (!aberto && !ocupando(p.box)) boxes.push(p.box);
    }
    // carros andando na rua (se um parou em cima do mecânico, ele consegue sair)
    for (const c of transitoAgora.caixas) if (!ocupando(c)) boxes.push(c);
    // moradores parados na rua
    const vizinhos = moradoresNaRua(layout.area, Math.floor(state.minutes / 15) * 15, state.jobs.map((j) => j.moradorId));
    for (const m of vizinhos) {
      const bx = { minX: m.casa.x - 0.25, maxX: m.casa.x + 0.25, minZ: m.casa.z - 0.25, maxZ: m.casa.z + 0.25 };
      if (!ocupando(bx)) boxes.push(bx);
    }
    if (layout.deslocamento) {
      for (const parte of PARTES_DA_CASA) {
        if (state.casaLimpa.includes(parte.id)) continue;
        for (const c of parte.caixas) {
          const bx = deslocar(c, layout.deslocamento);
          if (!ocupando(bx)) boxes.push(bx);
        }
      }
    }
    const clientes = (naOficina ? state.jobs : []).map((j) => {
      const bay = bayDoElevador(layout, j.elevador);
      const d = carDims(CARS_BY_ID[j.carId]);
      const box = carBox(bay.x, bay.z, bay.rot, d.len, d.wid);
      boxes.push(box);
      return { id: j.id, bay, box };
    });

    // câmera nas setas: ← → giram, ↑ ↓ aproximam e afastam (nunca movem o mecânico)
    if (!state.panel) {
      if (keys.has('ArrowLeft')) cameraOrbita.giro -= CAM_GIRO * dt;
      if (keys.has('ArrowRight')) cameraOrbita.giro += CAM_GIRO * dt;
      if (keys.has('ArrowUp')) cameraOrbita.zoom = Math.max(ZOOM_MIN, cameraOrbita.zoom - 0.9 * dt);
      if (keys.has('ArrowDown')) cameraOrbita.zoom = Math.min(ZOOM_MAX, cameraOrbita.zoom + 0.9 * dt);
    }

    // movimento: só WASD, na direção da tela (W anda para onde a câmera olha)
    let sx = 0;
    let sz = 0;
    if (!state.panel && !state.transicao) {
      if (keys.has('KeyW')) sz -= 1;
      if (keys.has('KeyS')) sz += 1;
      if (keys.has('KeyA')) sx -= 1;
      if (keys.has('KeyD')) sx += 1;
    }
    const cg = Math.cos(cameraOrbita.giro);
    const sg = Math.sin(cameraOrbita.giro);
    const mx = sx * cg + sz * sg;
    const mz = -sx * sg + sz * cg;
    const moving = sx !== 0 || sz !== 0;
    if (moving) {
      const len = Math.hypot(mx, mz);
      const speed = SPEED * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : 1);
      const nx = playerPos.x + (mx / len) * speed * dt;
      const nz = playerPos.z + (mz / len) * speed * dt;
      const cx = THREE.MathUtils.clamp(nx, ROOM.minX, ROOM.maxX);
      const cz = THREE.MathUtils.clamp(nz, ROOM.minZ, ROOM.maxZ);
      if (!hits(cx, playerPos.z, boxes)) playerPos.x = cx;
      if (!hits(playerPos.x, cz, boxes)) playerPos.z = cz;

      // borda do bloco: atravessa para o vizinho se ali for uma abertura
      const BORDA = 0.05;
      let dir: Direcao | null = null;
      if (mx > 0.3 && playerPos.x >= ROOM.maxX - BORDA) dir = 'leste';
      else if (mx < -0.3 && playerPos.x <= ROOM.minX + BORDA) dir = 'oeste';
      else if (mz < -0.3 && playerPos.z <= ROOM.minZ + BORDA) dir = 'norte';
      else if (mz > 0.3 && playerPos.z >= ROOM.maxZ - BORDA) dir = 'sul';
      const coord = dir === 'norte' || dir === 'sul' ? playerPos.x : playerPos.z;
      if (dir && aberturaEm(layout.area, dir, coord) && !state.irPara(dir, playerPos.x, playerPos.z)) {
        // caminho fechado: dá um passo para trás
        playerPos.x -= (mx / len) * 1.2;
        playerPos.z -= (mz / len) * 1.2;
        keys.clear();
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
    camera.position.lerp(cameraAlvo(playerPos), Math.min(1, dt * 6));
    camera.lookAt(playerPos.x, 0.8, playerPos.z);

    // o que está perto para interagir
    type Perto = { id: NearbyId; d: number; pos: THREE.Vector3; jobId: number | null; alvo: string | null };
    let best: Perto | null = null;
    const consider = (id: NearbyId, d: number, pos: THREE.Vector3, jobId: number | null = null, alvo: string | null = null) => {
      if (!best || d < best.d) best = { id, d, pos, jobId, alvo };
    };
    for (const m of vizinhos) {
      const d = Math.hypot(playerPos.x - m.casa.x, playerPos.z - m.casa.z);
      if (d < 2) consider('morador', d - 0.3, new THREE.Vector3(m.casa.x, 2.35, m.casa.z), null, m.id);
    }
    for (const l of LUGARES) {
      if (l.bloco !== layout.area) continue;
      const p = pontoDoLugar(l);
      const d = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      if (d < 1.5) consider('lugar', d - 0.2, new THREE.Vector3(l.porta.x, 2.9, l.porta.z), null, l.id);
    }
    for (const c of clientes) {
      const d = distToBox(playerPos.x, playerPos.z, c.box);
      if (d < 1.7) consider('clientCar', d, new THREE.Vector3(c.bay.x, 2.4, c.bay.z), c.id);
    }
    if (naOficina && distToBox(playerPos.x, playerPos.z, projBox) < 1.7) {
      consider('projectCar', distToBox(playerPos.x, playerPos.z, projBox), new THREE.Vector3(BAY_B.x, 2.3, BAY_B.z));
    }
    if (layout.cama) {
      const d = Math.hypot(playerPos.x - layout.cama.x, playerPos.z - layout.cama.z);
      if (d < 2.2) consider('cama', d - 1, new THREE.Vector3(layout.cama.x, 1.6, layout.cama.z));
    }
    for (const p of layout.interruptores) {
      const d = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      if (d < 1.4) consider('interruptor', d - 0.4, new THREE.Vector3(p.x, 2, p.z));
    }
    const parte = layout.deslocamento ? proximaParte(state.casaLimpa) : null;
    if (parte && layout.deslocamento) {
      const px = parte.ponto.x + layout.deslocamento.x;
      const pz = parte.ponto.z + layout.deslocamento.z;
      const d = Math.hypot(playerPos.x - px, playerPos.z - pz);
      if (d < 1.8) consider('limpeza', d - 0.4, new THREE.Vector3(px, 1.8, pz));
    }
    for (const p of interact) {
      const d = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      if (d < p.r) consider(p.id, d - 0.5, new THREE.Vector3(p.x, p.markerY, p.z));
    }
    const found = best as Perto | null;
    state.setNearby(found?.id ?? null, found?.jobId ?? null, found?.alvo ?? null);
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
if (import.meta.env?.DEV) (window as unknown as { player: object }).player = { pos: playerPos, keys, camera: cameraOrbita };
