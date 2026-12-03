// A história do avô, Antônio "Toninho", contada aos pedaços.

export interface Memoria {
  id: string;
  titulo: string;
  origem: string;
  texto: string[];
}

export const MEMORIAS: Memoria[] = [
  {
    id: 'm_bilhete', titulo: 'Bilhete no bloco do motor', origem: 'Retífica do Opalus',
    texto: [
      'Preso com arame no bloco, um papel amarelado e manchado de óleo:',
      '“Toninho, não esquece: a bomba d’água ainda é a original de fábrica. Troca ANTES da Serra. — V.”',
      'Quem será V.?',
    ],
  },
  {
    id: 'm_foto', titulo: 'Foto debaixo do banco', origem: 'Revisão dos freios',
    texto: [
      'Dois rapazes de macacão encostados no Opalus vermelho, rindo. No verso, a letra do seu avô:',
      '“Eu e o Válter, véspera da Serra. 1983.”',
    ],
  },
  {
    id: 'm_fita', titulo: 'Fita no toca-fitas', origem: 'Chicote elétrico novo',
    texto: [
      'Com a elétrica de volta, o toca-fitas puxa uma fita sozinho. A voz é do seu avô:',
      '“Se alguém está ouvindo isso, é porque o Opalus ligou de novo. Então escuta: a Serra não acabou. Eu só parei no meio do caminho.”',
    ],
  },
  {
    id: 'm_carta', titulo: 'Carta no porta-luvas', origem: 'Lataria recuperada',
    texto: [
      'Um envelope com o seu nome. Dentro, uma folha só:',
      '“Neto, a oficina é sua. Uma coisa eu aprendi em cinquenta anos de graxa: a gente não vende peça, vende confiança. Peça se compra em qualquer lugar. Confiança, não.”',
    ],
  },
  {
    id: 'm_ronco', titulo: 'O ronco', origem: 'Opalus restaurado',
    texto: [
      'Você gira a chave. O seis cilindros tosse, engasga e pega. O ronco enche a oficina.',
      'Do outro lado da rua, alguém na Oficina Turbo para o que está fazendo e fica olhando.',
    ],
  },
  {
    id: 'm_serra', titulo: 'O que o Juarez contou', origem: 'Amizade com o Seu Juarez',
    texto: [
      '“Seu avô e o Válter eram sócios. Os dois melhores mecânicos de BH. Em 83 correram a subida da Serra, um contra o outro, valendo a oficina.”',
      '“Na última curva, a bomba d’água do Opalus estourou. O Toninho perdeu. Ficou dizendo que o Válter sabia que ela ia quebrar e não falou nada.”',
      '“O Válter abriu a Oficina Turbo ali na frente. Hoje quem toca é o neto dele, o Vini.”',
    ],
  },
  {
    id: 'm_caderno', titulo: 'O caderno do Toninho', origem: 'Amizade com o Seu Juarez',
    texto: [
      'O Juarez te entrega uma chave pequena. Ela abre a caixa de ferro debaixo da bancada.',
      'Dentro, o caderno de acerto do seu avô: avanço de ignição, giclês, molas. Anos de anotação.',
      'Você aplica o “acerto do Toninho” no Opalus: +12 cv.',
    ],
  },
  // ------------------------------------------------------------ memórias do bairro (fase 2b)
  {
    id: 'm_cida', titulo: 'O Besouro do casamento', origem: 'Amizade com a Dona Cida',
    texto: [
      '“Eu ia casar no sábado e o Besouro não pegava. Seu avô e o Válter ainda trabalhavam cada um numa oficina, dos dois lados da rua.”',
      '“Os dois viraram a noite no meu carro. De manhã ele pegou, e eles estavam rindo feito criança.”',
      '“Na segunda-feira já tinham juntado as ferramentas. Assim nasceu a oficina de vocês, meu filho. Com o meu Besouro.”',
    ],
  },
  {
    id: 'm_kleber', titulo: 'O cronômetro parado', origem: 'Amizade com o Kleber',
    texto: [
      'O Kleber tira do bolso um cronômetro de ponteiro, arranhado.',
      '“Era do meu pai. Ele cronometrou a Serra de 83, lá da linha de chegada. O cronômetro tá parado até hoje. Ele nunca zerou.”',
      '“Ele dizia que não tinha como parar o tempo de ninguém, porque ninguém cruzou a linha. Eu achava que era piada de velho.”',
    ],
  },
  {
    id: 'm_motor', titulo: 'O motor do ferro-velho', origem: 'Amizade com o Seu Nonato',
    texto: [
      '“Esse seis cilindros do seu Opalus saiu daqui, do pátio do meu pai. Em 82.”',
      '“Seu avô consertou o caminhão do meu pai de graça, numa enchente, e não quis um tostão. Meu pai pagou com o motor.”',
      '“Disse que era o melhor bloco que já tinha passado pela mão dele. Pelo jeito, estava certo.”',
    ],
  },
  {
    id: 'm_relacoes', titulo: 'As relações do Toninho', origem: 'Amizade com o Professor Edu',
    texto: [
      'O Edu chega com uma folha amarelada que achou no meio do caderno do seu avô: colunas de números, flechas e uma curva desenhada a lápis.',
      '“São relações de câmbio! Ele calculou cada marcha para a subida da Serra, curva por curva. Isso aqui é física de verdade.”',
      '“Guarda essa folha. No dia em que você abrir o câmbio do Opalus, ela vale ouro.”',
    ],
  },
  {
    id: 'm_recibo', titulo: 'O primeiro recibo', origem: 'Amizade com a Dona Zezé',
    texto: [
      'A Dona Zezé tira da bolsa um recibo dobrado em quatro, de 1979: “Revisão do Chevete. Cr$ 350,00.”',
      'Embaixo, duas assinaturas lado a lado: Antônio e Válter.',
      '“Meu marido foi o primeiro cliente dos dois. Guardo isso desde então. Acho que agora é seu.”',
    ],
  },
  {
    id: 'm_boletim', titulo: 'O boletim de ocorrência', origem: 'Amizade com a Sargento Lúcia',
    texto: [
      'A Lúcia traz uma pasta do arquivo do 5º DP. Lá dentro, um boletim datilografado de 1983, assinado pelo pai dela.',
      '“Dois veículos parados no acostamento, a cerca de cinquenta metros da linha de chegada. Um deles com o motor fumegando. Um condutor com queimadura na mão direita. Sem outras vítimas.”',
      '“Cinquenta metros antes da chegada”, ela repete. “Então quem ganhou essa corrida?”',
    ],
  },
  {
    id: 'm_sino', titulo: 'O sino da igreja', origem: 'Amizade com o Pastor Elias',
    texto: [
      '“Em 1990 o sino rachou. Ninguém sabia consertar. Pedi ajuda ao seu avô e, sem eu pedir, o Válter apareceu também.”',
      '“Fazia sete anos que os dois não se falavam. Passaram três dias lá em cima da torre, lado a lado, sem trocar uma palavra.”',
      '“Quando o sino tocou de novo, cada um desceu por um lado da escada. Até hoje eu acho que aquilo foi uma oração.”',
    ],
  },
  {
    id: 'm_fiado', titulo: 'O caderno de fiado', origem: 'Amizade com a Rosana do Mercado',
    texto: [
      'A Rosana abre o caderno de fiado do pai dela na página de março de 1992, o mês da enchente.',
      '“Família do Válter: arroz, feijão, leite, gás.” Ao lado de cada linha, a mesma anotação: “pago pelo A.”',
      '“Meu pai disse que o seu avô pagou tudo por três meses e fez ele jurar que nunca ia contar pro Válter.”',
    ],
  },
  {
    id: 'm_pneus', titulo: 'Os pneus da véspera', origem: 'Amizade com o Tião Borracheiro',
    texto: [
      '“Eu tinha catorze anos. Na véspera da Serra, o seu avô e o Válter vieram trocar os pneus dos dois carros na borracharia do meu pai.”',
      '“O Válter olhou o Opalus e falou baixinho: ‘Toninho, e a bomba d’água?’. Seu avô riu: ‘Se eu perder, perco limpo.’”',
      '“Eu nunca esqueci, porque foi a última vez que vi os dois rindo juntos.”',
    ],
  },
  {
    id: 'm_trofeu', titulo: 'O troféu embrulhado', origem: 'Amizade com o Vini',
    texto: [
      'O Vini te chama para dentro da Turbo e abre um armário no fundo. Lá dentro, um troféu embrulhado num pano de flanela.',
      '“Serra de 1983. Deram pro meu avô porque o seu desistiu. Ele nunca pôs na prateleira. Dizia que não era dele.”',
      '“Eu achava que era frescura de velho. Agora não sei mais.”',
    ],
  },
  {
    id: 'm_queimadura', titulo: 'A mão queimada', origem: 'Amizade com o Dr. Hélio',
    texto: [
      '“Eu estava de plantão naquela noite de 83. Seu avô chegou com a mão direita queimada de vapor de radiador.”',
      '“Quem trouxe ele foi o Válter, ainda de macacão de corrida, no banco do carro dele. Ficou na sala de espera até de manhã.”',
      '“Nunca entendi por que diziam que os dois eram inimigos.”',
    ],
  },
  {
    id: 'm_enchente', titulo: 'A noite da enchente', origem: 'Amizade com a Dona Benê',
    texto: [
      '“Março de 92. A água desceu a rua feito rio e entrou nas duas oficinas.”',
      '“Da minha janela eu vi seu avô e o Válter, com água na cintura, tirando as ferramentas da Turbo e depois as da sua oficina. A noite inteira.”',
      '“De manhã cada um voltou pro seu lado da rua. Dois teimosos, meu filho. Dois teimosos.”',
    ],
  },
  {
    id: 'm_taxi', titulo: 'A corrida até o cartório', origem: 'Amizade com o Jorge Taxista',
    texto: [
      '“Em 84 eu levei o Toninho e o Válter juntos até o cartório do centro. Os dois no banco de trás, cada um olhando pela sua janela.”',
      '“Na volta, o Válter desceu primeiro. O Toninho ficou no carro um tempão, com um papel na mão, e chorou.”',
      '“Taxista não conta essas coisas. Mas você é da família.”',
    ],
  },
  {
    id: 'm_escritura', titulo: 'A escritura de 1 cruzeiro', origem: 'Amizade com o Paulinho da Prefeitura',
    texto: [
      'O Paulinho traz uma cópia autenticada da escritura da oficina, de 1984.',
      '“Válter cede a Antônio a sua metade do imóvel, pelo valor de Cr$ 1,00 (um cruzeiro).”',
      '“A corrida era valendo a oficina, e a história diz que o Válter ganhou. Então por que ele deu a parte dele de presente e foi abrir outra oficina do outro lado da rua?”',
    ],
  },
  {
    id: 'm_chegada', titulo: 'A foto da chegada', origem: 'Amizade com o Seu Brito',
    texto: [
      'O Seu Brito abre uma caixa de sapato e tira uma foto em preto e branco, com a borda gasta. A faixa de chegada da Serra aparece ao fundo, intacta.',
      'Cinquenta metros antes dela, o Opalus parado, soltando vapor. Ao lado, o carro do Válter, com a porta aberta. E o Válter correndo para o Opalus com um extintor na mão.',
      '“Ele parou antes da chegada para socorrer o seu avô. Ninguém cruzou a linha. A Serra de 83 nunca teve vencedor.”',
      '“Nunca mostrei essa foto porque o Válter me pediu. Disse que o Toninho não ia aguentar ganhar assim, nem perder assim.”',
    ],
  },
  {
    id: 'm_padrinhos', titulo: 'Os padrinhos', origem: 'Amizade com a Dona Fia',
    texto: [
      'A Dona Fia mostra o álbum do casamento dela com o Juarez, de 1981. No altar, de terno emprestado, seu avô e o Válter, lado a lado.',
      '“Depois da Serra, o Toninho veio aqui em casa e me pediu uma coisa: que eu nunca jogasse essa foto fora.”',
      '“Ele não falava do Válter. Mas pedia para ver essa foto todo Natal.”',
    ],
  },
  {
    id: 'm_cartas', titulo: 'A carta que não foi', origem: 'Amizade com a Nina',
    texto: [
      'A Nina te entrega um envelope fechado, nunca enviado. No destinatário, a letra do Válter: “Toninho”.',
      'Dentro, uma linha só: “A corrida não terminou. Quando você quiser, a gente termina. Eu espero no mesmo lugar.”',
      '“Tem mais de vinte dessas na caixa dele”, diz a Nina. “Todas iguais. Nenhuma foi mandada.”',
    ],
  },
  {
    id: 'm_final', titulo: 'A Serra, quarenta anos depois', origem: 'Vitória contra o Vini Turbo',
    texto: [
      'Depois da corrida, o Vini atravessa a rua com um envelope velho.',
      '“Meu avô pediu pra entregar pro neto do Toninho no dia em que o Opalus ganhasse.”',
      'É o bilhete original, aquele do bloco do motor. Só que inteiro. Embaixo do “troca antes da Serra” tem mais uma linha: “Se não trocar, eu não corro. Prefiro perder a oficina que um amigo. — Válter.”',
      'O Válter tinha avisado. O seu avô não tinha lido até o fim.',
    ],
  },
];

export const MEMORIAS_BY_ID: Record<string, Memoria> = Object.fromEntries(MEMORIAS.map((m) => [m.id, m]));

/** Etapa da restauração que revela cada memória. */
export const MEMORIA_DA_RESTAURACAO: Record<string, string> = {
  retifica: 'm_bilhete',
  freios_rev: 'm_foto',
  chicote: 'm_fita',
  lataria: 'm_carta',
};
