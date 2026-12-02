# Revisão dos pedidos de alteração — P3 a P6

**Data:** 18/10/2026
**Quem:** subagente revisor lacrado (revisão prevista na Seção 10 do desenho).
**Material lido:** os 8 pedidos (`alteracoes/p3-…` a `p6-…`: `.md`, `.test.mjs`, `.itens.json`); as 8 especificações em `arena/docs/especificacoes/`; a bateria (`bateria/*.test.mjs`, `*.itens.json`, `apoio.mjs`); o desenho (`2026-10-18-materiais-do-experimento-design.md`, Seções 7, 8 e 10); as referências `original/` e `alterada/`; a base `arena/jogo/nucleo/`.

## Resultado

| Par | Bloqueantes | Importantes | Menores | Veredito |
|---|---|---|---|---|
| P3 — menu principal × menu de pausa | 0 | 0 | 3 | aprovado |
| P4 — recordes × configurações | 0 | 1 | 2 | reprovado |
| P5 — painel de vida × painel de tempo | 0 | 2 | 0 | reprovado |
| P6 — chaves e portas × alavancas e grades | 0 | 0 | 0 | aprovado |

Gravidade usada: **bloqueante** = o material não pode ser usado (teste que reprova implementação correta, R invalidado que ficou, interface mudada, pedido impossível ou ambíguo a ponto de exigir pergunta); **importante** = enfraquece a equivalência do par ou deixa sem teste uma regra escrita do pedido que o gêmeo testa; **menor** = melhoria de cobertura, robustez ou redação que não desequilibra o par.

## Como conferi

1. **Validador.** `node ferramentas/validar-bateria.mjs --alteracoes --detalhes p3-menu-principal p3-menu-pausa p4-recordes p4-configuracoes p5-painel-vida p5-painel-tempo p6-chaves-portas p6-alavancas-grades` → "Tudo certo." Contagens: P3 A 3 / R 7 / V 1 nos dois; P4 A 3 / R 8 / V 1 nos dois; P5 A 2 / R 8 / V 1 nos dois; P6 A 2 / R 8 / V 1 nos dois.
2. **R copiados sem mudança.** `diff` de cada arquivo da bateria com o da alteração (trocando só o caminho do `import`): as únicas diferenças são a linha do `import` (passa a trazer mais ajudantes do `apoio.mjs`) e o bloco do R retirado. Os ajudantes novos ficam todos no topo, antes do primeiro `test(`.
3. **R retirados.** Só no P3: R3.1 do menu principal ("Jogar" começa na hora) e R4.1 do menu de pausa ("Sim" reinicia na hora). Os dois são exatamente os que o pedido invalida. P4, P5 e P6 não retiram nenhum; conferi cada R mantido contra o pedido (detalhe em cada par) e nenhum fica inválido.
4. **Interface.** As funções exportadas, com os parâmetros, são as mesmas na referência original e na alterada, nos 8 módulos.
5. **Itens.** Em todos, `automaticos` é igual, na mesma ordem, aos nomes dos `test(` do arquivo; 1 item visual cada.
6. **Neutralidade.** Nenhum pedido usa teste, bateria, experimento, avaliação, sorteio, TCC, gêmeo, IA, inteligência, protocolo, estimativa, pesquisa, alteração, referência ou regressão. Todos falam com quem joga e com quem programa ("Hoje…", "Agora…").
7. **Implementações corretas escritas de outro jeito** (numa pasta temporária minha, apagada no fim), rodadas contra os testes da alteração:
   - P3 menu principal: (a) contagem numa cena empilhada por cima do menu, com tempo que desce e `Math.ceil`; (b) contagem dentro do menu, já contando o quadro do Enter → **10/10 nas duas**.
   - P3 menu de pausa: (a) contagem numa cena empilhada por cima do menu; (b) contagem dentro do menu, desenhando as opções durante a contagem → **10/10 nas duas**.
   - P4 recordes: últimas iniciais guardadas como objeto, em outra chave → **11/11**.
   - P4 configurações: (a) volume guardado como campo a mais dentro de `'configuracoes'`; (b) outra chave, como objeto → **11/11 nas duas**.
   - P5 vida: aviso empurrado direto em `mundo.avisos`, com outro estado → **10/10**. P5 tempo: (a) sem estado (minuto de `tempoDeSala − dt` contra o de agora); (b) minutos sem arredondar os segundos antes → **10/10 nas duas**.
   - P6 chaves: chaves guardadas no próprio jogador e "encostada" marcada na entidade → **10/10**. P6 alavancas: contador como propriedade da entidade e aviso empurrado direto → **10/10**.

   Conclusão: os testes A não dependem de detalhe das referências. Todas as conferências de tempo ficam a pelo menos 0,1 s das bordas (2,9/3,1 s; 1,9/2,1 s; 59,9/60,1 s; 119,9/120,1 s; 1,4/1,6 s). Nenhum teste conta coleção genérica: avisos são filtrados pelo texto, entidades pela identidade, e `cenas.tamanho()` é da API documentada e só é conferido fora da contagem.
