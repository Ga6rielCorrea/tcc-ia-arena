# Chaves e portas

Chaves coloridas que o jogador pega e portas da mesma cor que só abrem com a chave certa.

## Arquivos

- Código: `jogo/modulos/chaves-portas.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/chaves-portas/`.
- Testes próprios, se quiser escrever: `jogo/testes/chaves-portas.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=chaves-portas` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarChave(x, y, cor)`: devolve a entidade da chave, com `etiqueta: 'chave'`, `coletavel: true`, `cor`, `x`, `y`, `largura: 16`, `altura: 16`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`.
- `criarPorta(x, y, cor)`: devolve a entidade da porta, com `etiqueta: 'porta'`, `cor`, `solida: true`, `x`, `y`, `largura: 32`, `altura: 32`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`.
- O valor de `cor` é `'vermelha'` ou `'azul'`; `x` e `y` são o canto superior esquerdo.
- A chave e a porta funcionam sozinhas: postas num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, elas cumprem os Requisitos 1 a 3.
- `instalar(jogo)`: prepara o módulo (Requisito 4).

## Requisitos

1. **Pegar a chave.** Quando a caixa da chave toca a caixa do jogador, a chave sai de `mundo.entidades` e fica guardada com o jogador até ele abrir uma porta com ela ou até a partida acabar.
2. **Abrir a porta.** O jogador encosta numa porta quando a caixa dele, aumentada 2 px para cada lado, toca a caixa da porta. Se ele encosta tendo uma chave da mesma cor, a porta abre: sai de `mundo.entidades`, e aquela chave é gasta (cada chave abre uma porta só).
3. **Porta trancada.** Sem uma chave da cor, a porta continua sólida e, a cada vez que o jogador começa a encostar nela, aparece o aviso "Precisa da chave vermelha" (ou "Precisa da chave azul") por 1,5 s, com `mundo.mostrarAviso`. Ficar encostado não repete o aviso.
4. **Na partida.** A cada partida nova, o módulo coloca: chave vermelha em (552, 72), porta vermelha em (448, 128), chave azul em (72, 360) e porta azul em (448, 320). As chaves guardadas são da partida: uma partida nova começa sem chaves.

## Aparência

- Chave: quadrado de 16 × 16 px na cor dela (vermelha `#ff6464`, azul `#5aa0ff`).
- Porta: bloco de 32 × 32 px na cor dela, com uma marca escura no meio (a fechadura).

## Conferir no navegador

1. As chaves aparecem como quadrados pequenos, uma vermelha e uma azul, e as portas como blocos grandes das mesmas cores.
2. Com a chave da cor, encostar na porta faz ela sumir; sem a chave, aparece o aviso e a porta continua no lugar.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C2** — Dá para ver, sem ler ajuda, quais chaves o jogador tem.
- **C4** — A cor da chave e da porta não é a única pista (uma letra, uma forma ou um símbolo também ajudam), e os desenhos têm contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Pegar uma chave e abrir uma porta têm retorno visual.
- **C6** — Na primeira vez que uma chave ou uma porta aparece na partida, um texto curto explica como elas funcionam.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
