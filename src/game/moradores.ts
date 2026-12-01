// Moradores do bairro: cada um tem o seu carro, o seu jeito e uma amizade que cresce.

export interface Beneficio {
  coracoes: number;
  id: string;
  texto: string;
}

export interface Morador {
  id: string;
  nome: string;
  carId: string;
  perfil: string;
  /** Falas quando chega (amizade baixa). */
  chegada: string[];
  /** Falas quando chega (3 corações ou mais). */
  amigo: string[];
  satisfeito: string[];
  bravo: string[];
  beneficios: Beneficio[];
}

export const MORADORES: Morador[] = [
  {
    id: 'cida', nome: 'Dona Cida', carId: 'besouro',
    perfil: 'Aposentada, conhece o bairro inteiro e conta tudo para todo mundo.',
    chegada: ['Bom dia, meu filho. Seu avô cuidava desse Besouro desde que ele era zero.', 'Ô de casa! Trouxe o Besouro de novo.'],
    amigo: ['Trouxe pão de queijo pra você, viu? Agora olha meu Besouro.', 'Já falei de você pra metade da igreja!'],
    satisfeito: ['Deus te abençoe, meu filho.', 'Igualzinho seu avô: trabalho caprichado.'],
    bravo: ['Seu avô nunca teria feito isso comigo...', 'Vou ter que comentar isso no grupo das amigas.'],
    beneficios: [{ coracoes: 3, id: 'boca_a_boca', texto: 'Boca a boca: cada serviço bem feito rende reputação extra.' }],
  },
  {
    id: 'kleber', nome: 'Kleber', carId: 'golo',
    perfil: 'Piloto de racha nas madrugadas da Av. Industrial. Fala rápido e anda mais rápido ainda.',
    chegada: ['E aí, mecânico novo. Vamos ver se você é bom mesmo.', 'Meu Golo tá estranho, dá uma olhada aí.'],
    amigo: ['Fala, parceiro! Sábado tem racha, hein.', 'Só confio o Golo na sua mão agora.'],
    satisfeito: ['Ficou na régua!', 'Valeu, irmão. Te devo uma.'],
    bravo: ['Vacilou, hein.', 'Assim não dá, parceiro.'],
    beneficios: [{ coracoes: 2, id: 'racha', texto: 'Racha da madrugada: libera as corridas depois do expediente.' }],
  },
  {
    id: 'nonato', nome: 'Seu Nonato', carId: 'hylander',
    perfil: 'Dono do ferro-velho. Desconfiado, mas leal com quem é direito.',
    chegada: ['Hm. Vamos ver se o neto do Toninho presta.', 'A picape tá dando trabalho.'],
    amigo: ['Separei umas peças boas pra você lá no ferro-velho.', 'Rapaz direito. Gosto disso.'],
    satisfeito: ['Serviço honesto. Bom.', 'Tá certo.'],
    bravo: ['Já vi muito malandro nessa vida. Não seja um.', 'Hm. Não gostei.'],
    beneficios: [{ coracoes: 3, id: 'desconto', texto: 'Ferro-velho: 15% de desconto em todas as peças.' }],
  },
  {
    id: 'bruna', nome: 'Bruna', carId: 'orix',
    perfil: 'Motorista de aplicativo. Carro parado é dinheiro perdido.',
    chegada: ['Preciso do carro rápido, tenho corrida às duas!', 'Me salva, meu carro é meu ganha-pão.'],
    amigo: ['Indiquei você pra todos os motoristas do grupo!', 'Oi, meu mecânico favorito!'],
    satisfeito: ['Perfeito, já vou rodar!', 'Você é rápido, hein!'],
    bravo: ['Perdi o dia de trabalho por causa disso...', 'Vou ter que procurar outra oficina.'],
    beneficios: [{ coracoes: 3, id: 'indicacao', texto: 'Indicações: clientes chegam com mais frequência.' }],
  },
  {
    id: 'edu', nome: 'Professor Edu', carId: 'coroa',
    perfil: 'Professor de física da escola estadual. Adora explicar como tudo funciona.',
    chegada: ['Sabia que o atrito explica quase tudo num carro?', 'Bom dia! Meu Coroa está com um comportamento curioso.'],
    amigo: ['Trouxe um livro de termodinâmica pra você!', 'Vamos ver juntos o que ele tem?'],
    satisfeito: ['Excelente diagnóstico!', 'Método científico puro.'],
    bravo: ['Hipótese errada, meu caro.', 'Isso não resolveu o problema, infelizmente.'],
    beneficios: [{ coracoes: 3, id: 'professor', texto: 'Aulas do Edu: +25% de XP em tudo.' }],
  },
  {
    id: 'marcela', nome: 'Marcela', carId: 'civitas',
    perfil: 'Advogada. Lê todas as letras miúdas, inclusive as do seu orçamento.',
    chegada: ['Quero o orçamento detalhado, por favor.', 'Espero não ter surpresas na conta.'],
    amigo: ['Se precisar de ajuda jurídica, me chama.', 'Confio em você de olhos fechados.'],
    satisfeito: ['Tudo certo e bem explicado. Obrigada.', 'Orçamento justo. Volto sempre.'],
    bravo: ['Isso daria um belo processo...', 'Vou guardar esse recibo.'],
    beneficios: [{ coracoes: 3, id: 'advogada', texto: 'Advogada: Marcela resolve as multas do Procon para você.' }],
  },
  {
    id: 'juarez', nome: 'Seu Juarez', carId: 'duno',
    perfil: 'Foi ajudante do seu avô por trinta anos. Sabe histórias que ninguém mais sabe.',
    chegada: ['Essa oficina aberta de novo... quem diria.', 'Seu avô ia gostar de ver isso aqui funcionando.'],
    amigo: ['Senta aí que vou te contar do Toninho.', 'Você tem as mãos dele, sabia?'],
    satisfeito: ['Tá aprendendo, garoto.', 'O Toninho ficaria orgulhoso.'],
    bravo: ['Seu avô não fazia assim.', 'Hm. Na minha época...'],
    beneficios: [
      { coracoes: 2, id: 'memoria:m_serra', texto: 'Juarez conta a história da Serra de 1983.' },
      { coracoes: 4, id: 'memoria:m_caderno', texto: 'Juarez entrega a chave da caixa do Toninho.' },
    ],
  },
];

export const MORADORES_BY_ID: Record<string, Morador> = Object.fromEntries(MORADORES.map((m) => [m.id, m]));

export const MAX_CORACOES = 10;
export const coracoes = (pontos: number) => Math.min(MAX_CORACOES, Math.floor(pontos / 10));

/** O jogador já tem o benefício? (olha os corações de quem dá) */
export function temBeneficio(amizade: Record<string, number>, beneficioId: string) {
  for (const m of MORADORES) {
    const b = m.beneficios.find((x) => x.id === beneficioId);
    if (b) return coracoes(amizade[m.id] ?? 0) >= b.coracoes;
  }
  return false;
}
