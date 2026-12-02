# Mudança: Patrulheiro

Hoje, o patrulheiro anda sempre a 80 px/s, mesmo com o jogador bem perto dele. Agora ele deve ficar mais perigoso quando o jogador se aproxima.

1. Em cada atualização, se a distância entre o centro do patrulheiro e o centro do jogador for de até 96 px, o patrulheiro anda a 120 px/s naquela atualização. Se a distância for maior que 96 px, ele anda a 80 px/s, como hoje.
2. A regra vale em todos os trechos do caminho, inclusive na volta do último ponto para `rota[0]`. Mais rápido, ele continua parando exatamente em cada ponto, sem passar dele, e a pausa em cada ponto continua de 0,5 s.

Como hoje, o patrulheiro faz tudo isso sozinho, mesmo posto num `mundo` sem `instalar`. O resto continua como está: ele segue a rota em linha reta e tira 1 de vida ao encostar no jogador.
