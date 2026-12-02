// O que acontece dentro do oficina.glb de Roberto, sem mudar o arquivo: portões que sobem e descem,
// portas que abrem quando o mecânico chega perto, paredes nos três modos do The Sims (altas, baixas,
// cortadas), interruptores da garagem e a bagunça da casa, com ratos.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { oficinaAberta, useGame } from '../game/store';
import { useLayout } from '../game/layout';
import { PARTES_DA_CASA, deslocar } from '../game/casa';
import type { ParteDaCasa } from '../game/casa';
import { playerPos } from './Player';
import { ehParede, visivel } from './OficinaGlb';

/** Altura das paredes nos modos baixa e cortada. */
const ALTURA_BAIXA = 1.1;

const nomeBase = (n: string) => n.toLowerCase().trim().replace(/[._]\d+$/, '').replace(/_/g, '-');

interface Parede { mesh: THREE.Mesh; box: THREE.Box3; plano: THREE.Plane }
interface Porta { dobradica: THREE.Object3D; centro: THREE.Vector3; giro0: number; aberta: number }
interface Portao { folha: THREE.Object3D; id: 'oficina' | 'garagem'; escala: number }

export function Construcao({ root }: { root: THREE.Object3D }) {
  const { gl, camera } = useThree();
  const portoesLayout = useLayout((s) => s.layout.portoes);



  const { paredes, portas, portoes } = useMemo(() => {
    root.updateMatrixWorld(true);
    const paredes: Parede[] = [];
    const portas: Porta[] = [];
    const folhas: THREE.Object3D[] = [];
    root.traverse((o) => {
      const n = nomeBase(o.name);
      if (n.startsWith('porta-pequena') && n.endsWith('-dobradica')) {
        const folha = o.children.find((c) => nomeBase(c.name).endsWith('-folha')) ?? o;
        const centro = new THREE.Box3().setFromObject(folha).getCenter(new THREE.Vector3());
        // a porta que já vem aberta no modelo fica como está
        if (!n.includes('aberta')) portas.push({ dobradica: o, centro, giro0: o.rotation.y, aberta: 0 });
      }
      if (n.startsWith('portao-') && n.endsWith('-folha')) folhas.push(o);
      const b = new THREE.Box3().setFromObject(o);
      // os portões (pilares, caixa e folha) também baixam junto com as paredes
      let doPortao = false;
      for (let q: THREE.Object3D | null = o; q; q = q.parent) if (nomeBase(q.name).startsWith('portao-')) doPortao = true;
      if (ehParede(o, b) || ((o as THREE.Mesh).isMesh && visivel(o) && doPortao)) {
        const mesh = o as THREE.Mesh;
        // prepara uma vez só por malha (o React pode chamar isto duas vezes em desenvolvimento)
        let plano = mesh.userData.planoParede as THREE.Plane | undefined;
        if (!plano) {
          plano = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
          const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).clone();
          mat.side = THREE.DoubleSide;
          mat.clippingPlanes = [plano];
          mesh.material = mat;
          mesh.userData.planoParede = plano;
        }
        paredes.push({ mesh, box: b, plano });
      }
    });
    return { paredes, portas, portoes: folhas.map((folha) => ({ folha, id: 'oficina' as const, escala: 1 })) };
  }, [root]);

  // depuração no console (só em desenvolvimento): window.construcao
  useEffect(() => {
    if (import.meta.env?.DEV) (window as unknown as { construcao: object }).construcao = { paredes, portas, portoes, gl };
  }, [paredes, portas, portoes, gl]);

  // qual folha é de qual portão: a que fica dentro da caixa do portão da garagem é da garagem
  const portoesComId: Portao[] = useMemo(() => portoes.map((p) => {
    const c = new THREE.Box3().setFromObject(p.folha).getCenter(new THREE.Vector3());
    const g = portoesLayout.find((pl) => pl.id === 'garagem');
    const daGaragem = g && c.x >= g.box.minX && c.x <= g.box.maxX;
    return { ...p, id: daGaragem ? 'garagem' : 'oficina' };
  }), [portoes, portoesLayout]);

  const dir = useRef(new THREE.Vector3());
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = useGame.getState();

    // portões: o da oficina segue o expediente; o da garagem, o interruptor
    for (const p of portoesComId) {
      const aberto = p.id === 'oficina' ? oficinaAberta(s.minutes) : s.portaoGaragem;
      const alvo = aberto ? 0.04 : 1;
      p.escala += (alvo - p.escala) * Math.min(1, dt * 2.5);
      p.folha.scale.y = p.escala;
    }

    // portas abrem quando o mecânico chega perto
    for (const p of portas) {
      const perto = Math.hypot(playerPos.x - p.centro.x, playerPos.z - p.centro.z) < 1.8;
      p.aberta += ((perto ? 1 : 0) - p.aberta) * Math.min(1, dt * 6);
      p.dobradica.rotation.y = p.giro0 - p.aberta * (Math.PI / 2);
    }

    // paredes: altas, baixas ou cortadas (só baixa as que ficam entre a câmera e o mecânico)
    dir.current.set(camera.position.x - playerPos.x, 0, camera.position.z - playerPos.z).normalize();
    for (const w of paredes) {
      let altura = 1000;
      if (s.paredes === 'baixas') altura = ALTURA_BAIXA;
      else if (s.paredes === 'cortadas') {
        const nx = THREE.MathUtils.clamp(playerPos.x, w.box.min.x, w.box.max.x);
        const nz = THREE.MathUtils.clamp(playerPos.z, w.box.min.z, w.box.max.z);
        const vx = nx - playerPos.x;
        const vz = nz - playerPos.z;
        const frente = vx * dir.current.x + vz * dir.current.z;
        if (frente > 0.15 && Math.hypot(vx, vz) < 40) altura = ALTURA_BAIXA;
      }
      w.plano.constant = altura;
    }
  });

  return (
    <>
      <Interruptores />
      <Bagunca />
    </>
  );
}

