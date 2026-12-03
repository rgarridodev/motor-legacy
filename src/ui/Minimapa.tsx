// Minimapa no canto: só o bloco atual, visto de cima, com o mecânico e as saídas para os vizinhos.
import { useEffect, useRef } from 'react';
import { useGame } from '../game/store';
import { entornoDoLayout, useLayout } from '../game/layout';
import { BLOCO, BLOCOS_BY_ID, DIRECOES, vizinho } from '../game/blocos';
import { COR_CHAO } from '../game/entorno';
import { playerPos } from '../scene/Player';
import { transitoAgora } from '../game/transito';

const TAM = 176;

export function Minimapa() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useGame((s) => s.area);
  const panel = useGame((s) => s.panel);
  const nome = BLOCOS_BY_ID[area]?.nome ?? '';

  useEffect(() => {
    let raf = 0;
    const desenhar = () => {
      raf = requestAnimationFrame(desenhar);
      const c = canvas.current;
      const g = c?.getContext('2d');
      if (!c || !g) return;
      const layout = useLayout.getState().layout;
      const id = layout.area;
      const w = BLOCO.maxX - BLOCO.minX;
      const d = BLOCO.maxZ - BLOCO.minZ;
      const esc = TAM / Math.max(w, d);
      const px = (x: number) => (x - BLOCO.minX) * esc;
      const pz = (z: number) => (z - BLOCO.minZ) * esc;
      const ret = (b: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
        g.fillRect(px(b.minX), pz(b.minZ), (b.maxX - b.minX) * esc, (b.maxZ - b.minZ) * esc);

      const e = layout.origem === 'padrao' || id === 'oficina' ? entornoDoLayout(layout) : undefined;
      g.clearRect(0, 0, TAM, TAM);
      g.fillStyle = e ? COR_CHAO[e.base] : '#55524c';
      g.fillRect(0, 0, w * esc, d * esc);
      if (e) for (const ch of e.chao) { g.fillStyle = COR_CHAO[ch.tipo]; ret(ch.box); }
      // a oficina (piso) no bloco da oficina
      if (layout.pegada) { g.fillStyle = '#6d6e6c'; ret(layout.pegada); }
      g.fillStyle = 'rgba(20, 22, 26, 0.85)';
      for (const b of layout.colliders) ret(b);
      // viaduto e coberturas: por baixo se passa
      if (e) {
        g.fillStyle = 'rgba(20, 22, 26, 0.35)';
        for (const p of e.predios) if (p.elevacao) ret(p.box);
      }
      // carros andando
      g.fillStyle = '#e8e2cf';
      for (const b of transitoAgora.caixas) ret(b);

      // saídas para blocos abertos (verde) e fechados (vermelho)
      for (const dir of DIRECOES) {
        const v = vizinho(id, dir);
        for (const a of BLOCOS_BY_ID[id]?.aberturas[dir] ?? []) {
          g.fillStyle = v?.pronto ? '#5fd38a' : '#e06a5a';
          const t = 3;
          if (dir === 'norte') g.fillRect(px(a.de), 0, (a.ate - a.de) * esc, t);
          else if (dir === 'sul') g.fillRect(px(a.de), d * esc - t, (a.ate - a.de) * esc, t);
          else if (dir === 'oeste') g.fillRect(0, pz(a.de), t, (a.ate - a.de) * esc);
          else g.fillRect(w * esc - t, pz(a.de), t, (a.ate - a.de) * esc);
        }
      }

      // o mecânico
      g.fillStyle = '#ff8a3d';
      g.strokeStyle = '#16181c';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(px(playerPos.x), pz(playerPos.z), 4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    };
    desenhar();
    return () => cancelAnimationFrame(raf);
  }, []);

  if (panel) return null;
  return (
    <div className="minimapa">
      <div className="minimapa-nome">{nome}</div>
      <canvas ref={canvas} width={TAM} height={TAM} />
    </div>
  );
}
