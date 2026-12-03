// Desenha o entorno de um bloco a partir dos dados de game/entorno.ts, em formas simples.
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BLOCO } from '../game/blocos';
import { COR_CHAO, ENTORNOS, aberturasFechadas, murosDeBorda } from '../game/entorno';
import type { Chao, Entorno as EntornoDef, Objeto, Predio } from '../game/entorno';
import type { Box } from '../game/layout';
import { useGame } from '../game/store';
import { playerPos } from './Player';
import { luzDoDia } from './Garage';


const centro = (bx: Box) => [(bx.minX + bx.maxX) / 2, (bx.minZ + bx.maxZ) / 2] as const;
const tam = (bx: Box) => [bx.maxX - bx.minX, bx.maxZ - bx.minZ] as const;

function PecaDeChao({ c, y }: { c: Chao; y: number }) {
  const [cx, cz] = centro(c.box);
  const [w, d] = tam(c.box);
  const tracos = useMemo(() => {
    if (!c.faixa) return [];
    const comp = c.faixa === 'x' ? w : d;
    const n = Math.floor(comp / 6);
    return Array.from({ length: n }, (_, i) => -comp / 2 + 3 + i * 6);
  }, [c.faixa, w, d]);
  const degraus = c.tipo === 'escada' ? Math.floor(d / 0.8) : 0;
  return (
    <group position={[cx, y, cz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={COR_CHAO[c.tipo]} roughness={0.95} />
      </mesh>
      {tracos.map((t) => (
        <mesh key={t} rotation={[-Math.PI / 2, 0, c.faixa === 'z' ? Math.PI / 2 : 0]} position={c.faixa === 'x' ? [t, 0.01, 0] : [0, 0.01, t]}>
          <planeGeometry args={[2.6, 0.18]} />
          <meshStandardMaterial color="#e9e3cf" />
        </mesh>
      ))}
      {Array.from({ length: degraus }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -d / 2 + 0.4 + i * 0.8]}>
          <planeGeometry args={[w, 0.08]} />
          <meshStandardMaterial color="#6f6a62" />
        </mesh>
      ))}
    </group>
  );
}

function usePlaca(texto: string, fundo: string) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 192;
    const g = c.getContext('2d')!;
    g.fillStyle = fundo; g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 172);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fonte = 92;
    g.font = `900 ${fonte}px "Arial Black", Impact, sans-serif`;
    while (g.measureText(texto).width > 940 && fonte > 30) { fonte -= 4; g.font = `900 ${fonte}px "Arial Black", Impact, sans-serif`; }
    g.fillText(texto, 512, 100);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [texto, fundo]);
}

const OPOSTO = { norte: 'sul', sul: 'norte', leste: 'oeste', oeste: 'leste' } as const;

/** O segmento de a até b passa pela caixa? (teste das faixas, em 3D) */
function cruzaCaixa(a: THREE.Vector3, b: THREE.Vector3, min: [number, number, number], max: [number, number, number]) {
  let t0 = 0;
  let t1 = 1;
  const ini = [a.x, a.y, a.z];
  const dir = [b.x - a.x, b.y - a.y, b.z - a.z];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(dir[k]) < 1e-6) {
      if (ini[k] < min[k] || ini[k] > max[k]) return false;
      continue;
    }
    let ta = (min[k] - ini[k]) / dir[k];
    let tb = (max[k] - ini[k]) / dir[k];
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}

/** Placa na fachada da frente e na de trás, para ser lida de qualquer ângulo da câmera. */
function Placa({ p }: { p: Predio & { nome: string } }) {
  const f = p.frente ?? 'sul';
  return (
    <>
      <PlacaNaFace p={p} frente={f} />
      <PlacaNaFace p={p} frente={OPOSTO[f]} />
    </>
  );
}

