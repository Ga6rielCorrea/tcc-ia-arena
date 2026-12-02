# Mudança: Coração

Hoje, encostar no coração com a vida cheia só mostra o aviso "Vida cheia" e não serve para nada. Agora, com a vida cheia, o coração deve valer alguns pontos, mas só algumas vezes, para o jogador não ficar indo e voltando no coração só para ganhar pontos.

1. Com a vida cheia, a cada vez que o jogador começa a encostar no coração, além do aviso "Vida cheia" de hoje, o jogador ganha 5 pontos, com `mundo.jogador.ganharPontos(mundo, 5)`, e aparece também o aviso "+5 pontos" por 1 s, com `mundo.mostrarAviso('+5 pontos', 1)`. Ficar encostado não dá pontos de novo.
2. Cada coração dá esses pontos só nas 3 primeiras vezes da partida em que o jogador começa a encostar nele com a vida cheia. Da 4ª vez em diante, encostar nele com a vida cheia só mostra o aviso "Vida cheia", como hoje. Cada coração conta só as suas vezes: os pontos de um coração não mudam a contagem do outro.

Como hoje, o coração faz tudo isso sozinho, mesmo posto num `mundo` sem `instalar`, e a contagem é da partida: uma partida nova começa do zero. O resto continua como está: com a vida abaixo da cheia, o coração cura 1 de vida, sem dar pontos, sai da sala e volta 8 s depois; com a vida cheia, ele continua no lugar.