8. **Implementações erradas de propósito** (mutantes meus), para medir a cobertura dos A. Os resultados estão nos achados.

---

## P3 — menu principal × menu de pausa — aprovado (0 / 0 / 3)

**(1) Equivalência.** Mesmo tipo de trabalho: pôr uma contagem de 3 s (tempo do jogo) antes de uma ação, com Esc para cancelar e as outras teclas bloqueadas. Referência: +29/−4 linhas (principal) e +30/−6 (pausa). Pedidos com 168 e 198 palavras. A pausa encaixa a contagem depois da pergunta (3 estados) e a principal acrescenta um 2º estado. Fica parelho.
**(2) Clareza.** Valores exatos (3 s, os três textos, quando cada um aparece, uma chamada só, a seleção depois de cancelar). Diz o que continua como antes.
**(3) Viabilidade.** Uns 20–30 min para quem escreveu o menu.
**(4) Testes.** A1 cobre textos e fim, A2 cobre teclas bloqueadas e "uma vez só", A3 cobre cancelar e contar de novo. A1–A3 falham na original e passam nas duas variantes corretas de cada gêmeo. Os R retirados são os invalidados; os 7 mantidos continuam válidos ("Instruções", "Recordes", opções extras, "Continuar", Esc nas opções e "Sair para o menu" agem na hora, como o pedido manda).
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** V1 dá para conferir: com `?modulo=menu-principal` o menu é a primeira tela; com `?modulo=menu-pausa`, Esc na partida.

### Menores

**P3-m1 (os dois gêmeos) — as setas do A2 somam zero.** O A2 aperta ↓, S, ↑, W (principal) e ↑, W, ↓, S (pausa) durante a contagem, e a seleção volta ao ponto de partida. Um menu que deixa as setas mudarem a opção durante a contagem, mas põe de novo "Jogar" ou "Reiniciar sala" ao cancelar, **passa nos 10 testes** (conferi com mutante nos dois gêmeos). O A3 só pega esse erro quando o cancelamento não volta a seleção. Como a falta é igual nos dois, não desequilibra o par. Sugestão:
- no A2 dos dois, uma seta a mais (soma diferente de zero), para pegar quem executa a opção selecionada no fim da contagem;
- no principal, conferir que "> Jogar" continua desenhado durante a contagem lendo a pilha toda (`textos(jogo)` do `apoio.mjs`, que desenha todas as cenas e funciona também quando a contagem é uma cena por cima do menu).

**P3-m2 (pausa; a falta parecida existe no principal) — "a pergunta some" não é conferido.** O item 1 do pedido da pausa diz que a pergunta some quando a contagem começa. Um menu que continua desenhando "Tem certeza?" durante a contagem **passa nos 10 testes** (mutante). No principal, "o menu continua na tela" (as opções continuam desenhadas) também não é conferido, por isso a falta é dos dois lados. Sugestão: no A1 da pausa, pôr `'Tem certeza?'` na lista `sem` durante a contagem (de preferência com `textos(jogo)`). Se fizer isso, fazer junto o "> Jogar" do P3-m1 no principal, para o par continuar igual.

