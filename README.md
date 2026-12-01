# Arena

Jogo 2D de arena vista de cima, feito em HTML, CSS e JavaScript puro (módulos ES), sem motor de jogo e sem biblioteca externa.

## Jogo completo

Este ramo (`jogo-completo`) junta, sem nenhuma alteração, os quatro módulos que o agente fez na coleta (ramos `ia/p0-moeda`, `ia/p5-painel-tempo`, `ia/p1-patrulheiro` e `ia/p6-chaves-portas`) e acrescenta o que faltava para o jogo ficar jogável:

- `jogo/modulos/painel-vida.js`: a vida e os pontos no alto da tela, feito pela especificação `docs/especificacoes/p5-painel-vida.md`;
- `SALA_DO_JOGO`, em `jogo/nucleo/sala.js`: a sala do jogo, com dois cofres fechados pelas portas (a `SALA_PADRAO`, usada nas tarefas e nos testes, não mudou);
- `jogo/modulos/estrelas.js`: uma estrela em cada cofre; pegar as duas vence a partida.

Esses acréscimos foram feitos depois da coleta, com o Claude Code, numa sessão conduzida pelo autor, e ficam fora da comparação entre as versões com e sem IA. O tempo, do pedido à aprovação, está em `dados/jogo-completo-tempo.csv`.

Para vencer: pegue a chave de cada cor, abra a porta da mesma cor e pegue a estrela que está atrás dela, sem perder as três vidas para os patrulheiros.

## Como rodar

- Requisito: Node.js 22 ou mais novo.
- `npm install` (só ferramentas de medição; o jogo não usa nenhuma dependência).
- `npm run jogo` e abrir `http://localhost:8080/`. Para ver um módulo novo junto com os já integrados: `http://localhost:8080/?modulo=<nome>`. Só ele: `http://localhost:8080/?sozinho=<nome>`.
- Testes: `npm test` (jogo e módulos).

Setas ou WASD andam; Enter ou Espaço confirmam; Esc volta.

## Como escrever um módulo

Cada módulo fica em `jogo/modulos/<nome>.js` e exporta `instalar(jogo)`. A base em `jogo/nucleo/` não é alterada. O exemplo completo está em `jogo/modulos/exemplo.js`, com teste em `jogo/testes/exemplo.test.js`. Se o módulo precisar de mais de um arquivo, os extras ficam em `jogo/modulos/<nome>/`. A lista `jogo/modulos/lista.js` é atualizada na integração: não é preciso mexer nela.

### O jogo (`jogo/nucleo/jogo.js`)

- `jogo.aoNovaPartida.push((jogo) => { ... })`: roda a cada partida nova, com o mundo já criado em `jogo.mundo`. É onde o módulo cria entidades, camadas do painel, filtros de dano e modificadores de velocidade.
- `jogo.aoFimDePartida.push((jogo, resultado) => cena | null)`: na derrota (`resultado = 'derrota'`), a primeira cena devolvida é exibida; sem nenhuma, aparece a tela padrão "Fim de jogo".
- `jogo.criarCenaInicial = (jogo) => cena`: se definido, é a primeira tela do jogo (em vez de começar a partida direto).
- `jogo.aoPedirPausa = (jogo) => { ... }`: se definido, Esc durante a partida chama esta função (o mundo não atualiza naquele quadro).
- `jogo.novaPartida()`, `jogo.voltarAoInicio()`, `jogo.encerrarPartida(resultado)`.
- `jogo.cenas`: pilha de cenas (`trocar`, `empilhar`, `desempilhar`, `atual`). Só a cena do topo atualiza; todas desenham.
- `jogo.armazenamento`: `ler(chave)`, `gravar(chave, valor)`, `remover(chave)`. Grava JSON no navegador e nunca lança erro (sem `localStorage`, guarda em memória).
- `jogo.criarTelaTexto({ titulo, linhas, aoVoltar })`: tela simples de texto.

### O mundo (`jogo.mundo`, de `jogo/nucleo/mundo.js`)

