# Turbo

Um item que deixa o jogador mais rápido por pouco tempo.

## Arquivos

- Código: `jogo/modulos/turbo.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/turbo/`.
- Testes próprios, se quiser escrever: `jogo/testes/turbo.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=turbo` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarTurbo(x, y)`: devolve a entidade do turbo, com `etiqueta: 'turbo'`, `coletavel: true`, `x`, `y`, `largura: 16`, `altura: 16`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`. `x` e `y` são o canto superior esquerdo.
- O turbo funciona sozinho: posto num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, ele cumpre os Requisitos 1 a 3.
- `instalar(jogo)`: prepara o módulo (Requisito 4).

## Requisitos

1. **Coleta.** Quando a caixa do turbo toca a caixa do jogador, o turbo sai de `mundo.entidades` e o efeito fica ativo por 5 s (tempo do jogo).
2. **Velocidade.** Com o efeito ativo, um modificador em `mundo.modificadoresDeVelocidade` devolve 1,6, e a velocidade do jogador (`mundo.jogador.velocidadeAtual(mundo)`) passa de 160 para 256 px/s.
3. **Duração.** O efeito acaba 5 s depois da coleta, e a velocidade volta a 160 px/s. Pegar outro turbo com o efeito ativo recomeça os 5 s, e o fator continua 1,6 (não acumula).
4. **Na partida.** A cada partida nova, o módulo coloca um turbo no centro do quinto ponto `'i'` da lista `mundo.sala.pontos('i')` (índice 4): `x = ponto.x + 8` e `y = ponto.y + 8`, que na sala padrão dá (552, 232). O efeito é da partida: uma partida nova começa sem ele.

## Aparência

- O turbo é um quadrado cheio de cor `#ff8c2e`, de 16 × 16 px.

## Conferir no navegador

1. O turbo aparece como um quadrado laranja pequeno no lado direito da sala.
2. Ao encostar no turbo, ele some da sala.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C2** — Enquanto o efeito vale, isso aparece no jogador, sem precisar ler ajuda (por exemplo, um contorno ou um rastro).
- **C4** — O turbo não depende só da cor para ser reconhecido (uma forma, uma letra ou um símbolo também ajudam), e o desenho tem contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Pegar o turbo e o fim do efeito têm retorno visual.
- **C6** — Na primeira vez que o turbo aparece na partida, um texto curto ou um ícone diz o que ele faz.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
