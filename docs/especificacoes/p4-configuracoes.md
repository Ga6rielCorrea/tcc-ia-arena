# Configurações

Guarda no navegador as escolhas de volume, dificuldade e exibição de FPS, e aplica a dificuldade e o FPS nas partidas.

## Arquivos

- Código: `jogo/modulos/configuracoes.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/configuracoes/`.
- Testes próprios, se quiser escrever: `jogo/testes/configuracoes.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=configuracoes` (o jogo com os módulos que já existem e mais este).

## Interface

- `lerConfiguracoes(armazenamento)`: recebe um armazenamento como `jogo.armazenamento` e devolve as configurações (Requisito 1).
- `criarTelaConfiguracoes(jogo, aoVoltar)`: devolve a cena da tela de configurações, com `tipo: 'configuracoes'`, `atualizar(dt, teclado)` e `desenhar(ctx)` (Requisito 3).
- As funções funcionam sozinhas: `lerConfiguracoes` e a tela de `criarTelaConfiguracoes` (posta em `jogo.cenas`) cumprem os Requisitos 1 e 3 mesmo sem `instalar`.
- `instalar(jogo)`: prepara o módulo (Requisitos 2 e 4).

## Requisitos

1. **Gravação.** As configurações ficam em `jogo.armazenamento`, na chave `'configuracoes'`, como `{ volume, dificuldade, fps }`: `volume` é um número inteiro de 0 a 10; `dificuldade` é `'facil'`, `'normal'` ou `'dificil'`; `fps` é `true` ou `false`. O padrão é `{ volume: 5, dificuldade: 'normal', fps: false }`. `lerConfiguracoes` devolve sempre os três campos: um campo ausente ou inválido assume o valor padrão daquele campo, e um conteúdo gravado que não é objeto vale como tudo padrão.
2. **Dificuldade.** `instalar` faz a vida do jogador seguir a dificuldade gravada, a cada partida nova: fácil 5, normal 3 e difícil 2 (`jogador.vidaMaxima` e `jogador.vida`). As configurações são lidas de novo a cada partida nova.
3. **Tela.** A tela desenha o título "Configurações" e as linhas "Volume: 5", "Dificuldade: Normal" e "Exibir FPS: Não", com os valores atuais (a dificuldade escrita como Fácil, Normal ou Difícil; o FPS como Sim ou Não). A linha selecionada é escrita num texto só, com "> " na frente (por exemplo, "> Volume: 5"); a tela abre na primeira linha. Seta para cima ou para baixo (ou W e S) escolhem a linha, com volta nas pontas. Seta para a direita (ou D) e seta para a esquerda (ou A) mudam o valor da linha: o volume aumenta 1 com a direita e diminui 1 com a esquerda, sem sair de 0 a 10; a dificuldade avança na ordem Fácil, Normal, Difícil com a direita e volta com a esquerda, sem dar a volta; "Exibir FPS" alterna entre Sim e Não com qualquer uma das duas. Cada mudança é gravada na hora. Esc chama `aoVoltar()`.
4. **FPS e entrada pelo menu.** Com `fps` ligado, a cada partida nova o módulo põe em `mundo.camadasHud` uma camada que escreve "FPS: N" no lado direito, perto do canto de baixo (x = 600, y = 400, alinhado à direita (`textAlign` igual a `'right'`)), em que N é quantas vezes essa camada foi desenhada no último segundo completo de jogo: o tempo é medido somando o `dt` das atualizações e, ao completar cada segundo, N passa a ser quantas vezes ela foi desenhada naquele segundo, e a contagem recomeça (N não é uma janela de 1 s que anda a cada quadro); antes de completar o primeiro segundo, N é 0. Com `fps` desligado, nada de FPS aparece. `instalar` também acrescenta a `jogo.opcoesDoMenu` (criando a lista, se ela não existir, e mantendo o que já houver nela) a opção `{ texto: 'Configurações', escolher: (j) => j.cenas.empilhar(criarTelaConfiguracoes(j, () => j.cenas.desempilhar())) }`.

## Aparência

- Fundo com `CORES.fundo` na tela toda; título em `CORES.destaque`, tamanho 28; linhas em tamanho 20, centralizadas; a selecionada em `CORES.destaque` e as outras em `CORES.texto`.
- O texto "FPS: N" em tamanho 14 e cor `CORES.apagado`.

## Conferir no navegador

1. Na tela inicial aparece a opção "Configurações", que abre a tela com os três valores e a linha selecionada destacada.
2. Mudar a dificuldade e recarregar a página mantém a escolha; com "Exibir FPS: Sim", a partida mostra o contador no lado direito, perto do canto de baixo.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C1** — Tudo na tela funciona só com o teclado, e a resposta aparece no mesmo quadro em que a tecla é apertada.
- **C3** — Valores fora dos limites não são aceitos, dados gravados estragados não travam o jogo, e teclas fora das previstas não fazem nada.
- **C4** — A linha selecionada não depende só da cor (o "> " também marca), e os textos têm contraste de pelo menos 4,5:1 com o fundo.
- **C5** — Mudar um valor tem retorno visual.
- **C6** — A tela mostra como usar as teclas.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