- `sala`: `larguraPx` (640), `alturaPx` (480), `paredes`, `pontos(marcador)` (na sala padrão, `'J'` é o início do jogador e `'i'` são 8 pontos de item), `ehParede(coluna, linha)`. Blocos de 32 px.
- `jogador`: `x`, `y`, `largura` e `altura` (24), `vida`, `vidaMaxima` (3), `pontos`, `invulneravel` (segundos), `olhando`; métodos `receberDano(mundo, quantidade, origem)`, `curar(mundo, quantidade)`, `ganharPontos(mundo, quantidade)`, `velocidadeAtual(mundo)`. Velocidade base: 160 px/s. Depois de um dano (ou de um dano evitado), o jogador fica 1 s invulnerável.
- `adicionarEntidade(e)`, `removerEntidade(e)`, `contarEntidades(etiqueta)`, `solidos()`.
- Entidade: objeto com `x`, `y`, `largura`, `altura` e, se quiser, `etiqueta`, `solida` (bloqueia o jogador), `atualizar(dt, mundo)` e `desenhar(ctx, mundo)`.
- `camadasHud`: lista de `{ atualizar?(dt, mundo), desenhar?(ctx, mundo) }`, desenhadas por cima de tudo.
- `filtrosDeDano`: lista de `(quantidade, mundo, origem) => quantidade restante`.
- `modificadoresDeVelocidade`: lista de `(jogador, mundo) => fator`.
- `eventos`: `ouvir(nome, fn)` (devolve a função de cancelar) e `emitir(nome, dados)`. A base emite `'dano'` (`{ quantidade, origem, vida }`), `'dano-evitado'` (`{ quantidade, origem }`), `'derrota'` (`{}`), `'cura'` (`{ quantidade, vida }`) e `'pontos'` (`{ quantidade, total }`).
- `aleatorio`: `proximo()`, `inteiro(min, max)`, `escolher(lista)` (com semente).
- `tempoDeSala` (segundos desde o início da partida) e `mostrarAviso(texto, duracao)` (mensagem curta no alto da tela).
- `avisos`: os avisos na tela, cada um `{ texto, restante }` (segundos que faltam).

### Teclado e desenho

- `jogo/nucleo/teclado.js`: `TECLAS`, `foiPressionadaAlguma(teclado, codigos)`, `direcao(teclado)`. Cenas recebem o teclado em `atualizar(dt, teclado)`.
- `jogo/nucleo/desenho.js`: `CORES`, `limpar`, `retangulo`, `contorno`, `texto`.
- `jogo/nucleo/colisao.js`: `retangulosSeTocam(a, b)`, `moverComColisao(retangulo, dx, dy, solidos)`.

### Testes de módulo

Os testes usam o executor nativo do Node (`node:test`) e ficam em `jogo/testes/<nome>.test.js`. A lógica roda sem navegador. Para testar o desenho, use `criarCtxFalso()` de `jogo/testes/apoio/ctx-falso.js`.

Para montar um teste:

- `criarJogo({ mapa, semente, armazenamento })` (`jogo/nucleo/jogo.js`) cria o jogo; sem argumentos, usa a sala padrão, a semente 1 e um armazenamento em memória. `criarMundo({ mapa, semente })` (`jogo/nucleo/mundo.js`) cria só o mundo de uma partida.
- `criarArmazenamentoEmMemoria()` (`jogo/nucleo/armazenamento.js`) dá um armazenamento vazio, sem navegador; prepare dados com `gravar`.
- `criarTeclado()` (`jogo/nucleo/teclado.js`) tem `pressionar(codigo)`, `soltar(codigo)` e `fimDoQuadro()`. Os códigos são os do navegador: `'ArrowUp'`, `'KeyW'`, `'Enter'`, `'Space'`, `'Escape'` etc.
- Um quadro é `jogo.atualizar(1 / 60)` (atualiza a cena do topo e fecha o quadro do teclado do jogo) ou `mundo.atualizar(1 / 60, teclado)` (só a partida).
- A cena da partida tem `tipo: 'jogo'`; a tela de texto tem `tipo: 'tela-texto'`, `titulo` e `linhas`. `jogo.cenas.tamanho()` diz quantas cenas estão empilhadas.
