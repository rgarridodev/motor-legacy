import { Suspense, useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { modelUrl } from '../game/data';
import type { BodyType, CarDef } from '../game/data';

export interface CarLook {
  /** Cor da lataria (ignorada em modelos .glb, por enquanto). */
  paint?: string;
  finish?: 'gloss' | 'rust' | 'primer';
  rebaixa?: number;
  rodasEsportivas?: boolean;
  aerofolio?: boolean;
  semRodas?: boolean;
  faroisAcesos?: boolean;
}

interface Dims {
  len: number; wid: number; clearance: number; bodyH: number;
  cabinLen: number; cabinH: number; cabinZ: number; cabinWid: number;
  wheelR: number; wheelBase: number;
}

const DIMS: Record<BodyType, Omit<Dims, 'len'>> = {
  hatch: { wid: 1.72, clearance: 0.3, bodyH: 0.62, cabinLen: 2.05, cabinH: 0.58, cabinZ: -0.35, cabinWid: 1.52, wheelR: 0.31, wheelBase: 0.72 },
  sedan: { wid: 1.78, clearance: 0.3, bodyH: 0.6, cabinLen: 2.3, cabinH: 0.55, cabinZ: -0.15, cabinWid: 1.56, wheelR: 0.32, wheelBase: 0.78 },
  pickup: { wid: 1.86, clearance: 0.48, bodyH: 0.75, cabinLen: 2.1, cabinH: 0.7, cabinZ: 0.55, cabinWid: 1.66, wheelR: 0.4, wheelBase: 0.9 },
  classic: { wid: 1.8, clearance: 0.24, bodyH: 0.56, cabinLen: 2.0, cabinH: 0.5, cabinZ: -0.35, cabinWid: 1.56, wheelR: 0.32, wheelBase: 0.85 },
  van: { wid: 1.74, clearance: 0.32, bodyH: 1.0, cabinLen: 3.5, cabinH: 0.6, cabinZ: -0.2, cabinWid: 1.64, wheelR: 0.33, wheelBase: 0.72 },
  beetle: { wid: 1.58, clearance: 0.3, bodyH: 0.55, cabinLen: 1.9, cabinH: 0.62, cabinZ: -0.1, cabinWid: 1.3, wheelR: 0.32, wheelBase: 0.72 },
};

export const carDims = (car: CarDef): Dims => ({ ...DIMS[car.tipo], len: car.comprimento });

// ------------------------------------------------------------ Modelo real (.glb)

type Avail = 'checking' | 'yes' | 'no';
const availCache = new Map<string, Avail>();

/** Confere se public/models/<id>.glb existe (o servidor do Vite devolve HTML quando não existe). */
export function useModelAvailable(url: string): Avail {
  const [state, setState] = useState<Avail>(() => availCache.get(url) ?? 'checking');
  useEffect(() => {
    if (availCache.get(url) && availCache.get(url) !== 'checking') return;
    let alive = true;
    fetch(url, { method: 'HEAD' })
      .then((r) => {
        const type = r.headers.get('content-type') ?? '';
        const ok = r.ok && !type.includes('text/html');
        availCache.set(url, ok ? 'yes' : 'no');
        if (alive) setState(ok ? 'yes' : 'no');
      })
      .catch(() => { availCache.set(url, 'no'); if (alive) setState('no'); });
    return () => { alive = false; };
  }, [url]);
  return state;
}

function GlbCar({ url, car }: { url: string; car: CarDef }) {
  const { scene } = useGLTF(url);
  const object = useMemo(() => {
    const clone = scene.clone(true);
    clone.rotation.y = car.modeloRotY ?? 0;
    clone.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(clone);
    const size = bbox.getSize(new THREE.Vector3());
    const scale = car.comprimento / Math.max(size.x, size.z);
    const holder = new THREE.Group();
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    const center = bbox.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -bbox.min.y, -center.z);
    holder.add(clone);
    holder.scale.setScalar(scale);
    return holder;
  }, [scene, car]);
  return <primitive object={object} />;
}

// ------------------------------------------------------------ Carro provisório

