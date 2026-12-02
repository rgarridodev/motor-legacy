import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { World } from './scene/World';
import { RaceScene } from './race/RaceScene';
import { RaceHud } from './race/RaceHud';
import { Hud, Toasts } from './ui/Hud';
import { MemoriaPopup, Panels } from './ui/Panels';
import { useGame } from './game/store';
import type { PanelId } from './game/store';
import { exportarBlocoAtual } from './scene/exportarOficina';
import { useLayout } from './game/layout';
import { BLOCOS_BY_ID } from './game/blocos';
import { Minimapa } from './ui/Minimapa';

const MODO_EXPORTAR = new URLSearchParams(location.search).has('exportar');

function BotaoExportar() {
  const origem = useLayout((s) => s.layout.origem);
  const area = useLayout((s) => s.layout.area);
  const arquivo = BLOCOS_BY_ID[area]?.arquivo ?? 'oficina.glb';
  if (!MODO_EXPORTAR) return null;
  return (
    <div className="exportar">
      {origem === 'padrao' ? (
        <>
          <button className="btn btn-primary" onClick={() => exportarBlocoAtual().catch((e) => useGame.getState().toast(e.message, 'bad'))}>Baixar este bloco ({arquivo})</button>
          <span>Vai para a sua pasta Downloads, com marcadores e caixas de colisão.</span>
        </>
      ) : (
        <span>Este bloco já vem de public/maps/{arquivo}. Tire o arquivo de lá para exportar o bloco feito em código.</span>
      )}
    </div>
  );
}

const ATALHOS: Record<string, PanelId> = { KeyH: 'skills', KeyC: 'cidade', KeyJ: 'diario' };

export default function App() {
  const mode = useGame((s) => s.mode);
  const transicao = useGame((s) => s.transicao);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const s = useGame.getState();
      if (s.mode !== 'oficina' || s.memoriaFila.length) return;
      if (e.code === 'Escape') s.closePanel();
      else if (e.code === 'KeyE') s.interact();
      else if (e.code === 'KeyM') {
        if (s.panel === 'mapa') s.closePanel();
        else if (!s.panel) {
          if (s.temMapa) s.openPanel('mapa');
          else s.toast('Você ainda não tem um mapa do bairro.');
        }
      }
      else if (ATALHOS[e.code]) {
        if (s.panel === ATALHOS[e.code]) s.closePanel();
        else if (!s.panel) s.openPanel(ATALHOS[e.code]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      {mode === 'oficina' ? (
        <>
          <Canvas key="oficina" shadows dpr={[1, 2]} gl={{ localClippingEnabled: true }} camera={{ fov: 42, near: 0.1, far: 200, position: [0, 10, 12] }}>
            <World />
          </Canvas>
          <Hud />
          <Minimapa />
          <Panels />
        </>
      ) : (
        <>
          <Canvas key="corrida" dpr={[1, 2]} camera={{ fov: 52, near: 0.1, far: 400, position: [2, 2, 8] }}>
            <RaceScene />
          </Canvas>
          <RaceHud />
        </>
      )}
      {mode === 'oficina' && <BotaoExportar />}
      <div className={`fade ${transicao ? 'on' : ''}`} />
      <MemoriaPopup />
      <Toasts />
    </div>
  );
}
