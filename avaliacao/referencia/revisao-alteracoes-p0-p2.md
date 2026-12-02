# Revisão dos pedidos de alteração — P0 a P2 (refeitos)

**Data:** 18/10/2026
**Quem:** subagente revisor lacrado (revisão prevista na Seção 10 do desenho). Usei os mesmos critérios da revisão de P3–P6 (`revisao-alteracoes-p3-p6.md`).
**Material lido:** os 6 pedidos novos (`alteracoes/p0-…` a `p2-…`: `.md`, `.test.mjs`, `.itens.json`); as 6 especificações; a bateria e o `apoio.mjs`; o desenho (Seções 7, 8 e 10); as referências `original/` e `alterada/`; a base `jogo/nucleo/` (sala padrão, jogador, mundo, `principal.js`); o roteiro (tarefas de alteração); os pedidos antigos do commit `de2827b`, só para comparar.

## Resultado

| Par | Bloqueantes | Importantes | Menores | Veredito |
|---|---|---|---|---|
| P0 — moeda × coração (piloto) | 0 | 1 | 1 | reprovado |
| P1 — patrulheiro × perseguidor | 0 | 0 | 2 | aprovado |
| P2 — escudo × turbo | 0 | 0 | 1 | aprovado |

**Pedido novo × pedido antigo do mesmo módulo** (`git show de2827b:alteracoes/<id>.md`, só leitura):

| Módulo | Antigo (descartado) | Novo | Comparação |
|---|---|---|---|
| p0-moeda | a moeda muda de lugar sozinha depois de 6 s sem ser pega | o bônus passa a exigir sequência, com no máximo 4 s entre uma moeda e a seguinte | diferente |
| p0-coracao | o aviso "Vida cheia" se repete a cada 2 s de toque | cada vez que o mesmo coração é pego, ele demora 4 s a mais para voltar | diferente |
| p1-patrulheiro | para 1 s depois de tirar vida | anda a 120 px/s com o jogador a até 96 px | diferente |
| p1-perseguidor | recua para a origem depois de tirar vida | não se afasta mais de 200 px da origem enquanto persegue | diferente |
| p2-escudo | empurra 32 px quem bateu, quando anula o dano | volta ao mesmo lugar 10 s depois de pego | diferente |
| p2-turbo | dá um arranque de 32 px ao ser pego | volta ao mesmo lugar 10 s depois de pego | diferente |

Gravidade usada (a mesma de P3–P6): **bloqueante** = o material não pode ser usado; **importante** = enfraquece a equivalência do par, deixa sem teste uma regra que o gêmeo testa, ou impede uma etapa do procedimento; **menor** = melhoria de cobertura, robustez ou redação que não desequilibra o par. No P0, que fica fora da análise, a cobertura desigual vira menor, porque não afeta comparação nenhuma; o que impede uma etapa do ensaio continua importante.

## Como conferi

1. **Validador** (já com as três conferências novas do commit `43f0a5f`): `TCC_LACRADO=1 node ferramentas/validar-bateria.mjs --alteracoes --detalhes p0-moeda p0-coracao p1-patrulheiro p1-perseguidor p2-escudo p2-turbo` → "Tudo certo". Contagens: A 2 / R 8 / V 1 nos seis.
2. **R copiados sem mudança e começo igual.** `diff` de cada arquivo da bateria com o da alteração (trocando só o caminho do `import`). Nenhuma linha da bateria falta. As linhas novas são só os ajudantes dos A, logo depois dos ajudantes da bateria, e os testes A no fim.
3. **Nenhum R retirado, e nenhum fica inválido:**
   - moeda: R4.1 e R4.2 pegam as moedas em quadros seguidos, então a sequência nunca quebra;
   - coração: R2.1 e R2.2 só conferem a primeira volta (8 s);
   - patrulheiro: em todos os R o jogador fica a mais de 96 px das rotas (o mais perto é 172 px), menos nos testes de toque, que só conferem dano;
   - perseguidor: nos R ele não passa de uns 56 px da origem;
   - escudo e turbo: todos os R terminam antes dos 10 s.
