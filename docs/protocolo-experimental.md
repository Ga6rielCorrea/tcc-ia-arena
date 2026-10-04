# Protocolo experimental

**TCC:** Impacto da IA generativa na produtividade e na qualidade do desenvolvimento de jogos digitais
**Autor:** Gabriel Oliveira Corrêa — matrícula 1220301564 — Engenharia da Computação EAD, Universidade Veiga de Almeida (UVA)
**Orientação:** Prof. Vitor Amadeu
**Versão:** 1.0 — 4 de outubro de 2026
**Situação:** aprovado pelo autor em 4 de outubro de 2026. Este arquivo é congelado no git e publicado no GitHub antes de qualquer linha de código do jogo (pré-registro). Mudanças posteriores vão para o registro de desvios (Seção 10).

Este protocolo responde ao parecer sobre o pré-projeto, que pediu:
- comparação controlada entre as condições com e sem IA;
- registro rigoroso das condições do experimento;
- critérios mensuráveis para os atributos da ISO/IEC 25010;
- avaliação quantitativa concentrada no software, com arte e áudio só como complemento;
- fundamentação em artigos, normas e trabalhos acadêmicos;
- protocolo definido antes de começar o jogo.

---

## 1. Objetivo, perguntas e hipóteses

O objetivo segue o modelo GQM, que parte de um objetivo, desdobra-o em perguntas e liga cada pergunta a métricas (BASILI; CALDIERA; ROMBACH, 1994):

> Analisar o uso de um agente de IA generativa no desenvolvimento de módulos de um jogo 2D feito em HTML, CSS e JavaScript, com o propósito de avaliar o seu efeito sobre a produtividade e a qualidade do software, do ponto de vista do desenvolvedor, no contexto de um projeto individual sem motor de jogo.

| Pergunta | Hipótese de trabalho | Hipótese nula |
|---|---|---|
| P1. A IA reduz o tempo para entregar um módulo funcionando? | H1: o tempo total com IA é menor que sem IA. | O tempo total é igual nas duas condições. |
| P2. Quanto do ganho o retrabalho consome? | H2: com IA, a parcela do tempo gasta em correção é maior que sem IA. | A parcela de correção é igual nas duas condições. |
| P3. O código feito com IA tem a mesma qualidade? | H3: com IA, a manutenibilidade é pior (mais complexidade, mais duplicação, alteração mais lenta). | A manutenibilidade é igual nas duas condições. |

Para adequação funcional e capacidade de interação não há hipótese direcional: os resultados são comparados de forma descritiva. Todas as hipóteses são examinadas de forma exploratória (Seção 8). Com seis pares, o estudo descreve este caso e não permite generalizar.

## 2. Tipo de pesquisa e contexto

A pesquisa é aplicada, de abordagem quantitativa e caráter exploratório. Ela tem duas etapas.

A **etapa teórica** é uma revisão bibliográfica. Ela prioriza artigos revisados por pares, normas técnicas e trabalhos acadêmicos. Canais de vídeo servem só para levantar ferramentas e práticas em uso, e não como fundamentação.

A **etapa prática** é um estudo de caso (RUNESON; HÖST, 2009). Dentro dele há um experimento controlado de sujeito único: o mesmo desenvolvedor executa tarefas pareadas em duas condições, com e sem IA. O experimento segue os princípios de experimentação em engenharia de software de Wohlin et al. (2024) e de Travassos, Gurov e Amaral (2002).

- **Participante:** o próprio autor, desenvolvedor de software em atuação profissional. Antes do piloto, o autor preenche uma ficha de perfil (anos de experiência, familiaridade com JavaScript, tempo de uso de ferramentas de IA). A ficha vai para os dados.
- **Ambiente:** a mesma máquina, o mesmo editor, o mesmo navegador e a mesma versão do Node.js em todas as tarefas. As versões são registradas a cada sessão.
- **Período:** piloto de 15 a 18/10/2026; experimento de 19/10 a 22/11/2026; últimas tarefas de alteração e avaliação de interação de 23 a 29/11/2026.

## 3. Objeto: o jogo

