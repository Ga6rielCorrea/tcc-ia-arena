# Perseguidor

Um inimigo que vai atrás do jogador quando ele chega perto e volta para o seu lugar quando ele se afasta. Tira vida do jogador quando encosta nele.

## Arquivos

- Código: `jogo/modulos/perseguidor.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/perseguidor/`.
- Testes próprios, se quiser escrever: `jogo/testes/perseguidor.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=perseguidor` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarPerseguidor(x, y)`: devolve a entidade do perseguidor, com `etiqueta: 'perseguidor'`, `x`, `y`, `largura: 24`, `altura: 24`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`. O ponto (`x`, `y`) em que ele é criado é a origem dele.
- O perseguidor funciona sozinho: posto num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, ele cumpre os Requisitos 1 a 3.
- `instalar(jogo)`: prepara o módulo (Requisito 4).

## Requisitos

1. **Perseguição.** Quando a distância entre o centro do perseguidor e o centro do jogador é de até 160 px, ele anda em linha reta na direção do centro do jogador, a 70 px/s. Ele não atravessa paredes: o movimento usa `moverComColisao` (de `jogo/nucleo/colisao.js`) contra `mundo.sala.paredes`. Se os dois centros coincidem, ele fica parado.
2. **Volta à origem.** Quando a distância passa de 160 px, ele volta em linha reta para a origem, também a 70 px/s e com `moverComColisao`, e para exatamente nela quando o passo de uma atualização alcançaria ou passaria da origem. Parado na origem, com o jogador longe, ele não se mexe.
3. **Dano.** Quando a caixa do perseguidor toca a caixa do jogador, ele chama `mundo.jogador.receberDano(mundo, 1, perseguidor)`, em que `perseguidor` é a própria entidade. A base cuida do tempo em que o jogador fica sem receber dano depois de um toque.
4. **Na partida.** A cada partida nova, o módulo coloca dois perseguidores, com origens em (516, 132) e (100, 420).

## Aparência

- O perseguidor é um quadrado cheio de cor `#b46cf0`, do tamanho do jogador (24 × 24 px).

## Conferir no navegador

1. Os dois perseguidores aparecem como quadrados roxos do tamanho do jogador.
2. Quando o jogador chega perto, o perseguidor vai atrás dele; quando o jogador se afasta, ele volta para o lugar de origem.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C2** — Dá para perceber, sem ler ajuda, quando o perseguidor está perseguindo e quando está voltando.
- **C4** — O perseguidor não depende só da cor para ser reconhecido como perigo (uma forma ou um detalhe também ajudam), e o desenho tem contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Encostar no perseguidor tem um retorno visual além da piscada que a base já faz no jogador (por exemplo, um texto curto ou um efeito no ponto do toque).
- **C6** — Na primeira vez que um perseguidor aparece na partida, um texto curto avisa que ele vai atrás do jogador e tira vida.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