4. **Interface** igual (nomes e parâmetros) entre a referência original e a alterada. **Itens:** `automaticos` igual aos nomes dos `test(`, na mesma ordem; os R têm os mesmos nomes da bateria; 1 item visual.
5. **Neutralidade:** nenhuma palavra proibida. Os exemplos do protocolo ("dois danos", "dois níveis") não aparecem.
6. **Implementações corretas escritas de outro jeito** (pasta temporária minha, apagada no fim) → **10/10 em todas:**
   - moeda: tempo desde a última moeda somado pelo `dt` numa camada, em vez de diferença de `tempoDeSala`;
   - coração: contagem guardada na própria entidade, em vez de um `Map` no estado;
   - patrulheiro: distância ao quadrado;
   - perseguidor: (a) passo calculado numa cópia e só aplicado dentro do limite; (b) "grampo" exatamente em 200 px, que o teste também aceita;
   - escudo e turbo: volta feita por uma entidade-relógio, em vez da camada.
7. **Implementações erradas de propósito** (mutantes), e onde cada uma falha:
   - moeda: tempo contado desde a 1ª moeda da sequência (falha no A2); a moeda depois da espera contando como zero (falha no A1 e no A2);
   - coração: contagem única para todos os corações (A2); aumento só uma vez (A1);
   - patrulheiro: velocidade escolhida no começo do trecho (A1); passando do ponto quando rápido (A2);
   - perseguidor: limite conferido antes do passo (A1 e A2); preso no limite (A2);
   - escudo e turbo: relógio único para todos (A2); item que volta sem dar o efeito (A2).

   Todos falham em pelo menos um A. Os mutantes que passam estão nos achados.
8. **Bordas de tempo:** todas as conferências ficam a 0,15 s ou mais das bordas (3,8 × 4,2 s; 7,8/8,2 s; 11,8/12,2 s; 15,8/16,2 s; 9,8/10,2 s). A única folga apertada é de posição (P1-m1).
9. **Trajetos na sala padrão** (para o V1 da moeda): no caminho ótimo, o maior trajeto entre dois pontos `'i'` leva cerca de 3,75 s a 160 px/s. Só 2 dos 56 trajetos passam de 3,5 s.

---

## P0 — moeda × coração (piloto) — reprovado (0 / 1 / 1)

**(1) Equivalência.** Os dois pedidos acrescentam um estado pequeno e mudam uma regra que já existe (sequência do bônus × tempo de volta que cresce). Referência: +4/−1 e +5/−2. Pedidos com 223 e 198 palavras. Parelho.
**(2) Clareza.** Boa, com exemplo nos dois.
**(3) Viabilidade.** Os dois são pequenos (umas 3 linhas de lógica, uns 5–10 min), abaixo da faixa de 15–30 min, igual nos dois. Para o piloto, que serve de ensaio, é aceitável.
**(4) Testes.** Cobrem as duas regras de cada pedido. Variantes e mutantes como na lista acima.
**(5)** Não é troca de constante. **(6)** Interface igual.

### Importante

**P0-I1 (coração) — o V1 não dá para conferir só com o P0 no jogo.** O V1 pede pegar o mesmo coração duas vezes (8 s e depois 12 s), mas o coração só é pego com a vida abaixo da máxima. Com só os módulos do P0 integrados, nada tira vida do jogador, e o `jogo` não fica acessível no console. O V1 só dá para conferir se o P1 (inimigos) já estiver integrado. O roteiro manda fazer as alterações "pelo menos 5 dias depois do fim do par", e isso pode cair antes da integração do P1. O V1 da moeda dá para conferir sozinho. O pedido antigo do coração tinha sido pensado para a vida cheia, que não depende de dano. Duas saídas:
- dizer no roteiro que as alterações do P0 só são feitas depois de integrar o P1; é uma mudança de procedimento e entra como desvio;
- ou trocar o pedido do coração por outro de mesmo tamanho que dê para ver sem levar dano.

### Menor