É um jogo 2D de arena vista de cima: o jogador anda em oito direções por salas fechadas, coleta itens e foge de inimigos ou os enfrenta. O código é HTML, CSS e JavaScript (módulos ES), roda no navegador e não usa motor de jogo nem biblioteca externa. O Node.js e as ferramentas de análise ficam só no ambiente de desenvolvimento, para testes e métricas; eles não fazem parte do jogo. O jogo é publicado no GitHub Pages, então basta abrir o endereço no navegador, sem instalar nada; durante o desenvolvimento, ele roda num servidor local simples. Durante o experimento, o jogo usa formas geométricas e não tem som.

### 3.1 Base comum (fora da comparação)

Antes do piloto, uma base comum é preparada e congelada. Ela contém:
- o laço do jogo, com passo fixo de 1/60 s;
- a lógica separada do desenho, para que a lógica possa ser testada no Node.js sem navegador;
- o desenho em `<canvas>`;
- a leitura do teclado (setas e WASD, Enter, Esc);
- o jogador, que anda em oito direções e colide com as paredes (caixas alinhadas aos eixos);
- a troca de cenas (jogo, menus e telas);
- uma sala de teste;
- pontos de encaixe, para que cada módulo fique em arquivo próprio;
- a estrutura de testes, com o executor nativo do Node.js (`node:test`).

A base é produzida com apoio de IA (Claude). Isso não afeta a comparação, porque ela fica fora dela e é idêntica para as duas condições. O autor revisa e aprova a base antes do piloto, para conhecê-la antes de qualquer tarefa manual. Ela é congelada na etiqueta git `base-v1`, e a Metodologia do artigo declara esse fato.

## 4. Desenho experimental: pares de tarefas gêmeas

O desenvolvimento é dividido em pares de módulos gêmeos. Os dois gêmeos de um par têm o mesmo tipo de trabalho, o mesmo número de requisitos e de testes e o mesmo formato de interface, mas conteúdo diferente. Em cada par, um gêmeo é feito com IA e o outro sem IA.

Esse desenho evita os dois problemas das alternativas:
- fazer cada tarefa numa só condição compararia tarefas de dificuldades diferentes;
- repetir a mesma tarefa nas duas condições daria vantagem à segunda execução, que se beneficia do que foi aprendido na primeira.

Um desenho cruzado parecido foi usado por Lira, Santos Neto e Osorio (2024): alunos de computação resolveram metade dos problemas com assistente de IA e metade sem, com os grupos invertidos.

| Par | Gêmeo A | Gêmeo B |
|---|---|---|
| P0 — piloto, fora da análise | Moeda: soma pontos ao ser coletada e reaparece em outro ponto | Coração: recupera vida ao ser coletado e reaparece depois de um tempo |
| P1 — Inimigos | Patrulheiro: percorre uma rota de pontos em laço, com pausa em cada ponto; causa dano ao toque | Perseguidor: persegue o jogador dentro de um raio e volta à origem quando ele sai; causa dano ao toque |
| P2 — Power-ups | Escudo: anula o próximo dano, por até 5 s | Turbo: multiplica a velocidade por 1,6, por 5 s |
| P3 — Menus | Menu principal: Jogar, Instruções, Recordes | Menu de pausa: Continuar, Reiniciar sala, Sair para o menu |
| P4 — Persistência | Recordes: os 5 melhores, com 3 letras, salvos no navegador | Configurações: volume, dificuldade e exibir FPS, salvos no navegador |
| P5 — Painel | Vida e pontuação | Cronômetro da sala e itens restantes |
| P6 — Mecânica de sala | Chaves e portas coloridas | Alavancas e grades |

Os pares são executados nessa ordem, de P0 a P6. O P0 segue o protocolo completo, mas serve só para ensaiar os procedimentos e as ferramentas; os dados dele não entram na análise.

### 4.1 Especificação de cada gêmeo

Cada gêmeo tem uma especificação curta, dimensionada para cerca de 1 hora de trabalho manual. Ela traz:
- o objetivo do módulo;
- cerca de quatro requisitos numerados, com valores exatos (tempos, velocidades, cores, teclas);
- a interface: o nome das funções que o módulo exporta, o que elas recebem e o que devolvem;
- os itens visuais a conferir no navegador;
- os critérios do checklist de interação (Seção 6.3) que valem para o módulo.

