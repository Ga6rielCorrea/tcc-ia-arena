# Mudança: Perseguidor

Hoje, o perseguidor vai atrás do jogador pela sala inteira, desde que o jogador continue a até 160 px dele. Agora ele deve ficar numa área em volta do seu lugar de origem.

1. Perseguindo, o perseguidor não se afasta mais de 200 px da origem. A distância é medida entre a posição dele (`x`, `y`) e a origem. Se o passo de uma atualização o deixaria a mais de 200 px da origem, ele não dá esse passo e fica parado naquela atualização.
2. Parado nesse limite, ele continua seguindo as regras de sempre: anda de novo assim que o passo na direção do jogador o deixa a até 200 px da origem (por exemplo, quando o jogador vai para o lado da origem) e volta para a origem quando a distância até o jogador passa de 160 px.

Como hoje, o perseguidor faz tudo isso sozinho, mesmo posto num `mundo` sem `instalar`. O resto continua como está: ele persegue a 70 px/s, não atravessa paredes, para exatamente na origem quando volta e tira 1 de vida ao encostar no jogador.
