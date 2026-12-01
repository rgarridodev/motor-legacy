import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { World } from './scene/World';
import { RaceScene } from './race/RaceScene';
import { RaceHud } from './race/RaceHud';
import { Hud, Toasts } from './ui/Hud';
import { MemoriaPopup, Panels } from './ui/Panels';
import { useGame } from './game/store';
import type { PanelId } from './game/store';
import { exportarOficinaPadrao } from './scene/exportarOficina';
import { useLayout } from './game/layout';

const MODO_EXPORTAR = new URLSearchParams(location.search).has('exportar');

function BotaoExportar() {
  const origem = useLayout((s) => s.layout.origem);
  if (!MODO_EXPORTAR) return null;
  return (
    <div className="exportar">
      {origem === 'padrao' ? (
        <>
          <button className="btn btn-primary" onClick={() => exportarOficinaPadrao().catch((e) => useGame.getState().toast(e.message, 'bad'))}>Baixar a oficina atual (oficina.glb)</button>
          <span>Vai para a sua pasta Downloads, com marcadores e caixas de colisão.</span>
        </>
      ) : (
        <span>Já existe uma oficina em public/maps/oficina.glb. Tire o arquivo de lá para exportar a oficina padrão.</span>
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
          <Canvas key="oficina" shadows dpr={[1, 2]} camera={{ fov: 42, near: 0.1, far: 200, position: [0, 10, 12] }}>
            <World />
          </Canvas>
          <Hud />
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
