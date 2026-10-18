# Coração

Um coração que devolve um pouco de vida ao jogador e volta para o mesmo lugar algum tempo depois de ser pego.

## Arquivos

- Código: `jogo/modulos/coracao.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/coracao/`.
- Testes próprios, se quiser escrever: `jogo/testes/coracao.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=coracao` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarCoracao(x, y)`: devolve a entidade do coração, com `etiqueta: 'coracao'`, `coletavel: true`, `x`, `y`, `largura: 12`, `altura: 12`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`. `x` e `y` são o canto superior esquerdo.
- O coração funciona sozinho: posto num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, ele cumpre os Requisitos 1, 2 e 4.
- `instalar(jogo)`: prepara o módulo (Requisito 3).

## Requisitos

1. **Cura.** Quando a caixa do coração toca a caixa do jogador e a vida não está cheia (`vida < vidaMaxima`), o jogador recupera 1 de vida, com `mundo.jogador.curar(mundo, 1)`, e o coração sai de `mundo.entidades`.
2. **Volta.** 8 s depois de pego (tempo do jogo), o coração volta para `mundo.entidades`, no mesmo lugar, e pode ser pego de novo.
3. **Na partida.** A cada partida nova, o módulo coloca dois corações: um no centro do terceiro ponto `'i'` da lista `mundo.sala.pontos('i')` (índice 2) e outro no centro do sexto (índice 5). No centro do bloco quer dizer `x = ponto.x + 10` e `y = ponto.y + 10`; na sala padrão, eles ficam em (298, 170) e (298, 362).
4. **Vida cheia.** Com a vida cheia, o coração não é pego: continua no lugar e aparece o aviso "Vida cheia" por 1 s, com `mundo.mostrarAviso('Vida cheia', 1)`. O aviso aparece uma vez a cada vez que o jogador começa a encostar no coração; ficar encostado não repete o aviso.

## Aparência

- O coração é um quadrado cheio de cor `#ff5c8a`, de 12 × 12 px.

## Conferir no navegador

1. Os dois corações aparecem como quadrados cor-de-rosa pequenos no meio da sala, um em cima e outro embaixo.
2. Com a vida cheia, encostar num coração mostra o aviso "Vida cheia" e o coração continua no lugar.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C4** — O coração não depende só da cor para ser reconhecido (a forma ou um símbolo também ajudam), e o desenho tem contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Pegar o coração tem um retorno visual (por exemplo, um brilho rápido ou um texto curto).
- **C6** — Na primeira vez que um coração aparece na partida, um texto curto ou um ícone diz para que ele serve.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