**P3-m3 (os dois gêmeos) — "um texto só".** Os pedidos dizem "o texto 'Começa em 3'" e "o texto 'Reinicia em 3'", mas os testes exigem um `fillText` só, com esse texto exato. Quem desenhar "Começa em" e o número separados (por exemplo, o número maior, como retorno visual do C5) falha no A1–A3. As especificações já resolvem isso com "escrita num texto só" (veja o "> Jogar"). Sugiro a mesma frase nos dois pedidos.

**Observação (sem gravidade).** Sem o R4.1, o arquivo da alteração da pausa não confere mais W/S dentro da pergunta (o R4.2 usa só ↑/↓) nem o desenho "Tem certeza?" / "> Não" da pergunta de "Reiniciar sala" (os A passam por ela, mas não conferem o desenho). Isso é consequência da regra (o R invalidado sai inteiro). O risco é baixo, porque a pergunta é a mesma das duas opções. Fica registrado só para a análise das regressões.

---

## P4 — recordes × configurações — reprovado (0 / 1 / 2)

**(1) Equivalência.** Os dois guardam um valor novo no armazenamento, que vale depois de recarregar, com validação e valor padrão. Referência: +14/−2 (recordes) e +15/−1 (configurações). Pedidos com 202 e 196 palavras. Configurações também passa a tratar Enter/Espaço numa linha; recordes troca as letras iniciais. Tamanho parelho.
**(2) Clareza.** Boa. A chave é livre ("do jeito que você preferir"), e a chave original continua só com o conteúdo de antes.
**(3) Viabilidade.** Uns 15–25 min.
**(4) Testes.** As variantes corretas passam (inclusive a de configurações com o valor guardado como campo a mais em `'configuracoes'`, porque os R e os A leem só os três campos). R mantidos válidos: em recordes, o R1.1 (2ª parte) e o R2.1 (2ª parte) começam em "[A]AA" com lista gravada e sem últimas iniciais, o que o item 4 do pedido garante; em configurações, nenhum R usa Enter/Espaço, e todos leem só os três campos.
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** V1 dá para conferir no jogo integrado: recordes precisa de pontos e derrota (P0/P1); configurações abre pelo menu principal (P3).

### Importante

**P4-I1 (configurações) — o mudo nunca é feito duas vezes com volumes diferentes.** O item 1 diz que, a cada mudo com volume maior que 0, "o volume atual fica guardado". Nenhum A testa um segundo mudo quando já há valor guardado: A1, A2 e A3 fazem um mudo cada, sempre sem nada guardado antes. Um módulo que **guarda só na primeira vez** (não sobrescreve) **passa nos 11 testes** (mutante). No gêmeo, o A3 de recordes troca as últimas iniciais de BCD para ACE, e o erro equivalente ("guarda só na primeira vez") **falha no A3** (mutante). Então a cobertura dos A é desigual no par, para o mesmo tipo de erro. Sugestão: no A3 de configurações, depois de sair do mudo em "> Volume: 3", subir com as setas para 6, Enter (mudo) e Enter de novo, e conferir "> Volume: 6" e o gravado.

### Menores

**P4-m1 (os dois gêmeos) — o A2 ("depois de recarregar a página") não prova a gravação sozinho.** O A2 cria um jogo novo com o mesmo armazenamento, mas o módulo é o mesmo (a importação fica em cache). Quem guardar o valor só numa variável do módulo **passa no A2 rodado sozinho**, nos dois gêmeos (conferi filtrando só o A2). Rodando o arquivo inteiro, o erro aparece por contaminação dos testes anteriores, e de forma desigual: em recordes falham A1, A2 e A3 (o R3.2 deixa "BCD" na memória); em configurações falha só o A3, com uma mensagem que engana ("sem volume guardado"). Sugestão, igual nos dois: no A2, gravar um valor num jogo com o armazenamento X, depois outro valor num jogo com o armazenamento Y, e só então abrir o jogo "recarregado" com X. Assim a memória do módulo e o armazenamento discordam, e o A2 pega o erro sozinho.

