import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { bayDoElevador, useLayout } from '../game/layout';
import { CARS_BY_ID, PROJECT_CAR, projectStats } from '../game/data';
import { CarModel } from './CarModel';
import { BlocoAtual } from './Garage';
import { InteractMarker, Player } from './Player';
import { Transito } from './Transito';
import { Moradores } from './Moradores';

function GameClock() {
  useFrame((_, dt) => useGame.getState().tick(Math.min(dt, 0.1)));
  return null;
}

/** Carros dos clientes, um em cada elevador: entram de frente, vindo da rua. */
function ClientCars() {
  const jobs = useGame((s) => s.jobs);
  return <>{jobs.map((j) => <ArrivingCar key={j.id} jobId={j.id} carId={j.carId} elevador={j.elevador} />)}</>;
}

/** Carros que já terminaram de entrar: ao voltar para a oficina, eles já estão no elevador. */
const jaEntraram = new Set<number>();

function ArrivingCar({ jobId, carId, elevador }: { jobId: number; carId: string; elevador: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(jaEntraram.has(jobId) ? 1 : 0);
  const bayA = useLayout((s) => bayDoElevador(s.layout, elevador));
  const porta = useLayout((s) => s.layout.porta);
  useFrame((_, dt) => {
    if (!ref.current) return;
    t.current = Math.min(1, t.current + dt / 2.6);
    if (t.current >= 1) jaEntraram.add(jobId);
    const e = 1 - Math.pow(1 - t.current, 3);
    ref.current.position.x = THREE.MathUtils.lerp(porta.x, bayA.x, e);
    ref.current.position.z = THREE.MathUtils.lerp(porta.z, bayA.z, e);
  });
  return (
    <group ref={ref} position={[porta.x, 0, porta.z]} rotation={[0, bayA.rot, 0]}>
      <CarModel car={CARS_BY_ID[carId]} />
    </group>
  );
}

function ProjectCar() {
  const owned = useGame((s) => s.project.owned);
  const paint = useGame((s) => s.project.paint);
  const stats = projectStats(owned);
  const has = (id: string) => owned.includes(id);
  const bayB = useLayout((s) => s.layout.bayB);
  return (
    <group position={[bayB.x, 0, bayB.z]} rotation={[0, bayB.rot, 0]}>
      <CarModel
        car={PROJECT_CAR}
        look={{
          paint,
          finish: has('pintura_nova') ? 'gloss' : has('lataria') ? 'primer' : 'rust',
          semRodas: !has('freios_rev'),
          faroisAcesos: has('chicote'),
          rebaixa: stats.rebaixa,
          rodasEsportivas: has('rodas'),
          aerofolio: has('kit_aero'),
        }}
      />
    </group>
  );
}

export function World() {
  // os carros da oficina só aparecem quando a oficina já está montada (o layout dela carregou)
  const area = useLayout((s) => s.layout.area);
  return (
    <>
      <GameClock />
      <BlocoAtual />
      <Transito />
      <Moradores />
      {area === 'oficina' && <ClientCars />}
      {area === 'oficina' && <ProjectCar />}
      <Player />
      <InteractMarker />
    </>
  );
}
