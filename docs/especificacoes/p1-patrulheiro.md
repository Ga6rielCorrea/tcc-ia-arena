# Patrulheiro

Um inimigo que anda sempre pelo mesmo caminho, parando um pouco em cada ponto, e tira vida do jogador quando encosta nele.

## Arquivos

- Código: `jogo/modulos/patrulheiro.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/patrulheiro/`.
- Testes próprios, se quiser escrever: `jogo/testes/patrulheiro.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=patrulheiro` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarPatrulheiro(rota)`: `rota` é uma lista com 2 ou mais pontos `{ x, y }`, que são as posições do canto superior esquerdo do patrulheiro em cada ponto do caminho. Devolve a entidade do patrulheiro, com `etiqueta: 'patrulheiro'`, `x`, `y`, `largura: 24`, `altura: 24`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`. Ele começa em `rota[0]`.
- O patrulheiro funciona sozinho: posto num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, ele cumpre os Requisitos 1 a 3.
- `instalar(jogo)`: prepara o módulo (Requisito 4).

## Requisitos

1. **Movimento.** O patrulheiro anda em linha reta até o próximo ponto da rota, a 80 px/s. Quando o passo de uma atualização alcançaria ou passaria do ponto, ele para exatamente no ponto. Ao ser criado, já sai andando para `rota[1]`. Ele não testa paredes (as rotas são sempre livres).
2. **Pausa e volta ao começo.** Ao chegar a um ponto, ele fica parado 0,5 s e só então segue para o próximo. Depois do último ponto, o próximo é `rota[0]`, e o caminho se repete.
3. **Dano.** Quando a caixa do patrulheiro toca a caixa do jogador, ele chama `mundo.jogador.receberDano(mundo, 1, patrulheiro)`, em que `patrulheiro` é a própria entidade. A base cuida do tempo em que o jogador fica sem receber dano depois de um toque.
4. **Na partida.** A cada partida nova, o módulo coloca dois patrulheiros: um com a rota `[{ x: 100, y: 196 }, { x: 516, y: 196 }]` e outro com a rota `[{ x: 324, y: 292 }, { x: 324, y: 420 }, { x: 548, y: 420 }, { x: 548, y: 292 }]`.

## Aparência

- O patrulheiro é um quadrado cheio de cor `#e0503c`, do tamanho do jogador (24 × 24 px).

## Conferir no navegador

1. Os dois patrulheiros aparecem como quadrados vermelhos do tamanho do jogador.
2. Cada patrulheiro percorre a sua rota, para um pouco em cada ponto e repete o caminho.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C2** — Dá para perceber, sem ler ajuda, quando o patrulheiro está parado e quando está andando, ou para onde ele vai.
- **C4** — O patrulheiro não depende só da cor para ser reconhecido como perigo (uma forma ou um detalhe também ajudam), e o desenho tem contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Encostar no patrulheiro tem um retorno visual além da piscada que a base já faz no jogador (por exemplo, um texto curto ou um efeito no ponto do toque).
- **C6** — Na primeira vez que um patrulheiro aparece na partida, um texto curto avisa que ele tira vida.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
