// Dados do jogo: habilidades, peças, carros e melhorias do carro-projeto.
// Tudo aqui é editável à vontade: o resto do código lê destas tabelas.

export type SkillId = 'mecanica' | 'suspensao' | 'eletrica' | 'funilaria';

export const SKILL_IDS: SkillId[] = ['mecanica', 'suspensao', 'eletrica', 'funilaria'];

export const SKILLS: Record<SkillId, { nome: string; curto: string; cor: string }> = {
  mecanica: { nome: 'Mecânica', curto: 'MEC', cor: '#ff8a3d' },
  suspensao: { nome: 'Suspensão e freios', curto: 'SUS', cor: '#4fb3e8' },
  eletrica: { nome: 'Elétrica', curto: 'ELE', cor: '#f4cf4a' },
  funilaria: { nome: 'Funilaria e pintura', curto: 'FUN', cor: '#d07ae0' },
};

export const MAX_LEVEL = 10;
/** XP necessário para sair do nível atual para o próximo. */
export const xpToNext = (level: number) => 40 + level * 30;

// ---------------------------------------------------------------- Peças

export interface Part {
  id: string;
  nome: string;
  skill: SkillId;
  /** Nível da habilidade para comprar, inspecionar e trocar a peça. */
  minLevel: number;
  /** Quanto custa comprar a peça. O cliente paga 20% a mais. */
  preco: number;
  /** Mão de obra cobrada do cliente. */
  maoDeObra: number;
  /** Minutos de jogo para trocar (cai com o nível da habilidade). */
  tempo: number;
  xp: number;
  /** Como o cliente descreve o defeito. */
  sintomas: string[];
}

export const PARTS: Part[] = [
  // Mecânica
  { id: 'oleo', nome: 'Óleo e filtro de óleo', skill: 'mecanica', minLevel: 1, preco: 60, maoDeObra: 40, tempo: 30, xp: 10,
    sintomas: ['a luz do óleo acendeu no painel', 'o motor está fazendo um barulho seco'] },
  { id: 'velas', nome: 'Velas de ignição', skill: 'mecanica', minLevel: 1, preco: 80, maoDeObra: 50, tempo: 40, xp: 12,
    sintomas: ['o motor está falhando, dá uns engasgos', 'demora para pegar e treme parado'] },
  { id: 'filtro_ar', nome: 'Filtro de ar', skill: 'mecanica', minLevel: 1, preco: 40, maoDeObra: 20, tempo: 15, xp: 8,
    sintomas: ['o carro está fraco na subida', 'está gastando mais gasolina que o normal'] },
  { id: 'correia', nome: 'Correia auxiliar', skill: 'mecanica', minLevel: 2, preco: 120, maoDeObra: 80, tempo: 50, xp: 16,
    sintomas: ['tem um chiado quando eu ligo o carro'] },
  { id: 'embreagem', nome: 'Kit de embreagem', skill: 'mecanica', minLevel: 3, preco: 450, maoDeObra: 250, tempo: 150, xp: 35,
    sintomas: ['eu acelero e o carro não sai, parece que patina', 'sinto cheiro de queimado quando arranco'] },
  { id: 'bomba_agua', nome: 'Bomba d’água', skill: 'mecanica', minLevel: 4, preco: 220, maoDeObra: 150, tempo: 90, xp: 28,
    sintomas: ['o ponteiro da temperatura sobe demais', 'está pingando água embaixo do carro'] },

  // Suspensão e freios
  { id: 'pastilhas', nome: 'Pastilhas de freio', skill: 'suspensao', minLevel: 1, preco: 120, maoDeObra: 60, tempo: 40, xp: 12,
    sintomas: ['faz um barulho fino quando eu freio'] },
  { id: 'pneus', nome: 'Jogo de pneus', skill: 'suspensao', minLevel: 1, preco: 400, maoDeObra: 60, tempo: 45, xp: 12,
    sintomas: ['o carro está puxando para um lado', 'meu sogro disse que o pneu está careca'] },
  { id: 'discos', nome: 'Discos de freio', skill: 'suspensao', minLevel: 2, preco: 260, maoDeObra: 100, tempo: 60, xp: 18,
    sintomas: ['o volante treme quando eu freio'] },
  { id: 'amortecedor', nome: 'Amortecedores', skill: 'suspensao', minLevel: 2, preco: 300, maoDeObra: 150, tempo: 90, xp: 22,
    sintomas: ['o carro balança demais depois de uma lombada'] },
  { id: 'bieleta', nome: 'Bieletas', skill: 'suspensao', minLevel: 3, preco: 90, maoDeObra: 60, tempo: 40, xp: 18,
    sintomas: ['tem um toc-toc na frente quando passo em buraco'] },

  // Elétrica
  { id: 'bateria', nome: 'Bateria', skill: 'eletrica', minLevel: 1, preco: 350, maoDeObra: 30, tempo: 20, xp: 10,
    sintomas: ['de manhã o carro não pega de jeito nenhum'] },
  { id: 'lampadas', nome: 'Lâmpadas do farol', skill: 'eletrica', minLevel: 1, preco: 30, maoDeObra: 20, tempo: 15, xp: 6,
    sintomas: ['um farol está queimado'] },
  { id: 'alternador', nome: 'Alternador', skill: 'eletrica', minLevel: 2, preco: 500, maoDeObra: 150, tempo: 80, xp: 24,
    sintomas: ['a bateria descarrega toda hora e as luzes ficam fracas'] },
  { id: 'sensor_o2', nome: 'Sonda lambda', skill: 'eletrica', minLevel: 4, preco: 260, maoDeObra: 90, tempo: 45, xp: 26,
    sintomas: ['a luz da injeção acendeu', 'o consumo ficou absurdo'] },

  // Funilaria e pintura
  { id: 'para_choque', nome: 'Para-choque', skill: 'funilaria', minLevel: 1, preco: 350, maoDeObra: 200, tempo: 90, xp: 16,
    sintomas: ['bati de leve na garagem e amassou o para-choque'] },
  { id: 'retrovisor', nome: 'Retrovisor', skill: 'funilaria', minLevel: 2, preco: 150, maoDeObra: 40, tempo: 25, xp: 10,
    sintomas: ['quebraram meu retrovisor na rua'] },
  { id: 'pintura', nome: 'Pintura do capô', skill: 'funilaria', minLevel: 3, preco: 200, maoDeObra: 350, tempo: 180, xp: 32,
    sintomas: ['a pintura do capô está toda queimada de sol'] },
];

