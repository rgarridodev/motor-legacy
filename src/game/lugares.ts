// Lugares do bairro com porta: chegando perto e apertando E, abre o painel do lugar.
// A porta é desenhada na fachada; o mecânico fica de pé logo na frente dela.
import type { Direcao } from './blocos';

export type LugarId =
  | 'turbo' | 'aurora' | 'primavera' | 'mercado' | 'conforto' | 'ferro-velho' | 'delegacia' | 'igreja' | 'banca' | 'borracharia';

export interface Lugar {
  id: LugarId;
  nome: string;
  bloco: string;
  /** A porta na fachada e para que lado ela abre (o lado da rua). */
  porta: { x: number; z: number; dir: Direcao };
  /** Quem cuida do lugar (aparece no painel com os corações). */
  dono?: string;
  texto: string;
}

export const LUGARES: Lugar[] = [
  { id: 'turbo', nome: 'Oficina Turbo', bloco: 'oficina', porta: { x: -6, z: 25.6, dir: 'norte' }, dono: 'vini',
    texto: 'Elevadores novos, scanner de última geração e um Golo preto parado na entrada. O Válter abriu a Turbo em 1984, do outro lado da rua da oficina do seu avô. Hoje quem toca é o neto dele.' },
  { id: 'aurora', nome: 'Edifício Aurora', bloco: 'edificios', porta: { x: -17, z: 4, dir: 'sul' },
    texto: 'Catorze andares, o primeiro prédio alto do bairro. O porteiro conhece todo mundo pelo nome.' },
  { id: 'primavera', nome: 'Edifício Primavera', bloco: 'edificios', porta: { x: 17, z: 4, dir: 'sul' },
    texto: 'Doze andares e um jardim na frente que a Dona Benê não deixa ninguém pisar.' },
  { id: 'mercado', nome: 'Mercado do Zé', bloco: 'mercado', porta: { x: -17, z: 7.6, dir: 'sul' }, dono: 'rosana',
    texto: 'Cheiro de pão de queijo saindo do forno. O Zé, de 82 anos, ainda confere o caixa de vez em quando.' },
  { id: 'conforto', nome: 'Casa & Conforto', bloco: 'mercado', porta: { x: 17, z: 7.6, dir: 'sul' },
    texto: 'Móveis, colchões e eletrodomésticos. O vendedor promete entrega no mesmo dia, “se o caminhão ajudar”.' },
  { id: 'ferro-velho', nome: 'Ferro-velho do Nonato', bloco: 'ferro-velho', porta: { x: -23.5, z: 4.6, dir: 'sul' }, dono: 'nonato',
    texto: 'Um escritório de tábua, um rádio de pilha e uma parede inteira de placas antigas. Lá fora, carcaças até onde a vista alcança.' },
  { id: 'delegacia', nome: 'Delegacia · 5º DP', bloco: 'delegacia', porta: { x: -9, z: -13, dir: 'leste' }, dono: 'lucia',
    texto: 'Balcão, cadeiras de plástico e um ventilador de teto que gira devagar. Na parede, as fotos dos delegados desde 1970.' },
  { id: 'igreja', nome: 'Igreja da Paz', bloco: 'praca', porta: { x: 0, z: -14, dir: 'sul' }, dono: 'elias',
    texto: 'Bancos de madeira, um ventilador barulhento e, lá em cima da torre, o sino que seu avô consertou.' },
  { id: 'banca', nome: 'Banca da praça', bloco: 'praca', porta: { x: 22.75, z: 5.6, dir: 'sul' },
    texto: 'Jornal, figurinha, revista de carro antiga e bala de goma. O dono cochila atrás do balcão.' },
  { id: 'borracharia', nome: 'Borracharia do Tião', bloco: 'borracharia', porta: { x: 12, z: -17, dir: 'oeste' }, dono: 'tiao',
    texto: 'Pneus empilhados até o teto, um compressor que ronca e um rádio sempre no jogo do Atlético.' },
];

export const LUGARES_BY_ID = Object.fromEntries(LUGARES.map((l) => [l.id, l])) as Record<LugarId, Lugar>;

const PASSO: Record<Direcao, [number, number]> = { norte: [0, -1], sul: [0, 1], leste: [1, 0], oeste: [-1, 0] };

/** Onde se fica de pé para entrar: logo na frente da porta. */
export function pontoDoLugar(l: Lugar) {
  const [dx, dz] = PASSO[l.porta.dir];
  return { x: l.porta.x + dx * 0.8, z: l.porta.z + dz * 0.8 };
}

// ------------------------------------------------------------ o que se consome nos lugares

export interface Consumo {
  id: string;
  lugar: LugarId;
  nome: string;
  desc: string;
  preco: number;
  energia: number;
  /** Minutos de jogo que leva. */
  minutos: number;
}

/** Cada um vale uma vez por dia. */
export const CONSUMOS: Consumo[] = [
  { id: 'cafe', lugar: 'mercado', nome: 'Café coado', desc: 'Copo americano, forte e doce.', preco: 5, energia: 8, minutos: 10 },
  { id: 'pao', lugar: 'mercado', nome: 'Pão de queijo', desc: 'Saindo do forno.', preco: 8, energia: 12, minutos: 10 },
  { id: 'coxinha', lugar: 'mercado', nome: 'Coxinha da Dona Neide', desc: 'Frango com catupiry. Acaba cedo.', preco: 10, energia: 15, minutos: 15 },
  { id: 'pf', lugar: 'mercado', nome: 'Prato feito', desc: 'Arroz, feijão, bife, batata frita e salada.', preco: 28, energia: 35, minutos: 40 },
  { id: 'banco_igreja', lugar: 'igreja', nome: 'Descansar num banco', desc: 'Meia hora de silêncio e ventilador.', preco: 0, energia: 8, minutos: 30 },
];

/** Móveis da Casa & Conforto: vitrine por enquanto (a reforma da casa vem depois). */
export const VITRINE_MOVEIS = [
  { nome: 'Cama box de casal', preco: 1200 },
  { nome: 'Cafeteira elétrica', preco: 180 },
  { nome: 'Geladeira duplex', preco: 2400 },
  { nome: 'TV de 32 polegadas', preco: 1100 },
  { nome: 'Rádio com faixa da polícia', preco: 350 },
  { nome: 'Poltrona do papai', preco: 650 },
];

/** Manchetes do jornal da banca: uma por dia. */
export const MANCHETES = [
  'Prefeitura promete recapear a Av. Industrial “ainda este ano”.',
  'Atlético empata no Mineirão e torcida reclama do técnico.',
  'Moradores pedem semáforo na rua da oficina: “o trânsito piorou”.',
  'Racha na madrugada assusta vizinhos da Industrial; polícia diz que vai apurar.',
  'Igreja da Paz faz bazar no sábado; renda vai para a reforma do telhado.',
  'Calor de 33 graus: Dr. Hélio recomenda beber água e evitar o sol do meio-dia.',
  'Oficina Turbo inaugura scanner novo e oferece revisão com desconto.',
  'Mercado do Zé completa 50 anos e o Zé, 82: “ainda confiro o caixa”.',
];
