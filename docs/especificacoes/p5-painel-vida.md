# Painel de vida

Um painel no alto da tela que mostra a vida e os pontos do jogador.

## Arquivos

- Código: `jogo/modulos/painel-vida.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/painel-vida/`.
- Testes próprios, se quiser escrever: `jogo/testes/painel-vida.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=painel-vida` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarPainelVida()`: devolve uma camada do painel, `{ atualizar(dt, mundo), desenhar(ctx, mundo) }`, para `mundo.camadasHud`.
- A camada funciona sozinha: posta em `mundo.camadasHud` de um `mundo` qualquer, mesmo sem `instalar`, ela cumpre os Requisitos 1 a 4.
- `instalar(jogo)`: a cada partida nova, põe em `mundo.camadasHud` uma camada nova, criada com `criarPainelVida()`.

## Requisitos

1. **Vida.** A camada escreve "Vida: V/M", em que V é `jogador.vida` e M é `jogador.vidaMaxima` (por exemplo, "Vida: 2/3"), no canto superior esquerdo: x = 8, y = 8, alinhado à esquerda (`textAlign` igual a `'left'`), tamanho 16, cor `CORES.texto`.
2. **Pontos.** A camada escreve "Pontos: P", em que P é `jogador.pontos` (por exemplo, "Pontos: 120"), no canto superior direito: x = 632, y = 8, alinhado à direita (`textAlign` igual a `'right'`), tamanho 16, cor `CORES.texto`.
3. **Ganho.** Quando os pontos sobem de uma atualização da camada para a seguinte, ela escreve "+N" (N é quanto subiu; por exemplo, "+10") logo abaixo dos pontos, já sobre o chão da sala (x = 600, y = 34, alinhado à direita (`textAlign` igual a `'right'`), tamanho 14, cor `CORES.destaque`), durante 1 s. Um ganho novo nesse tempo troca o número e recomeça o 1 s. A primeira atualização da camada só guarda o valor dos pontos, sem mostrar ganho.
4. **Alerta.** Com a vida em 1, o texto da vida usa a cor `#ff5c5c` e pisca: ele aparece quando `Math.floor(mundo.tempoDeSala / 0.25)` é par e não aparece quando é ímpar. Com a vida maior que 1, ele não pisca e usa `CORES.texto`.

## Aparência

- Atrás dos textos, uma faixa `CORES.painel` de 640 × 28 px em (0, 0).

## Conferir no navegador

1. No alto da tela aparece uma faixa escura com a vida à esquerda e os pontos à direita, fáceis de ler.
2. Com 1 de vida, o texto da vida pisca em vermelho.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C4** — A vida baixa não depende só da cor (o texto também pisca), e os textos têm contraste de pelo menos 4,5:1 com o que está atrás deles.
- **C5** — Perder vida tem um retorno visual no painel, fora do texto da vida (a cor e o piscar desse texto são os dos Requisitos 1 e 4).

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
