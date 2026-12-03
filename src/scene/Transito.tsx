// Cidade com movimento: carros passando nas ruas e carros parados em paralelo ao meio-fio.
// O movimento fica na rua, nunca dentro da oficina. Quem está na faixa faz o carro parar (e buzinar).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../game/store';
import { entornoDoLayout, useLayout } from '../game/layout';
import type { Box } from '../game/layout';
import { FAIXAS_DA_RUA } from '../game/entorno';
import type { Faixa } from '../game/entorno';
import { BLOCO } from '../game/blocos';
import { CARROS_DA_RUA, CARS_BY_ID } from '../game/data';
import { intervaloDoTransito, transitoAgora } from '../game/transito';
import { CarModel } from './CarModel';
import { playerPos } from './Player';

/** Os carros nascem e somem um pouco além da borda do bloco. */
const INICIO = BLOCO.minX - 8;
const FIM = BLOCO.maxX + 8;
const LARGURA_CARRO = 1.8;
/** Distância que o carro deixa para o da frente (e para quem está na rua). */
const FOLGA = 1.8;
const ACELERA = 3.2;
const FREIA = 14;

interface Carro { id: number; carId: string; faixa: number; x: number; v: number; vmax: number; len: number; parado: number }

let proximoId = 1;
const novoCarro = (faixa: number, x: number, v?: number): Carro => {
  const carId = CARROS_DA_RUA[Math.floor(Math.random() * CARROS_DA_RUA.length)];
  const vmax = 6.5 + Math.random() * 4;
  return { id: proximoId++, carId, faixa, x, v: v ?? vmax, vmax, len: CARS_BY_ID[carId].comprimento, parado: 0 };
};

/** O bloco já começa com movimento: carros espalhados pelas faixas. */
function carrosIniciais(faixas: Faixa[]) {
  const min = useGame.getState().minutes;
  const iniciais: Carro[] = [];
  faixas.forEach((f, i) => {
    let pos = f.sentido > 0 ? INICIO : FIM;
    for (;;) {
      pos += f.sentido * intervaloDoTransito(min) * 8;
      if (pos < INICIO || pos > FIM) break;
      iniciais.push(novoCarro(i, pos));
    }
  });
  return iniciais;
}

/** Carros andando nas faixas do bloco. Remonta a cada troca de bloco. */
function CarrosAndando({ faixas }: { faixas: Faixa[] }) {
  const [lista, setLista] = useState(() => carrosIniciais(faixas));
  const carros = useRef<Carro[]>(lista);
  const grupos = useRef(new Map<number, THREE.Group>());
  // primeiro carro novo de cada faixa: logo no começo (o tempo conta a partir do primeiro quadro)
  const espera = useRef<number[]>(faixas.map((_, i) => 0.5 + i * 0.7));
  const buzinou = useRef(-99);

  // ao sair do bloco, a rua fica vazia para o mecânico
  useEffect(() => () => { transitoAgora.caixas = []; }, []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = useGame.getState();
    let mudou = false;

    // nasce carro novo em cada faixa quando dá o tempo e a entrada está livre
    faixas.forEach((f, i) => {
      espera.current[i] -= dt;
      if (espera.current[i] > 0) return;
      const entrada = f.sentido > 0 ? INICIO : FIM;
      const livre = carros.current.every((c) => c.faixa !== i || Math.abs(c.x - entrada) > 9);
      if (!livre) return;
      carros.current.push(novoCarro(i, entrada));
      espera.current[i] = intervaloDoTransito(s.minutes);
      mudou = true;
    });

    const caixas: Box[] = [];
    let travadoPeloMecanico = false;
    for (const c of carros.current) {
      const f = faixas[c.faixa];
      // o carro da frente na mesma faixa
      let vao = Infinity;
      for (const o of carros.current) {
        if (o === c || o.faixa !== c.faixa) continue;
        const d = (o.x - c.x) * f.sentido;
        if (d > 0) vao = Math.min(vao, d - (o.len + c.len) / 2);
      }
      // o mecânico na faixa (só nas ruas do chão; o viaduto fica lá em cima)
      let porCausaDoMecanico = false;
      if (!f.y && Math.abs(playerPos.z - f.z) < LARGURA_CARRO / 2 + 0.6) {
        const d = (playerPos.x - c.x) * f.sentido - c.len / 2 - 0.5;
        if (d > -0.3 && d < vao) { vao = d; porCausaDoMecanico = true; }
      }
      const alvo = vao < FOLGA ? 0 : vao < FOLGA + 9 ? (c.vmax * (vao - FOLGA)) / 9 : c.vmax;
      c.v += THREE.MathUtils.clamp(alvo - c.v, -FREIA * dt, ACELERA * dt);
      c.v = Math.max(0, c.v);
      c.x += f.sentido * c.v * dt;
      c.parado = porCausaDoMecanico && c.v < 0.2 ? c.parado + dt : 0;
      if (c.parado > 1.4) travadoPeloMecanico = true;

      const g = grupos.current.get(c.id);
      if (g) g.position.set(c.x, f.y ?? 0, f.z);
      if (!f.y) caixas.push({ minX: c.x - c.len / 2, maxX: c.x + c.len / 2, minZ: f.z - LARGURA_CARRO / 2, maxZ: f.z + LARGURA_CARRO / 2 });
    }
    transitoAgora.caixas = caixas;

    if (travadoPeloMecanico && clock.elapsedTime - buzinou.current > 8 && !s.panel) {
      buzinou.current = clock.elapsedTime;
      s.toast('Bi-bííí! Sai da frente, mecânico!');
    }

    // quem passou do fim da rua some
    const antes = carros.current.length;
    carros.current = carros.current.filter((c) => c.x >= INICIO - 1 && c.x <= FIM + 1);
    if (mudou || carros.current.length !== antes) setLista([...carros.current]);
  });

  return (
    <>
      {lista.map((c) => {
        const f = faixas[c.faixa];
        return (
          <group
            key={c.id}
            ref={(g) => { if (g) grupos.current.set(c.id, g); else grupos.current.delete(c.id); }}
            position={[c.x, f.y ?? 0, f.z]}
            rotation={[0, f.sentido > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <CarModel car={CARS_BY_ID[c.carId]} />
          </group>
        );
      })}
    </>
  );
}

/** Carros parados no meio-fio e nos pátios (as colisões deles já estão no layout do bloco). */
function CarrosParados() {
  const layout = useLayout((s) => s.layout);
  // num bloco que veio de um .glb próprio (fora a oficina), quem decide o que tem na rua é o arquivo
  const e = layout.origem === 'padrao' || layout.area === 'oficina' ? entornoDoLayout(layout) : undefined;
  if (!e) return null;
  return (
    <>
      {e.estacionados.map((c, i) => (
        <group key={i} position={[c.x, 0, c.z]} rotation={[0, c.rot, 0]}>
          <CarModel car={CARS_BY_ID[c.carId]} look={{ faroisAcesos: false }} />
        </group>
      ))}
    </>
  );
}

export function Transito() {
  const area = useLayout((s) => s.layout.area);
  const origem = useLayout((s) => s.layout.origem);
  const faixas = useMemo(() => {
    const layout = useLayout.getState().layout;
    return [...FAIXAS_DA_RUA, ...(entornoDoLayout(layout)?.faixas ?? [])];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, origem]);
  return (
    <>
      <CarrosAndando key={`${area}:${origem}`} faixas={faixas} />
      <CarrosParados />
    </>
  );
}
