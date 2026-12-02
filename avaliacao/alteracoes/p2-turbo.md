# Mudança: Turbo

Hoje, depois de pego, o turbo sai da sala e não volta mais. Agora ele deve voltar depois de um tempo, para o jogador poder usá-lo de novo.

1. 10 s (tempo do jogo) depois de pego, o turbo volta para `mundo.entidades`, no mesmo lugar onde estava, e pode ser pego de novo. O turbo que voltou funciona como antes: pegá-lo deixa o jogador de novo a 256 px/s, por 5 s.
2. Cada turbo conta o seu próprio tempo: se dois turbos foram pegos em momentos diferentes, cada um volta 10 s depois da sua coleta.

Como hoje, o turbo faz tudo isso sozinho, mesmo posto num `mundo` sem `instalar`, e tudo isso é da partida: uma partida nova começa só com o turbo dela. O resto continua como está: o turbo sai da sala ao ser pego, o efeito deixa o jogador a 256 px/s e acaba 5 s depois da coleta, e pegar outro turbo com o efeito ativo recomeça os 5 s, sem somar.