A bateria oficial de cada gêmeo vem dos requisitos. Cada requisito tem pelo menos um teste automático, e os itens visuais entram como verificações de sim/não. Os testes usam apenas a interface e os valores escritos na especificação.

### 4.2 Equivalência dos gêmeos

A equivalência é buscada em três frentes:

1. **Por construção.** Os dois gêmeos de um par têm o mesmo número de requisitos, o mesmo número de testes, o mesmo formato de interface e o mesmo tipo de trabalho.
2. **Por estimativa prévia.** Antes do sorteio, o autor estima o tempo manual de cada gêmeo pela técnica de três pontos (MALCOLM et al., 1959): otimista (O), mais provável (M) e pessimista (P). A estimativa é E = (O + 4M + P) / 6. O autor também registra quanto espera levar com IA. Se as estimativas manuais dos dois gêmeos de um par diferirem em mais de 25% — isto é, se |E_A − E_B| / maior(E_A, E_B) > 0,25 —, a especificação é ajustada e o par é reestimado antes do congelamento.
3. **Na análise.** Cada tempo também é dividido pela estimativa do próprio gêmeo. Isso desconta a diferença de dificuldade que tiver sobrado (Seção 8).

### 4.3 Sorteio

Depois do congelamento das estimativas, um script com semente registrada sorteia, para cada par:
- qual gêmeo é feito com IA;
- qual condição vem primeiro. Entre P1 e P6, exatamente três pares começam pela IA e três começam sem IA, para equilibrar o efeito de aprendizado.

O mesmo script sorteia a ordem das duas tarefas de alteração de cada par (Seção 6.2), também equilibrada em três e três. A semente, o script e a tabela resultante entram no git antes do piloto.

### 4.4 Condições

**Com IA**
- Ferramenta: Claude Code, agente de IA da Anthropic.
- Modelo: `claude-opus-5-5`, fixo durante todo o experimento.
- Configuração: o modelo, o nível de esforço de raciocínio e as demais opções são fixados e registrados antes do piloto. A atualização automática da ferramenta fica desligada durante o experimento, e a versão é anotada a cada sessão.
- O autor escreve os prompts e pode editar o código à mão e pedir correções. O agente lê a especificação, a base e o ramo de trabalho; ele pode rodar o jogo e escrever os próprios testes.
- O agente não tem acesso à bateria oficial nem aos outros ramos. A regra fica escrita nas instruções do agente e é reforçada pelas permissões da ferramenta.
- Nenhuma outra ferramenta de IA é usada.

**Sem IA**
- Nenhuma ferramenta de IA é usada. O Claude Code fica fechado, e os recursos de IA do editor (autocompletar com IA e chat) ficam desligados.
- Vale consultar documentação (por exemplo, a MDN) e fóruns. Resumos gerados por IA em buscadores não são usados.

**Nas duas condições**
- Mesma especificação, mesma base, mesma máquina e mesmo editor.
- Cada gêmeo é feito numa sessão própria, e o horário de início é registrado.
- As pausas são marcadas no script de registro e descontadas do tempo. **Tempo ativo** é o tempo marcado menos as pausas.

### 4.5 Ciclo de cada tarefa

1. **Início.** O autor marca `inicio` no script de registro. O script cria o ramo do gêmeo e começa a contar o tempo. Só então o autor abre a especificação.
2. **Desenvolvimento.** O trabalho segue na condição sorteada, até o autor julgar o módulo pronto.
3. **Entrega.** O autor marca `entrega`.
4. **Avaliação.** A bateria oficial roda uma vez: testes automáticos e verificações visuais de sim/não. O resultado dessa primeira rodada é o **acerto na entrega**.
5. **Correção.** Se algum item falhou, o autor corrige, na mesma condição, e roda a bateria de novo, quantas vezes precisar. Cada execução da bateria é uma **rodada**.
6. **Fim.** Quando todos os itens passam, o autor marca `fim`. Em seguida responde quanto tempo acha que a tarefa levou. O script não mostra o tempo decorrido em nenhum momento, para não contaminar essa resposta.
7. **Limite.** Cada gêmeo tem no máximo 2 h de tempo ativo. O script avisa quando o limite é atingido, e a tarefa é encerrada como "não concluída". O placar da última rodada é registrado.

Quando os dois gêmeos de um par terminam, e antes de ver os tempos, o autor registra qual dos dois acha que foi mais rápido e por quanto.