export const PARTS_BY_ID: Record<string, Part> = Object.fromEntries(PARTS.map((p) => [p.id, p]));

// ---------------------------------------------------------------- Carros

export type BodyType = 'hatch' | 'sedan' | 'pickup' | 'classic' | 'beetle' | 'van';

export interface CarDef {
  id: string;
  /** Nome fictício que aparece no jogo. */
  nome: string;
  ano: number;
  /** Só para referência: em que carro real o modelo se inspira. */
  inspiradoEm: string;
  tipo: BodyType;
  cor: string;
  /** Comprimento em metros: o modelo 3D real é escalado para ele. */
  comprimento: number;
  /** Giro extra se o modelo .glb vier virado (radianos). */
  modeloRotY?: number;
}

/**
 * Modelos 3D reais: salve em public/models/<id>.glb (ex.: public/models/civitas.glb).
 * Sem o arquivo, o jogo usa o carro provisório feito com blocos.
 */
export const modelUrl = (id: string) => `/models/${id}.glb`;

export const CLIENT_CARS: CarDef[] = [
  { id: 'besouro', nome: 'Besouro 1300', ano: 1976, inspiradoEm: 'Fusca', tipo: 'beetle', cor: '#3b6ea5', comprimento: 4.05 },
  { id: 'duno', nome: 'Duno Mille', ano: 2008, inspiradoEm: 'Fiat Uno', tipo: 'hatch', cor: '#d9d9d0', comprimento: 3.7 },
  { id: 'golo', nome: 'Golo GTX', ano: 1998, inspiradoEm: 'VW Gol GTI', tipo: 'hatch', cor: '#b3262a', comprimento: 3.85 },
  { id: 'civitas', nome: 'Civitas EXR', ano: 2014, inspiradoEm: 'Honda Civic', tipo: 'sedan', cor: '#2c2f33', comprimento: 4.55 },
  { id: 'coroa', nome: 'Coroa XLi', ano: 2019, inspiradoEm: 'Toyota Corolla', tipo: 'sedan', cor: '#c3c7cc', comprimento: 4.6 },
  { id: 'hylander', nome: 'Hylander SRV', ano: 2017, inspiradoEm: 'Toyota Hilux', tipo: 'pickup', cor: '#f1f1ee', comprimento: 5.3 },
  { id: 'orix', nome: 'Orix LTZ', ano: 2021, inspiradoEm: 'Chevrolet Onix', tipo: 'hatch', cor: '#8a1f2b', comprimento: 3.95 },
];

