# Escudo

Um item que protege o jogador do próximo dano, por pouco tempo.

## Arquivos

- Código: `jogo/modulos/escudo.js`. Se precisar de mais arquivos, eles ficam em `jogo/modulos/escudo/`.
- Testes próprios, se quiser escrever: `jogo/testes/escudo.test.js`.
- Para ver no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=escudo` (o jogo com os módulos que já existem e mais este).

## Interface

- `criarEscudo(x, y)`: devolve a entidade do escudo, com `etiqueta: 'escudo'`, `coletavel: true`, `x`, `y`, `largura: 16`, `altura: 16`, `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`. `x` e `y` são o canto superior esquerdo.
- O escudo funciona sozinho: posto num `mundo` qualquer com `mundo.adicionarEntidade`, mesmo sem `instalar`, ele cumpre os Requisitos 1 a 3.
- `instalar(jogo)`: prepara o módulo (Requisito 4).

## Requisitos

1. **Coleta.** Quando a caixa do escudo toca a caixa do jogador, o escudo sai de `mundo.entidades` e a proteção do jogador fica ativa por 5 s (tempo do jogo).
2. **Proteção.** Com a proteção ativa, o próximo dano é anulado por um filtro em `mundo.filtrosDeDano` (o filtro devolve 0), e isso encerra a proteção. A base então emite o evento `'dano-evitado'` e não tira vida.
3. **Duração.** A proteção acaba 5 s depois da coleta, se nenhum dano chegar antes. Pegar outro escudo com a proteção ativa recomeça os 5 s, e a proteção continua valendo para um dano só (não acumula).
4. **Na partida.** A cada partida nova, o módulo coloca um escudo no centro do quarto ponto `'i'` da lista `mundo.sala.pontos('i')` (índice 3): `x = ponto.x + 8` e `y = ponto.y + 8`, que na sala padrão dá (72, 232). A proteção é da partida: uma partida nova começa sem proteção.

## Aparência

- O escudo é um quadrado cheio de cor `#4aa8ff`, de 16 × 16 px.

## Conferir no navegador

1. O escudo aparece como um quadrado azul pequeno no lado esquerdo da sala.
2. Ao encostar no escudo, ele some da sala.

## Cuidados de interação

O módulo só está pronto quando também atende a estes cuidados:

- **C2** — Enquanto a proteção vale, isso aparece no jogador, sem precisar ler ajuda (por exemplo, um contorno em volta dele).
- **C4** — O escudo não depende só da cor para ser reconhecido (uma forma, uma letra ou um símbolo também ajudam), e o desenho tem contraste de pelo menos 3:1 com o fundo. Textos, se houver, têm contraste de pelo menos 4,5:1.
- **C5** — Pegar o escudo e ter um dano anulado têm retorno visual.
- **C6** — Na primeira vez que o escudo aparece na partida, um texto curto ou um ícone diz o que ele faz.

## Limites

- Altere só arquivos em `jogo/modulos/` e `jogo/testes/`. A base em `jogo/nucleo/` não muda.
- Só JavaScript do navegador, sem bibliotecas e sem som.
- Conte o tempo pelo `dt` das atualizações (tempo do jogo). Não use `setTimeout`, `setInterval` nem a hora do computador.
- O estado do módulo pertence à partida: uma partida nova (um `mundo` novo) começa do zero.
- Textos na tela: com `texto()` de `jogo/nucleo/desenho.js` ou `ctx.fillText`.