function Wheel({ r, x, z, esportiva }: { r: number; x: number; z: number; esportiva?: boolean }) {
  const rr = esportiva ? r * 1.08 : r;
  return (
    <group position={[x, rr, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[rr, rr, esportiva ? 0.27 : 0.22, 24]} />
        <meshStandardMaterial color="#141414" roughness={0.9} />
      </mesh>
      <mesh position={[0, x > 0 ? 0.02 : -0.02, 0]}>
        <cylinderGeometry args={[rr * (esportiva ? 0.72 : 0.6), rr * (esportiva ? 0.72 : 0.6), esportiva ? 0.28 : 0.23, 18]} />
        <meshStandardMaterial color={esportiva ? '#2a2a2e' : '#9a9da2'} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function PlaceholderCar({ car, look }: { car: CarDef; look: CarLook }) {
  const d = carDims(car);
  const paint = look.paint ?? car.cor;
  const finish = look.finish ?? 'gloss';
  const bodyColor = finish === 'rust' ? '#7a5236' : finish === 'primer' ? '#8e9397' : paint;
  const bodyMat = (
    <meshStandardMaterial
      color={bodyColor}
      metalness={finish === 'gloss' ? 0.45 : 0.05}
      roughness={finish === 'gloss' ? 0.32 : 0.95}
    />
  );
  const glass = <meshStandardMaterial color="#16202b" metalness={0.3} roughness={0.08} />;
  const trim = <meshStandardMaterial color="#1c1c1f" roughness={0.7} />;
  const rebaixa = look.rebaixa ?? 0;
  const bodyY = d.clearance - rebaixa + d.bodyH / 2;
  const topY = d.clearance - rebaixa + d.bodyH;
  const halfL = d.len / 2;
  const wz = halfL - d.wheelBase;
  const wx = d.wid / 2 - 0.1;
  const lights = look.faroisAcesos ?? true;

  return (
    <group>
      {/* rodas ou cavaletes */}
      {look.semRodas ? (
        [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]].map(([x, z], i) => (
          <mesh key={i} position={[x * 0.8, (d.clearance + 0.12) / 2, z]} castShadow>
            <boxGeometry args={[0.25, d.clearance + 0.12, 0.25]} />
            <meshStandardMaterial color="#c0392b" roughness={0.6} />
          </mesh>
        ))
      ) : (
        [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]].map(([x, z], i) => (
          <Wheel key={i} r={d.wheelR} x={x} z={z} esportiva={look.rodasEsportivas} />
        ))
      )}

      <group position={[0, look.semRodas ? 0.12 : 0, 0]}>
        {car.tipo === 'beetle' ? (
          <>
            <mesh position={[0, bodyY + 0.05, 0]} scale={[d.wid / 2, d.bodyH * 0.9, halfL]} castShadow>
              <sphereGeometry args={[1, 28, 18]} />
              {bodyMat}
            </mesh>
            <mesh position={[0, topY + 0.05, d.cabinZ]} scale={[d.cabinWid / 2, d.cabinH, d.cabinLen / 2]} castShadow>
              <sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              {glass}
            </mesh>
            <mesh position={[0, topY + 0.07, d.cabinZ]} scale={[d.cabinWid / 2 + 0.01, d.cabinH * 0.98, d.cabinLen / 2 - 0.25]}>
              <sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 3.2]} />
              {bodyMat}
            </mesh>
          </>
        ) : (
          <>
            {/* lataria */}
            <mesh position={[0, bodyY, 0]} castShadow receiveShadow>
              <boxGeometry args={[d.wid, d.bodyH, d.len]} />
              {bodyMat}
            </mesh>
            {/* cabine: vidro com teto pintado */}
            <mesh position={[0, topY + d.cabinH / 2, d.cabinZ]} castShadow>
              <boxGeometry args={[d.cabinWid, d.cabinH, d.cabinLen]} />
              {glass}
            </mesh>
            <mesh position={[0, topY + d.cabinH + 0.03, d.cabinZ]} castShadow>
              <boxGeometry args={[d.cabinWid + 0.04, 0.07, d.cabinLen * 0.86]} />
              {bodyMat}
            </mesh>
            {/* colunas */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * (d.cabinWid / 2), topY + d.cabinH / 2, d.cabinZ]}>
                <boxGeometry args={[0.04, d.cabinH, d.cabinLen * 0.12]} />
                {bodyMat}
              </mesh>
            ))}
            {/* caçamba da picape */}
            {car.tipo === 'pickup' && (
              <mesh position={[0, topY + 0.01, -halfL + 0.95]}>
                <boxGeometry args={[d.wid - 0.16, 0.04, 1.75]} />
                {trim}
              </mesh>
            )}
          </>
        )}

        {/* para-choques */}
        <mesh position={[0, d.clearance - rebaixa + 0.12, halfL + 0.04]} castShadow>
          <boxGeometry args={[d.wid * 0.98, 0.18, 0.12]} />
          {car.tipo === 'classic' ? <meshStandardMaterial color="#d6d8db" metalness={0.9} roughness={0.2} /> : trim}
        </mesh>
        <mesh position={[0, d.clearance - rebaixa + 0.12, -halfL - 0.04]} castShadow>
          <boxGeometry args={[d.wid * 0.98, 0.18, 0.12]} />
          {car.tipo === 'classic' ? <meshStandardMaterial color="#d6d8db" metalness={0.9} roughness={0.2} /> : trim}
        </mesh>

        {/* grade, faróis e lanternas */}
        <mesh position={[0, bodyY + 0.05, halfL + 0.005]}>
          <boxGeometry args={[d.wid * 0.42, d.bodyH * 0.3, 0.02]} />
          {trim}
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * d.wid * 0.36, bodyY + 0.07, halfL + 0.01]}>
              <boxGeometry args={[d.wid * 0.18, 0.11, 0.03]} />
              <meshStandardMaterial color="#fff7e0" emissive="#fff1c4" emissiveIntensity={lights ? 1.6 : 0} />
            </mesh>
            <mesh position={[s * d.wid * 0.38, bodyY + 0.09, -halfL - 0.01]}>
              <boxGeometry args={[d.wid * 0.16, 0.1, 0.03]} />
              <meshStandardMaterial color="#7a0d10" emissive="#ff1e1e" emissiveIntensity={lights ? 1.2 : 0} />
            </mesh>
          </group>
        ))}

        {/* giroflex da viatura e faixa azul nas portas */}
        {car.id === 'viatura' && (
          <>
            <group position={[0, topY + d.cabinH + 0.13, d.cabinZ]}>
              <mesh position={[-0.28, 0, 0]}><boxGeometry args={[0.5, 0.12, 0.24]} /><meshStandardMaterial color="#c0392b" emissive="#ff2a2a" emissiveIntensity={0.9} /></mesh>
              <mesh position={[0.28, 0, 0]}><boxGeometry args={[0.5, 0.12, 0.24]} /><meshStandardMaterial color="#1f4fa8" emissive="#2a6bff" emissiveIntensity={0.9} /></mesh>
            </group>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * (d.wid / 2 + 0.005), bodyY, 0]} rotation={[0, s * Math.PI / 2, 0]}>
                <planeGeometry args={[d.len * 0.7, 0.16]} />
                <meshStandardMaterial color="#1f3d7a" />
              </mesh>
            ))}
          </>
        )}
        {/* Kombo: metade de cima branca */}
        {car.tipo === 'van' && (
          <mesh position={[0, topY + d.cabinH + 0.035, d.cabinZ]}>
            <boxGeometry args={[d.cabinWid + 0.06, 0.08, d.cabinLen * 0.9]} />
            <meshStandardMaterial color="#f3f1ea" roughness={0.5} />
          </mesh>
        )}

        {/* aerofólio */}
        {look.aerofolio && (
          <group position={[0, topY + 0.22, -halfL + 0.22]}>
            <mesh castShadow>
              <boxGeometry args={[d.wid * 0.9, 0.04, 0.3]} />
              <meshStandardMaterial color="#111" roughness={0.5} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * d.wid * 0.35, -0.11, 0]}>
                <boxGeometry args={[0.04, 0.22, 0.12]} />
                <meshStandardMaterial color="#111" />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
}

// ------------------------------------------------------------ Componente público

export function CarModel({ car, look = {} }: { car: CarDef; look?: CarLook }) {
  const url = modelUrl(car.id);
  const avail = useModelAvailable(url);
  const placeholder = <PlaceholderCar car={car} look={look} />;
  if (avail !== 'yes') return placeholder;
  return (
    <Suspense fallback={placeholder}>
      <GlbCar url={url} car={car} />
    </Suspense>
  );
}