### 4.6 Isolamento entre os gêmeos

- Cada gêmeo é feito num ramo git próprio, criado a partir do mesmo ponto: a etiqueta `inicio-Pn`. O código do outro gêmeo não existe nesse ramo, nem para o autor nem para o agente.
- Quando os dois gêmeos terminam, os dois ramos são integrados ao ramo principal. A nova etiqueta `inicio-P(n+1)` marca o ponto de partida do par seguinte. O trabalho de integração fica fora da medição.
- A bateria oficial fica numa pasta fora do repositório durante o experimento. No pré-registro, o git guarda a impressão digital dessa pasta (hash SHA-256), o que permite provar depois que ela não mudou. No fim, a bateria é publicada junto com o resto.
- Os pedidos de alteração (Seção 6.2) seguem o mesmo esquema e só são abertos na hora da tarefa de alteração.

## 5. Indicadores de produtividade e retrabalho (P1 e P2)

| Indicador | Definição | Fonte | Condição |
|---|---|---|---|
| Tempo até a entrega (T_e) | tempo ativo de `inicio` a `entrega` | script de registro | ambas |
| Tempo de correção (T_c) | tempo ativo de `entrega` a `fim` | script de registro | ambas |
| **Tempo total (T)** | T_e + T_c; indicador principal de P1 | script de registro | ambas |
| **Parcela de correção** | T_c / T; indicador principal de P2 | script de registro | ambas |
| Acerto na entrega | itens aprovados na 1ª rodada ÷ itens da bateria | bateria oficial | ambas |
| Rodadas | nº de execuções da bateria até passar tudo | bateria oficial | ambas |
| Interações | nº de prompts enviados na tarefa; tokens de entrada e de saída | transcrição do Claude Code | IA |
| Tempo de espera (T_w) | soma, por prompt, do intervalo entre o envio e o fim da resposta | horários da transcrição | IA |
| Tempo humano | T − T_w: escrever prompts, revisar, testar e editar | transcrição + script | IA |
| Linhas geradas pela IA (L_ia) | linhas adicionadas nos commits automáticos feitos ao fim de cada resposta da IA | git | IA |
| Linhas da IA alteradas à mão (L_alt) | linhas vindas de commits da IA e depois modificadas ou apagadas em commits manuais | git | IA |
| **Taxa de alteração manual** | L_alt / L_ia | git | IA |
| Estimativas | E manual (três pontos) e tempo esperado com IA | planilha congelada | ambas |
| Tempo percebido | resposta do autor ao fim de cada tarefa | script de registro | ambas |
| Ganho percebido | resposta do autor ao fim de cada par | script de registro | por par |

Para cada par, calcula-se a **razão de tempo** R = T(com IA) / T(sem IA). R menor que 1 indica ganho com IA, e o ganho percentual é 1 − R.

## 6. Qualidade (P3): critérios mensuráveis da ISO/IEC 25010:2023

As características avaliadas são as do pré-projeto: adequação funcional, manutenibilidade e capacidade de interação (INTERNATIONAL ORGANIZATION FOR STANDARDIZATION, 2023).

Para adequação funcional e manutenibilidade, as medidas seguem a forma das medidas da ISO/IEC 25023, a norma da mesma família que define como medir as características de qualidade (INTERNATIONAL ORGANIZATION FOR STANDARDIZATION, 2016). A edição vigente da 25023 ainda segue o modelo de 2011. Por isso ela não tem medidas para as subcaracterísticas que a capacidade de interação ganhou em 2023: engajamento, inclusividade, assistência ao usuário e autodescrição. A capacidade de interação é então medida por um checklist próprio, ligado à definição de cada subcaracterística da edição de 2023 (Seção 6.3). A revisão da 25023 que vai alinhar as medidas à edição de 2023 ainda está em elaboração.

### 6.1 Adequação funcional

| Medida | Fórmula | Momento |
|---|---|---|
| Completude funcional (medida de cobertura funcional da 25023) | 1 − (requisitos não atendidos ÷ requisitos especificados). Um requisito é atendido quando todos os seus testes passam. | na entrega |
| Corretude funcional | itens da bateria aprovados ÷ itens executados. É o mesmo número do acerto na entrega. | na entrega |
| Defeitos escapados | nº de defeitos do módulo achados depois do `fim`: na integração, nas tarefas de alteração e na avaliação de interação | até 29/11 |