**P0-m1 (moeda) — o recomeço da sequência é testado uma vez só.** Cada A da moeda tem uma única espera longa. Uma moeda que **recomeça a contagem só na primeira espera** da partida **passa nos 10 testes** (mutante). No gêmeo, o A1 do coração confere três voltas (8, 12 e 16 s), e o mutante "aumenta só uma vez" falha. É a mesma assimetria que deu importante em P4/P5, mas aqui conta como menor porque o P0 fica fora da análise. Sugestão: um teste com duas esperas longas no meio de sequências (por exemplo, 2 moedas, espera de 4,2 s, 2 moedas, nova espera de 4,2 s e 5 moedas), em que o bônus só pode vir na 5ª moeda depois da segunda espera. O mutante dá o bônus já na 3ª. Uma espera logo depois de um bônus não serve, porque aí a contagem certa e a errada coincidem.

**Observações (sem gravidade).**
- Tamanho pequeno nos dois pedidos (veja o item 3).
- No V1 da moeda, cinco moedas sem passar de 4 s dá para fazer, mas pode exigir repetir quando a moeda cai do outro lado da sala (o trajeto ótimo mais longo é de cerca de 3,75 s).

---

## P1 — patrulheiro × perseguidor — aprovado (0 / 0 / 2)

**(1) Equivalência.** Os dois mudam o movimento com uma condição de distância: velocidade maior perto do jogador × limite de 200 px da origem enquanto persegue. Referência: +11/−3 e +8/−4. Pedidos com 149 e 184 palavras. Parelho.
**(2) Clareza.** Boa. Os dois deixam explícito o quadro em que a regra vale ("naquela atualização"; "se o passo de uma atualização o deixaria…") e de onde se mede a distância (centros; `x`, `y` e origem).
**(3) Viabilidade.** Uns 10–20 min cada.
**(4) Testes.** A1/A2 do patrulheiro cobrem as duas velocidades, a parada exata, a pausa e a volta para `rota[0]` mais rápido. A1/A2 do perseguidor cobrem a parada no limite, ficar parado, andar de novo para o lado da origem e voltar à origem. Variantes e mutantes como na lista acima.
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** Os V1 dá para conferir com `?modulo=patrulheiro` e `?modulo=perseguidor`.

### Menores

**P1-m1 (patrulheiro) — folga de posição menor que um quadro na troca de velocidade.** A primeira conferência do A1 aceita ±0,5 px. Mas um quadro de atraso para aplicar a velocidade nova custa 0,67 px (40 px/s ÷ 60). Uma variante que decide a velocidade depois do passo, para o quadro seguinte, fica em 329,33 contra 330 ± 0,5 e falha só no A1 (passa no A2 e em todos os R). O pedido diz "naquela atualização", então essa variante foge do texto. Mesmo assim, a diferença é de um quadro e não aparece na tela. A bateria evita esse efeito com 0,1 s de aquecimento (R1.1 do perseguidor). Sugestão: medir o deslocamento entre 0,1 s e 0,5 s (deve dar 48 px), ou aceitar ±1 px. A diferença entre 80 e 120 px/s em 0,4 s é de 16 px, então o teste continua separando bem.

**P1-m2 (os dois gêmeos) — a regra é testada numa direção só.**
- No patrulheiro, os A vão de perto para longe, mas não voltam de longe para perto. Um patrulheiro que **nunca mais acelera depois de ficar lento** passa nos 10 testes (mutante).
- No perseguidor, o limite é testado uma vez. Um perseguidor que **respeita o limite só na primeira vez** passa nos 10 testes (mutante).

A falta é igual nos dois e não desequilibra o par. Sugestão: no A1 do patrulheiro, trazer o jogador de volta para perto e conferir 120 px/s; no A2 do perseguidor, depois de andar para o lado da origem, puxar de novo e conferir que ele para outra vez no limite.

---

## P2 — escudo × turbo — aprovado (0 / 0 / 1)

**(1) Equivalência.** É o mesmo pedido nos dois: o item volta ao mesmo lugar 10 s depois de pego, e cada um conta o seu tempo. Referência: +11/−1 nos dois. Pedidos com 167 e 170 palavras. Equivalência máxima.
**(2) Clareza.** Boa, e diz o que continua como antes.
**(3) Viabilidade.** Uns 15–25 min, porque precisa de algo que atualize o item enquanto ele está fora de `mundo.entidades`. O autor já fez isso no coração do P0.
**(4) Testes.** A1 cobre o momento da volta e o lugar (a caixa inteira). A2 cobre que o item que voltou dá o efeito de novo (o efeito anterior já acabou, então o 0 de dano e os 256 px/s só podem vir do item que voltou) e que cada um conta o seu tempo. O A tira o escudo/turbo da partida antes de qualquer atualização, então uma implementação que acompanha os itens já vistos não confunde esse item com um item pego. Variantes e mutantes como na lista acima.
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** Os V1 dá para conferir sem levar dano.