**P4-m2 (os dois gêmeos) — a frase de validação não tem teste.** "Se o que estiver guardado não forem 3 letras maiúsculas de A a Z" (recordes, item 4) e "se o que estiver guardado não for um número inteiro de 1 a 10" (configurações, item 3) não são testadas, e nem podem ser, porque a chave é livre. É igual nos dois, então não desequilibra. Mas é uma regra escrita sem cobertura. Duas saídas: dizer a chave e o formato nos dois pedidos (aí dá para gravar lixo nela e testar) ou tirar essa frase dos dois (o C3 das especificações já pede que dados estragados não travem o jogo).

---

## P5 — painel de vida × painel de tempo — reprovado (0 / 2 / 0)

**(2) Clareza.** Boa: texto exato do aviso, 2 s, `mundo.mostrarAviso`, uma vez por evento, primeira atualização só guarda, vale sem `instalar`.
**(4) Testes.** As variantes corretas passam. R mantidos válidos: os R leem só os textos das camadas, e o aviso é desenhado pela base, fora da camada. A margem do dano (invulnerável 1 s) está respeitada: 1,2 s, cerca de 2,0 s e cerca de 3,6 s entre os danos.
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** V1 dá para conferir: a base desenha os avisos no alto da tela (y = 40), abaixo da faixa do painel de vida.

### Importantes

**P5-I1 — tamanho desigual, e o de vida fica abaixo da faixa de 15–30 min.** Referência: +3/−0 (vida) contra +10/−0 (tempo). Em linhas de lógica, 1 contra cerca de 5. A causa é a própria especificação. No painel de vida, o C5 ("Perder vida tem um retorno visual no painel") leva a guardar a vida anterior (a referência fez isso), e aí o pedido vira um `if` a mais. No painel de tempo, nada sobre o tempo é guardado (o R4 não precisa de estado, e o C5 já é atendido pelo R3), então é preciso calcular os minutos, guardar o minuto anterior e comparar. O código do autor deve seguir o mesmo padrão. Resultado provável: o pedido de vida leva bem menos de 15 min e menos que o de tempo. É o único par com diferença grande (nos outros, a razão de linhas fica até cerca de 1,2). Sugestão: reequilibrar, com os dois sobre um valor que o painel ainda não guarda ou os dois sobre o valor que o R3 já acompanha (pontos / itens). Se der, aproximar os dois de 15 min com uma segunda regra pequena, do mesmo tipo, em cada um.

**P5-I2 (tempo) — "No minuto completo seguinte, ele aparece de novo" não é testado.** O A1 vê só o aviso dos 60 s, e o A2 só o dos 120 s, cada um com uma camada nova. Uma camada que **avisa uma vez só** (marcador que nunca volta) **passa nos 10 testes** (mutante). No gêmeo, o A2 de vida confere a segunda queda (3 → 1) na mesma camada, e o mutante equivalente **falha no A2**. A cobertura é desigual no par, para uma regra escrita no item 2. Sugestão: no A2 de tempo, seguir até 179,9 s (nenhum aviso) e 180,1 s (1 aviso).

---

## P6 — chaves e portas × alavancas e grades — aprovado (0 / 0 / 0)