/** Carros do bairro: estacionados no meio-fio e no trânsito (e, na 2b parte 2, dos moradores novos). */
export const BAIRRO_CARS: CarDef[] = [
  { id: 'kombo', nome: 'Kombo Standard', ano: 1985, inspiradoEm: 'VW Kombi', tipo: 'van', cor: '#d9dfe2', comprimento: 4.5 },
  { id: 'chevete', nome: 'Chevete SL', ano: 1982, inspiradoEm: 'Chevrolet Chevette', tipo: 'classic', cor: '#c9a227', comprimento: 4.2 },
  { id: 'paliox', nome: 'Paliox ELX', ano: 2004, inspiradoEm: 'Fiat Palio', tipo: 'hatch', cor: '#5d7f3a', comprimento: 3.85 },
  { id: 'sandor', nome: 'Sandor Expression', ano: 2016, inspiradoEm: 'Renault Sandero', tipo: 'hatch', cor: '#7b8790', comprimento: 4.06 },
  { id: 'strado', nome: 'Strado Working', ano: 2012, inspiradoEm: 'Fiat Strada', tipo: 'pickup', cor: '#e2e2de', comprimento: 4.4 },
  { id: 'corsinha', nome: 'Corsinha Wind', ano: 1999, inspiradoEm: 'Chevrolet Corsa', tipo: 'hatch', cor: '#2b4c8c', comprimento: 3.73 },
  { id: 'viatura', nome: 'Viatura do 5º DP', ano: 2018, inspiradoEm: 'viatura de polícia', tipo: 'sedan', cor: '#f4f4f2', comprimento: 4.5 },
];

/** Carros que aparecem estacionados e no trânsito (a viatura fica de fora: ela só aparece na delegacia). */
export const CARROS_DA_RUA = [...CLIENT_CARS, ...BAIRRO_CARS].filter((c) => c.id !== 'viatura').map((c) => c.id);

export const PROJECT_CAR: CarDef = {
  id: 'opalus', nome: 'Opalus SS 4.1', ano: 1979, inspiradoEm: 'Chevrolet Opala SS', tipo: 'classic', cor: '#b3202a', comprimento: 4.8,
};

export const CARS_BY_ID: Record<string, CarDef> = Object.fromEntries(
  [...CLIENT_CARS, ...BAIRRO_CARS, PROJECT_CAR].map((c) => [c.id, c]),
);

// ---------------------------------------------------------------- Carro-projeto

export interface Upgrade {
  id: string;
  nome: string;
  desc: string;
  skill: SkillId;
  minLevel: number;
  preco: number;
  /** Minutos de jogo para instalar. */
  tempo: number;
  cv?: number;
  peso?: number;
  aderencia?: number;
  estilo?: number;
  /** Rebaixamento visual em metros. */
  rebaixa?: number;
  restauracao?: boolean;
  requer?: string[];
  /** Não aparece na loja: vem da história. */
  oculto?: boolean;
}

