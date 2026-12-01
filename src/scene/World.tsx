import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { useLayout } from '../game/layout';
import { CARS_BY_ID, PROJECT_CAR, projectStats } from '../game/data';
import { CarModel } from './CarModel';
import { Garage } from './Garage';
import { InteractMarker, Player } from './Player';

function GameClock() {
  useFrame((_, dt) => useGame.getState().tick(Math.min(dt, 0.1)));
  return null;
}

/** Carro do cliente: entra de frente, vindo da rua até o elevador. */
function ClientCar() {
  const job = useGame((s) => s.job);
  if (!job) return null;
  return <ArrivingCar key={job.id} carId={job.carId} />;
}

function ArrivingCar({ carId }: { carId: string }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  const bayA = useLayout((s) => s.layout.bayA);
  const porta = useLayout((s) => s.layout.porta);
  useFrame((_, dt) => {
    if (!ref.current) return;
    t.current = Math.min(1, t.current + dt / 2.6);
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
  return (
    <>
      <GameClock />
      <Garage />
      <ClientCar />
      <ProjectCar />
      <Player />
      <InteractMarker />
    </>
  );
}