Toda tarefa concluída chega a 100% de adequação, porque essa é a definição de pronto. Por isso a comparação é feita na entrega e pelos defeitos escapados.

### 6.2 Manutenibilidade

**Métricas estáticas.** São calculadas por script sobre os arquivos de cada gêmeo, ao fim da tarefa:
- tamanho: linhas de código, sem linhas em branco nem comentários;
- complexidade ciclomática por função (MCCABE, 1976): máxima e média, pela regra `complexity` do ESLint;
- duplicação: porcentagem de linhas duplicadas, pelo jscpd;
- avisos de análise estática: número de avisos do conjunto recomendado do ESLint.

As versões das ferramentas ficam registradas, e a mesma configuração vale para todos os módulos.

**Tarefa de alteração (facilidade de alteração).**
- Para cada gêmeo existe um pedido de mudança escrito antes do experimento, equivalente ao do outro gêmeo do par. Exemplo: "o escudo passa a absorver dois danos" e "o turbo passa a ter dois níveis de velocidade". Cada pedido vem com os testes atualizados.
- A tarefa é feita com intervalo mínimo de 5 dias depois do fim do par, e o intervalo real é registrado. A espera imita a manutenção real, quando o código já não está fresco na memória.
- A tarefa é feita sempre sem IA. Assim, a única diferença entre os gêmeos é o código alterado, e não a ferramenta.
- A ordem das duas alterações de um par é sorteada (Seção 4.3).
- Medidas: tempo ativo até os testes atualizados passarem (limite de 45 min); linhas modificadas, contadas pelo git; e regressões, isto é, testes que passavam antes e falharam na primeira rodada depois da mudança.

### 6.3 Capacidade de interação

É um checklist de sim/não, aplicado módulo a módulo. A especificação de cada gêmeo diz quais critérios valem para ele.

| Critério | Subcaracterística (ISO/IEC 25010:2023) | Base |
|---|---|---|
| C1. Todas as ações do módulo funcionam só com o teclado, e a resposta aparece no quadro seguinte (1/60 s). | Operabilidade | Pinelle, Wong e Stach (2008) |
| C2. O estado do módulo é visível sem ler ajuda. Exemplos: escudo ativo com contorno; porta trancada com a cor da chave. | Autodescrição | Pinelle, Wong e Stach (2008) |
| C3. Ação destrutiva pede confirmação (sair para o menu, apagar recordes), e entrada inválida é recusada sem travar o jogo. | Proteção contra erro do usuário | ISO/IEC 25010:2023 |
| C4. A informação não depende só de cor (cor e forma juntas). O texto tem contraste mínimo de 4,5:1, e os elementos gráficos (ícones, barras do painel) têm contraste mínimo de 3:1. | Inclusividade | WCAG 2.2, critérios 1.4.1, 1.4.3 e 1.4.11 (WORLD WIDE WEB CONSORTIUM, 2024) |
| C5. Todo evento do módulo tem retorno visual: coletar, tomar dano, abrir porta. | Engajamento do usuário | Pinelle, Wong e Stach (2008) |
| C6. Na primeira vez que o módulo aparece, um texto curto ou um ícone diz o que ele faz. | Assistência ao usuário | ISO/IEC 25010:2023 |

- A nota do módulo é o número de critérios atendidos dividido pelo número de critérios aplicáveis.
- O autor faz a avaliação entre 23 e 29/11, com uma evidência para cada item (captura de tela ou observação curta). O contraste é calculado a partir das cores definidas no código.
- Se houver um segundo avaliador, ele aplica o checklist sem ver as notas do autor, e a concordância entre os dois é calculada (porcentagem de concordância). Sem segundo avaliador, isso entra nas limitações.
- O avaliador sabe qual gêmeo foi feito com IA. Para reduzir esse viés, os critérios são binários e verificáveis.

## 7. Instrumentos de registro

