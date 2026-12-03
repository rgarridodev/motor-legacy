// Moradores do bairro: cada um tem o seu carro, o seu jeito, a sua casa e uma amizade que cresce.
// São 27: os 7 do começo e 20 que chegaram com o bairro completo (fase 2b). 18 estão ligados à história
// do Toninho e do Válter; os outros 9 são gente do bairro, para conversar e trazer carro.

export interface Beneficio {
  coracoes: number;
  /** 'memoria:<id>' libera uma memória do Diário; 'mapa' dá o mapa do bairro; o resto é um bônus do jogo. */
  id: string;
  texto: string;
  /** Memória que precisa ter sido liberada antes (senão esta espera por ela). */
  requer?: string;
}

/** Onde o morador fica durante o dia: bloco, posição e para onde ele olha (0 = para o sul). */
export interface Casa { bloco: string; x: number; z: number; rot?: number; onde: string }

export interface Morador {
  id: string;
  nome: string;
  carId: string;
  perfil: string;
  casa: Casa;
  /** Falso para quem não traz carro para a oficina (ex.: o Vini, da Oficina Turbo). */
  cliente?: boolean;
  /** Ligado à história do Toninho e do Válter. */
  historia?: boolean;
  /** Cores da roupa (camisa, calça) e da pele. */
  visual: [string, string, string];
  /** Falas quando chega (amizade baixa). */
  chegada: string[];
  /** Falas quando chega (3 corações ou mais). */
  amigo: string[];
  satisfeito: string[];
  bravo: string[];
  /** Falas na rua, quando você puxa conversa. */
  conversa: string[];
  beneficios: Beneficio[];
}

const PELE = ['#c98e62', '#8d5a3b', '#e0b48f', '#6b4429', '#d9a07a'];