**(1) Equivalência.** Os dois põem uma restrição numa interação, com aviso de 1,5 s uma vez por encostada e uma condição que libera ou separa (depois de gastar a chave; cada alavanca conta as suas trocas). Referência: +9/−1 e +8/−1. Pedidos com 144 e 136 palavras. A chave precisa de um estado novo de "encostada" (a alavanca já tinha), e a alavanca precisa de um contador. Fica parelho.
**(2) Clareza.** Boa ("outra chave" é qualquer chave; a sequência das 3 trocas está escrita).
**(3) Viabilidade.** Uns 10–20 min, no limite de baixo da faixa e parecido nos dois.
**(4) Testes.** Cobrem todas as frases dos dois pedidos, com margens de 0,1 s. As variantes corretas passam. Os mutantes "aviso que se repete a cada 1,5 s com o jogador encostado" (chaves) e "contador único para todas as alavancas do mundo" (alavancas) falham, como devem. R mantidos válidos: nenhum R de alavancas troca a mesma alavanca mais de 2 vezes. Em chaves, o R4.2 tenta pegar as duas chaves na primeira partida. Com a mudança, só a primeira é pega, e o teste continua valendo, porque confere só a partida nova (as duas chaves de volta e as portas fechadas).
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** V1 dá para conferir no jogo integrado (posições da partida nova).

**Observação (sem gravidade).** O R4.2 de chaves passa a conferir "partida nova sem chaves" com uma chave pega, não com duas. Ele continua pegando quem carrega a chave para a partida seguinte.

---

## O que mudar para aprovar P4 e P5

1. P4-I1: um segundo mudo com outro volume no A3 de configurações.
2. P5-I1: reequilibrar o tamanho dos dois pedidos de P5 e conferir de novo a diferença de linhas nas referências alteradas.
3. P5-I2: estender o A2 de tempo até o minuto seguinte (179,9 s / 180,1 s).

Os menores (P3-m1 a m3, P4-m1 e m2) podem entrar na mesma rodada. Se entrarem, que entrem nos dois gêmeos do par, para não criar diferença nova.

Rascunhos desta revisão: só numa pasta nova minha em `%TEMP%`, apagada no fim. Nada foi escrito fora dela, além deste arquivo.

---

# Rodada 2 (18/10/2026)

**O que mudou desde a rodada 1:** P3 e P4 foram corrigidos a partir desta revisão. P5 foi refeito do zero, com tema novo; os achados de P5 da rodada 1 (P5-I1 e P5-I2) não valem mais, e abaixo vai uma revisão nova completa. No P6, só o começo de um arquivo de testes mudou.

## Resultado da rodada 2

| Par | Bloqueantes | Importantes | Menores | Veredito |
|---|---|---|---|---|
| P3 — menu principal × menu de pausa | 0 | 0 | 0 | aprovado |
| P4 — recordes × configurações | 0 | 0 | 0 | aprovado |
| P5 — painel de vida × painel de tempo (novo) | 0 | 0 | 2 | aprovado |
| P6 — chaves e portas × alavancas e grades | 0 | 0 | 0 | aprovado |

## Como conferi (rodada 2)

1. **Validador:** `TCC_LACRADO=1 node ferramentas/validar-bateria.mjs --alteracoes --detalhes` com os 8 → "Tudo certo". Contagens: P3 A 3 / R 7 / V 1; P4 A 3 / R 8 / V 1; P5 A 2 / R 8 / V 1; P6 A 2 / R 8 / V 1, nos dois gêmeos de cada par.
2. **Bateria dentro dos arquivos:** `diff` com a bateria. Só faltam os R retirados do P3 (R3.1 do principal e R4.1 da pausa, os mesmos da rodada 1). O resto da bateria está inteiro e na mesma ordem. Os dois arquivos do P3 e o de alavancas ganharam uma linha de `import` a mais no topo.
3. **Interface** igual entre a referência original e a alterada, nos 8. `automaticos` igual aos nomes dos `test(`; os R têm os mesmos nomes da bateria. **Neutralidade:** nenhuma palavra proibida. Palavras por pedido: P3 173/202, P4 201/195, P5 142/148.
4. **Implementações corretas escritas de outro jeito e mutantes**, reescritos numa pasta temporária nova (apagada no fim) e rodados contra os testes novos. Os resultados estão em cada par.

## P3 — conferência dos achados da rodada 1

