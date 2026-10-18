# Recordes

Guarda no navegador as 5 melhores pontuações do jogo, com as iniciais de quem jogou, e mostra a tabela.

## Arquivos

- Código: `jogo/modulos/recordes.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/recordes/`.
- Testes próprios, se quiser escrever: `jogo/testes/recordes.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=recordes` (o jogo com os módulos que já existem e mais este).

## Interface

- `lerRecordes(armazenamento)`: recebe um armazenamento como `jogo.armazenamento` e devolve a lista de recordes (Requisito 1).
- `criarTelaRecordes(jogo, aoVoltar)`: devolve a cena da tabela de recordes, com `tipo: 'recordes'`, `atualizar(dt, teclado)` e `desenhar(ctx)` (Requisito 4).
- As funções funcionam sozinhas: `lerRecordes` e a tela de `criarTelaRecordes` (posta em `jogo.cenas`) cumprem os Requisitos 1 e 4 mesmo sem `instalar`.
- `instalar(jogo)`: prepara o módulo (Requisitos 2 e 4).

## Requisitos

1. **Gravação.** Os recordes ficam em `jogo.armazenamento`, na chave `'recordes'`, como uma lista de `{ iniciais, pontos }`: `iniciais` são 3 letras maiúsculas de A a Z, e `pontos` é um número inteiro maior que 0. `lerRecordes` devolve no máximo 5 recordes, do maior para o menor; em empate, fica na frente o que veio antes na lista gravada (o mais antigo). Se o conteúdo gravado não for uma lista, devolve uma lista vazia; itens inválidos são ignorados. Ao gravar um recorde novo, a lista gravada passa a ter só os 5 melhores, na mesma ordem que `lerRecordes` devolve (itens inválidos saem dela). Um recorde novo empatado com um antigo fica depois dele, porque é o mais novo.
2. **Fim de partida.** `instalar` acrescenta a `jogo.aoFimDePartida` uma função que, na derrota (`resultado === 'derrota'`), quando os pontos do jogador são maiores que 0 e entram entre os 5 melhores (há menos de 5 recordes, ou os pontos são maiores que os do quinto), devolve a tela de iniciais: uma cena com `tipo: 'iniciais'`. Nos outros casos, a função devolve `null`, e a base mostra a tela padrão de fim de jogo.
3. **Iniciais.** A tela de iniciais desenha "Novo recorde!", "Pontos: N" (por exemplo, "Pontos: 50") e as iniciais como um texto só, com a letra atual entre colchetes; ela começa em "[A]AA". Seta para cima ou W avançam a letra atual (A, B, …, Z e de novo A); seta para baixo ou S voltam (de A vai para Z). Enter ou Espaço confirmam a letra e passam para a próxima (por exemplo, "B[A]A"). Ao confirmar a terceira, o recorde é gravado (Requisito 1) e a cena é trocada, com `jogo.cenas.trocar`, pela tela de recordes de `criarTelaRecordes(jogo, () => jogo.voltarAoInicio())`.
4. **Tabela.** A tela de recordes desenha o título "Recordes" e uma linha por recorde, no formato "1. ABC 120": a posição, um ponto, um espaço, as iniciais, um espaço e os pontos. Sem recordes, desenha a linha "Nenhum recorde ainda". Enter, Espaço ou Esc chamam `aoVoltar()`. `instalar` também define `jogo.criarTelaRecordes = (j) => criarTelaRecordes(j, () => j.cenas.desempilhar())`, para outras telas abrirem a tabela por cima delas.

## Aparência

- Fundo com `CORES.fundo` na tela toda; títulos em `CORES.destaque`, tamanho 28; linhas em tamanho 20, centralizadas.
- Na tela de iniciais, a letra atual aparece destacada também pela cor, além dos colchetes (por exemplo, desenhando essa letra de novo, por cima, em `CORES.destaque`).

## Conferir no navegador

1. Ao perder uma partida com pontos, aparece a tela "Novo recorde!" e dá para escolher as três letras com as setas.
2. Depois de confirmar as letras, a tabela mostra o novo recorde; recarregando a página e abrindo os recordes pela tela inicial, ele continua lá.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C1** — Tudo nas telas do módulo funciona só com o teclado, e a resposta aparece no mesmo quadro em que a tecla é apertada.
- **C3** — Dados gravados estragados não travam o jogo, e teclas fora das previstas não fazem nada.
- **C4** — A letra atual não depende só da cor (os colchetes também marcam), e os textos têm contraste de pelo menos 4,5:1 com o fundo.
- **C5** — Trocar de letra, confirmar e gravar o recorde têm retorno visual.
- **C6** — A tela de iniciais mostra como usar as teclas.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
