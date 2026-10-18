# Moeda

Uma moeda que dá pontos ao jogador e muda de lugar a cada vez que é pega.

## Arquivos

- Código: `jogo/modulos/moeda.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/moeda/`.
- Testes próprios, se quiser escrever: `jogo/testes/moeda.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=moeda` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarMoeda(x, y)`: devolve a entidade da moeda, com `etiqueta: 'moeda'`, `coletavel: true`, `x`, `y`, `largura: 12`, `altura: 12`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`. `x` e `y` são o canto superior esquerdo.
- A moeda funciona sozinha: posta num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, ela cumpre os Requisitos 1, 2 e 4.
- `instalar(jogo)`: prepara o módulo (Requisito 3).

## Requisitos

1. **Coleta.** Quando a caixa da moeda toca a caixa do jogador, o jogador ganha 10 pontos, com `mundo.jogador.ganharPontos(mundo, 10)`.
2. **Novo lugar.** Na mesma atualização da coleta, a moeda vai para outro ponto `'i'` da sala (`mundo.sala.pontos('i')`), escolhido com `mundo.aleatorio.escolher(lista)`, em que `lista` são os pontos de `mundo.sala.pontos('i')` sem o ponto onde ela está. Ela fica no centro do bloco: `x = ponto.x + 10` e `y = ponto.y + 10`. A moeda continua sendo a mesma entidade e não sai de `mundo.entidades`.
3. **Na partida.** A cada partida nova, o módulo coloca uma moeda no centro de um ponto `'i'` escolhido com `mundo.aleatorio.escolher(mundo.sala.pontos('i'))`.
4. **Bônus.** A cada 5 moedas pegas na mesma partida, o jogador ganha mais 50 pontos (`ganharPontos(mundo, 50)`) e aparece o aviso "Bônus +50" por 2 s, com `mundo.mostrarAviso('Bônus +50', 2)`.

## Aparência

- A moeda é um círculo cheio de cor `#ffd23f`, com 12 px de diâmetro, ocupando a caixa dela.

## Conferir no navegador

1. A moeda aparece como um círculo dourado pequeno no centro de um dos blocos da sala.
2. Ao encostar na moeda, ela some daquele lugar e aparece em outro.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C4** — A moeda não depende só da cor para ser reconhecida (a forma também ajuda), e o desenho tem contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Pegar a moeda tem um retorno visual (por exemplo, um brilho rápido ou um texto curto).
- **C6** — Na primeira vez que a moeda aparece na partida, um texto curto ou um ícone diz para que ela serve.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
