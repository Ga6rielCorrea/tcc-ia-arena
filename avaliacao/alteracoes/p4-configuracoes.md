# Mudança: Configurações

Hoje, para tirar o som é preciso apertar a seta para a esquerda várias vezes, e depois não dá para voltar fácil ao volume de antes. Agora a linha do volume deve ter um atalho de mudo.

1. Com a linha do volume selecionada, Enter ou Espaço ligam e desligam o mudo:
   - com o volume maior que 0, o volume atual fica guardado, e o volume vai para 0;
   - com o volume em 0, o volume volta para o valor guardado.
2. Grave o valor guardado em `jogo.armazenamento`, na chave `'volume-antes-do-mudo'`, como um número inteiro (por exemplo, `7`), para valer também depois de recarregar a página. A chave `'configuracoes'` continua como antes.
3. Se não houver nada na chave `'volume-antes-do-mudo'`, ou se o que estiver nela não for um número inteiro de 1 a 10, o volume em 0 volta para 5.
4. Cada mudança feita pelo Enter ou Espaço é gravada na hora, como as das setas, e a linha mostra o valor novo (por exemplo, "> Volume: 0"). As setas continuam funcionando como antes e não mudam o valor guardado. Nas outras linhas, Enter e Espaço continuam sem fazer nada.
