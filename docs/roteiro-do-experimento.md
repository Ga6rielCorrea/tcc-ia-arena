# Roteiro do experimento

Passo a passo do autor. As regras estão em `docs/protocolo-experimental.md`. Todos os comandos rodam na pasta `C:\Users\gabri\Documents\tcc-ia-jogos`.

## Uma vez, antes do piloto

1. `npm install`.
2. Abrir o Claude Code uma vez nesta pasta (`claude`), aceitar a confiança da pasta e sair com `/exit`.
3. `node ferramentas/verificar-ia.mjs`. Precisa terminar com "Configuração limpa conferida". Se acusar plugin, MCP ou modelo errado, parar e resolver antes de seguir.
4. Recomendado: desligar a atualização automática do Claude Code também fora desta pasta até o fim do experimento, acrescentando `"env": { "DISABLE_AUTOUPDATER": "1" }` em `C:\Users\gabri\.claude\settings.json`. Religar em 29/11. Se a versão mudar no meio do caminho, o lançador avisa, e isso vira um desvio.
5. Preencher `dados/participante.md`.
6. Depois que as especificações estiverem prontas: `node ferramentas/estimar.mjs`. Se algum par passar da regra dos 25%, a especificação é ajustada e só aquele par é reestimado (`--par pN`).
7. `node ferramentas/sorteio.mjs`, e os passos de pré-registro do plano dos materiais (selos, commit, publicação no GitHub e etiqueta `inicio-p0`).

## Cada gêmeo SEM IA

1. Fechar o Claude Code. Deixar a IA do editor desligada. Gravar a tela, se for usar gravação.
2. `node ferramentas/registro.mjs inicio <par> <gemeo>`. Uma janela "vigia do limite" abre sozinha; deixe-a aberta.
3. Ler a especificação em `docs/especificacoes/<par>-<gemeo>.md` e programar. Para ver no navegador: `npm run jogo` e `http://localhost:8080/?modulo=<gemeo>`.
4. Pausas: `node ferramentas/registro.mjs pausa` e, na volta, `node ferramentas/registro.mjs volta`.
5. Quando achar que terminou: `node ferramentas/registro.mjs entrega`.
6. `node ferramentas/avaliar.mjs`. Responda os itens visuais olhando o navegador. Se algo falhar, corrija e rode a avaliação de novo.
7. Quando tudo passar: `node ferramentas/registro.mjs fim` e responda as perguntas de percepção sem consultar relógio.

## Cada gêmeo COM IA

1. `node ferramentas/registro.mjs inicio <par> <gemeo>`.
2. `node ferramentas/ia.mjs`. Ele abre o Claude Code já configurado. Sugestão de primeiro prompt: "Implemente o módulo descrito em docs/especificacoes/<par>-<gemeo>.md". Depois, use a IA como faria no dia a dia: pedir correções, editar à mão etc. Não use nenhuma outra IA.
3. Para sair do Claude Code: `/exit`. Para voltar a ele na mesma tarefa: `node ferramentas/ia.mjs` de novo.
4. `entrega`, `avaliar` e `fim` iguais aos da condição sem IA. Na correção, pode pedir ajuda ao Claude Code (a condição continua sendo com IA).

## Se o vigia avisar o limite

`node ferramentas/registro.mjs limite`. A bateria roda uma última vez e a tarefa é encerrada como "não concluída".

## Depois dos dois gêmeos de um par

`node ferramentas/integrar.mjs <par>`. Se ele avisar arquivo fora de `jogo/modulos` ou `jogo/testes`, anote em `dados/desvios.md`. Não commite nada de `dados/` durante o experimento: esses arquivos ficam fora do git até o fim, com cópia de segurança automática em `C:\Users\gabri\Documents\tcc-ia-jogos-backup`.

## Tarefas de alteração (sempre SEM IA)

1. Pelo menos 5 dias depois do fim do par: `node ferramentas/registro.mjs alteracao <par> <gemeo>`. O pedido de mudança aparece na tela e o vigia abre (limite de 45 min).
2. `entrega`, `avaliar` e `fim` como numa tarefa comum.
3. Depois das duas alterações do par: `node ferramentas/integrar.mjs <par> --alteracoes`.

## Defeitos achados depois

`node ferramentas/registro.mjs defeito <par> <gemeo> <integracao|alteracao|interacao|outro> <descrição>`.

## Fim do experimento (até 29/11)

1. Commit de `dados/` no ramo `main`.
2. Copiar a pasta `tcc-ia-jogos-avaliacao` para dentro do repositório e conferir os selos com `node ferramentas/selo.mjs <pasta> <selo>`.
3. Publicar no GitHub.
4. Religar a atualização automática do Claude Code.