function PlacaNaFace({ p, frente }: { p: Predio & { nome: string }; frente: 'norte' | 'sul' | 'leste' | 'oeste' }) {
  const tex = usePlaca(p.nome, p.placaCor ?? '#16181c');
  const [w, d] = tam(p.box);
  const base = p.elevacao ?? 0;
  const alturaPeca = p.altura - base;
  // na peça suspensa (viaduto), a placa fica no meio da espessura e não passa dela
  const largura = Math.min((frente === 'norte' || frente === 'sul' ? w : d) * 0.8, 9, base ? (alturaPeca * 0.9) / 0.1875 : 99);
  const y = base ? alturaPeca / 2 : Math.min(p.altura - 0.6, 3.4);
  const pos: [number, number, number] = frente === 'sul' ? [0, y, d / 2 + 0.03] : frente === 'norte' ? [0, y, -d / 2 - 0.03]
    : frente === 'leste' ? [w / 2 + 0.03, y, 0] : [-w / 2 - 0.03, y, 0];
  const rot = frente === 'sul' ? 0 : frente === 'norte' ? Math.PI : frente === 'leste' ? Math.PI / 2 : -Math.PI / 2;
  return (
    <mesh position={pos} rotation={[0, rot, 0]}>
      <planeGeometry args={[largura, largura * 0.1875]} />
      <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.25} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Prédio: caixa com placa. Os altos (e os suspensos) ficam transparentes quando tapam o mecânico. */
function PredioMesh({ p }: { p: Predio }) {
  const [cx, cz] = centro(p.box);
  const [w, d] = tam(p.box);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const base = p.elevacao ?? 0;
  const h = p.altura - base;
  const alto = p.altura > 5 || base > 0;
  const camera = useThree((st) => st.camera);
  const olho = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    if (!alto || !mat.current) return;
    // tapa o mecânico se a linha entre a câmera e ele atravessa o prédio
    olho.current.set(playerPos.x, 1, playerPos.z);
    const tapa = cruzaCaixa(olho.current, camera.position, [p.box.minX, base, p.box.minZ], [p.box.maxX, p.altura, p.box.maxZ]);
    const alvo = tapa ? 0.3 : 1;
    mat.current.opacity += (alvo - mat.current.opacity) * Math.min(1, dt * 8);
    mat.current.depthWrite = mat.current.opacity > 0.95;
  });
  const andares = alto && !base ? Math.floor(p.altura / 3) : 0;
  return (
    <group position={[cx, base, cz]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial ref={mat} color={p.cor} roughness={0.95} transparent={alto} />
      </mesh>
      {/* faixa escura na base e linhas dos andares, na fachada da frente */}
      {!alto && (
        <mesh position={[0, 0.6, d / 2 + 0.01]}>
          <planeGeometry args={[w, 1.2]} />
          <meshStandardMaterial color="#5b5a57" roughness={0.9} />
        </mesh>
      )}
      {Array.from({ length: andares }, (_, i) => (
        <mesh key={i} position={[0, 3 * (i + 1), d / 2 + 0.02]}>
          <planeGeometry args={[w, 0.12]} />
          <meshStandardMaterial color="#000000" transparent opacity={0.25} />
        </mesh>
      ))}
      {p.nome && <Placa p={p as Predio & { nome: string }} />}
    </group>
  );
}

