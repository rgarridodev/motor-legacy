import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { CARS_BY_ID, PROJECT_CAR, projectStats } from '../game/data';
import { CORRIDAS_BY_ID } from '../game/corridas';
import { CarModel } from '../scene/CarModel';
import {
  DIST, IDLE, LAUNCH_MAX, LAUNCH_MIN, REDLINE, launch, makeRacer, raceMsg, shift, stepRacer, useRace,
} from './sim';
import type { Racer } from './sim';

const LANE_PLAYER = -1.7;
const LANE_AI = 1.7;
const ROAD_LEN = 760;
const COUNT_STEP = 0.8;

/** Gerador pseudoaleatório fixo, para a avenida ser sempre igual. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function useWindowsTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#15171c'; g.fillRect(0, 0, 64, 128);
    const r = seeded(7);
    for (let y = 6; y < 128; y += 14) {
      for (let x = 5; x < 64; x += 14) {
        const lit = r() < 0.35;
        g.fillStyle = lit ? (r() < 0.5 ? '#ffd98a' : '#cfe3ff') : '#22252c';
        g.fillRect(x, y, 8, 8);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

function useCheckerTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 32;
    const g = c.getContext('2d')!;
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4';
      g.fillRect(x * 16, y * 16, 16, 16);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

function Avenue() {
  const windows = useWindowsTexture();
  const checker = useCheckerTexture();
  const buildings = useMemo(() => {
    const r = seeded(42);
    const list: { x: number; z: number; w: number; d: number; h: number }[] = [];
    for (const side of [-1, 1]) {
      let z = 30;
      while (z > -ROAD_LEN + 60) {
        const d = 10 + r() * 14;
        const w = 8 + r() * 8;
        list.push({ x: side * (12 + w / 2 + r() * 3), z: z - d / 2, w, d, h: 6 + r() * 26 });
        z -= d + 1 + r() * 4;
      }
    }
    return list;
  }, []);
  const lamps = useMemo(() => Array.from({ length: Math.floor(ROAD_LEN / 30) }, (_, i) => 20 - i * 30), []);
  const dashes = useMemo(() => Array.from({ length: Math.floor(ROAD_LEN / 8) }, (_, i) => 30 - i * 8), []);

  return (
    <group>
      <color attach="background" args={['#0b1020']} />
      <fog attach="fog" args={['#0b1020', 40, 190]} />
      <hemisphereLight args={['#7d8fc0', '#2a2a33', 1.1]} />
      <directionalLight position={[-20, 30, 10]} intensity={0.5} color="#9fb4ff" />
      <ambientLight intensity={0.25} />

      {/* asfalto e calçadas */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -ROAD_LEN / 2 + 40]}>
        <planeGeometry args={[14, ROAD_LEN]} />
        <meshStandardMaterial color="#2a2c31" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[s * 10, 0.08, -ROAD_LEN / 2 + 40]}>
          <planeGeometry args={[6, ROAD_LEN]} />
          <meshStandardMaterial color="#4a4b4f" roughness={0.95} />
        </mesh>
      ))}
      {dashes.map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, z]}>
          <planeGeometry args={[0.18, 3.5]} />
          <meshStandardMaterial color="#e8e2c8" emissive="#e8e2c8" emissiveIntensity={0.15} />
        </mesh>
      ))}

      {/* largada e chegada */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[12, 0.5]} />
        <meshStandardMaterial color="#f4f4f4" emissive="#ffffff" emissiveIntensity={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -DIST]}>
        <planeGeometry args={[12, 1.5]} />
        <meshStandardMaterial map={checker} emissive="#ffffff" emissiveMap={checker} emissiveIntensity={0.3} />
      </mesh>
      <group position={[0, 0, -DIST]}>
        {[-6.5, 6.5].map((x) => (
          <mesh key={x} position={[x, 3, 0]}>
            <boxGeometry args={[0.3, 6, 0.3]} />
            <meshStandardMaterial color="#888" metalness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 6, 0]}>
          <boxGeometry args={[13.3, 1, 0.2]} />
          <meshStandardMaterial map={checker} emissive="#ffffff" emissiveMap={checker} emissiveIntensity={0.5} />
        </mesh>
      </group>

      {/* postes */}
      {lamps.map((z) => [-1, 1].map((s) => (
        <group key={`${z}${s}`} position={[s * 7.6, 0, z]}>
          <mesh position={[0, 3.5, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 7, 8]} />
            <meshStandardMaterial color="#3a3d44" />
          </mesh>
          <mesh position={[-s * 0.9, 7, 0]}>
            <boxGeometry args={[1.8, 0.1, 0.12]} />
            <meshStandardMaterial color="#3a3d44" />
          </mesh>
          <mesh position={[-s * 1.6, 6.9, 0]}>
            <boxGeometry args={[0.6, 0.12, 0.35]} />
            <meshStandardMaterial color="#ffd27a" emissive="#ffc35a" emissiveIntensity={3} />
          </mesh>
          {/* poça de luz no chão */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-s * 2.2, 0.02, 0]}>
            <circleGeometry args={[4, 24]} />
            <meshBasicMaterial color="#ffcf73" transparent opacity={0.09} depthWrite={false} />
          </mesh>
        </group>
      )))}

      {/* prédios */}
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]}>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial
            color="#2a2d35"
            map={windows}
            emissive="#ffffff"
            emissiveMap={windows}
            emissiveIntensity={0.55}
            roughness={0.9}
          />
        </mesh>
      ))}
    </group>
  );
}

