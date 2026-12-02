# Mudança: Menu principal

Hoje, escolher "Jogar" começa a partida na mesma hora, e quem joga é pego de surpresa. Agora a partida deve começar só depois de uma contagem de 3 segundos, contados pelo tempo do jogo (o `dt` das atualizações).

1. Enter ou Espaço em "Jogar" não chamam mais `jogo.novaPartida()` na hora: eles começam a contagem. O menu continua na tela, com "Jogar" selecionada, e passa a desenhar também, escrito num texto só, "Começa em 3", que vira "Começa em 2" quando passa 1 segundo e "Começa em 1" quando passam 2 segundos.
2. Quando a contagem completa 3 segundos, o menu chama `jogo.novaPartida()`, uma vez só.
3. Durante a contagem, Esc cancela: o texto da contagem some, a partida não começa, e o menu volta ao normal, com "Jogar" selecionada. Fora o Esc, nenhuma tecla faz nada durante a contagem: as setas não mudam a opção, e Enter e Espaço não recomeçam a contagem.

O resto continua como está: "Instruções", "Recordes" e as opções de `jogo.opcoesDoMenu` agem na hora, como antes.