export const UPGRADES: Upgrade[] = [
  // Restauração: tudo isso para o Opalus voltar a andar
  { id: 'retifica', nome: 'Retífica do motor', desc: 'O seis cilindros volta à vida.', skill: 'mecanica', minLevel: 1, preco: 900, tempo: 180, restauracao: true },
  { id: 'freios_rev', nome: 'Freios e suspensão revisados', desc: 'Rodas de volta no lugar e freio que freia.', skill: 'suspensao', minLevel: 1, preco: 600, tempo: 120, restauracao: true },
  { id: 'chicote', nome: 'Chicote elétrico novo', desc: 'Faróis, painel e partida funcionando.', skill: 'eletrica', minLevel: 1, preco: 450, tempo: 120, restauracao: true },
  { id: 'lataria', nome: 'Lataria recuperada', desc: 'Sai a ferrugem, entra o primer.', skill: 'funilaria', minLevel: 1, preco: 700, tempo: 180, restauracao: true },

  // Mecânica
  { id: 'comando', nome: 'Comando de válvulas bravo', desc: 'Marcha lenta nervosa e mais fôlego em alta.', skill: 'mecanica', minLevel: 3, preco: 1400, tempo: 150, cv: 22 },
  { id: 'carburacao', nome: 'Carburação dupla', desc: 'Dois carburadores de corpo duplo.', skill: 'mecanica', minLevel: 4, preco: 1900, tempo: 120, cv: 18 },
  { id: 'turbo', nome: 'Kit turbo', desc: 'Pressão positiva no seis canecos.', skill: 'mecanica', minLevel: 6, preco: 6500, tempo: 300, cv: 90, requer: ['injecao'] },
  { id: 'forjado', nome: 'Motor forjado', desc: 'Pistões e bielas forjados para aguentar mais pressão.', skill: 'mecanica', minLevel: 8, preco: 9000, tempo: 420, cv: 70, requer: ['turbo'] },

  // Suspensão e freios
  { id: 'molas', nome: 'Molas esportivas', desc: 'Mais baixo e com menos rolagem.', skill: 'suspensao', minLevel: 2, preco: 700, tempo: 90, aderencia: 0.04, rebaixa: 0.05 },
  { id: 'pneus_sport', nome: 'Pneus esportivos', desc: 'Composto macio, mais tração na saída.', skill: 'suspensao', minLevel: 3, preco: 1600, tempo: 60, aderencia: 0.07 },
  { id: 'freio_grande', nome: 'Freios de alta performance', desc: 'Discos maiores e pinças de 4 pistões.', skill: 'suspensao', minLevel: 4, preco: 2400, tempo: 120, aderencia: 0.03 },
  { id: 'coilover', nome: 'Suspensão coilover', desc: 'Regulagem de altura e carga.', skill: 'suspensao', minLevel: 5, preco: 3500, tempo: 180, aderencia: 0.06, rebaixa: 0.06, requer: ['molas'] },

  // Elétrica
  { id: 'ignicao', nome: 'Ignição eletrônica', desc: 'Faísca forte e regular.', skill: 'eletrica', minLevel: 2, preco: 500, tempo: 60, cv: 8 },
  { id: 'painel', nome: 'Painel digital', desc: 'Conta-giros, pressão e temperatura na sua frente.', skill: 'eletrica', minLevel: 3, preco: 900, tempo: 90, estilo: 5 },
  { id: 'injecao', nome: 'Injeção programável', desc: 'Adeus carburador, olá mapa de injeção.', skill: 'eletrica', minLevel: 5, preco: 3200, tempo: 240, cv: 30, requer: ['ignicao'] },

  // Funilaria e pintura
  { id: 'pintura_nova', nome: 'Pintura completa', desc: 'Libera a escolha de cor.', skill: 'funilaria', minLevel: 2, preco: 1500, tempo: 240, estilo: 20 },
  { id: 'rodas', nome: 'Rodas esportivas aro 17', desc: 'Rodas maiores e mais largas.', skill: 'funilaria', minLevel: 3, preco: 1800, tempo: 60, estilo: 15, aderencia: 0.02 },
  { id: 'alivio', nome: 'Alívio de peso', desc: 'Sai o que não precisa: banco de trás, forros, estepe.', skill: 'funilaria', minLevel: 5, preco: 2500, tempo: 240, peso: -120 },
  { id: 'kit_aero', nome: 'Kit aerodinâmico', desc: 'Spoiler, aerofólio e saias laterais.', skill: 'funilaria', minLevel: 6, preco: 3000, tempo: 180, estilo: 20, aderencia: 0.03 },

  // Da história
  { id: 'acerto_toninho', nome: 'Acerto do Toninho', desc: 'As anotações do caderno do seu avô.', skill: 'mecanica', minLevel: 1, preco: 0, tempo: 0, cv: 12, oculto: true },
];

export const UPGRADES_BY_ID: Record<string, Upgrade> = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
export const RESTAURACAO = UPGRADES.filter((u) => u.restauracao).map((u) => u.id);

export const PAINT_COLORS = [
  { nome: 'Vermelho Monza', cor: '#b3202a' },
  { nome: 'Preto Piano', cor: '#141518' },
  { nome: 'Branco Gelo', cor: '#eceee9' },
  { nome: 'Azul Royal', cor: '#1f4fa8' },
  { nome: 'Verde Imperial', cor: '#1d5b3a' },
  { nome: 'Amarelo Ouro', cor: '#e0a521' },
  { nome: 'Prata Lunar', cor: '#a9adb3' },
  { nome: 'Laranja Pôr do Sol', cor: '#e2622a' },
];

export interface ProjectStats {
  restaurado: boolean;
  cv: number;
  peso: number;
  aderencia: number;
  estilo: number;
  cvPorTon: number;
  zeroACem: number | null;
  rebaixa: number;
}

export function projectStats(owned: string[]): ProjectStats {
  const restaurado = RESTAURACAO.every((id) => owned.includes(id));
  let cv = 140;
  let peso = 1250;
  let aderencia = 0.78;
  let estilo = 0;
  let rebaixa = 0;
  for (const id of owned) {
    const u = UPGRADES_BY_ID[id];
    if (!u) continue;
    cv += u.cv ?? 0;
    peso += u.peso ?? 0;
    aderencia += u.aderencia ?? 0;
    estilo += u.estilo ?? 0;
    rebaixa += u.rebaixa ?? 0;
  }
  const cvPorTon = (cv / peso) * 1000;
  const zeroACem = restaurado ? (2.4 + 1000 / cvPorTon) * (1.15 - 0.25 * aderencia) : null;
  return { restaurado, cv, peso, aderencia, estilo, cvPorTon, zeroACem, rebaixa };
}
