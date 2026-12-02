# Mudança: Alavancas e grades

As alavancas passam a emperrar depois de muito uso.

1. **Limite de trocas.** Cada alavanca troca de estado no máximo 3 vezes (desligada → ligada → desligada → ligada). Depois da 3ª troca, ela emperra: fica ligada até a partida acabar, e as grades do grupo dela seguem esse estado, como antes.
2. **Aviso.** Quando o jogador começa a encostar numa alavanca emperrada, ela não troca e aparece o aviso "Alavanca emperrada" por 1,5 s, com `mundo.mostrarAviso`. Ficar encostado não repete o aviso.
3. **Cada uma por si.** Cada alavanca conta as próprias trocas: uma alavanca emperrada não muda nada nas outras.

Como as outras regras da alavanca, esta também vale para uma alavanca posta sozinha num `mundo` com `mundo.adicionarEntidade`, mesmo sem `instalar`. As funções exportadas continuam as mesmas, e o resto não muda.
