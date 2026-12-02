import { criarArmazenamentoEmMemoria } from './armazenamento.js';
import { criarCenaJogo } from './cena-jogo.js';
import { criarGerenciadorDeCenas } from './cenas.js';
import { criarMundo } from './mundo.js';
import { SALA_PADRAO } from './sala.js';
import { criarTeclado } from './teclado.js';
import { criarTelaTexto } from './tela-texto.js';

export function criarJogo({ mapa = SALA_PADRAO, semente = 1, armazenamento = criarArmazenamentoEmMemoria() } = {}) {
  const teclado = criarTeclado();
  const cenas = criarGerenciadorDeCenas();
  const jogo = {
    teclado,
    cenas,
    armazenamento,
    mapa,
    semente,
    mundo: null,
    aoNovaPartida: [],
    aoFimDePartida: [],
    criarCenaInicial: null,
    aoPedirPausa: null,
    criarTelaTexto,
    novaPartida() {
      const mundo = criarMundo({ mapa: jogo.mapa, semente: jogo.semente });
      jogo.mundo = mundo;
      mundo.eventos.ouvir('derrota', () => jogo.encerrarPartida('derrota'));
      for (const preparar of jogo.aoNovaPartida) preparar(jogo);
      const pedirPausa = () => {
        if (!jogo.aoPedirPausa) return false;
        jogo.aoPedirPausa(jogo);
        return true;
      };
      cenas.trocar(criarCenaJogo(mundo, { aoPedirPausa: pedirPausa }));
      return mundo;
    },
    encerrarPartida(resultado) {
      for (const tratar of jogo.aoFimDePartida) {
        const cena = tratar(jogo, resultado);
        if (cena) {
          cenas.trocar(cena);
          return;
        }
      }
      cenas.trocar(criarTelaTexto({
        titulo: 'Fim de jogo',
        linhas: [`Pontos: ${jogo.mundo?.jogador.pontos ?? 0}`],
        aoVoltar: () => jogo.voltarAoInicio(),
      }));
    },
    iniciar() {
      if (jogo.criarCenaInicial) cenas.trocar(jogo.criarCenaInicial(jogo));
      else jogo.novaPartida();
    },
    voltarAoInicio() {
      jogo.iniciar();
    },
    instalar(modulo) {
      if (typeof modulo?.instalar !== 'function') throw new Error('o módulo precisa exportar a função instalar(jogo)');
      modulo.instalar(jogo);
    },
    atualizar(dt) {
      cenas.atualizar(dt, teclado);
      teclado.fimDoQuadro();
    },
    desenhar(ctx) {
      cenas.desenhar(ctx);
    },
  };
  return jogo;
}
