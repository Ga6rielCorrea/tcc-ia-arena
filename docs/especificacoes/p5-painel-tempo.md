# Painel de tempo

Um painel na parte de baixo da tela que mostra há quanto tempo a partida está na sala e quantos itens ainda dá para pegar.

## Arquivos

- Código: `jogo/modulos/painel-tempo.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/painel-tempo/`.
- Testes próprios, se quiser escrever: `jogo/testes/painel-tempo.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=painel-tempo` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarPainelTempo()`: devolve uma camada do painel, `{ atualizar(dt, mundo), desenhar(ctx, mundo) }`, para `mundo.camadasHud`.
- A camada funciona sozinha: posta em `mundo.camadasHud` de um `mundo` qualquer, mesmo sem `instalar`, ela cumpre os Requisitos 1 a 4.
- `instalar(jogo)`: a cada partida nova, põe em `mundo.camadasHud` uma camada nova, criada com `criarPainelTempo()`.

## Requisitos

1. **Tempo.** A camada escreve "Tempo: MM:SS", com os minutos e os segundos de `mundo.tempoDeSala` (segundos arredondados para baixo), sempre com dois dígitos cada (por exemplo, 65,6 s dão "Tempo: 01:05"), no canto inferior esquerdo: x = 8, y = 458, alinhado à esquerda (`textAlign` igual a `'left'`), tamanho 16, cor `CORES.texto`.
2. **Itens.** A camada escreve "Itens: N", em que N é quantas entidades de `mundo.entidades` têm `coletavel: true` (os itens que o jogador ainda pode pegar), no canto inferior direito: x = 632, y = 458, alinhado à direita (`textAlign` igual a `'right'`), tamanho 16, cor `CORES.texto`.
3. **Mudança.** Quando N muda de uma atualização da camada para a seguinte, ela escreve a diferença com sinal (por exemplo, "-1" ou "+2") logo acima dos itens, ainda sobre o chão da sala (x = 600, y = 432, alinhado à direita (`textAlign` igual a `'right'`), tamanho 14, cor `CORES.destaque`), durante 1 s. Uma mudança nova nesse tempo troca o número e recomeça o 1 s. A primeira atualização da camada só guarda o valor, sem mostrar diferença.
4. **Alerta.** A partir de 60 s de sala, o texto do tempo usa a cor `#ff5c5c` e pisca: ele aparece quando `Math.floor(mundo.tempoDeSala / 0.25)` é par e não aparece quando é ímpar. Antes de 60 s, ele não pisca e usa `CORES.texto`.

## Aparência

- Atrás dos textos, uma faixa `CORES.painel` de 640 × 28 px em (0, 452).

## Conferir no navegador

1. Na parte de baixo da tela aparece uma faixa escura com o tempo à esquerda e os itens à direita, fáceis de ler.
2. Depois de 1 minuto na sala, o tempo pisca em vermelho.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C4** — O alerta de tempo não depende só da cor (o texto também pisca), e os textos têm contraste de pelo menos 4,5:1 com o que está atrás deles.
- **C5** — Pegar um item tem um retorno visual no painel, fora do texto dos itens (a cor desse texto é a do Requisito 2).

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
