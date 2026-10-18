# Registro de desvios do protocolo

Toda mudança no protocolo depois do pré-registro é anotada aqui, com data, motivo e impacto na análise. Nada é apagado: um desvio corrigido ganha uma linha nova.

| Data | O que mudou | Motivo | Impacto na análise |
|---|---|---|---|
| 18/10/2026 | Calendário (Seções 2 e 13): o piloto passa de 15 a 18/10 para 22 a 25/10; revisão do material, estimativas, sorteio e pré-registro de 20 a 22/10; P1 a P6 de 26/10 a 22/11, com semanas de um ou dois pares. | A preparação dos materiais (especificações, bateria e pedidos de alteração) atrasou. | Menos dias entre os pares, e as alterações dos últimos pares ficam mais perto de 29/11. As medidas e a análise não mudam. |
| 18/10/2026 | Pré-registro (cabeçalho e Seção 10): o protocolo, commitado em 04/10 (283d7a9), não foi publicado no GitHub antes do código da base; ele vai ao GitHub no pré-registro, junto com o resto, antes do piloto. | O repositório no GitHub ainda não tinha sido criado. | Nenhum na comparação: a base fica fora dela, e o histórico do git mostra o commit do protocolo antes dos da base. |
| 18/10/2026 | Seção 12: os pedidos de alteração e os testes atualizados não são revisados pelo autor, e sim por um agente de IA separado. | Os pedidos precisam ficar lacrados até a tarefa de alteração de cada módulo; se o autor os lesse, programaria os módulos já pensando na mudança. | A favor da validade da medida de manutenibilidade. A revisão humana dos pedidos fica de fora e entra nas limitações. |
| 18/10/2026 | Acréscimo às Seções 4.6 e 10: implementações de referência e mutantes, lacrados, feitos por agentes de IA só para validar a bateria e os pedidos de alteração. Entram nos selos e são publicados no fim. | Garantir que a bateria aceita uma implementação correta feita só com a especificação e que cada requisito tem algum teste que falha quando ele é quebrado. | Nenhum na comparação; reforça a validade dos instrumentos. |