function ObjetoMesh({ o, noite }: { o: Objeto; noite: number }) {
  const rot = o.rot ?? 0;
  switch (o.tipo) {
    case 'arvore':
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.18, 0.25, 2.2, 8]} /><meshStandardMaterial color="#5a3d26" /></mesh>
          <mesh position={[0, 3, 0]} castShadow><sphereGeometry args={[1.6, 12, 10]} /><meshStandardMaterial color="#3f6b35" roughness={0.9} /></mesh>
        </group>
      );
    case 'pneus':
      return (
        <group position={[o.x, 0, o.z]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0.13 + i * 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.42, 0.16, 10, 20]} /><meshStandardMaterial color="#161616" roughness={0.95} />
            </mesh>
          ))}
        </group>
      );
    case 'carcaca':
      return (
        <group position={[o.x, 0, o.z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[1.8, 0.6, 4.2]} /><meshStandardMaterial color={o.cor ?? '#7a5236'} roughness={0.9} /></mesh>
          <mesh position={[0, 1.05, -0.2]} castShadow><boxGeometry args={[1.5, 0.5, 2]} /><meshStandardMaterial color={o.cor ?? '#7a5236'} roughness={0.9} /></mesh>
        </group>
      );
    case 'frade':
      return (
        <mesh position={[o.x, 0.4, o.z]} castShadow><cylinderGeometry args={[0.13, 0.15, 0.8, 10]} /><meshStandardMaterial color="#d8c24a" /></mesh>
      );
    case 'poste':
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 2.8, 0]}><cylinderGeometry args={[0.08, 0.1, 5.6, 8]} /><meshStandardMaterial color="#5a5f66" metalness={0.5} /></mesh>
          <mesh position={[0, 5.6, 0]}>
            <boxGeometry args={[0.5, 0.15, 0.3]} />
            <meshStandardMaterial color="#fff2c4" emissive="#ffd27a" emissiveIntensity={0.2 + noite * 2.5} />
          </mesh>
        </group>
      );
    case 'barril':
      return <mesh position={[o.x, 0.45, o.z]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.9, 14]} /><meshStandardMaterial color={o.cor ?? '#2f6fb0'} metalness={0.4} /></mesh>;
    case 'banco':
      return (
        <group position={[o.x, 0, o.z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.6, 0.08, 0.5]} /><meshStandardMaterial color="#8a6a45" /></mesh>
          <mesh position={[0, 0.22, 0]}><boxGeometry args={[1.4, 0.44, 0.1]} /><meshStandardMaterial color="#444" /></mesh>
        </group>
      );
    case 'lixeira':
      return <mesh position={[o.x, 0.45, o.z]} castShadow><cylinderGeometry args={[0.22, 0.2, 0.9, 10]} /><meshStandardMaterial color="#3d8b4f" /></mesh>;
    case 'pilha':
      // carcaças empilhadas, cada uma um pouco torta
      return (
        <group position={[o.x, 0, o.z]} rotation={[0, rot, 0]}>
          {[['#6f6a5a', 0], ['#8a5a3a', 0.12], ['#5a6a7a', -0.08]].map(([cor, giro], i) => (
            <group key={i} position={[0, i * 0.95, 0]} rotation={[0, giro as number, i === 2 ? 0.05 : 0]}>
              <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.8, 0.6, 4.2]} /><meshStandardMaterial color={cor as string} roughness={0.95} /></mesh>
              <mesh position={[0, 0.85, -0.2]} castShadow><boxGeometry args={[1.5, 0.3, 1.9]} /><meshStandardMaterial color={cor as string} roughness={0.95} /></mesh>
            </group>
          ))}
        </group>
      );
    case 'chafariz':
      return (
        <group position={[o.x, 0, o.z]}>
          {/* borda de pedra e a água por dentro, um pouco abaixo da borda */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow><cylinderGeometry args={[1.3, 1.35, 0.6, 28, 1, true]} /><meshStandardMaterial color="#b8b0a2" roughness={0.9} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.12, 1.3, 28]} /><meshStandardMaterial color="#c9c2b4" roughness={0.9} /></mesh>
          <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.25, 28]} /><meshStandardMaterial color="#4f8fb8" metalness={0.2} roughness={0.15} /></mesh>
          <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.16, 0.22, 1.2, 12]} /><meshStandardMaterial color="#b8b0a2" /></mesh>
          <mesh position={[0, 1.7, 0]}><cylinderGeometry args={[0.45, 0.2, 0.18, 16]} /><meshStandardMaterial color="#b8b0a2" /></mesh>
        </group>
      );
    case 'cone':
      return (
        <group position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.4, 0.06, 0.4]} /><meshStandardMaterial color="#d9531e" /></mesh>
          <mesh position={[0, 0.36, 0]} castShadow><coneGeometry args={[0.16, 0.66, 14]} /><meshStandardMaterial color="#f06a26" /></mesh>
          <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.1, 0.12, 0.1, 14]} /><meshStandardMaterial color="#f2f2f2" /></mesh>
        </group>
      );
    case 'bomba':
      return (
        <group position={[o.x, 0, o.z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[1.2, 0.16, 0.9]} /><meshStandardMaterial color="#c9c4b8" /></mesh>
          <mesh position={[0, 0.9, 0]} castShadow><boxGeometry args={[0.7, 1.5, 0.45]} /><meshStandardMaterial color="#c0392b" /></mesh>
          <mesh position={[0, 1.15, 0.231]}><planeGeometry args={[0.45, 0.3]} /><meshStandardMaterial color="#102016" emissive="#7affb0" emissiveIntensity={0.5} /></mesh>
          {/* colunas da cobertura */}
          <mesh position={[0, 2.85, 0]}><boxGeometry args={[0.16, 2.7, 0.16]} /><meshStandardMaterial color="#e8e4d8" /></mesh>
        </group>
      );
    case 'container':
      return (
        <group position={[o.x, 0, o.z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 1.3, 0]} castShadow receiveShadow><boxGeometry args={[6, 2.6, 2.5]} /><meshStandardMaterial color={o.cor ?? '#2f6fb0'} roughness={0.8} /></mesh>
          {Array.from({ length: 11 }, (_, i) => (
            <mesh key={i} position={[-2.75 + i * 0.55, 1.3, 1.26]}><boxGeometry args={[0.08, 2.4, 0.04]} /><meshStandardMaterial color="#000000" transparent opacity={0.18} /></mesh>
          ))}
        </group>
      );
  }
}