### Menor

**P2-m1 (os dois gêmeos) — a volta é testada uma vez só.** Depois de pegar de novo o item que voltou, nenhum A espera a segunda volta. Um item que **volta só depois da primeira coleta** passa nos 10 testes, nos dois gêmeos (mutantes). A falta é igual nos dois. Sugestão: no fim do A2, esperar mais 10 s e conferir que o item pego de novo também voltou.

**Observação (sem gravidade).** Pedidos idênticos dão equivalência máxima, mas a segunda alteração do par vai aproveitar a primeira (efeito de ordem dentro do par mais forte que nos outros pares). O sorteio da ordem compensa entre pares, não dentro deste. As especificações do P2 já são quase iguais, então é coerente com o par. Vale registrar como ameaça na análise.

---

## O que mudar

1. **P0-I1 (obrigatório para aprovar o P0):** ou uma regra no roteiro (alterações do P0 só depois de integrar o P1), registrada como desvio, ou trocar o pedido do coração por um que dê para conferir sem levar dano.
2. Os menores (P0-m1, P1-m1, P1-m2, P2-m1) podem entrar na mesma rodada. Os que valem para os dois gêmeos devem entrar nos dois.

Rascunhos desta revisão: só numa pasta nova minha em `%TEMP%`, apagada no fim. Nada foi escrito fora dela, além deste arquivo.

---

# Rodada 2 (18/10/2026)

**O que mudou desde a rodada 1:** o pedido do coração foi trocado (para resolver o P0-I1 pelo lado do pedido), com testes, itens e referência alterada novos. Na moeda, no patrulheiro, no perseguidor, no escudo e no turbo, só os testes A (e os nomes nos itens) mudaram.

## Resultado da rodada 2

| Par | Bloqueantes | Importantes | Menores | Veredito |
|---|---|---|---|---|
| P0 — moeda × coração (piloto) | 0 | 0 | 1 | aprovado |
| P1 — patrulheiro × perseguidor | 0 | 0 | 0 | aprovado |
| P2 — escudo × turbo | 0 | 0 | 0 | aprovado |

**Pedido novo do coração × pedido descartado do coração (`de2827b`):** diferente no comportamento. O descartado repetia o aviso de vida cheia a cada 2 s de toque; o novo dá 5 pontos (até 3 vezes por coração) a cada nova encostada com a vida cheia. Mas os dois partem do mesmo requisito (o 4, vida cheia). Se o autor chegou a ver o descartado, ele saberia que esse requisito era o alvo. O risco é baixo, e a decisão é do coordenador.

## Como conferi (rodada 2)

1. **Validador:** `TCC_LACRADO=1 node ferramentas/validar-bateria.mjs --alteracoes --detalhes` com os 6 → "Tudo certo". Contagens: A 2 / R 8 / V 1 nos seis.
2. **Bateria dentro dos arquivos:** `diff` com a bateria; nenhuma linha da bateria falta nos seis. **Interface** do coração igual entre a original e a alterada (as mesmas duas funções). **Neutralidade:** nenhuma palavra proibida. Pedidos do P0 com 223 (moeda) e 226 (coração) palavras.
3. **Implementações corretas e mutantes**, reescritos numa pasta temporária nova, com nomes neutros (apagada no fim), e rodados contra os testes novos:

| Módulo | Correta(s) | Mutante e resultado |
|---|---|---|
| moeda | tempo somado pelo `dt` → 10/10 | recomeça a sequência só na 1ª espera longa → falha no A2 (antes passava) |
| coração (novo) | contagem guardada na entidade, aviso posto direto em `mundo.avisos` → 10/10 | contagem única para os dois corações → A2; 4 vezes em vez de 3 → A2; pontos a cada quadro de toque → A1; **contar também as encostadas que curam → passa (P0-m2)** |
| patrulheiro | distância ao quadrado → 10/10; velocidade aplicada com um quadro de atraso → 10/10 (antes falhava no A1) | nunca mais acelera depois de ficar lento → falha no A1 (antes passava) |
| perseguidor | passo calculado numa cópia → 10/10; "grampo" em 200 px → 10/10 | respeita o limite só na 1ª vez → falha no A2 (antes passava) |
| escudo / turbo | volta feita por entidade-relógio → 10/10 | volta só depois da 1ª coleta → falha no A2, nos dois (antes passava) |