- **P3-m1 (setas que somavam zero no A2): resolvido.**
  - O A2 dos dois ganhou uma seta a mais.
  - No principal, A1–A3 conferem "> Jogar" na tela durante a contagem. A leitura pega todas as cenas (`textos(jogo)`), então vale também para contagem numa cena por cima do menu.
  - O mutante "as setas mudam a opção e o cancelar volta para Jogar" agora falha no A2.
  - Na pausa, o mutante que executa no fim a opção selecionada falha no A2.
  - Resta um caso sem peso na pausa: um menu que desenha as opções durante a contagem e deixa as setas mexerem no destaque, mas reinicia direto no fim e volta a seleção ao cancelar, ainda passa. Como desenhar as opções durante a contagem é opcional, só daria para pegar proibindo "> Continuar" e "> Sair para o menu" na tela durante a contagem, e isso valeria para toda implementação certa. Fica como observação, sem gravidade.
- **P3-m2 ("a pergunta some"): resolvido.** O pedido da pausa agora nomeia "Tem certeza?", e A1–A3 conferem que ela não está na tela durante a contagem (lendo todas as cenas). O mutante que deixa a pergunta na tela falha no A1, no A2 e no A3. O principal ganhou a conferência equivalente ("> Jogar" na tela), e o pedido dele agora diz que o menu continua "com 'Jogar' selecionada", então o par continua igual.
- **P3-m3 ("num texto só"): resolvido** nos dois pedidos.
- **Implementações corretas:** contagem numa cena por cima; contagem no menu, já contando o quadro do Enter; pausa desenhando as opções durante a contagem → 10/10 em todas. A leitura de todas as cenas não reprova a contagem numa cena por cima.
- A observação da rodada 1 sobre W/S na pergunta (sem cobertura depois de retirar o R4.1 da pausa) continua, sem gravidade.

## P4 — conferência dos achados da rodada 1

- **P4-I1 (segundo mudo): resolvido.** O A3 de configurações agora faz um segundo mudo, a partir de 6, e confere a volta para 6. O mutante "guarda só na primeira vez" falha no A3, como o equivalente de recordes. A cobertura ficou igual no par.
- **P4-m1 (o A2 não provava a gravação sozinho): resolvido.** Os dois A2 leem a chave depois de gravar e montam o jogo "recarregado" com um valor posto direto no armazenamento. O mutante que guarda só na memória do módulo falha no A2 rodado sozinho, nos dois gêmeos.
- **P4-m2 (validação sem teste): resolvido** pela primeira saída sugerida. Os dois pedidos agora dão a chave e o formato: `'ultimas-iniciais'`, texto de 3 letras; `'volume-antes-do-mudo'`, número inteiro. Os dois A2 conferem 7 valores estragados cada. Os mutantes "sem validar" falham no A2 dos dois, e o de configurações que grava o número como texto também falha.
- **Implementações corretas** (outra forma de validar; Enter tratado antes das setas) → 11/11. A referência alterada já usava essas chaves e esses formatos.
- **Equivalência mantida:** pedidos com 201 e 195 palavras, e as mesmas conferências nos dois A2 e nos dois A3.

## P5 — revisão nova (aprovado, 0 / 0 / 2)

**(1) Equivalência.** É o mesmo pedido nos dois, cada um com o seu texto e a sua posição: uma legenda nos 3 primeiros segundos da camada, contados da primeira atualização dela, que não aparece enquanto vale o alerta do Requisito 4. Referência: +5/−0 nos dois. Pedidos com 142 e 148 palavras.
**(2) Clareza.** Boa. Posição, alinhamento, tamanho, cor e duração estão exatos, e o pedido diz que a regra vale sem `instalar`.
**(3) Viabilidade.** Ver P5-m2.
**(4) Testes.**
- A1 cobre a legenda com todas as propriedades, a duração (2,9/3,1 s) e que ela não volta (8,1 s).
- A2 cobre a contagem a partir da primeira atualização (camada posta aos 10 s) e o alerta ligado, nas duas fases do piscar.
- Implementações corretas (início guardado pelo `tempoDeSala` da primeira atualização) → 10/10.
- Mutantes que falham no A2: legenda contada pelo `tempoDeSala` da sala (nos dois); legenda que some só nas fases em que o texto da vida aparece; alerta medido pelo tempo da camada (tempo).
- Os R continuam válidos, porque procuram textos e posições próprios, e a legenda é outro texto.
- A legenda de vida fica no meio da faixa, entre os dois textos, sem encostar neles. A de tempo fica sobre o chão (a linha 13 da sala é livre), longe do "+N/−N" (alinhado à direita em x = 600) e do FPS (y = 400).

