// Racha da madrugada: arrancada de 402 m (1/4 de milha) na Av. Industrial.

export interface Corrida {
  id: string;
  oponente: string;
  apelido: string;
  carId: string;
  cor: string;
  cv: number;
  peso: number;
  aderencia: number;
  /** 0 a 1: quão perto do giro ideal ele troca e larga. */
  habilidade: number;
  premio: number;
  requer?: string;
  chefe?: boolean;
  texto: string;
}

export const CORRIDAS: Corrida[] = [
  {
    id: 'dudu', oponente: 'Dudu', apelido: 'Dudu Rebaixado', carId: 'duno', cor: '#e6e3d6',
    cv: 105, peso: 880, aderencia: 0.74, habilidade: 0.35, premio: 300,
    texto: 'Duno Mille com turbo de lata. Mais barulho que velocidade.',
  },
  {
    id: 'japa', oponente: 'Japa', apelido: 'Japa do Civitas', carId: 'civitas', cor: '#e8e8e8',
    cv: 168, peso: 1240, aderencia: 0.82, habilidade: 0.55, premio: 700, requer: 'dudu',
    texto: 'Civitas com cabeçote preparado. Troca de marcha certinha.',
  },
  {
    id: 'fabinho', oponente: 'Fabinho', apelido: 'Fabinho do Som', carId: 'orix', cor: '#1b6fd8',
    cv: 215, peso: 1090, aderencia: 0.84, habilidade: 0.68, premio: 1400, requer: 'japa',
    texto: 'Orix com turbo maior e 2 mil watts de som. Larga muito bem.',
  },
  {
    id: 'vini', oponente: 'Vini', apelido: 'Vini Turbo', carId: 'golo', cor: '#121316',
    cv: 300, peso: 1010, aderencia: 0.92, habilidade: 0.85, premio: 3500, requer: 'fabinho', chefe: true,
    texto: 'O neto do Válter, da Oficina Turbo. O Golo dele é o carro mais rápido do bairro.',
  },
];

export const CORRIDAS_BY_ID: Record<string, Corrida> = Object.fromEntries(CORRIDAS.map((c) => [c.id, c]));