## Conferência dos achados da rodada 1

- **P0-I1 (V1 do coração dependia de dano): resolvido pelo lado do pedido.** O pedido novo funciona com a vida cheia, que é como o jogador começa, então o V1 ("com a vida cheia, as três primeiras encostadas num coração mostram também '+5 pontos'; da quarta em diante, só 'Vida cheia'") dá para conferir só com o P0 no jogo.
- **P0-m1 (recomeço da sequência testado uma vez só): resolvido.** O A2 da moeda agora tem duas esperas longas no meio de sequências, como sugerido, e o mutante falha.
- **P1-m1 (folga menor que um quadro): resolvido.** O A1 do patrulheiro mede o deslocamento depois de 0,1 s de aquecimento (48 px a 120 px/s e 32 px a 80 px/s em 0,4 s, ± 0,5). A variante com um quadro de atraso agora passa, e a diferença entre as velocidades (16 px) continua bem acima da folga.
- **P1-m2 (regra testada numa direção só): resolvido nos dois gêmeos.** O A1 do patrulheiro volta a trazer o jogador para perto e confere 120 px/s de novo. O A2 do perseguidor puxa de novo depois de andar para o lado da origem e confere que ele para outra vez no limite. Os dois mutantes falham.
- **P2-m1 (volta testada uma vez só): resolvido nos dois gêmeos.** O A2 de escudo e de turbo espera mais 7,2 s e confere que o item pego de novo voltou outra vez (≈10,23 s depois da 2ª coleta, folga ≥ 0,2 s). Os dois mutantes falham.

## Revisão do pedido novo do coração

**(1) Equivalência com a moeda.** Os dois acrescentam um contador e mudam uma regra que já existe (sequência do bônus × pontos com limite nas encostadas de vida cheia). Referência: +4/−1 (moeda) e +8/−0 (coração), em linhas de lógica uns 3 contra 5. Parelho para o piloto.
**(2) Clareza.** Boa. Dá os valores (5 pontos, aviso de 1 s, 3 vezes, por coração, por partida), diz que ficar encostado não repete e que curar não dá pontos.
**(3) Viabilidade.** Pequeno nos dois (uns 5–10 min). Aceitável no piloto, como na rodada 1.
**(4) Testes.** A1 cobre os 5 pontos e o aviso de 1 s (presente perto de 0,77 s, ausente perto de 1,17 s), o não repetir com o jogador encostado, uma nova encostada que dá pontos de novo, e a cura sem pontos. A2 cobre o limite de 3, a 4ª encostada só com "Vida cheia" e a contagem de cada coração. Os 8 R continuam válidos: os do aviso de vida cheia (R4.1 e R4.2) contam só o aviso "Vida cheia", e o aviso "+5 pontos" é outro texto.
**(5)** Não é troca de constante. **(6)** Interface igual. **(7)** V1 dá para conferir sem dano.

### Menor

**P0-m2 (coração) — o pedido diz que só contam as encostadas com a vida cheia, e nenhum teste confere isso.** Uma implementação que conta todas as vezes que o jogador começa a encostar, inclusive as que curam, passa nos 10 testes (mutante). Com uma cura antes, ela daria pontos só 2 vezes. Sugestão, já conferida: cura uma vez (vida 2), esperar a volta (8,2 s) e fazer 4 encostadas com a vida cheia. O certo dá 5, 5, 5 e 0; o mutante dá 5, 5, 0 e 0. Conta como menor porque o P0 fica fora da análise. A moeda não tem um caso parecido.

## O que mudar

Nada obrigatório. O P0-m2 é uma melhoria.

Rascunhos da rodada 2: só numa pasta nova minha em `%TEMP%`, com nomes neutros, apagada no fim. Nada foi escrito fora dela, além deste arquivo.