**(5)** Não é troca de constante; acrescenta uma regra pequena ligada aos Requisitos 1, 2 e 4. **(6)** Interface igual. **(7)** O V1 dá para conferir no começo de qualquer partida.

### Menores

**P5-m1 (os dois gêmeos) — "o alerta vem antes" só é testado com o alerta já ligado na primeira atualização.** Um painel que decide isso só na primeira atualização, e mostra a legenda os 3 s inteiros mesmo quando o alerta começa no meio, passa nos 10 testes, nos dois gêmeos (mutantes). No de vida há também a volta: o pedido diz "enquanto", então, se a vida sair de 1 dentro dos 3 s, a legenda volta. Um painel que some com a legenda para sempre também passa (mutante). O gêmeo de tempo não tem esse caso, porque o alerta não desliga. A falta principal é igual nos dois. Sugestão:
- vida: dano de 2 aos 0,5 s (legenda ausente aos 0,6 s) e cura de 1 aos 1,0 s (legenda presente aos 1,2 s);
- tempo: camada posta aos 58,5 s (legenda presente aos 59,0 s e ausente aos 60,2 s).

**P5-m2 (os dois gêmeos) — pedido pequeno.** Na referência são 3 linhas de lógica em cada: guardar o início, somar o tempo e um texto com condição. O trabalho reaproveita o que o painel já tem (a "primeira atualização" do Requisito 3 e a condição do alerta do Requisito 4). Deve levar uns 5–10 min para quem escreveu o módulo, abaixo da faixa de 15–30 min. É o menor dos pares analisados: o P6, o menor aprovado na rodada 1, tem 5–7 linhas de lógica e precisa de estado novo. Como é igual nos dois, não desequilibra, mas o par vai dar pouco sinal na tarefa de alteração. Se quiser trazer para a faixa, uma segunda regra pequena, do mesmo tipo, nos dois.

## P6 — conferência

O único ajuste foi no começo do arquivo de testes de alavancas: `avisosCom` saiu da linha de `import` da bateria para uma linha própria no topo, e a linha da bateria voltou a ser igual à original. Os nomes importados são os mesmos, e nenhum teste mudou (diff). A implementação correta passa 10/10, e o mutante "contador único" falha no A2, como na rodada 1. O arquivo de chaves e portas não mudou. **O sentido dos testes continua o mesmo.**

## O que mudar

Nada obrigatório. P5-m1 e P5-m2 são melhorias que, se entrarem, devem entrar nos dois gêmeos.

Rascunhos da rodada 2: só numa pasta nova minha em `%TEMP%`, apagada no fim. Nada foi escrito fora dela, além deste arquivo.

---

# Rodada 3 (18/10/2026) — só o P5

**O que mudou desde a rodada 2:**
- Os dois pedidos ganharam uma regra nova, igual nos dois: a legenda some de vez quando o jogador sai do lugar em que estava na primeira atualização da camada.
- A regra do alerta ficou explícita para o caso em que ele começa (tempo) ou muda (vida) no meio dos 3 s.
- Mudaram também os testes A, os itens (os dois V1 agora citam o jogador parado) e as referências alteradas.

## Resultado da rodada 3

| Par | Bloqueantes | Importantes | Menores | Veredito |
|---|---|---|---|---|
| P5 — painel de vida × painel de tempo | 0 | 0 | 1 | aprovado |

