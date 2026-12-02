# Mudança: Moeda

Hoje, o bônus vem a cada 5 moedas pegas na partida, por mais que o jogador demore entre uma moeda e outra. Agora o bônus deve premiar quem pega as moedas em sequência, sem longas esperas.

1. Se passarem mais de 4 s (tempo do jogo) entre uma moeda pega e a seguinte, a contagem para o bônus recomeça: a moeda pega depois dessa espera conta como a primeira de uma nova sequência. Com até 4 s entre uma moeda e a seguinte, a sequência continua.
2. O bônus continua o mesmo (mais 50 pontos, com `ganharPontos(mundo, 50)`, e o aviso "Bônus +50" por 2 s, com `mundo.mostrarAviso('Bônus +50', 2)`), mas vem a cada 5 moedas da mesma sequência: na 5ª, na 10ª, na 15ª, e assim por diante.

Por exemplo: o jogador pega 4 moedas seguidas, espera 5 s e pega mais uma. Essa moeda é a 1ª de uma nova sequência e não dá bônus. O bônus só vem quando ele pegar mais 4 moedas, sem passar mais de 4 s entre uma e outra.

Como hoje, a moeda faz tudo isso sozinha, mesmo posta num `mundo` sem `instalar`, e a contagem é da partida: uma partida nova começa do zero. O resto continua como está: cada moeda pega dá 10 pontos, e a moeda vai para outro ponto `'i'`.