| Instrumento | O que guarda | Quando | Onde |
|---|---|---|---|
| Ficha do participante | perfil do autor | antes do piloto | `dados/participante.md` |
| Planilha de estimativas | O, M, P e E de cada gêmeo; tempo esperado com IA | antes do sorteio | `dados/estimativas.csv` |
| Sorteio | semente, script e tabela | antes do piloto | `dados/sorteio.csv` |
| Script de registro | horários de início, pausa, entrega e fim; condição; versões do ambiente; respostas de percepção | toda tarefa | `dados/diario.csv` |
| Bateria oficial | resultado de cada item em cada rodada | toda avaliação | `dados/avaliacoes.csv` |
| Transcrição do Claude Code | prompts, respostas, horários, modelo e tokens | ao fim de cada tarefa com IA | `dados/transcricoes/` |
| Git com commits automáticos | Com IA: um gancho do Claude Code faz um commit antes de cada prompt (mudanças manuais) e outro ao fim de cada resposta (mudanças da IA). Sem IA: commits na entrega e no fim. | toda tarefa | histórico do repositório |
| Métricas de código | métricas estáticas de cada gêmeo | fim de cada tarefa | `dados/metricas.csv` |
| Registro de desvios | qualquer mudança no protocolo depois do pré-registro, com data, motivo e impacto | quando ocorrer | `dados/desvios.md` |
| Gravação de tela (opcional) | vídeo das sessões | toda tarefa | fora do repositório |

A ausência de IA na condição manual fica evidenciada pela falta de transcrição do Claude Code no intervalo da tarefa. A gravação de tela, quando usada, reforça essa evidência.

## 8. Análise dos dados

- **Unidade de análise:** o par (P1 a P6).
- **Por par:** a razão de tempo R e a diferença entre as condições em cada indicador das Seções 5 e 6.
- **Resumo:** a mediana das razões, com o menor e o maior valor. Gráficos dos tempos por par e da composição do tempo com IA (espera, trabalho humano e correção).
- **Ajuste pela estimativa:** cada tempo também é dividido pela estimativa manual do próprio gêmeo, e a comparação é repetida com esses valores.
- **Efeito de ordem:** a mediana de R nos pares que começaram com IA é comparada à dos pares que começaram sem IA. Uma diferença grande indica aprendizado e é discutida.
- **Expectativa, percepção e medição:** o ganho esperado (das estimativas), o ganho percebido (resposta ao fim de cada par) e o ganho medido são comparados, como no estudo de Becker et al. (2025).
- **Teste estatístico:** o teste dos postos sinalizados de Wilcoxon, próprio para dados pareados (WILCOXON, 1945), entra apenas como apoio exploratório. Com seis pares, o menor valor-p bilateral possível é cerca de 0,03, e ele só ocorre se todos os pares apontarem para o mesmo lado. A conclusão se apoia no tamanho dos efeitos, não no valor-p.
- **Tarefas não concluídas:** entram com o tempo do limite (2 h), marcadas como valor mínimo. A análise é apresentada com e sem os pares afetados.
- **Confronto com a literatura:** os resultados são comparados com Peng et al. (2023), Becker et al. (2025), Norões e Albuquerque (2025) e Melo (2025).

## 9. Ameaças à validade

A classificação segue Wohlin et al. (2024).

| Tipo | Ameaça | Como é reduzida |
|---|---|---|
| Interna | Aprendizado do autor entre os gêmeos | gêmeos com conteúdo diferente; ordem sorteada e equilibrada; ramos separados; análise do efeito de ordem |
| Interna | Diferença de dificuldade que sobra entre gêmeos | equivalência por construção; estimativa prévia e regra dos 25%; análise ajustada pela estimativa |
| Interna | O autor é ao mesmo tempo desenvolvedor e pesquisador (viés de expectativa) | pré-registro do protocolo, do sorteio, dos testes e dos pedidos de alteração; medidas automáticas (horários, git, testes) no lugar de julgamento |
| Interna | Cansaço e horário | cada gêmeo numa sessão própria; horário registrado |
| Interna | Instrumentos preparados com apoio de IA (base, especificações, testes) | os testes usam só a interface e os valores da especificação; congelados antes do sorteio; iguais nas duas condições; fato declarado na Metodologia |
| Construto | Tempo não é toda a produtividade | qualidade medida junto (Seção 6) |
| Construto | Checklist e métricas estáticas são aproximações da qualidade | critérios ligados às subcaracterísticas da norma; várias medidas em vez de uma só |
| Construto | A ISO/IEC 25023 vigente não tem medidas para parte das subcaracterísticas de 2023 | checklist próprio ligado à definição de cada subcaracterística; limitação declarada |
| Externa | Um desenvolvedor, um gênero de jogo, uma ferramenta, um modelo e módulos pequenos | limites declarados; modelo e versão registrados, porque o resultado retrata as ferramentas de 2026 |
| Conclusão | Apenas seis pares | estatística exploratória; tamanho dos efeitos; nenhuma generalização |
| Conclusão | O avaliador de interação conhece a condição de cada gêmeo | critérios binários e verificáveis; segundo avaliador, se houver |