export function RaceScene() {
  const corridaId = useGame((s) => s.corridaId)!;
  const owned = useGame((s) => s.project.owned);
  const paint = useGame((s) => s.project.paint);
  const corrida = CORRIDAS_BY_ID[corridaId];
  const stats = projectStats(owned);
  const { camera } = useThree();

  const sim = useRef<{ player: Racer; ai: Racer; t: number; phaseT: number; preRpm: number; aiShiftAt: number }>(null!);
  if (!sim.current) {
    sim.current = {
      player: makeRacer(stats.cv, stats.peso, stats.aderencia),
      ai: makeRacer(corrida.cv, corrida.peso, corrida.aderencia),
      t: 0, phaseT: 0, preRpm: IDLE, aiShiftAt: 0.9,
    };
  }
  const playerRef = useRef<THREE.Group>(null);
  const aiRef = useRef<THREE.Group>(null);

  useEffect(() => {
    useRace.setState({ phase: 'pre', lights: 0, rpm: IDLE, gear: 0, kmh: 0, playerX: 0, aiX: 0, msg: null, result: null, hold: false, shiftQueued: false });
    const isGas = (c: string) => c === 'Space' || c === 'ArrowUp' || c === 'KeyW';
    const down = (e: KeyboardEvent) => {
      if (!isGas(e.code)) return;
      e.preventDefault();
      if (e.repeat) return;
      const ph = useRace.getState().phase;
      if (ph === 'racing') useRace.setState({ shiftQueued: true });
      else useRace.setState({ hold: true });
    };
    const up = (e: KeyboardEvent) => { if (isGas(e.code)) useRace.setState({ hold: false }); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = sim.current;
    const hud = useRace.getState();
    let phase = hud.phase;
    let lights = hud.lights;

    // antes da verde: segurar para encher o giro
    if (phase === 'pre' || phase === 'countdown') {
      s.preRpm += (hud.hold ? 5200 : -4200) * dt;
      if (s.preRpm > REDLINE) s.preRpm = REDLINE - 400 * Math.random();
      s.preRpm = Math.max(IDLE, s.preRpm);
      s.phaseT += dt;
      if (phase === 'pre' && s.phaseT > 1.6) { phase = 'countdown'; s.phaseT = 0; }
      if (phase === 'countdown') {
        lights = Math.min(4, 1 + Math.floor(s.phaseT / COUNT_STEP));
        if (lights === 4) {
          phase = 'racing';
          const lp = launch(s.player, s.preRpm);
          raceMsg(lp === 'perfeita' ? 'LARGADA PERFEITA' : lp === 'afogou' ? 'AFOGOU! Giro baixo' : 'PATINOU! Giro alto', lp === 'perfeita' ? 'good' : 'bad');
          // a IA larga bem conforme a habilidade
          const r = Math.random();
          launch(s.ai, r < corrida.habilidade ? (LAUNCH_MIN + LAUNCH_MAX) / 2 : r < (1 + corrida.habilidade) / 2 ? LAUNCH_MIN - 600 : LAUNCH_MAX + 600);
          s.aiShiftAt = 0.93 - (1 - corrida.habilidade) * (0.05 + Math.random() * 0.2);
        }
      }
      useRace.setState({ phase, lights, rpm: s.preRpm });
    }

    if (phase === 'racing' || phase === 'done') {
      s.t += dt;
      if (phase === 'racing' && hud.shiftQueued) {
        const q = shift(s.player);
        if (q) raceMsg(q === 'perfeita' ? 'TROCA PERFEITA' : q === 'boa' ? 'Troca boa' : 'CEDO DEMAIS', q === 'perfeita' ? 'good' : q === 'boa' ? 'info' : 'bad');
        useRace.setState({ shiftQueued: false });
      }
      const wasLimiter = s.player.onLimiter;
      stepRacer(s.player, dt, s.t);
      if (wasLimiter === 0 && s.player.onLimiter > 0 && s.player.gear < 4) raceMsg('NO CORTE! Troca!', 'bad');

      // IA troca quando chega no giro dela
      if (s.ai.rpm / REDLINE >= s.aiShiftAt && s.ai.shiftT <= 0) {
        if (shift(s.ai)) {
          s.ai.shiftT = 0.14 + (1 - corrida.habilidade) * 0.28;
          s.aiShiftAt = 0.93 - (1 - corrida.habilidade) * (0.05 + Math.random() * 0.2);
        }
      }
      stepRacer(s.ai, dt, s.t);

      if (phase === 'racing' && s.player.finished !== null && (s.ai.finished !== null || s.t > s.player.finished + 4)) {
        const tempoAi = s.ai.finished ?? s.t + (DIST - s.ai.x) / Math.max(s.ai.v, 1);
        useRace.setState({
          phase: 'done',
          result: { venceu: s.player.finished < tempoAi, tempo: s.player.finished, tempoAi, topKmh: s.player.topSpeed * 3.6 },
        });
      }
      useRace.setState({
        rpm: s.player.rpm, gear: s.player.gear, kmh: s.player.v * 3.6, playerX: s.player.x, aiX: s.ai.x,
      });
    }

    // carros e câmera
    if (playerRef.current) {
      playerRef.current.position.z = -s.player.x;
      playerRef.current.rotation.x = phase === 'racing' && s.player.v < 20 ? -0.02 : 0;
    }
    if (aiRef.current) aiRef.current.position.z = -s.ai.x;
    const shake = phase === 'pre' || phase === 'countdown' ? (s.preRpm / REDLINE) * 0.015 : Math.min(0.02, s.player.v / 3000);
    const target = new THREE.Vector3(LANE_PLAYER + 0.4, 2.3 + (Math.random() - 0.5) * shake, -s.player.x + 8.2);
    camera.position.lerp(target, Math.min(1, dt * 6));
    camera.lookAt(LANE_PLAYER + 0.9, 0.9, -s.player.x - 14);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = THREE.MathUtils.lerp(cam.fov, 52 + Math.min(18, s.player.v * 0.35), Math.min(1, dt * 3));
    cam.updateProjectionMatrix();
  });

  return (
    <>
      <Avenue />
      <group ref={playerRef} position={[LANE_PLAYER, 0, 0]} rotation={[0, Math.PI, 0]}>
        <pointLight position={[1.7, 5, 2]} intensity={40} distance={16} color="#ffe2b0" />
        <CarModel
          car={PROJECT_CAR}
          look={{
            paint,
            finish: owned.includes('pintura_nova') ? 'gloss' : 'primer',
            rebaixa: stats.rebaixa,
            rodasEsportivas: owned.includes('rodas'),
            aerofolio: owned.includes('kit_aero'),
          }}
        />
      </group>
      <group ref={aiRef} position={[LANE_AI, 0, 0]} rotation={[0, Math.PI, 0]}>
        <CarModel car={{ ...CARS_BY_ID[corrida.carId], cor: corrida.cor }} look={{ aerofolio: corrida.chefe, rodasEsportivas: true, rebaixa: 0.05 }} />
      </group>
    </>
  );
}
