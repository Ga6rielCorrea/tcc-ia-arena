# Coleta do desenho final

Programas e registros do estudo como ele foi feito depois da mudança de desenho de 22/11/2026: a mesma tarefa feita pelo agente sozinho e pelo autor sem IA (ver `dados/desvios.md`). Os programas rodaram fora do repositório, numa pasta de trabalho do autor, por isso trazem os caminhos da máquina dele.

## ia-autonoma: a fila do agente

- `rodar.mjs`: abre o Claude Code com o modelo claude-opus-5-5, esforço alto e a configuração limpa do projeto, dá a instrução fixa da tarefa, roda a bateria oficial a cada entrega e devolve ao agente só a lista dos itens reprovados, com limite de 120 minutos. O código de cada resposta vira um commit no ramo `ia/<alvo>`.
- `resultados/resultados.csv`: uma linha por tarefa, com tempos, rodadas, acerto na primeira entrega, consumo e custo.
- `resultados/rodadas.csv`: cada rodada da bateria.
- `resultados/chamadas.csv`: cada chamada ao Claude Code, com sessão, turnos, custo e commit.
- `resultados/interrupcoes.csv`: a primeira tentativa do Patrulheiro, interrompida em 23/11 e deixada fora da análise.
- `resultados/respostas/`: o resultado final de cada chamada, como o Claude Code devolveu, com as permissões recusadas.
- As transcrições das sessões não estão aqui porque trazem dados da conta usada. Elas ficam guardadas com o autor.

## manual: sorteio e tarefas sem IA

- `sortear.mjs` e `sorteio.txt`: o sorteio dos três módulos e da ordem. A semente vem do SHA-256 das 14 especificações no commit 6d7e13c.
- `tempos_informados.csv`: os tempos das três tarefas sem IA, medidos pelo autor com um cronômetro comum, com as pausas descontadas.
- `cronometro.mjs` e `ROTEIRO.md`: o cronômetro e o roteiro preparados para as tarefas sem IA. O cronômetro não foi usado (desvio de 24/11), e as versões feitas sem IA não foram guardadas.

## avaliacao-final: avaliação das versões do agente

- `avaliar-versoes.mjs`: abre a versão do agente no navegador sem mexer no repositório, recolhe o julgamento dos itens visuais e o checklist de interação e calcula as métricas de código.
- `visuais_agente.csv`, `interacao.csv`, `interacao_respostas.csv` e `metricas.csv`: os resultados. Vale a última linha de cada módulo.

## analise

- `dados_a4.py`: lê os registros das pastas acima e calcula os valores usados no artigo, como a mediana da razão entre o tempo do agente e o tempo do autor. Para ver os valores: `python -c "import dados_a4; print(dados_a4.Dados().valores)"` dentro desta pasta. O `ferramentas/analisar.mjs` foi feito para o desenho original e não foi usado.

## Onde está o código

- Ramos `ia/p0-moeda` (piloto), `ia/p5-painel-tempo`, `ia/p1-patrulheiro` e `ia/p6-chaves-portas`: o código do agente, um ramo por módulo, todos a partir do commit 6d7e13c.
- Ramo `jogo-completo`: os quatro módulos do agente juntos, mais o painel de vida e pontos, os cofres com estrelas e a vitória, feitos depois da coleta (desvio de 01/12).
- `avaliacao/`: a bateria oficial e as pastas que ficaram lacradas durante o experimento.
- Para rodar a bateria de um módulo: tirar uma cópia do ramo (`git worktree add ../arena-<alvo> ia/<alvo>`), definir `JOGO_RAIZ` com o caminho da pasta `jogo` dessa cópia e, no `main`, rodar `node --test avaliacao/bateria/<alvo>.test.mjs`.