## 10. Integridade dos dados

- Todos os dados vêm de execuções reais. Nenhum tempo, código ou resultado é estimado ou simulado no lugar de uma medição. As estimativas da Seção 4.2 aparecem sempre identificadas como estimativas.
- Antes do piloto, ficam registrados no git e publicados no GitHub: este protocolo, as especificações, o hash da bateria oficial, o hash dos pedidos de alteração, as estimativas e o sorteio. Esse é o pré-registro.
- Qualquer mudança no protocolo depois do pré-registro vai para o registro de desvios, com data, motivo e impacto.
- O repositório é público e reúne o código, os dados brutos e os scripts de análise. Ele é citado nas Referências do artigo.

## 11. Arte e áudio (complemento descritivo)

Arte e áudio não entram na comparação. Durante o experimento, o jogo usa formas geométricas e não tem som.

Se houver tempo na semana de 23 a 29/11, o autor cria com ferramentas de IA generativa uma camada visual (sprites) e efeitos sonoros. Pode ser, por exemplo, com o Stable Diffusion que já está instalado na máquina do autor. O registro dessa etapa é só descritivo: ferramenta, modelo e versão, prompts, número de tentativas, tempo gasto e ajustes manuais. Ela é a primeira a ser cortada se o prazo apertar.

## 12. Divisão do trabalho no experimento

A Metodologia do artigo declara quem fez cada parte.

| Parte | Quem fez | Papel no estudo |
|---|---|---|
| Base do jogo, especificações, bateria oficial, pedidos de alteração, scripts de registro e de análise | preparados com apoio de IA (Claude) e revisados pelo autor | instrumentos; ficam fora da comparação e são congelados antes do piloto |
| Estimativas; desenvolvimento dos gêmeos (os 12 do experimento, sendo 6 sem IA e 6 conduzindo o Claude Code, e os 2 do piloto); tarefas de alteração; avaliação de interação | autor | são os dados do experimento |

## 13. Calendário

| Período | Atividade |
|---|---|
| até 07/10 | revisão e aprovação deste protocolo |
| 08 a 14/10 | preparação: base, especificações, bateria oficial, pedidos de alteração e scripts. O autor revisa a base e as especificações e faz as estimativas. Sorteio. Pré-registro publicado. |
| 15 a 18/10 | piloto P0 e ajustes (registrados como desvios, se mudarem o protocolo) |
| 19/10 a 22/11 | P1 a P6, um par por semana e dois na última; tarefas de alteração dos pares anteriores, respeitando o intervalo mínimo |
| até 06/11 | rascunho do AVA2: Introdução, Referencial Teórico, Metodologia e Referências |
| 13/11 | entrega do AVA2 |
| 23 a 29/11 | alterações de P5 e P6; avaliação de interação; análise; arte e áudio, se houver tempo |
| 30/11 a 04/12 | redação do Desenvolvimento, das Considerações Finais e do Resumo; entrega do artigo em 04/12 |

## 14. Referências

BASILI, V. R.; CALDIERA, G.; ROMBACH, H. D. Goal question metric paradigm. In: MARCINIAK, J. J. (ed.). **Encyclopedia of software engineering**. New York: Wiley, 1994. v. 1, p. 528-532.

BECKER, J. *et al.* **Measuring the impact of early-2025 AI on experienced open-source developer productivity**. *[S. l.]*: arXiv, 2025. Preprint arXiv:2507.09089. DOI: 10.48550/arXiv.2507.09089. Disponível em: https://arxiv.org/abs/2507.09089. Acesso em: 4 out. 2026.

INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO/IEC 25023:2016**: systems and software engineering — systems and software quality requirements and evaluation (SQuaRE) — measurement of system and software product quality. Genebra: ISO, 2016.

INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO/IEC 25010:2023**: systems and software engineering — systems and software quality requirements and evaluation (SQuaRE) — product quality model. Genebra: ISO, 2023.

LIRA, W. A. L.; SANTOS NETO, P. de A. dos; OSORIO, L. F. M. Uma análise do uso de ferramentas de geração de código por alunos de computação. In: SIMPÓSIO BRASILEIRO DE EDUCAÇÃO EM COMPUTAÇÃO (EDUCOMP), 4., 2024, Evento Online. **Anais** [...]. Porto Alegre: SBC, 2024. p. 63-71. DOI: 10.5753/educomp.2024.237427.

MALCOLM, D. G. *et al.* Application of a technique for research and development program evaluation. **Operations Research**, *[S. l.]*, v. 7, n. 5, p. 646-669, 1959. DOI: 10.1287/opre.7.5.646.

MCCABE, T. J. A complexity measure. **IEEE Transactions on Software Engineering**, *[S. l.]*, v. SE-2, n. 4, p. 308-320, 1976. DOI: 10.1109/TSE.1976.233837.

MELO, L. B. Inteligência artificial como auxiliar na criação de jogos rápidos para o ensino de metodologia científica. In: WORKSHOP DE APLICAÇÕES PRÁTICAS DE LEARNING ANALYTICS E INTELIGÊNCIA ARTIFICIAL NO BRASIL (WAPLA), 3., 2025, Curitiba. **Anais** [...]. Porto Alegre: SBC, 2025. p. 73-81. DOI: 10.5753/wapla.2025.15966.

NORÕES, I. P.; ALBUQUERQUE, A. Impactos da IA generativa na qualidade de software de jogos digitais: uma análise da indústria com base na ISO 25010. In: WORKSHOP SOBRE ENGENHARIA DE SOFTWARE PARA DESENVOLVIMENTO DE JOGOS (SE4GAMES), 1., 2025, Recife. **Anais** [...]. Porto Alegre: SBC, 2025. p. 25-32. DOI: 10.5753/se4games.2025.14864.

PENG, S. *et al.* **The impact of AI on developer productivity**: evidence from GitHub Copilot. *[S. l.]*: arXiv, 2023. Preprint arXiv:2302.06590. DOI: 10.48550/arXiv.2302.06590. Disponível em: https://arxiv.org/abs/2302.06590. Acesso em: 4 out. 2026.

PINELLE, D.; WONG, N.; STACH, T. Heuristic evaluation for games: usability principles for video game design. In: SIGCHI CONFERENCE ON HUMAN FACTORS IN COMPUTING SYSTEMS (CHI '08), 2008, Florence. **Proceedings** [...]. New York: ACM, 2008. p. 1453-1462. DOI: 10.1145/1357054.1357282.

RUNESON, P.; HÖST, M. Guidelines for conducting and reporting case study research in software engineering. **Empirical Software Engineering**, *[S. l.]*, v. 14, n. 2, p. 131-164, 2009. DOI: 10.1007/s10664-008-9102-8.

TRAVASSOS, G. H.; GUROV, D.; AMARAL, E. A. G. do. **Introdução à engenharia de software experimental**. Rio de Janeiro: COPPE/UFRJ, 2002. 52 p. (Relatório Técnico RT-ES-590/02). Disponível em: https://pesc.coppe.ufrj.br/uploadfile/es59002.pdf. Acesso em: 4 out. 2026.

WILCOXON, F. Individual comparisons by ranking methods. **Biometrics Bulletin**, *[S. l.]*, v. 1, n. 6, p. 80-83, 1945. DOI: 10.2307/3001968.

WOHLIN, C. *et al.* **Experimentation in software engineering**. 2. ed. Berlin: Springer, 2024. DOI: 10.1007/978-3-662-69306-3.

WORLD WIDE WEB CONSORTIUM. **Web Content Accessibility Guidelines (WCAG) 2.2**: W3C Recommendation 12 December 2024. *[S. l.]*: W3C, 2024. Disponível em: https://www.w3.org/TR/2024/REC-WCAG22-20241212/. Acesso em: 4 out. 2026.
