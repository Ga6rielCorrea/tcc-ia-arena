# Mudança: Escudo

Hoje, depois de pego, o escudo sai da sala e não volta mais. Agora ele deve voltar depois de um tempo, para o jogador poder usá-lo de novo.

1. 10 s (tempo do jogo) depois de pego, o escudo volta para `mundo.entidades`, no mesmo lugar onde estava, e pode ser pego de novo. O escudo que voltou funciona como antes: pegá-lo dá de novo a proteção contra um dano, por até 5 s.
2. Cada escudo conta o seu próprio tempo: se dois escudos foram pegos em momentos diferentes, cada um volta 10 s depois da sua coleta.

Como hoje, o escudo faz tudo isso sozinho, mesmo posto num `mundo` sem `instalar`, e tudo isso é da partida: uma partida nova começa só com o escudo dela. O resto continua como está: o escudo sai da sala ao ser pego, a proteção anula um dano só e acaba 5 s depois da coleta, e pegar outro escudo com a proteção ativa recomeça os 5 s.
