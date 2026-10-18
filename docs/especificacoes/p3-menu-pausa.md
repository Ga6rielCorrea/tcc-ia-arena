# Menu de pausa

O menu que aparece por cima da partida quando o jogador aperta Esc, com as opções de continuar, recomeçar a sala ou sair para a tela inicial.

## Arquivos

- Código: `jogo/modulos/menu-pausa.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/menu-pausa/`.
- Testes próprios, se quiser escrever: `jogo/testes/menu-pausa.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=menu-pausa` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarMenuPausa(jogo)`: devolve a cena do menu, com `tipo: 'menu-pausa'`, `atualizar(dt, teclado)` e `desenhar(ctx)`.
- A cena funciona sozinha: criada com `criarMenuPausa(jogo)` e posta em `jogo.cenas`, mesmo sem `instalar`, ela cumpre os Requisitos 1 a 4.
- `instalar(jogo)`: define `jogo.aoPedirPausa = (j) => j.cenas.empilhar(criarMenuPausa(j))`, para Esc durante a partida abrir o menu.

## Requisitos

1. **Tela.** O menu desenha, por cima da partida, um retângulo `CORES.painel` do tamanho da tela, o título "Pausa" e as opções "Continuar", "Reiniciar sala" e "Sair para o menu", nessa ordem, uma por linha, de cima para baixo. A opção selecionada é escrita num texto só, com "> " na frente (por exemplo, "> Continuar"); as outras, sem nada na frente. Ao abrir, o menu seleciona "Continuar".
2. **Navegação.** Seta para baixo ou S seleciona a opção de baixo; seta para cima ou W, a de cima. Da última opção, para baixo volta à primeira; da primeira, para cima vai para a última.
3. **Continuar.** Enter ou Espaço em "Continuar", ou Esc enquanto as opções estão na tela, fecham o menu com `jogo.cenas.desempilhar()`, e a partida segue de onde parou.
4. **Confirmação.** Enter ou Espaço em "Reiniciar sala" ou em "Sair para o menu" não agem na hora: o menu passa a desenhar "Tem certeza?" e as opções "Não" e "Sim", nessa ordem, com a selecionada escrita num texto só, com "> " na frente (por exemplo, "> Não"), começando em "Não"; a outra fica sem nada na frente. Seta para cima ou para baixo (ou W e S) troca entre as duas. Enter ou Espaço em "Sim" executam a opção: "Reiniciar sala" chama `jogo.novaPartida()`, e "Sair para o menu" chama `jogo.voltarAoInicio()`. Enter ou Espaço em "Não", ou Esc, voltam às opções da pausa (a pergunta some), com a mesma opção selecionada de antes.

## Aparência

- O retângulo `CORES.painel` deixa a partida visível, mais escura, atrás do menu.
- Título em `CORES.destaque`, tamanho 32; opções em tamanho 20, centralizadas; a selecionada em `CORES.destaque` e as outras em `CORES.texto`.

## Conferir no navegador

1. Esc na partida abre o menu de pausa por cima da partida, que continua visível e mais escura atrás.
2. Escolher "Sair para o menu" e depois "Sim" volta para a tela inicial do jogo.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C1** — Tudo no menu funciona só com o teclado, e a seleção muda no mesmo quadro em que a tecla é apertada.
- **C2** — A opção selecionada fica clara sem ler ajuda.
- **C3** — Reiniciar a sala e sair pedem confirmação (Requisito 4), e nenhuma tecla fora das previstas trava o menu.
- **C4** — A opção selecionada não depende só da cor (o "> " também marca), e os textos têm contraste de pelo menos 4,5:1 com o que está atrás deles.
- **C5** — Mudar de opção e escolher uma opção têm retorno visual.
- **C6** — A tela mostra como usar as teclas (por exemplo, "↑↓ escolhe, Enter confirma, Esc volta").

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
