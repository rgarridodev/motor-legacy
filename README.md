# Motor Legacy

RPG 3D de oficina mecânica que roda no navegador. Você herda a oficina do avô, conserta os carros dos moradores do bairro, sobe de nível nas habilidades e vai montando o seu carro-projeto, um Opalus SS 4.1 '79.

Projeto pessoal, feito com **React, TypeScript e Three.js** e desenvolvido com o **Claude Code**.

## O que tem no jogo

- **Loop da oficina:** o cliente chega, você inspeciona, compra a peça, troca e entrega no balcão com recibo. São 4 habilidades com XP (mecânica, suspensão/freios, elétrica e funilaria), 18 peças, loja e estoque.
- **Honestidade como sistema de RPG:** peça original ou paralela, cobrança justa, cortesia ou carregada. Isso mexe na honra da oficina, que vai de "Picareta" a "Mecânico de confiança". Peça paralela pode voltar na garantia, e cliente lesado pode ir ao Procon.
- **Bairro vivo:** mundo em grade 3×3 de blocos, com trânsito, carros estacionados, minimapa e moradores com carro, personalidade, falas e corações de amizade. A amizade destrava benefícios.
- **História:** um diário com as memórias do avô e a rivalidade com a oficina do outro lado da rua.
- **Racha de arrancada:** 402 m à noite, com largada, troca de marcha, conta-giros e física própria.
- **Tempo e energia:** expediente das 06:00 às 19:00, energia, cama nos fundos e o dia só vira quando você dorme.
- **Save automático** no `localStorage`, com migração entre versões.

Os carros têm nomes inventados, inspirados em clássicos brasileiros. Por enquanto eles são modelos provisórios feitos em código.

## Stack

- Vite + React 19 + TypeScript
- React Three Fiber + drei (Three.js)
- zustand para o estado do jogo
- oxlint

## Como rodar

```bash
npm install
npm run dev
```

Abra o endereço que aparecer (normalmente http://localhost:5173).

**Controles:** WASD anda, Shift corre, E usa, H abre as habilidades, C o bairro, J o diário, M o mapa e Esc fecha.

## Organização do código

```text
src/
  game/    regras e dados, sem nada de renderização
    store.ts      regras do jogo (zustand) e save
    data.ts       habilidades, peças, carros e upgrades
    blocos.ts     grade do mundo e passagens entre blocos
    moradores.ts  moradores, falas e benefícios da amizade
    historia.ts   memórias do avô
    transito.ts   trânsito e carros estacionados
  scene/   cena 3D: oficina, entorno, carros, mecânico e moradores
  race/    física (sim.ts), cena e HUD do racha
  ui/      HUD, painéis e minimapa
```

As regras ficam separadas da cena: o `game/` não sabe nada de Three.js, e a cena só lê o estado.

Os blocos do mundo também podem vir de arquivos `.glb` em `public/maps/`. O jogo lê os marcadores pelo nome do objeto (piso, entrada, elevador, porta, colisões) e, se o arquivo não existir, usa o bloco feito em código. As regras estão em `public/maps/LEIA-ME.txt`.

## Como foi feito com IA

O jogo foi desenvolvido com o Claude Code. Eu defino o design do jogo e a arquitetura e divido o trabalho em fases pequenas, cada uma com um critério de pronto. A IA implementa a fase, e eu reviso o código antes de seguir. Cada fase vira um commit.

**Como cada fase é validada:**

1. `tsc` (tipos), `oxlint` e `vite build` passando.
2. Teste de ponta a ponta no navegador, num Chrome separado via DevTools, percorrendo os fluxos novos e conferindo que não há erro no console.
3. Quando a fase mexe no save, teste da migração com saves reais de versões antigas, conferindo que nada se perde. O save original é restaurado no fim do teste.
4. Os bugs que aparecem no teste são corrigidos antes do commit.

O projeto ainda não tem testes automatizados. Eles são o próximo passo, começando pelas regras do `game/` (Vitest) e pelos fluxos principais no navegador (Playwright).

## Estado

- [x] v0.1: loop da oficina
- [x] v0.2: honestidade, bairro, história e racha
- [x] v0.3, fase 0: save v3, vários elevadores e áreas separadas
- [x] v0.3, fase 1: expediente, energia e sono
- [x] v0.3, fase 2a: grade de blocos, oficina em GLB, casa, portões, câmera e paredes
- [x] v0.3, fase 2b: bairro completo, trânsito e moradores na rua
- [ ] Modelos 3D reais dos carros
- [ ] Testes automatizados
