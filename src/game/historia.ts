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
