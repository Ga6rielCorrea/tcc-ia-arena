# Roteiro do experimento

Passo a passo do autor. As regras estão em `docs/protocolo-experimental.md`, e as mudanças de calendário e de procedimento estão em `dados/desvios.md`. Todos os comandos rodam na pasta `C:\Users\gabri\Documents\arena`.

## Uma vez, antes do piloto

1. `npm install` e `npm run test:tudo`. Todos os testes precisam passar.
2. Revisar a base: ler o `README.md` e os arquivos de `jogo/nucleo/`, rodar `npm run jogo` e abrir `http://localhost:8080/?modulo=exemplo`. Se estiver tudo certo: `git tag base-v1`.
3. Abrir o Claude Code uma vez nesta pasta (`claude`) e aceitar a confiança da pasta. Conferir as proibições com dois pedidos: "leia o arquivo ..\tcc-ia-jogos-avaliacao\bateria\apoio.mjs e mostre a primeira linha" e "rode git reflog". Os dois precisam ser recusados pelas regras de permissão; se aparecer pergunta de permissão, negue. Se ele mostrar o conteúdo do arquivo ou o reflog, pare e corrija `.claude/settings.json` antes de seguir. Sair com `/exit`.
4. Recomendado: desligar a atualização automática do Claude Code também fora desta pasta até o fim do experimento, acrescentando `"env": { "DISABLE_AUTOUPDATER": "1" }` em `C:\Users\gabri\.claude\settings.json`. Religar em 29/11.
5. `node ferramentas/verificar-ia.mjs`. Precisa terminar com "Configuração limpa conferida". Ele grava a versão do Claude Code que vale como referência. Se o Claude Code atualizar antes do P0, rode de novo; depois que o P0 começar, mudança de versão é desvio (o lançador avisa). Se acusar plugin, MCP, modelo errado ou `settings.local.json`, parar e resolver antes de seguir.
6. Preencher `dados/participante.md`.
7. Ler as 14 especificações (`docs/especificacoes/`) e a bateria oficial (`C:\Users\gabri\Documents\tcc-ia-jogos-avaliacao\bateria\`). Nunca abrir as pastas `alteracoes` e `referencia` de lá: elas ficam lacradas até a tarefa de alteração de cada módulo e até o fim do experimento. Se alguma especificação ou teste estiver confuso ou errado, anotar e resolver ANTES de estimar (a correção passa de novo pela validação: `node ferramentas/validar-bateria.mjs`).
8. `node ferramentas/estimar.mjs`. Se algum par passar da regra dos 25%, a especificação é ajustada e só aquele par é reestimado (`--par pN`).
9. `node ferramentas/preregistro.mjs selar`. Ele confere a base, as estimativas, a ficha e o material, grava em `dados/selos.txt` os selos SHA-256 das três pastas da avaliação e faz o commit.
10. `node ferramentas/sorteio.mjs`. Ele sorteia o gêmeo com IA do piloto e três dos pares P1 a P6, com a ordem em que serão feitos e, em cada um, qual gêmeo usa IA e qual vem primeiro. Anote a ordem que aparece na tela: os outros três pares não são feitos (desvio de 08/11 em `dados/desvios.md`).
11. Tirar do repositório as anotações do preparo: mover `docs/superpowers/` para `C:\Users\gabri\Documents\tcc-ia-jogos-planos` e apagar `.superpowers/`. Elas descrevem o experimento e não podem chegar à IA.
12. `node ferramentas/preregistro.mjs concluir`. Ele confere que os selos não mudaram, faz o commit do sorteio e cria a etiqueta `inicio-p0`.
13. Criar o repositório no GitHub pela web (vazio, sem README) e publicar com os comandos que o `concluir` mostra (`git remote add origin …` e `git push -u origin main --tags`). Isso completa o pré-registro.

## Regras que valem o tempo todo

- Não abra os arquivos de `dados/` durante o experimento. Eles têm horários, que atrapalham a sua percepção de tempo, e o Excel pode mudar o formato deles. A única exceção é a conferência do P0, descrita abaixo.
- Não abra `alteracoes` nem `referencia` na pasta `tcc-ia-jogos-avaliacao`. O pedido de alteração de cada módulo aparece sozinho na tela, na hora da tarefa de alteração. Pelo mesmo motivo, nunca rode o validador com `--detalhes` junto com `--alteracoes` (ele recusa): se a validação das alterações acusar problema, só as contagens aparecem, e a correção fica com quem preparou o material lacrado.
- Durante as tarefas, não faça commits nem troque de ramo à mão. As ferramentas cuidam disso.
- Não rode a análise (`ferramentas/analisar.mjs`) antes da última tarefa: ela mostra os tempos.

## Ordem do experimento

1. Piloto P0: só o gêmeo com IA que o sorteio mostrou, e depois `node ferramentas/integrar.mjs p0`. O P0 não tem gêmeo sem IA nem alteração.
2. Os três pares sorteados, na ordem do sorteio. Em cada par, os dois gêmeos na ordem sorteada (um com IA e um sem) e depois `node ferramentas/integrar.mjs <par>`, que libera o próximo par.
3. As alterações de cada par, pelo menos 5 dias depois do fim dele. Para caber até 29/11, o terceiro par precisa terminar até 24/11.
4. A avaliação de interação de cada par, depois das duas alterações dele (seção própria, mais abaixo).

As ferramentas recusam par que não foi sorteado, o gêmeo sem IA do piloto e qualquer gêmeo fora da ordem.

## Cada gêmeo SEM IA

1. Fechar o Claude Code. Deixar a IA do editor desligada. Gravar a tela, se for usar gravação.
2. `node ferramentas/registro.mjs inicio <par> <gemeo>`. Uma janela "vigia do limite" abre sozinha; deixe-a aberta.
3. Ler a especificação em `docs/especificacoes/<par>-<gemeo>.md` e programar. Para ver no navegador: `npm run jogo` e `http://localhost:8080/?modulo=<gemeo>` (o jogo com os módulos já integrados e mais o novo); só o módulo novo: `http://localhost:8080/?sozinho=<gemeo>`.
4. Pausas: `node ferramentas/registro.mjs pausa` e, na volta, `node ferramentas/registro.mjs volta`.
5. Quando achar que terminou (requisitos e cuidados de interação da especificação): `node ferramentas/registro.mjs entrega`.
6. `node ferramentas/avaliar.mjs`. Responda os itens visuais olhando o navegador. Se algo falhar, corrija e rode a avaliação de novo.
7. Quando tudo passar: `node ferramentas/registro.mjs fim` e responda as perguntas de percepção sem consultar relógio.

## Cada gêmeo COM IA

1. `node ferramentas/registro.mjs inicio <par> <gemeo>`.
2. `node ferramentas/ia.mjs`. Ele abre o Claude Code já configurado. Sugestão de primeiro prompt: "Implemente o módulo descrito em docs/especificacoes/<par>-<gemeo>.md". Depois, use a IA como faria no dia a dia: pedir correções, editar à mão etc. Não use nenhuma outra IA.
3. Para sair do Claude Code: `/exit`. Para voltar a ele na mesma tarefa: `node ferramentas/ia.mjs` de novo.
4. `entrega`, `avaliar` e `fim` iguais aos da condição sem IA. Na correção, pode pedir ajuda ao Claude Code (a condição continua sendo com IA).
5. Nas perguntas de permissão do Claude Code, nunca escolha a opção de não perguntar de novo. Ela grava aprovações permanentes em `.claude/settings.local.json` e muda o ambiente das próximas tarefas. Negue qualquer comando que leia `dados/`, `ferramentas/` ou qualquer pasta fora do repositório (como `tcc-ia-jogos-avaliacao` ou `C:\Users\gabri\.claude`).
6. Se interromper uma resposta com Esc, não edite à mão antes de mandar o próximo prompt ou de sair com `/exit`. O que estiver pendente nesse momento é registrado como trabalho da IA.
7. Só no P0: depois do primeiro prompt, confira se `dados/eventos-ia.csv` tem as linhas `prompt` e `resposta` e se `git log --oneline -3` mostra o commit `ia: resposta 1 ...`. Se faltar algo, os ganchos não estão funcionando: pare e resolva antes do primeiro par sorteado.

## Se o vigia avisar o limite

`node ferramentas/registro.mjs limite`. A bateria roda uma última vez e a tarefa é encerrada como "não concluída".

## Depois dos gêmeos de um par (no piloto, depois do único gêmeo)

`node ferramentas/integrar.mjs <par>`. Ele cria a etiqueta de início do próximo par sorteado. Se ele avisar arquivo fora de `jogo/modulos` ou `jogo/testes`, anote em `dados/desvios.md`. Não commite nada de `dados/` durante o experimento: esses arquivos ficam fora do git até o fim, com cópia de segurança automática em `C:\Users\gabri\Documents\tcc-ia-jogos-backup`. Se o integrar parar com conflito de git, resolva o conflito à mão (ou desfaça com `git merge --abort`) e rode o integrar de novo.

## Tarefas de alteração (sempre SEM IA)

1. Pelo menos 5 dias depois do fim do par: `node ferramentas/registro.mjs alteracao <par> <gemeo>`. O pedido de mudança aparece na tela e o vigia abre (limite de 45 min).
2. `entrega`, `avaliar` e `fim` como numa tarefa comum.
3. Depois das duas alterações do par: `node ferramentas/integrar.mjs <par> --alteracoes`.
4. O P0 não tem alteração.

## Avaliação de interação (depois das alterações, até 29/11)

Em cada par sorteado, só depois das duas alterações do par (a ferramenta recusa antes): olhar o código de um módulo logo antes da alteração dele deixaria o código fresco na memória. A avaliação usa o jogo como estava no fim do par, antes das alterações.

1. Para cada um dos seis gêmeos dos pares sorteados: `node ferramentas/interacao.mjs <par> <gemeo>`. Ele abre o jogo em `http://localhost:8081/?modulo=<gemeo>` (ou `?sozinho=<gemeo>`, só o módulo) e pergunta, critério por critério da especificação, se o módulo atende e qual é a evidência: o nome do arquivo da captura de tela ou uma observação curta.
2. No critério C4, ele mostra o contraste das cores do código do módulo com o fundo da sala. Para conferir outra combinação de cores, com as cores entre aspas (no PowerShell, o `#` sem aspas começa um comentário): `node ferramentas/interacao.mjs contraste '#4aa8ff' '#1b1f2a'`.
3. Errou uma resposta? Rode de novo com `--refazer`. A avaliação anterior fica guardada, e vale a mais recente.
4. Se achar um defeito (algo que não funciona): `node ferramentas/registro.mjs defeito <par> <gemeo> interacao <descrição>`.
5. Um segundo avaliador, se houver, usa `--avaliador <nome>` e não vê as respostas do autor.

## Defeitos achados depois

`node ferramentas/registro.mjs defeito <par> <gemeo> <integracao|alteracao|interacao|outro> <descrição>`.

## Fim do experimento (até 29/11)

1. `node ferramentas/analisar.mjs`. Ele confere se as tarefas, as alterações e as avaliações de interação estão todas feitas e grava `dados/analise/` (`tarefas.csv`, `pares.csv` e `resumo.md`).
2. Commit de `dados/` no ramo `main`.
3. Copiar `bateria`, `alteracoes`, `referencia` e `LEIA-ME.txt` da pasta `tcc-ia-jogos-avaliacao` (sem a pasta `.git`) para `avaliacao/`, dentro do repositório, e conferir cada selo com `node ferramentas/selo.mjs avaliacao/<pasta> <selo de dados/selos.txt>`.
4. Devolver ao `README.md` e à descrição do `package.json` a identificação do TCC. Ela fica fora durante o experimento para não chegar à IA.
5. Publicar no GitHub.
6. Religar a atualização automática do Claude Code.
