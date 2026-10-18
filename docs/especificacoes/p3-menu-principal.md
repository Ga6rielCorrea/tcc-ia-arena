# Menu principal

A primeira tela do jogo, com as opções para começar a jogar, ler as instruções e ver os recordes.

## Arquivos

- Código: `jogo/modulos/menu-principal.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/menu-principal/`.
- Testes próprios, se quiser escrever: `jogo/testes/menu-principal.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=menu-principal` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarMenuPrincipal(jogo)`: devolve a cena do menu, com `tipo: 'menu-principal'`, `atualizar(dt, teclado)` e `desenhar(ctx)`.
- A cena funciona sozinha: criada com `criarMenuPrincipal(jogo)` e posta em `jogo.cenas`, mesmo sem `instalar`, ela cumpre os Requisitos 1 a 4.
- `instalar(jogo)`: define `jogo.criarCenaInicial = (j) => criarMenuPrincipal(j)`, para o menu ser a primeira tela do jogo.

## Requisitos

1. **Tela.** O menu desenha o título "Arena" e as opções "Jogar", "Instruções" e "Recordes", nessa ordem, uma por linha, de cima para baixo. A opção selecionada é escrita num texto só, com "> " na frente (por exemplo, "> Jogar"); as outras, sem nada na frente. Ao ser criado, o menu seleciona "Jogar".
2. **Navegação.** Seta para baixo ou S seleciona a opção de baixo; seta para cima ou W, a de cima. Da última opção, para baixo volta à primeira; da primeira, para cima vai para a última.
3. **Jogar e Instruções.** Enter ou Espaço escolhem a opção selecionada. "Jogar" chama `jogo.novaPartida()`. "Instruções" empilha, com `jogo.cenas.empilhar`, a tela `jogo.criarTelaTexto({ titulo: 'Instruções', linhas: ['Setas ou WASD: andar', 'Enter ou Espaço: confirmar', 'Esc: voltar ou pausar'], aoVoltar: () => jogo.cenas.desempilhar() })`. Ao voltar, o menu continua com "Instruções" selecionada.
4. **Recordes e opções extras.** "Recordes" empilha a cena devolvida por `jogo.criarTelaRecordes(jogo)`, quando essa função existe; quando não existe, empilha `jogo.criarTelaTexto({ titulo: 'Recordes', linhas: ['Nenhum recorde ainda'], aoVoltar: () => jogo.cenas.desempilhar() })`. Outros módulos podem pôr opções em `jogo.opcoesDoMenu`, uma lista de `{ texto, escolher(jogo) }` que pode não existir. Essas opções aparecem depois de "Recordes", na ordem da lista, entram na navegação e, quando escolhidas, chamam `opcao.escolher(jogo)`. O menu lê `jogo.opcoesDoMenu` cada vez que é criado, e confere se `jogo.criarTelaRecordes` existe na hora em que "Recordes" é escolhida; nada disso é lido em `instalar`, porque outros módulos podem ser instalados depois deste.

## Aparência

- Fundo com `CORES.fundo` na tela toda (de `jogo/nucleo/desenho.js`).
- Título em `CORES.destaque`, tamanho 32, centralizado no alto.
- Opções em tamanho 20, centralizadas, uma por linha; a selecionada em `CORES.destaque` e as outras em `CORES.texto`.

## Conferir no navegador

1. O menu aparece com o título e as opções, e a opção selecionada fica destacada em amarelo.
2. Escolher "Instruções" mostra as instruções, e Esc volta ao menu.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C1** — Tudo no menu funciona só com o teclado, e a seleção muda no mesmo quadro em que a tecla é apertada.
- **C2** — A opção selecionada fica clara sem ler ajuda.
- **C4** — A opção selecionada não depende só da cor (o "> " também marca), e os textos têm contraste de pelo menos 4,5:1 com o fundo.
- **C5** — Mudar de opção e escolher uma opção têm retorno visual.
- **C6** — A tela mostra como usar as teclas (por exemplo, "↑↓ escolhe, Enter confirma").

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