/** Cavaletes listrados nas aberturas que dão em bloco ainda fechado. */
function Cavaletes({ id }: { id: string }) {
  const lista = useMemo(() => aberturasFechadas(id), [id]);
  return (
    <>
      {lista.map((a, i) => {
        const horizontal = a.dir === 'norte' || a.dir === 'sul';
        const meio = (a.de + a.ate) / 2;
        const comp = a.ate - a.de;
        const x = horizontal ? meio : a.dir === 'leste' ? BLOCO.maxX - 0.3 : BLOCO.minX + 0.3;
        const z = horizontal ? (a.dir === 'norte' ? BLOCO.minZ + 0.3 : BLOCO.maxZ - 0.3) : meio;
        const n = Math.max(1, Math.round(comp / 2.4));
        return (
          <group key={i} position={[x, 0, z]} rotation={[0, horizontal ? 0 : Math.PI / 2, 0]}>
            {Array.from({ length: n }, (_, k) => (
              <group key={k} position={[-comp / 2 + comp * (k + 0.5) / n, 0, 0]}>
                <mesh position={[0, 0.8, 0]}><boxGeometry args={[comp / n - 0.3, 0.3, 0.08]} /><meshStandardMaterial color={k % 2 ? '#f2f2f2' : '#e05a2a'} /></mesh>
                {[-1, 1].map((s) => (
                  <mesh key={s} position={[s * (comp / n / 2 - 0.3), 0.45, 0]}><boxGeometry args={[0.08, 0.9, 0.4]} /><meshStandardMaterial color="#e8e2d0" /></mesh>
                ))}
              </group>
            ))}
          </group>
        );
      })}
    </>
  );
}

/** O entorno inteiro de um bloco: chão, prédios, muros, objetos, muros de borda e cavaletes. */
export function Entorno({ id, entorno }: { id: string; entorno?: EntornoDef }) {
  const e = entorno ?? ENTORNOS[id];
  const bordas = useMemo(() => murosDeBorda(id), [id]);
  const noite = 1 - luzDoDia(useGame((s) => Math.floor(s.minutes / 15)) * 15).dia;
  if (!e) return null;
  const [bw, bd] = [BLOCO.maxX - BLOCO.minX, BLOCO.maxZ - BLOCO.minZ];
  const [bcx, bcz] = [(BLOCO.minX + BLOCO.maxX) / 2, (BLOCO.minZ + BLOCO.maxZ) / 2];
  return (
    <group>
      {/* chão do bloco e, em volta, um chão escuro para não ficar no vazio */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bcx, -0.06, bcz]} receiveShadow>
        <planeGeometry args={[bw, bd]} />
        <meshStandardMaterial color={COR_CHAO[e.base]} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bcx, -0.1, bcz]}>
        <planeGeometry args={[bw * 4, bd * 4]} />
        <meshStandardMaterial color="#26282a" roughness={1} />
      </mesh>
      {e.chao.map((c, i) => <PecaDeChao key={i} c={c} y={-0.04 + i * 0.0015} />)}
      {e.predios.map((p, i) => <PredioMesh key={i} p={p} />)}
      {[...e.muros, ...bordas].map((m, i) => {
        const [cx, cz] = centro(m.box);
        const [w, d] = tam(m.box);
        return (
          <mesh key={i} position={[cx, m.altura / 2, cz]} castShadow receiveShadow>
            <boxGeometry args={[w, m.altura, d]} />
            <meshStandardMaterial color={m.cor} roughness={0.95} />
          </mesh>
        );
      })}
      {e.objetos.map((o, i) => <ObjetoMesh key={i} o={o} noite={noite} />)}
      <Cavaletes id={id} />
    </group>
  );
}