export const MORADORES: Morador[] = [
  // ------------------------------------------------------------ os 7 do começo
  {
    id: 'cida', nome: 'Dona Cida', carId: 'besouro', historia: true,
    perfil: 'Aposentada, conhece o bairro inteiro e conta tudo para todo mundo.',
    casa: { bloco: 'praca', x: -8, z: -1.5, rot: Math.PI / 2, onde: 'na praça' },
    visual: ['#b04a7a', '#3d3a52', PELE[2]],
    chegada: ['Bom dia, meu filho. Seu avô cuidava desse Besouro desde que ele era zero.', 'Ô de casa! Trouxe o Besouro de novo.'],
    amigo: ['Trouxe pão de queijo pra você, viu? Agora olha meu Besouro.', 'Já falei de você pra metade da igreja!'],
    satisfeito: ['Deus te abençoe, meu filho.', 'Igualzinho seu avô: trabalho caprichado.'],
    bravo: ['Seu avô nunca teria feito isso comigo...', 'Vou ter que comentar isso no grupo das amigas.'],
    conversa: ['Sabia que a Rosana do mercado tá namorando? Não fala que fui eu.', 'Essa praça já foi de terra. Seu avô ajudou a calçar.', 'O Pastor Elias reclama do meu Besouro na porta da igreja. Bobagem.'],
    beneficios: [
      { coracoes: 3, id: 'boca_a_boca', texto: 'Boca a boca: cada serviço bem feito rende reputação extra.' },
      { coracoes: 4, id: 'memoria:m_cida', texto: 'Dona Cida conta como o Toninho e o Válter viraram sócios.' },
    ],
  },
  {
    id: 'kleber', nome: 'Kleber', carId: 'golo', historia: true,
    perfil: 'Piloto de racha nas madrugadas da Av. Industrial. Fala rápido e anda mais rápido ainda.',
    casa: { bloco: 'industrial', x: 16, z: 1, rot: Math.PI, onde: 'no pátio do Atacadão' },
    visual: ['#1f1f24', '#3a4f7a', PELE[1]],
    chegada: ['E aí, mecânico novo. Vamos ver se você é bom mesmo.', 'Meu Golo tá estranho, dá uma olhada aí.'],
    amigo: ['Fala, parceiro! Sábado tem racha, hein.', 'Só confio o Golo na sua mão agora.'],
    satisfeito: ['Ficou na régua!', 'Valeu, irmão. Te devo uma.'],
    bravo: ['Vacilou, hein.', 'Assim não dá, parceiro.'],
    conversa: ['Esse pátio aqui de noite vira pista. Cones já tão no lugar.', 'O Vini da Turbo? Rápido. Mas ninguém é imbatível.', 'Tô juntando grana pra um turbo maior. Um dia.'],
    beneficios: [
      { coracoes: 2, id: 'racha', texto: 'Racha da noite: libera as corridas depois do expediente.' },
      { coracoes: 4, id: 'memoria:m_kleber', texto: 'Kleber mostra o cronômetro do pai, da Serra de 1983.' },
    ],
  },
  {
    id: 'nonato', nome: 'Seu Nonato', carId: 'hylander', historia: true,
    perfil: 'Dono do ferro-velho. Desconfiado, mas leal com quem é direito.',
    casa: { bloco: 'ferro-velho', x: -6.5, z: 4, rot: Math.PI, onde: 'no portão do ferro-velho' },
    visual: ['#6b5a3a', '#2e2a24', PELE[3]],
    chegada: ['Hm. Vamos ver se o neto do Toninho presta.', 'A picape tá dando trabalho.'],
    amigo: ['Separei umas peças boas pra você lá no ferro-velho.', 'Rapaz direito. Gosto disso.'],
    satisfeito: ['Serviço honesto. Bom.', 'Tá certo.'],
    bravo: ['Já vi muito malandro nessa vida. Não seja um.', 'Hm. Não gostei.'],
    conversa: ['Sucata não é lixo. É carro esperando dono.', 'Meu pai abriu isso aqui em 1960. Eu herdei a ferrugem.', 'Não mexe nessa pilha. Ela tá em pé por milagre.'],
    beneficios: [
      { coracoes: 3, id: 'desconto', texto: 'Ferro-velho: 15% de desconto em todas as peças.' },
      { coracoes: 4, id: 'memoria:m_motor', texto: 'Nonato conta de onde veio o motor do Opalus.' },
    ],
  },
  {
    id: 'bruna', nome: 'Bruna', carId: 'orix',
    perfil: 'Motorista de aplicativo. Carro parado é dinheiro perdido.',
    casa: { bloco: 'mercado', x: -14, z: 9.6, onde: 'na porta do Mercado do Zé' },
    visual: ['#e07a2a', '#2b2f3a', PELE[4]],
    chegada: ['Preciso do carro rápido, tenho corrida às duas!', 'Me salva, meu carro é meu ganha-pão.'],
    amigo: ['Indiquei você pra todos os motoristas do grupo!', 'Oi, meu mecânico favorito!'],
    satisfeito: ['Perfeito, já vou rodar!', 'Você é rápido, hein!'],
    bravo: ['Perdi o dia de trabalho por causa disso...', 'Vou ter que procurar outra oficina.'],
    conversa: ['Tô esperando uma corrida. Esse app paga uma miséria.', 'O trânsito da Industrial às seis é um inferno.', 'Se o carro fizer barulho estranho de novo, já sei pra quem ligar.'],
    beneficios: [{ coracoes: 3, id: 'indicacao', texto: 'Indicações: clientes chegam com mais frequência.' }],
  },
  {
    id: 'edu', nome: 'Professor Edu', carId: 'coroa', historia: true,
    perfil: 'Professor de física da escola estadual. Adora explicar como tudo funciona.',
    casa: { bloco: 'edificios', x: -20, z: 6, onde: 'na porta do Edifício Aurora' },
    visual: ['#6f8fb0', '#4a4a4a', PELE[0]],
    chegada: ['Sabia que o atrito explica quase tudo num carro?', 'Bom dia! Meu Coroa está com um comportamento curioso.'],
    amigo: ['Trouxe um livro de termodinâmica pra você!', 'Vamos ver juntos o que ele tem?'],
    satisfeito: ['Excelente diagnóstico!', 'Método científico puro.'],
    bravo: ['Hipótese errada, meu caro.', 'Isso não resolveu o problema, infelizmente.'],
    conversa: ['Torque é força vezes braço. O resto é poesia.', 'Meus alunos acham que física não serve pra nada. Mal sabem.', 'Moro no sétimo andar. O elevador é um estudo de caso de atrito.'],
    beneficios: [
      { coracoes: 3, id: 'professor', texto: 'Aulas do Edu: +25% de XP em tudo.' },
      { coracoes: 4, id: 'memoria:m_relacoes', texto: 'Edu decifra as contas de câmbio do Toninho.' },
    ],
  },
  {
    id: 'marcela', nome: 'Marcela', carId: 'civitas',
    perfil: 'Advogada. Lê todas as letras miúdas, inclusive as do seu orçamento.',
    casa: { bloco: 'edificios', x: 14, z: 6.2, onde: 'na porta do Edifício Primavera' },
    visual: ['#2b2b33', '#2b2b33', PELE[2]],
    chegada: ['Quero o orçamento detalhado, por favor.', 'Espero não ter surpresas na conta.'],
    amigo: ['Se precisar de ajuda jurídica, me chama.', 'Confio em você de olhos fechados.'],
    satisfeito: ['Tudo certo e bem explicado. Obrigada.', 'Orçamento justo. Volto sempre.'],
    bravo: ['Isso daria um belo processo...', 'Vou guardar esse recibo.'],
    conversa: ['O condomínio aumentou de novo. Vou contestar.', 'Nunca assine nada sem ler. Nada.', 'Meu escritório fica no centro, mas moro aqui desde criança.'],
    beneficios: [{ coracoes: 3, id: 'advogada', texto: 'Advogada: Marcela resolve as multas do Procon para você.' }],
  },
  {
    id: 'juarez', nome: 'Seu Juarez', carId: 'duno', historia: true,
    perfil: 'Foi ajudante do seu avô por trinta anos. Sabe histórias que ninguém mais sabe.',
    casa: { bloco: 'borracharia', x: -12, z: 9.6, onde: 'na calçada da rua de baixo' },
    visual: ['#8a8f6a', '#3d3a32', PELE[1]],
    chegada: ['Essa oficina aberta de novo... quem diria.', 'Seu avô ia gostar de ver isso aqui funcionando.'],
    amigo: ['Senta aí que vou te contar do Toninho.', 'Você tem as mãos dele, sabia?'],
    satisfeito: ['Tá aprendendo, garoto.', 'O Toninho ficaria orgulhoso.'],
    bravo: ['Seu avô não fazia assim.', 'Hm. Na minha época...'],
    conversa: ['A Fia diz que eu falo demais do Toninho. Ela tem razão.', 'Trinta anos de graxa. Ainda sinto o cheiro no travesseiro.', 'Essa escadaria aí eu subia com uma caixa de câmbio nas costas.'],
    beneficios: [
      { coracoes: 2, id: 'memoria:m_serra', texto: 'Juarez conta a história da Serra de 1983.' },
      { coracoes: 4, id: 'memoria:m_caderno', texto: 'Juarez entrega a chave da caixa do Toninho.' },
    ],
  },

  // ------------------------------------------------------------ os 13 novos ligados à história
  {
    id: 'zeze', nome: 'Dona Zezé', carId: 'chevete', historia: true,
    perfil: 'Costureira aposentada, a moradora mais antiga do Edifício Aurora. O marido foi o primeiro cliente da oficina.',
    casa: { bloco: 'edificios', x: -12, z: 5.5, onde: 'na porta do Edifício Aurora' },
    visual: ['#8a6ab0', '#5a5050', PELE[2]],
    chegada: ['O Chevete do meu falecido. Cuida dele direitinho, hein.', 'Meu filho, ele tá fazendo um barulho de máquina de costura.'],
    amigo: ['Fiz um bolo de fubá. Metade é sua.', 'Você lembra seu avô quando sorri, sabia?'],
    satisfeito: ['Ficou uma beleza. O Tonico ia gostar.', 'Que capricho!'],
    bravo: ['No tempo do seu avô não era assim, não.', 'Tô decepcionada, meu filho.'],
    conversa: ['Moro aqui desde que o Aurora era o prédio mais alto do bairro.', 'Costurei o macacão do seu avô. Três vezes.', 'O Seu Brito tira foto de tudo. Pede pra ver as antigas.'],
    beneficios: [{ coracoes: 3, id: 'memoria:m_recibo', texto: 'Dona Zezé guarda o primeiro recibo da oficina.' }],
  },
  {
    id: 'lucia', nome: 'Sargento Lúcia', carId: 'sandor', historia: true,
    perfil: 'Sargento do 5º DP. Séria em serviço, mas conhece cada esquina e cada família do bairro.',
    casa: { bloco: 'delegacia', x: -7.5, z: -1, rot: Math.PI / 2, onde: 'no pátio da delegacia' },
    visual: ['#1f3d7a', '#1a2236', PELE[1]],
    chegada: ['Carro particular, não é a viatura. Mesmo assim, quero serviço de primeira.', 'Bom dia. Barulho no freio. Resolve?'],
    amigo: ['Bom te ver. O bairro anda mais calmo com a oficina aberta.', 'Trouxe café da delegacia. É ruim, mas é quente.'],
    satisfeito: ['Serviço correto. Anotado.', 'Obrigada. Sem queixa.'],
    bravo: ['Isso não está certo, e você sabe.', 'Vou ficar de olho.'],
    conversa: ['Racha na Industrial? Não ouvi nada. Ainda.', 'Meu pai era delegado aqui em 83. Ele contava umas histórias da Serra.', 'Atravessa na faixa, mecânico. Já vi muito acidente nessa rua.'],
    beneficios: [{ coracoes: 4, id: 'memoria:m_boletim', texto: 'Lúcia acha o boletim de ocorrência da Serra de 1983.' }],
  },
  {
    id: 'elias', nome: 'Pastor Elias', carId: 'kombo', historia: true,
    perfil: 'Pastor da Igreja da Paz. A Kombo da igreja leva gente, cadeira e marmita pelo bairro inteiro.',
    casa: { bloco: 'praca', x: 3, z: -11.5, rot: 0, onde: 'no adro da igreja' },
    visual: ['#1a1a1e', '#1a1a1e', PELE[3]],
    chegada: ['A Kombo da igreja precisa de um milagre. Ou de um bom mecânico.', 'Paz, irmão. Ela tá falhando na subida.'],
    amigo: ['Orei pela oficina essa semana.', 'A Kombo só anda direito na sua mão.'],
    satisfeito: ['Deus abençoe essas mãos.', 'Perfeito, irmão.'],
    bravo: ['Perdoo, mas não esqueço o preço.', 'Isso não foi justo, irmão.'],
    conversa: ['O sino da torre foi seu avô que consertou. Sabia?', 'Culto às sete. A porta está sempre aberta.', 'A Dona Cida estaciona o Besouro na porta da igreja. Todo domingo.'],
    beneficios: [{ coracoes: 3, id: 'memoria:m_sino', texto: 'Pastor Elias conta do conserto do sino, em 1990.' }],
  },
  {
    id: 'rosana', nome: 'Rosana do Mercado', carId: 'strado', historia: true,
    perfil: 'Toca o Mercado do Zé, que era do pai dela. Sabe o que cada família compra e quanto deve.',
    casa: { bloco: 'mercado', x: -9, z: 9.2, onde: 'na porta do Mercado do Zé' },
    visual: ['#c0392b', '#3a3a44', PELE[4]],
    chegada: ['A Strado faz entrega o dia todo. Não pode parar.', 'Tá puxando pro lado. Dá um jeito?'],
    amigo: ['Separei pão de queijo quentinho pra você.', 'Meu mecânico preferido! Não conta pro Zé.'],
    satisfeito: ['Ótimo! Passa no mercado que tem desconto.', 'Valeu demais!'],
    bravo: ['Isso vai pro caderno de fiado... ao contrário.', 'Esperava mais de você.'],
    conversa: ['Lanche do dia: pão de queijo e café coado. Passa lá dentro.', 'Meu pai, o Zé, ainda vem conferir o caixa. Com 82 anos.', 'O caderno de fiado do meu pai tem o bairro inteiro dentro.'],
    beneficios: [{ coracoes: 3, id: 'memoria:m_fiado', texto: 'Rosana mostra uma página do caderno de fiado de 1992.' }],
  },
  {
    id: 'tiao', nome: 'Tião Borracheiro', carId: 'paliox', historia: true,
    perfil: 'Dono da borracharia lá embaixo. Conhece cada rua do bairro de tanto socorrer pneu furado.',
    casa: { bloco: 'borracharia', x: 10, z: -12, onde: 'no pátio da borracharia' },
    visual: ['#f2c230', '#2e3a4a', PELE[3]],
    chegada: ['Pneu eu resolvo. O resto é com você.', 'O Paliox tá com um estalo na frente.'],
    amigo: ['Calibrei seus pneus de graça, nem viu.', 'E aí, vizinho!'],
    satisfeito: ['Firmeza!', 'Agora sim.'],
    bravo: ['Pô, vizinho...', 'Assim fica difícil.'],
    conversa: ['Conheço esse bairro de cor. Cada buraco tem nome.', 'Furou pneu? Desce a escadaria que eu resolvo.', 'Eu tinha 14 anos na Serra de 83. Lembro como se fosse hoje.'],
    beneficios: [
      { coracoes: 1, id: 'mapa', texto: 'Tião desenha o mapa do bairro para você (tecla M).' },
      { coracoes: 3, id: 'memoria:m_pneus', texto: 'Tião conta dos pneus que trocou na véspera da Serra.' },
    ],
  },
  {
    id: 'vini', nome: 'Vini', carId: 'golo', historia: true, cliente: false,
    perfil: 'Neto do Válter, toca a Oficina Turbo do outro lado da rua. Rival no racha, educado na calçada.',
    casa: { bloco: 'oficina', x: -11, z: 23.8, rot: Math.PI, onde: 'na porta da Oficina Turbo' },
    visual: ['#121316', '#3a3f4a', PELE[0]],
    chegada: [], amigo: [], satisfeito: [], bravo: [],
    conversa: ['A Turbo tá cheia hoje. E a sua?', 'Meu avô falava do seu avô com um respeito que eu nunca entendi.', 'Na pista a gente se vê. Aqui na calçada, bom dia.'],
    beneficios: [{ coracoes: 4, id: 'memoria:m_trofeu', texto: 'Vini mostra o troféu que o Válter nunca expôs.' }],
  },
  {
    id: 'helio', nome: 'Dr. Hélio', carId: 'coroa', historia: true,
    perfil: 'Médico aposentado do pronto-socorro. Atendeu metade do bairro e lembra o nome de todo mundo.',
    casa: { bloco: 'edificios', x: 22, z: 6, onde: 'na porta do Edifício Primavera' },
    visual: ['#e8e8e2', '#5a5a5a', PELE[2]],
    chegada: ['Diagnóstico difícil, doutor mecânico.', 'Ele está com uma tosse no motor.'],
    amigo: ['Pressão em dia? Trabalha demais, você.', 'Meu paciente preferido: o meu carro.'],
    satisfeito: ['Alta concedida!', 'Tratamento exemplar.'],
    bravo: ['Erro de diagnóstico, meu jovem.', 'Isso foi negligência.'],
    conversa: ['Quarenta anos de plantão. Agora durmo à noite, que luxo.', 'Bebe água, mecânico. Oficina é quente.', 'Atendi seu avô uma vez. Uma queimadura feia na mão.'],
    beneficios: [{ coracoes: 3, id: 'memoria:m_queimadura', texto: 'Dr. Hélio lembra quem levou o Toninho ao pronto-socorro.' }],
  },
  {
    id: 'bene', nome: 'Dona Benê', carId: 'corsinha', historia: true,
    perfil: 'Viúva, mora no térreo do Primavera e cuida do jardim do prédio. Viu a enchente de 1992 da janela.',
    casa: { bloco: 'edificios', x: 26, z: 6.5, onde: 'no jardim do Edifício Primavera' },
    visual: ['#4f8a5a', '#6a5a4a', PELE[1]],
    chegada: ['O Corsinha era do meu neto. Agora é meu.', 'Ele não quer pegar de manhã.'],
    amigo: ['Trouxe uma muda de manjericão pra oficina.', 'Que menino bom.'],
    satisfeito: ['Obrigada, meu querido.', 'Ficou ótimo.'],
    bravo: ['Que pena, meu filho.', 'Esperava mais.'],
    conversa: ['Em 92 a água chegou na altura da minha janela. Nunca vi nada igual.', 'Esse manjericão aqui tem mais de vinte anos.', 'Seu avô e o Válter... dois teimosos.'],
    beneficios: [{ coracoes: 4, id: 'memoria:m_enchente', texto: 'Dona Benê conta a noite da enchente de 1992.' }],
  },
  {
    id: 'jorge', nome: 'Jorge Taxista', carId: 'civitas', historia: true,
    perfil: 'Taxista do ponto da praça há trinta anos. Já levou o bairro inteiro para o aeroporto, o hospital e o cartório.',
    casa: { bloco: 'praca', x: 19.5, z: 7, onde: 'no ponto de táxi da praça' },
    visual: ['#d8c27a', '#3a3a3a', PELE[0]],
    chegada: ['Táxi parado é taxímetro zerado. Bora?', 'O ar-condicionado morreu. Passageiro reclama.'],
    amigo: ['Corrida grátis quando precisar, hein.', 'Esse aqui é de confiança.'],
    satisfeito: ['Rodando liso!', 'Beleza, chefe.'],
    bravo: ['Perdi três corridas por isso.', 'Não volto mais, hein.'],
    conversa: ['Trinta anos nesse ponto. Vi a praça mudar três vezes.', 'Taxista escuta tudo. E não conta nada. Quase nada.', 'Uma vez levei seu avô e o Válter juntos. Que silêncio no carro.'],
    beneficios: [{ coracoes: 3, id: 'memoria:m_taxi', texto: 'Jorge conta da corrida até o cartório, em 1984.' }],
  },
  {
    id: 'brito', nome: 'Seu Brito', carId: 'besouro', historia: true,
    perfil: 'Fotógrafo do bairro desde os anos 70. Casamentos, batizados, corridas. Guarda tudo em caixas de sapato.',
    casa: { bloco: 'praca', x: -18, z: -1.5, onde: 'na praça, com a câmera no pescoço' },
    visual: ['#7a5a3a', '#4a4036', PELE[2]],
    chegada: ['O Besouro é o meu estúdio móvel.', 'Cuidado com a câmera no banco de trás.'],
    amigo: ['Tirei uma foto sua trabalhando. Ficou boa.', 'Sorria, mecânico!'],
    satisfeito: ['Foto perfeita. Digo, serviço.', 'Revelou bem!'],
    bravo: ['Saiu tremido, esse serviço.', 'Fora de foco, meu jovem.'],
    conversa: ['Fotografei a Serra de 83. A chegada. Nunca mostrei essa foto pra ninguém.', 'Digital não tem alma. O filme tem.', 'Tenho caixas e caixas de negativo. O bairro inteiro está lá.'],
    beneficios: [{ coracoes: 5, id: 'memoria:m_chegada', texto: 'Seu Brito mostra a foto da chegada da Serra de 1983.', requer: 'm_serra' }],
  },
  {
    id: 'fia', nome: 'Dona Fia', carId: 'duno', historia: true, cliente: false,
    perfil: 'Esposa do Seu Juarez há mais de quarenta anos. Ouve as histórias dele com uma paciência de santa.',
    casa: { bloco: 'borracharia', x: -10.6, z: 9.6, onde: 'na calçada da rua de baixo, com o Juarez' },
    visual: ['#d07a8a', '#4a4a5a', PELE[3]],
    chegada: [], amigo: [], satisfeito: [], bravo: [],
    conversa: ['O Juarez já te contou da Serra? Vai contar de novo.', 'Seu avô e o Válter foram padrinhos do nosso casamento.', 'Passa lá em casa pra um café. O Juarez adora visita.'],
    beneficios: [{ coracoes: 3, id: 'memoria:m_padrinhos', texto: 'Dona Fia mostra a foto do casamento, com os dois padrinhos.' }],
  },
  {
    id: 'paulinho', nome: 'Paulinho da Prefeitura', carId: 'sandor', historia: true,
    perfil: 'Servidor do cartório de imóveis. Sabe de quem é cada lote do bairro desde 1950.',
    casa: { bloco: 'edificios', x: 10, z: 9.5, onde: 'na calçada do Edifício Primavera' },
    visual: ['#9fb0c6', '#3a3f4a', PELE[4]],
    chegada: ['Preciso do carro em ordem, tenho vistoria amanhã.', 'Barulho na suspensão. Burocracia mecânica.'],
    amigo: ['Se precisar de certidão, é comigo.', 'Tudo certinho, como deve ser.'],
    satisfeito: ['Deferido!', 'Carimbado e aprovado.'],
    bravo: ['Indeferido.', 'Isso não tá nos conformes.'],
    conversa: ['Cada lote desse bairro tem uma história no cartório.', 'A escritura da sua oficina é curiosa. Um dia te mostro.', 'Papel aceita tudo. Mas o cartório lembra.'],
    beneficios: [{ coracoes: 4, id: 'memoria:m_escritura', texto: 'Paulinho mostra a escritura da oficina, de 1984.' }],
  },
  {
    id: 'nina', nome: 'Nina', carId: 'corsinha', historia: true,
    perfil: 'Neta do Válter e prima do Vini. Estuda história e está organizando as coisas do avô.',
    casa: { bloco: 'praca', x: 10, z: -1.5, onde: 'na praça, perto do chafariz' },
    visual: ['#3f7a6a', '#2e2e3a', PELE[0]],
    chegada: ['O Vini nem sabe que eu vim aqui. Melhor assim.', 'O Corsinha tá com cheiro de queimado.'],
    amigo: ['Achei mais umas coisas do meu avô. Depois te mostro.', 'Oi! Tava te procurando.'],
    satisfeito: ['Obrigada! De verdade.', 'Você é bom nisso.'],
    bravo: ['Poxa...', 'Não esperava isso de você.'],
    conversa: ['Meu avô guardava cartas que nunca mandou. Caixas delas.', 'O Vini acha que história é coisa de museu. Eu acho que é coisa de família.', 'Estou fazendo um trabalho sobre o bairro. Você entra nele.'],
    beneficios: [{ coracoes: 4, id: 'memoria:m_cartas', texto: 'Nina acha uma carta do Válter para o Toninho.' }],
  },

  // ------------------------------------------------------------ gente do bairro (7 novos)
  {
    id: 'neide', nome: 'Dona Neide', carId: 'paliox',
    perfil: 'Faz a melhor coxinha do bairro e vende na porta do Aurora. Acorda às quatro da manhã.',
    casa: { bloco: 'edificios', x: -8, z: 9.5, onde: 'na calçada do Edifício Aurora' },
    visual: ['#e8a85a', '#5a4a3a', PELE[1]],
    chegada: ['O Paliox leva as coxinhas. Se ele para, o bairro passa fome.', 'Tá esquentando muito, meu filho.'],
    amigo: ['Guardei a coxinha mais bonita pra você.', 'Meu freguês preferido!'],
    satisfeito: ['Coxinha por conta da casa!', 'Ai, que alívio.'],
    bravo: ['Assim não dá, menino.', 'Vou contar pra todo mundo, hein.'],
    conversa: ['Coxinha de frango com catupiry. Segredo de família.', 'Acordo às quatro pra fritar. Às sete já acabou tudo.', 'Você tá magro. Come uma coxinha.'],
    beneficios: [],
  },
  {
    id: 'rafa', nome: 'Rafa', carId: 'corsinha',
    perfil: 'Estudante de engenharia que faz bico de entregador. Sempre atrasado, sempre sorrindo.',
    casa: { bloco: 'viaduto', x: -4, z: 9.6, onde: 'na calçada perto do viaduto' },
    visual: ['#3fa86a', '#2a3a5a', PELE[4]],
    chegada: ['Tenho prova às oito e entrega às sete. Ajuda!', 'O Corsinha tá fazendo um tec-tec-tec.'],
    amigo: ['Ensina mecânica pra mim? É melhor que a faculdade.', 'E aí, mestre!'],
    satisfeito: ['Valeu, mestre!', 'Agora vai!'],
    bravo: ['Poxa, vou chegar atrasado de novo.', 'Sério isso?'],
    conversa: ['Engenharia mecânica, sétimo período. Aprendo mais olhando você.', 'Entreguei pizza no viaduto às três da manhã. Medo.', 'Um dia eu monto um motor do zero.'],
    beneficios: [],
  },
  {
    id: 'marcao', nome: 'Marcão Caminhoneiro', carId: 'hylander',
    perfil: 'Caminhoneiro da transportadora da Industrial. Passa a semana na estrada e o domingo contando causo.',
    casa: { bloco: 'industrial', x: -22, z: 9.6, onde: 'na porta da transportadora' },
    visual: ['#5a7a9a', '#2a2a2a', PELE[0]],
    chegada: ['A picape é pra folga. Mas tem que andar.', 'Tá batendo alguma coisa embaixo.'],
    amigo: ['Trouxe um queijo de Minas da estrada.', 'Grande!'],
    satisfeito: ['Firmeza, parceiro!', 'Beleza pura.'],
    bravo: ['Na estrada eu resolvia melhor.', 'Fraco, hein.'],
    conversa: ['Rodei 3 mil quilômetros essa semana. As costas sentem.', 'Se precisar levar alguma sucata, fala comigo.', 'Na estrada a gente aprende a ouvir motor.'],
    beneficios: [],
  },
  {
    id: 'tati', nome: 'Tati Tatuadora', carId: 'sandor',
    perfil: 'Tem um estúdio de tatuagem embaixo do viaduto. Desenha carro antigo melhor que qualquer um.',
    casa: { bloco: 'viaduto', x: 20, z: 9.6, onde: 'na calçada perto do viaduto' },
    visual: ['#1a1a1a', '#6a2a3a', PELE[2]],
    chegada: ['O Sandor tá rangendo igual porta velha.', 'Preciso dele pra buscar tinta amanhã.'],
    amigo: ['Fiz um desenho do Opalus. Quer tatuar?', 'Oi, gato da graxa!'],
    satisfeito: ['Arte!', 'Perfeito.'],
    bravo: ['Que borrão de serviço.', 'Hm. Não curti.'],
    conversa: ['Os pilares do viaduto são a minha galeria. O grafite é meu.', 'Já tatuei um Chevete inteiro num braço.', 'Barulho de motor e de máquina de tatuagem: mesma música.'],
    beneficios: [],
  },
  {
    id: 'luana', nome: 'Luana', carId: 'orix',
    perfil: 'Personal trainer. Corre na praça todo dia às seis e acha que você devia correr também.',
    casa: { bloco: 'mercado', x: 14, z: 9.4, onde: 'na porta da Casa & Conforto' },
    visual: ['#e05a8a', '#2a2a3a', PELE[4]],
    chegada: ['Aluno às sete, carro na oficina às seis e meia. Dá?', 'A luz do motor acendeu.'],
    amigo: ['Bora correr amanhã? Seis da manhã.', 'Oi, atleta da graxa!'],
    satisfeito: ['Top!', 'Arrasou.'],
    bravo: ['Desanimei.', 'Que preguiça de serviço.'],
    conversa: ['Seis da manhã, volta na praça. Te espero.', 'Mecânico tem que ter postura. Suas costas vão agradecer.', 'Tô montando um treino funcional no pátio do Atacadão.'],
    beneficios: [],
  },
  {
    id: 'wesley', nome: 'Wesley do Som', carId: 'golo',
    perfil: 'Instala som automotivo num galpão da Industrial. Amigo do Fabinho do Som, mas jura que é mais caprichoso.',
    casa: { bloco: 'industrial', x: -12, z: 9.6, onde: 'na calçada da Industrial' },
    visual: ['#2a5ad8', '#1a1a1a', PELE[3]],
    chegada: ['O Golo tem 4 mil watts. E um motor que não acompanha.', 'Tá descarregando a bateria. De novo.'],
    amigo: ['Instalo um som no Opalus de graça. Pensa.', 'Fala, chefe!'],
    satisfeito: ['Batidão liberado!', 'Show!'],
    bravo: ['Desafinou, hein.', 'Vacilo.'],
    conversa: ['O Fabinho do Som acha que é o rei. O rei sou eu.', 'Grave bom é o que treme o vidro do vizinho.', 'Se o Opalus ficar pronto, tem que ter som à altura.'],
    beneficios: [],
  },
  {
    id: 'tavares', nome: 'Cabo Tavares', carId: 'duno',
    perfil: 'Cabo do 5º DP, parceiro da Sargento Lúcia. Fala pouco, observa muito e adora um pastel.',
    casa: { bloco: 'delegacia', x: -7.5, z: 3, rot: Math.PI / 2, onde: 'no pátio da delegacia' },
    visual: ['#1f3d7a', '#1a2236', PELE[0]],
    chegada: ['Carro particular. Folga amanhã. Resolve hoje?', 'Barulho na roda.'],
    amigo: ['Tudo tranquilo por aqui?', 'Bom dia, cidadão.'],
    satisfeito: ['Positivo.', 'Ok.'],
    bravo: ['Negativo.', 'Isso vai pro relatório. O meu.'],
    conversa: ['A Sargento Lúcia manda aqui. Eu só obedeço.', 'Pastel de feira às sextas. Não perco.', 'Tudo tranquilo. Por enquanto.'],
    beneficios: [],
  },
];

