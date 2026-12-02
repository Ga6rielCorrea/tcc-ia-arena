# Mudança: Painel de tempo

Quem joga pela primeira vez não sabe o que cada texto do painel mostra. No começo, o painel passa a se explicar.

1. **Legenda.** Nos 3 primeiros segundos da camada, contados a partir da primeira atualização dela, a camada também escreve a legenda "Tempo à esquerda, itens à direita" logo acima da faixa do painel, sobre o chão da sala: x = 320, y = 432, centralizada (`textAlign` igual a `'center'`), tamanho 14, cor `CORES.apagado`. Depois desses 3 s, a legenda não aparece mais.
2. **O alerta vem antes.** A partir de 60 s de sala (o alerta do Requisito 4), a legenda não aparece, mesmo dentro dos 3 s. Isso vale também quando os 60 s chegam no meio dos 3 s.
3. **Some quando o jogador anda.** A camada guarda o lugar em que o jogador estava na primeira atualização dela. Assim que ele sai desse lugar (`x` ou `y` diferente), a legenda some e não volta mais, nem se ele voltar para o mesmo lugar.

A camada continua funcionando sozinha, também nestas regras: posta em `mundo.camadasHud` de um `mundo` qualquer, mesmo sem `instalar`, ela mostra a legenda. As funções exportadas continuam as mesmas, e o resto do painel não muda.
