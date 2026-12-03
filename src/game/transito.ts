// Trânsito do bairro: o que a cena (scene/Transito.tsx) conta para o resto do jogo a cada quadro.
// O mecânico não atravessa os carros andando, e o minimapa desenha os carros na rua.
import type { Box } from './layout';

export const transitoAgora: { caixas: Box[] } = { caixas: [] };

/** Quantos segundos entre um carro e outro em cada faixa, conforme a hora do jogo. */
export function intervaloDoTransito(minutos: number) {
  const h = (minutos % (24 * 60)) / 60;
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  // hora do rush: de manhã cedo e no fim da tarde
  if ((h >= 7 && h < 9) || (h >= 17 && h < 19.5)) return r(1.8, 3.6);
  if (h >= 6 && h < 22) return r(3.2, 7.5);
  // madrugada: quase ninguém
  return r(10, 24);
}
