# Roteiro do experimento

Passo a passo do autor. As regras estão em `docs/protocolo-experimental.md`. Todos os comandos rodam na pasta `C:\Users\gabri\Documents\tcc-ia-jogos`.

## Uma vez, antes do piloto

1. `npm install` e `npm run test:tudo`. Todos os testes precisam passar.
2. Revisar a base: ler o `README.md` e os arquivos de `jogo/nucleo/`, rodar `npm run jogo` e abrir `http://localhost:8080/?modulo=exemplo`. Se estiver tudo certo: `git tag base-v1`.
3. Abrir o Claude Code uma vez nesta pasta (`claude`), aceitar a confiança da pasta e sair com `/exit`.
4. Recomendado: desligar a atualização automática do Claude Code também fora desta pasta até o fim do experimento, acrescentando `"env": { "DISABLE_AUTOUPDATER": "1" }` em `C:\Users\gabri\.claude\settings.json`. Religar em 29/11.
5. `node ferramentas/verificar-ia.mjs`. Precisa terminar com "Configuração limpa conferida". Ele grava a versão do Claude Code que vale como referência. Se o Claude Code atualizar antes do P0, rode de novo; depois que o P0 começar, mudança de versão é desvio (o lançador avisa). Se acusar plugin, MCP, modelo errado ou `settings.local.json`, parar e resolver antes de seguir.
6. Tirar do repositório as anotações do preparo: mover `docs/superpowers/` para `C:\Users\gabri\Documents\tcc-ia-jogos-planos` e apagar `.superpowers/`, se existir. Elas descrevem o experimento e não podem chegar à IA.
7. Preencher `dados/participante.md`.
8. Depois que as especificações estiverem prontas: `node ferramentas/estimar.mjs`. Se algum par passar da regra dos 25%, a especificação é ajustada e só aquele par é reestimado (`--par pN`).
9. `node ferramentas/sorteio.mjs`, e os passos de pré-registro do plano dos materiais (selos, commit, publicação no GitHub e etiqueta `inicio-p0`).

## Regras que valem o tempo todo

- Não abra os arquivos de `dados/` durante o experimento. Eles têm horários, que atrapalham a sua percepção de tempo, e o Excel pode mudar o formato deles. A única exceção é a conferência do P0, descrita abaixo.
- Durante as tarefas, não faça commits nem troque de ramo à mão. As ferramentas cuidam disso.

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
5. Nas perguntas de permissão do Claude Code, nunca escolha a opção de não perguntar de novo. Ela grava aprovações permanentes em `.claude/settings.local.json` e muda o ambiente das próximas tarefas. Negue qualquer comando que leia `dados/`, `ferramentas/` ou a pasta `tcc-ia-jogos-avaliacao`.
6. Se interromper uma resposta com Esc, não edite à mão antes de mandar o próximo prompt ou de sair com `/exit`. O que estiver pendente nesse momento é registrado como trabalho da IA.
7. Só no P0: depois do primeiro prompt, confira se `dados/eventos-ia.csv` tem as linhas `prompt` e `resposta` e se `git log --oneline -3` mostra o commit `ia: resposta 1 ...`. Se faltar algo, os ganchos não estão funcionando: pare e resolva antes do P1.

## Se o vigia avisar o limite

`node ferramentas/registro.mjs limite`. A bateria roda uma última vez e a tarefa é encerrada como "não concluída".

## Depois dos dois gêmeos de um par

`node ferramentas/integrar.mjs <par>`. Se ele avisar arquivo fora de `jogo/modulos` ou `jogo/testes`, anote em `dados/desvios.md`. Não commite nada de `dados/` durante o experimento: esses arquivos ficam fora do git até o fim, com cópia de segurança automática em `C:\Users\gabri\Documents\tcc-ia-jogos-backup`. Se o integrar parar com conflito de git, resolva o conflito à mão (ou desfaça com `git merge --abort`) e rode o integrar de novo.

## Tarefas de alteração (sempre SEM IA)

1. Pelo menos 5 dias depois do fim do par: `node ferramentas/registro.mjs alteracao <par> <gemeo>`. O pedido de mudança aparece na tela e o vigia abre (limite de 45 min).
2. `entrega`, `avaliar` e `fim` como numa tarefa comum.
3. Depois das duas alterações do par: `node ferramentas/integrar.mjs <par> --alteracoes`.

## Defeitos achados depois

`node ferramentas/registro.mjs defeito <par> <gemeo> <integracao|alteracao|interacao|outro> <descrição>`.

## Fim do experimento (até 29/11)

1. Commit de `dados/` no ramo `main`.
2. Copiar a pasta `tcc-ia-jogos-avaliacao` para dentro do repositório e conferir os selos com `node ferramentas/selo.mjs <pasta> <selo>`.
3. Devolver ao `README.md` e à descrição do `package.json` a identificação do TCC. Ela fica fora durante o experimento para não chegar à IA.
4. Publicar no GitHub.
5. Religar a atualização automática do Claude Code.
