# Mudança: Chaves e portas

O jogador passa a carregar uma chave por vez.

1. **Uma chave por vez.** Se o jogador já tem uma chave guardada e a caixa dele toca a caixa de outra chave, essa outra chave não é pega: ela continua em `mundo.entidades`, no mesmo lugar, e a chave que ele já tinha continua com ele.
2. **Aviso.** Nesse caso, a cada vez que o jogador começa a encostar na chave, aparece o aviso "Você já tem uma chave" por 1,5 s, com `mundo.mostrarAviso`. Ficar encostado não repete o aviso.
3. **Depois de usar.** Quando ele gasta a chave numa porta, volta a poder pegar outra chave, como antes.

Como as outras regras da chave, esta também vale para uma chave posta sozinha num `mundo` com `mundo.adicionarEntidade`, mesmo sem `instalar`. As funções exportadas continuam as mesmas, e o resto não muda.
