# Alavancas e grades

Alavancas que o jogador liga e desliga encostando nelas, e grades que abrem e fecham conforme a alavanca do mesmo grupo.

## Arquivos

- Código: `jogo/modulos/alavancas-grades.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/alavancas-grades/`.
- Testes próprios, se quiser escrever: `jogo/testes/alavancas-grades.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=alavancas-grades` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarAlavanca(x, y, grupo)`: devolve a entidade da alavanca, com `etiqueta: 'alavanca'`, `grupo`, `x`, `y`, `largura: 16`, `altura: 16`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`.
- `criarGrade(x, y, grupo)`: devolve a entidade da grade, com `etiqueta: 'grade'`, `grupo`, `solida: true`, `x`, `y`, `largura: 32`, `altura: 32`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`.
- O valor de `grupo` é um número inteiro; cada grupo tem uma alavanca e uma ou mais grades. `x` e `y` são o canto superior esquerdo.
- A alavanca e a grade funcionam sozinhas: postas num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, elas cumprem os Requisitos 1 a 3.
- `instalar(jogo)`: prepara o módulo (Requisito 4).

## Requisitos

1. **Alavanca.** A alavanca começa desligada. A cada vez que o jogador começa a encostar nela (a caixa dele passa a tocar a caixa dela), ela troca de estado: desligada vira ligada, e ligada vira desligada. Ficar encostado não troca de novo.
2. **Grades.** As grades de um grupo ficam abertas (`solida: false`) enquanto a alavanca do mesmo grupo está ligada, e fechadas (`solida: true`) enquanto ela está desligada. Grades de outros grupos não mudam.
3. **Segurança.** Uma grade não fecha com o jogador em cima dela (a caixa do jogador tocando a caixa da grade): ela continua aberta e fecha assim que ele sai.
4. **Na partida.** A cada partida nova, o módulo coloca: alavanca do grupo 1 em (104, 168) e grades do grupo 1 em (288, 96) e (320, 96); alavanca do grupo 2 em (72, 296) e grades do grupo 2 em (288, 384) e (320, 384). O estado é da partida: uma partida nova começa com as alavancas desligadas e as grades fechadas.

## Aparência

- Alavanca: quadrado de 16 × 16 px, `#9aa3b5` desligada e `#7fd1ae` ligada.
- Grade fechada: bloco de 32 × 32 px com barras verticais `#c0c8d8`; grade aberta: só o contorno do bloco.

## Conferir no navegador

1. As alavancas aparecem como quadrados pequenos e as grades como blocos com barras.
2. Encostar numa alavanca abre as grades do grupo dela (ficam só com o contorno e dá para passar), e encostar de novo fecha.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C2** — Dá para ver, sem ler ajuda, se cada alavanca está ligada ou desligada e quais grades ela comanda.
- **C4** — O estado da alavanca não depende só da cor (a forma ou um símbolo também mudam), e os desenhos têm contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Ligar ou desligar a alavanca e abrir ou fechar as grades têm retorno visual.
- **C6** — Na primeira vez que uma alavanca aparece na partida, um texto curto explica como ela funciona.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
