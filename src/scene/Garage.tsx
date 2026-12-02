import { Suspense, useEffect, useMemo } from 'react';
import { DEFAULT_LAYOUT, useLayout } from '../game/layout';
import { OFICINA_URL, OficinaGlb } from './OficinaGlb';
import { oficinaPadrao } from './exportarOficina';
import { useModelAvailable } from './CarModel';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { BAY_A, BAY_B, CAMA, DOOR, LIFT_POSTS, PROPS, QUARTO, ROOM, VIZINHOS } from '../game/layout';

function useSignTexture(lines: string[], bg: string, fg: string, w = 1024, h = 256) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.round(h * 0.42)}px "Arial Black", Impact, sans-serif`;
    g.fillText(lines[0], w / 2, lines[1] ? h * 0.4 : h / 2);
    if (lines[1]) {
      g.font = `700 ${Math.round(h * 0.16)}px Arial, sans-serif`;
      g.fillText(lines[1], w / 2, h * 0.78);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [lines, bg, fg, w, h]);
}

function useConcreteTexture() {
  return useMemo(() => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    g.fillStyle = '#6d6e6c'; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 9000; i++) {
      const v = 90 + Math.random() * 40;
      g.fillStyle = `rgba(${v},${v},${v - 4},${Math.random() * 0.35})`;
      g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    for (let i = 0; i < 3; i++) {
      g.fillStyle = `rgba(20,18,14,${0.02 + Math.random() * 0.03})`;
      g.beginPath();
      g.ellipse(Math.random() * size, Math.random() * size, 20 + Math.random() * 60, 10 + Math.random() * 40, Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(40,40,40,0.5)'; g.lineWidth = 2;
    g.strokeRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 4);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

/** Luz do dia conforme a hora: madrugada, amanhecer, dia, entardecer e noite. */
const CEU: [number, string, string, number][] = [
  // [hora, céu, sol, força do sol]
  [0, '#0c1428', '#6f86c9', 0.15],
  [5, '#1a2140', '#8a8fc0', 0.2],
  [6, '#f0a46b', '#ffb27a', 0.7],
  [7.5, '#8fc3e8', '#fff4dd', 1.4],
  [16.5, '#8fc3e8', '#fff4dd', 1.4],
  [18.5, '#f09a5c', '#ff9a52', 0.9],
  [19.5, '#3b2f57', '#a07ac0', 0.35],
  [21, '#0c1428', '#6f86c9', 0.15],
  [24, '#0c1428', '#6f86c9', 0.15],
];

// eslint-disable-next-line react-refresh/only-export-components
export function luzDoDia(minutos: number) {
  const h = (minutos % (24 * 60)) / 60;
  let k = 0;
  while (k < CEU.length - 2 && CEU[k + 1][0] <= h) k++;
  const [h0, c0, s0, f0] = CEU[k];
  const [h1, c1, s1, f1] = CEU[k + 1];
  const t = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
  return {
    ceu: new THREE.Color(c0).lerp(new THREE.Color(c1), t),
    sol: new THREE.Color(s0).lerp(new THREE.Color(s1), t),
    forca: f0 + (f1 - f0) * t,
    /** De 0 (noite) a 1 (dia), para escurecer as outras luzes. */
    dia: Math.min(1, (f0 + (f1 - f0) * t) / 1.4),
    angulo: Math.PI * (0.15 + Math.min(1, Math.max(0, (h - 6) / 13)) * 0.7),
  };
}

function SkyAndSun() {
  const step = useGame((s) => Math.floor(s.minutes / 5));
  const l = luzDoDia(step * 5);
  return (
    <>
      <color attach="background" args={[l.ceu]} />
      <fog attach="fog" args={[l.ceu, 30, 70]} />
      <directionalLight
        position={[Math.cos(l.angulo) * 18, 8 + Math.sin(l.angulo) * 14, 22]}
        intensity={l.forca}
        color={l.sol}
      />
      <hemisphereLight args={['#fdf6ea', '#4a4540', 0.35 + 0.55 * l.dia]} />
    </>
  );
}

export function OficinaPadrao() {
  const concrete = useConcreteTexture();
  const sign = useSignTexture(['MOTOR LEGACY', 'OFICINA MECÂNICA · DESDE 1979'], '#16181c', '#ff8a3d');
  const bayA = useSignTexture(['ELEVADOR 1'], '#f2c230', '#16181c', 512, 128);
  const wallColor = '#cfc8ba';
  const W = ROOM.maxX - ROOM.minX + 0.6;
  const D = ROOM.maxZ - ROOM.minZ + 0.8;
  const H = ROOM.height;
  const backZ = ROOM.minZ - 0.45;
  const frontZ = ROOM.maxZ + 0.5;

  return (
    <group ref={(o) => { oficinaPadrao.atual = o; }}>

      {/* piso */}
      <mesh name="piso" rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={concrete} roughness={0.85} />
      </mesh>
      {/* faixas amarelas das vagas */}
      {[BAY_A, { ...BAY_B, rot: Math.PI }].map((b, i) => (
        <group key={i} position={[b.x, 0.012, b.z]}>
          {[-1, 1].map((s) => (
            <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[s * 1.55, 0, 0]}>
              <planeGeometry args={[0.12, 6]} />
              <meshStandardMaterial color="#f2c230" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* paredes */}
      <mesh position={[0, H / 2, backZ]} receiveShadow>
        <boxGeometry args={[W, H, 0.3]} />
        <meshStandardMaterial color={wallColor} roughness={0.95} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2), H / 2, 0]} receiveShadow>
          <boxGeometry args={[0.3, H, D]} />
          <meshStandardMaterial color={wallColor} roughness={0.95} />
        </mesh>
      ))}
      {/* faixa escura na base das paredes */}
      <mesh position={[0, 0.5, backZ + 0.16]}>
        <boxGeometry args={[W, 1, 0.02]} />
        <meshStandardMaterial color="#3d4148" />
      </mesh>
      {/* frente baixa (para a câmera enxergar), com o vão da porta */}
      {[
        { x0: ROOM.minX - 0.3, x1: DOOR.minX },
        { x0: DOOR.maxX, x1: ROOM.maxX + 0.3 },
      ].map(({ x0, x1 }, i) => (
        <mesh key={i} position={[(x0 + x1) / 2, 0.5, frontZ]} castShadow>
          <boxGeometry args={[x1 - x0, 1, 0.3]} />
          <meshStandardMaterial color={wallColor} roughness={0.95} />
        </mesh>
      ))}
      {/* trilho da porta de enrolar */}
      {[DOOR.minX, DOOR.maxX].map((x) => (
        <mesh key={x} position={[x, 1.6, frontZ]}>
          <boxGeometry args={[0.2, 3.2, 0.3]} />
          <meshStandardMaterial color="#5a5f66" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      {/* placa */}
      <mesh position={[-2, 4.3, backZ + 0.17]}>
        <planeGeometry args={[6, 1.5]} />
        <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[BAY_A.x, 2.6, backZ + 0.17]}>
        <planeGeometry args={[2, 0.5]} />
        <meshStandardMaterial map={bayA} />
      </mesh>

      {/* elevador */}
      {LIFT_POSTS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <boxGeometry args={[0.35, 3.2, 0.35]} />
            <meshStandardMaterial color="#c0392b" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.7, 0.1, 0.7]} />
            <meshStandardMaterial color="#2d2f33" />
          </mesh>
        </group>
      ))}

      {/* bancada com painel de ferramentas */}
      <group position={[PROPS.bench.x, 0, PROPS.bench.z]}>
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[PROPS.bench.w, 0.08, PROPS.bench.d]} />
          <meshStandardMaterial color="#8a6a45" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[PROPS.bench.w - 0.1, 0.85, PROPS.bench.d - 0.1]} />
          <meshStandardMaterial color="#3a4a5c" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2, -0.42]}>
          <boxGeometry args={[PROPS.bench.w, 1.6, 0.05]} />
          <meshStandardMaterial color="#c9b48d" roughness={0.9} />
        </mesh>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} position={[-1.7 + i * 0.42, 1.9 + (i % 3) * 0.25, -0.38]}>
            <boxGeometry args={[0.07, 0.45 - (i % 3) * 0.1, 0.04]} />
            <meshStandardMaterial color={i % 2 ? '#9aa0a6' : '#cc3a2b'} metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[1.4, 1.08, 0]} castShadow>
          <boxGeometry args={[0.5, 0.28, 0.3]} />
          <meshStandardMaterial color="#2f6fb0" />
        </mesh>
      </group>

      {/* mesa do computador */}
      <group position={[PROPS.desk.x, 0, PROPS.desk.z]}>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[PROPS.desk.w, 0.06, PROPS.desk.d]} />
          <meshStandardMaterial color="#d9d4c7" roughness={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (PROPS.desk.w / 2 - 0.1), 0.38, 0]}>
            <boxGeometry args={[0.08, 0.76, PROPS.desk.d - 0.1]} />
            <meshStandardMaterial color="#555" />
          </mesh>
        ))}
        <mesh position={[0, 1.16, -0.2]} castShadow>
          <boxGeometry args={[0.8, 0.5, 0.05]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <mesh position={[0, 1.16, -0.17]}>
          <planeGeometry args={[0.72, 0.42]} />
          <meshStandardMaterial color="#1b3a5a" emissive="#4fb3e8" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, 0.82, 0.18]}>
          <boxGeometry args={[0.55, 0.03, 0.18]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>

      {/* prateleira de peças */}
      <group position={[PROPS.shelf.x, 0, PROPS.shelf.z]}>
        {[0.15, 0.95, 1.75, 2.55].map((y) => (
          <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[PROPS.shelf.w, 0.05, PROPS.shelf.d]} />
            <meshStandardMaterial color="#4a6a8a" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 1.4, s * (PROPS.shelf.d / 2)]}>
            <boxGeometry args={[PROPS.shelf.w, 2.8, 0.06]} />
            <meshStandardMaterial color="#4a6a8a" metalness={0.4} />
          </mesh>
        ))}
        {[0.15, 0.95, 1.75].flatMap((y, row) =>
          Array.from({ length: 5 }).map((_, i) => (
            <mesh key={`${row}-${i}`} position={[0, y + 0.22, -1.7 + i * 0.85]} castShadow>
              <boxGeometry args={[0.6, 0.38, 0.6]} />
              <meshStandardMaterial color={['#b5874a', '#c0392b', '#2f6fb0', '#d8d0bd', '#3d8b4f'][(i + row * 2) % 5]} roughness={0.8} />
            </mesh>
          )),
        )}
      </group>

      {/* armário de ferramentas */}
      <mesh position={[PROPS.toolbox.x, 0.6, PROPS.toolbox.z]} castShadow>
        <boxGeometry args={[PROPS.toolbox.w, 1.2, PROPS.toolbox.d]} />
        <meshStandardMaterial color="#c0392b" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* pilha de pneus */}
      <group position={[PROPS.tires.x, 0, PROPS.tires.z]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.13 + i * 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.42, 0.16, 12, 24]} />
            <meshStandardMaterial color="#161616" roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* tambores de óleo */}
      <group position={[PROPS.drums.x, 0, PROPS.drums.z]}>
        {[[-0.35, -0.3], [0.35, 0.3], [-0.3, 0.45]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.45, z]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.9, 18]} />
            <meshStandardMaterial color={['#2f6fb0', '#c0392b', '#3d8b4f'][i]} metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* sofá do cantinho do café */}
      <group position={[PROPS.sofa.x, 0, PROPS.sofa.z]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[PROPS.sofa.w, 0.5, PROPS.sofa.d]} />
          <meshStandardMaterial color="#6b3e2e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.65, 0.38]} castShadow>
          <boxGeometry args={[PROPS.sofa.w, 0.8, 0.25]} />
          <meshStandardMaterial color="#6b3e2e" roughness={0.9} />
        </mesh>
      </group>

      {/* quarto dos fundos: piso de madeira, paredes baixas e a cama */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(QUARTO.minX + QUARTO.maxX) / 2 + 0.1, 0.006, (QUARTO.minZ + QUARTO.maxZ) / 2 - 0.1]} receiveShadow>
          <planeGeometry args={[QUARTO.maxX - QUARTO.minX + 0.2, QUARTO.maxZ - QUARTO.minZ + 0.2]} />
          <meshStandardMaterial color="#8a6644" roughness={0.85} />
        </mesh>
        {[
          { x0: QUARTO.minX, x1: QUARTO.minX, z0: QUARTO.minZ - 0.4, z1: QUARTO.maxZ },
          { x0: QUARTO.minX, x1: QUARTO.portaMinX, z0: QUARTO.maxZ, z1: QUARTO.maxZ },
          { x0: QUARTO.portaMaxX, x1: QUARTO.maxX + 0.35, z0: QUARTO.maxZ, z1: QUARTO.maxZ },
        ].map((w, i) => (
          <mesh key={i} position={[(w.x0 + w.x1) / 2, QUARTO.alturaParede / 2, (w.z0 + w.z1) / 2]} castShadow receiveShadow>
            <boxGeometry args={[Math.max(0.15, w.x1 - w.x0 + 0.15), QUARTO.alturaParede, Math.max(0.15, w.z1 - w.z0 + 0.15)]} />
            <meshStandardMaterial color="#e8dcc4" roughness={0.9} />
          </mesh>
        ))}
        {/* cama: estrado, colchão, travesseiro e coberta */}
        <group position={[CAMA.x, 0, CAMA.z]} rotation={[0, CAMA.rot, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[CAMA.w, 0.4, CAMA.d]} />
            <meshStandardMaterial color="#6b4a2f" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.5, 0.02]} castShadow>
            <boxGeometry args={[CAMA.w - 0.1, 0.22, CAMA.d - 0.1]} />
            <meshStandardMaterial color="#ece6d8" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.66, -CAMA.d / 2 + 0.32]} castShadow>
            <boxGeometry args={[CAMA.w - 0.5, 0.14, 0.38]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.63, 0.3]} castShadow>
            <boxGeometry args={[CAMA.w - 0.06, 0.08, CAMA.d - 0.85]} />
            <meshStandardMaterial color="#3a5f8a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.75, -CAMA.d / 2 - 0.02]}>
            <boxGeometry args={[CAMA.w, 1.1, 0.08]} />
            <meshStandardMaterial color="#5a3d26" roughness={0.8} />
          </mesh>
        </group>
        {/* criado-mudo com abajur */}
        <group position={[CAMA.x - CAMA.w / 2 - 0.4, 0, CAMA.z - 0.6]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.5, 0.6, 0.45]} />
            <meshStandardMaterial color="#6b4a2f" />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.1, 0.16, 0.25, 12]} />
            <meshStandardMaterial color="#f4e3b5" emissive="#f4c76a" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </group>

      {/* relógio de ponto */}
      <group position={[PROPS.ponto.x, 1.4, PROPS.ponto.z]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.65, 0.25]} />
          <meshStandardMaterial color="#e5e1d6" />
        </mesh>
        <mesh position={[0, 0.12, -0.13]}>
          <planeGeometry args={[0.34, 0.16]} />
          <meshStandardMaterial color="#102016" emissive="#3dff7a" emissiveIntensity={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* vizinhos dos dois lados: muro e fachada */}
      {VIZINHOS.map((b, i) => {
        const w = b.maxX - b.minX;
        const d = b.maxZ - b.minZ;
        return (
          <group key={i} position={[(b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2]}>
            <mesh position={[0, 2.2, 0]} receiveShadow castShadow>
              <boxGeometry args={[w, 4.4, d]} />
              <meshStandardMaterial color={i ? '#b9a98f' : '#9fb0a6'} roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.6, d / 2 + 0.01]}>
              <planeGeometry args={[w, 1.2]} />
              <meshStandardMaterial color="#5b5a57" roughness={0.9} />
            </mesh>
          </group>
        );
      })}

      {/* calçada e fachadas do outro lado da rua, baixas para não tapar a câmera */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, frontZ + 16]} receiveShadow>
        <planeGeometry args={[80, 3]} />
        <meshStandardMaterial color="#a8a39a" roughness={0.95} />
      </mesh>
      {[
        { x: -24, w: 14, h: 3.4, cor: '#c9b79a' },
        { x: -10, w: 12, h: 3.8, cor: '#9fb0a6' },
        { x: 4, w: 14, h: 3, cor: '#d2c4ae' },
        { x: 19, w: 14, h: 3.6, cor: '#b9a98f' },
        { x: 33, w: 12, h: 3.2, cor: '#a7b6bf' },
      ].map((f) => (
        <mesh key={f.x} position={[f.x, f.h / 2, frontZ + 21]} receiveShadow>
          <boxGeometry args={[f.w - 0.4, f.h, 7]} />
          <meshStandardMaterial color={f.cor} roughness={0.95} />
        </mesh>
      ))}

      {/* rua e calçada lá fora */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, frontZ + 2]} receiveShadow>
        <planeGeometry args={[80, 3.4]} />
        <meshStandardMaterial color="#a8a39a" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, frontZ + 9]} receiveShadow>
        <planeGeometry args={[80, 11]} />
        <meshStandardMaterial color="#2f3134" roughness={0.95} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-33 + i * 6, -0.01, frontZ + 9]}>
          <planeGeometry args={[2.6, 0.18]} />
          <meshStandardMaterial color="#e9e3cf" />
        </mesh>
      ))}
    </group>
  );
}

/** Céu e luzes: valem para qualquer oficina. */
function Ambiente() {
  const elevadores = useLayout((s) => s.layout.elevadores);
  const bayB = useLayout((s) => s.layout.bayB);
  const dia = luzDoDia(useGame((s) => Math.floor(s.minutes / 5)) * 5).dia;
  return (
    <>
      <SkyAndSun />
      <directionalLight
        position={[6, 14, 6]}
        intensity={0.25 + 1.35 * dia}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />
      {elevadores.map((b, i) => <pointLight key={i} position={[b.x, 4.5, b.z]} intensity={18} distance={10} color="#fff4e0" />)}
      <pointLight position={[bayB.x, 4.5, bayB.z]} intensity={18} distance={10} color="#fff4e0" />
    </>
  );
}

function PadraoComLayout() {
  useEffect(() => { useLayout.getState().setLayout(DEFAULT_LAYOUT); }, []);
  return <OficinaPadrao />;
}

/** Usa public/maps/oficina.glb se existir; senão, a oficina feita em código. */
export function Garage() {
  const avail = useModelAvailable(OFICINA_URL);
  return (
    <>
      <Ambiente />
      {avail === 'yes' ? (
        <Suspense fallback={null}>
          <OficinaGlb />
        </Suspense>
      ) : avail === 'no' ? <PadraoComLayout /> : null}
    </>
  );
}