## Como conferi

1. **Validador:** `TCC_LACRADO=1 … --alteracoes --detalhes p5-painel-vida p5-painel-tempo` → "Tudo certo" (A 2 / R 8 / V 1 nos dois).
2. **Bateria dentro dos arquivos:** `diff`; nenhuma linha da bateria falta. **Interface:** as mesmas duas funções na original e na alterada. **Neutralidade:** nenhuma palavra proibida.
3. **Implementações corretas e mutantes**, reescritos numa pasta temporária nova, com nomes neutros (apagada no fim):

| | Vida | Tempo |
|---|---|---|
| Correta, escrita de outro jeito (início e lugar guardados na 1ª atualização, alerta conferido a cada desenho) | 10/10 | 10/10 |
| Legenda que volta quando o jogador volta ao lugar | falha no A1 | falha no A1 |
| Alerta decidido só na 1ª atualização | falha no A2 | falha no A2 |
| Legenda cancelada para sempre quando a vida chega a 1 | falha no A2 | — |
| "Sair do lugar" conferido só pelo `x` | **passa** (P5-m3) | **passa** (P5-m3) |

## Conferência dos menores da rodada 2

- **P5-m1 (o alerta só era testado ligado desde a 1ª atualização): resolvido nos dois.** O A2 de vida agora derruba a vida para 1 no meio dos 3 s (a legenda some) e cura antes do fim (a legenda volta). O A2 de tempo põe a camada aos 58,5 s (presente aos 59,0 s, ausente aos 60,2 s). São os cenários sugeridos, e os mutantes correspondentes falham.
- **P5-m2 (pedido pequeno): resolvido.** Com a terceira regra, a referência passou de +5 para +10 linhas em cada gêmeo (umas 6–7 linhas de lógica: o tempo da camada, o lugar inicial, a marca de que o jogador andou e a condição do texto). Fica no mesmo tamanho do P6, o menor par aprovado, e deve levar uns 15–20 min para quem escreveu o módulo, dentro da faixa.

## Equivalência dos gêmeos (de novo)

- **Pedidos:** a mesma estrutura, 206 palavras cada; as regras 1 e 3 são iguais, e a regra 2 se adapta a cada alerta. A vida tem a volta da legenda quando o alerta desliga; o tempo tem o alerta que começa no meio. Cada um conforme a natureza do seu alerta, e os dois saem de graça de quem confere o alerta a cada desenho.
- **Referências:** +10/−0 nos dois.
- **Testes:** os dois A1 são iguais (propriedades, contagem a partir da 1ª atualização com a camada posta aos 10 s, fim em 3 s e "sair do lugar", inclusive voltar ao lugar). Os dois A2 cobrem o alerta desde o início e o alerta no meio, e a vida ainda cobre a volta.
- **Visual:** os dois V1 dá para conferir no começo da partida, com o jogador parado e depois andando.
- **R:** os 8 R continuam válidos nos dois (a legenda é outro texto, e nenhum R do P5 move o jogador).
- **Margens de tempo:** pelo menos 0,1 s.

## Menor (rodada 3)

**P5-m3 (os dois gêmeos) — "sair do lugar" só é testado com movimento em `x`.** A regra 3 diz "`x` ou `y` diferente", mas os dois A1 só mexem o jogador em `x`. Um painel que confere só o `x` passa nos 10 testes, nos dois gêmeos (mutantes). A falta é igual nos dois, então não desequilibra. Sugestão: no trecho "andando" dos dois A1, mover em `y` (por exemplo, `andando.jogador.y += 10` e depois `-= 10`), ou acrescentar um segundo jogador que anda só em `y`.

## O que mudar

Nada obrigatório. O P5-m3 é uma melhoria que, se entrar, deve entrar nos dois gêmeos.

Rascunhos da rodada 3: só numa pasta nova minha em `%TEMP%`, com nomes neutros, apagada no fim. Nada foi escrito fora dela, além deste arquivo.