export const MORADORES_BY_ID: Record<string, Morador> = Object.fromEntries(MORADORES.map((m) => [m.id, m]));

/** Quem traz carro para a oficina. */
export const CLIENTES = MORADORES.filter((m) => m.cliente !== false);

export const MAX_CORACOES = 10;
export const coracoes = (pontos: number) => Math.min(MAX_CORACOES, Math.floor(pontos / 10));

/** Amizade ganha na primeira conversa do dia com cada morador. */
export const AMIZADE_CONVERSA = 2;
/** Horário em que os moradores ficam na rua (o resto do tempo estão em casa). */
export const NA_RUA = { de: 7 * 60, ate: 20 * 60 };
export const naRua = (minutos: number) => {
  const m = minutos % (24 * 60);
  return m >= NA_RUA.de && m < NA_RUA.ate;
};

/** O jogador já tem o benefício? (olha os corações de quem dá) */
export function temBeneficio(amizade: Record<string, number>, beneficioId: string) {
  for (const m of MORADORES) {
    const b = m.beneficios.find((x) => x.id === beneficioId);
    if (b) return coracoes(amizade[m.id] ?? 0) >= b.coracoes;
  }
  return false;
}

/** Quem está na rua neste bloco agora: de dia, e não com o carro esperando na oficina. */
export function moradoresNaRua(area: string, minutos: number, comCarroNaOficina: string[]) {
  if (!naRua(minutos)) return [];
  return MORADORES.filter((m) => m.casa.bloco === area && !comCarroNaOficina.includes(m.id));
}
