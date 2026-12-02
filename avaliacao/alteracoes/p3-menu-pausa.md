# Mudança: Menu de pausa

Hoje, responder "Sim" na pergunta de "Reiniciar sala" recomeça a sala na mesma hora, e quem joga é pego de surpresa. Agora a sala deve recomeçar só depois de uma contagem de 3 segundos, contados pelo tempo do jogo (o `dt` das atualizações).

1. Enter ou Espaço em "Sim", na pergunta de "Reiniciar sala", não chamam mais `jogo.novaPartida()` na hora: eles começam a contagem. A pergunta "Tem certeza?" some, o menu continua na tela, por cima da partida parada, e passa a desenhar, escrito num texto só, "Reinicia em 3", que vira "Reinicia em 2" quando passa 1 segundo e "Reinicia em 1" quando passam 2 segundos.
2. Quando a contagem completa 3 segundos, o menu chama `jogo.novaPartida()`, uma vez só.
3. Durante a contagem, Esc cancela: o texto da contagem some, a sala não recomeça, e o menu volta às opções da pausa, com "Reiniciar sala" selecionada. Fora o Esc, nenhuma tecla faz nada durante a contagem: as setas não mudam nada, e Enter e Espaço não recomeçam a contagem.

O resto continua como está: "Continuar" fecha o menu na hora, e "Sim" na pergunta de "Sair para o menu" volta ao início na hora, como antes.
