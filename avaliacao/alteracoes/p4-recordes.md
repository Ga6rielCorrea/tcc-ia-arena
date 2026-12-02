# Mudança: Recordes

Hoje, a tela de iniciais sempre começa em "AAA", e quem joga várias vezes precisa escolher as mesmas letras toda vez. Agora ela deve começar com as últimas iniciais gravadas.

1. Cada vez que a tela de iniciais grava um recorde, as iniciais dele passam a ser as "últimas iniciais". Grave as últimas iniciais em `jogo.armazenamento`, na chave `'ultimas-iniciais'`, como um texto de 3 letras (por exemplo, `'BCD'`), para valerem também depois de recarregar a página. A chave `'recordes'` continua como antes.
2. A tela de iniciais começa com as últimas iniciais, e a letra atual continua sendo a primeira. Por exemplo, se o último recorde foi gravado como "BCD", a próxima tela de iniciais começa em "[B]CD", e confirmar as três letras sem mudar nada grava "BCD" de novo. As setas, Enter e Espaço continuam funcionando como antes.
3. Valem as últimas iniciais gravadas, mesmo que esse recorde tenha menos pontos que outros da lista.
4. Se não houver nada na chave `'ultimas-iniciais'` (mesmo que a lista de recordes já tenha recordes), ou se o que estiver nela não for um texto de 3 letras maiúsculas de A a Z, a tela começa em "[A]AA", como hoje.