/** Caixinha na parede com uma luz: verde com o portão aberto, vermelha com ele fechado. */
function Interruptores() {
  const lista = useLayout((s) => s.layout.interruptores);
  const aberto = useGame((s) => s.portaoGaragem);
  return (
    <>
      {lista.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[0.12, 1.2, 0.12]} /><meshStandardMaterial color="#5a5f66" /></mesh>
          <mesh position={[0, 1.3, 0]}><boxGeometry args={[0.28, 0.32, 0.14]} /><meshStandardMaterial color="#d9d4c7" /></mesh>
          <mesh position={[0, 1.38, 0.08]}>
            <boxGeometry args={[0.1, 0.1, 0.02]} />
            <meshStandardMaterial color={aberto ? '#3dff7a' : '#ff4a3d'} emissive={aberto ? '#3dff7a' : '#ff4a3d'} emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------ Bagunça da casa

/** Números pseudoaleatórios fixos, para a bagunça não mudar de lugar a cada visita. */
function sorteio(semente: number) {
  let x = semente;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}

const CORES_ENTULHO = ['#8a6a45', '#6b4a2f', '#9a948a', '#5b5a57', '#7a5236', '#3a3d42', '#a89a7c'];

function Entulho({ parte, d }: { parte: ParteDaCasa; d: { x: number; z: number } }) {
  const pecas = useMemo(() => {
    const rnd = sorteio(parte.id.length * 7919 + 13);
    const lista: { x: number; z: number; w: number; h: number; dd: number; rot: number; cor: string; saco: boolean }[] = [];
    for (const c of parte.caixas) {
      const bx = deslocar(c, d);
      const area = (bx.maxX - bx.minX) * (bx.maxZ - bx.minZ);
      const n = Math.max(3, Math.round(area / 1.6));
      for (let i = 0; i < n; i++) {
        lista.push({
          x: bx.minX + 0.4 + rnd() * (bx.maxX - bx.minX - 0.8),
          z: bx.minZ + 0.4 + rnd() * (bx.maxZ - bx.minZ - 0.8),
          w: 0.4 + rnd() * 1.1,
          h: 0.25 + rnd() * 1.1,
          dd: 0.4 + rnd() * 0.9,
          rot: rnd() * Math.PI,
          cor: CORES_ENTULHO[Math.floor(rnd() * CORES_ENTULHO.length)],
          saco: rnd() < 0.3,
        });
      }
    }
    return lista;
  }, [parte, d]);
  return (
    <>
      {pecas.map((p, i) => p.saco ? (
        <mesh key={i} position={[p.x, 0.3, p.z]} scale={[1, 0.75, 1]} castShadow>
          <sphereGeometry args={[0.38, 10, 8]} />
          <meshStandardMaterial color="#1c1d1f" roughness={0.6} />
        </mesh>
      ) : (
        <mesh key={i} position={[p.x, p.h / 2, p.z]} rotation={[0, p.rot, (i % 5 === 0 ? 0.3 : 0)]} castShadow receiveShadow>
          <boxGeometry args={[p.w, p.h, p.dd]} />
          <meshStandardMaterial color={p.cor} roughness={0.95} />
        </mesh>
      ))}
      {/* fita de isolamento, amarela e preta */}
      {parte.fita.map((f, i) => {
        const x0 = f.x0 + d.x, x1 = f.x1 + d.x, z0 = f.z0 + d.z, z1 = f.z1 + d.z;
        const comp = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.max(1, Math.round(comp / 0.5));
        return (
          <group key={`f${i}`} position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} rotation={[0, -Math.atan2(z1 - z0, x1 - x0), 0]}>
            {Array.from({ length: n }, (_, k) => (
              <mesh key={k} position={[-comp / 2 + comp * (k + 0.5) / n, 1.0, 0]}>
                <boxGeometry args={[comp / n, 0.12, 0.02]} />
                <meshStandardMaterial color={k % 2 ? '#16181c' : '#f2c230'} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}

/** Ratos correndo pela parte ainda suja: andam em linha reta, param e mudam de direção. */
function Ratos({ parte, d }: { parte: ParteDaCasa; d: { x: number; z: number } }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const ratos = useMemo(() => {
    const rnd = sorteio(parte.id.length * 104729 + 7);
    const caixas = parte.caixas.map((c) => deslocar(c, d));
    return Array.from({ length: 2 + parte.caixas.length }, (_, i) => {
      const c = caixas[i % caixas.length];
      return { c, x: c.minX + rnd() * (c.maxX - c.minX), z: c.minZ + rnd() * (c.maxZ - c.minZ), ang: rnd() * Math.PI * 2, pausa: 0, rnd };
    });
  }, [parte, d]);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    ratos.forEach((r, i) => {
      if (r.pausa > 0) r.pausa -= dt;
      else {
        r.x += Math.sin(r.ang) * 2.6 * dt;
        r.z += Math.cos(r.ang) * 2.6 * dt;
        const fora = r.x < r.c.minX + 0.2 || r.x > r.c.maxX - 0.2 || r.z < r.c.minZ + 0.2 || r.z > r.c.maxZ - 0.2;
        if (fora || r.rnd() < dt * 0.8) {
          r.x = THREE.MathUtils.clamp(r.x, r.c.minX + 0.2, r.c.maxX - 0.2);
          r.z = THREE.MathUtils.clamp(r.z, r.c.minZ + 0.2, r.c.maxZ - 0.2);
          r.ang = r.rnd() * Math.PI * 2;
          r.pausa = r.rnd() < 0.4 ? 0.3 + r.rnd() * 1.2 : 0;
        }
      }
      const g = refs.current[i];
      if (g) { g.position.set(r.x, 0, r.z); g.rotation.y = r.ang; }
    });
  });
  return (
    <>
      {ratos.map((_, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g; }}>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[0.12, 0.1, 0.24]} /><meshStandardMaterial color="#6e6a66" /></mesh>
          <mesh position={[0, 0.09, 0.14]}><boxGeometry args={[0.08, 0.07, 0.08]} /><meshStandardMaterial color="#7a7672" /></mesh>
          <mesh position={[0, 0.06, -0.24]}><boxGeometry args={[0.02, 0.02, 0.22]} /><meshStandardMaterial color="#c9a6a0" /></mesh>
        </group>
      ))}
    </>
  );
}

function Bagunca() {
  const d = useLayout((s) => s.layout.deslocamento);
  const limpas = useGame((s) => s.casaLimpa);
  if (!d) return null;
  return (
    <>
      {PARTES_DA_CASA.filter((p) => !limpas.includes(p.id)).map((p) => (
        <group key={p.id}>
          <Entulho parte={p} d={d} />
          <Ratos parte={p} d={d} />
        </group>
      ))}
    </>
  );
}
