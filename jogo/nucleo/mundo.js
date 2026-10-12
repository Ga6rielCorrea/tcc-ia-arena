import { criarAleatorio } from './aleatorio.js';
import { criarEventos } from './eventos.js';
import { criarJogador, TAMANHO_JOGADOR } from './jogador.js';
import { criarSala, SALA_PADRAO, TAMANHO_BLOCO } from './sala.js';

export function criarMundo({ mapa = SALA_PADRAO, semente = 1 } = {}) {
  const sala = criarSala(mapa);
  const inicio = sala.pontos('J')[0] ?? { x: TAMANHO_BLOCO, y: TAMANHO_BLOCO };
  const folga = (TAMANHO_BLOCO - TAMANHO_JOGADOR) / 2;
  const mundo = {
    sala,
    jogador: criarJogador({ x: inicio.x + folga, y: inicio.y + folga }),
    entidades: [],
    camadasHud: [],
    filtrosDeDano: [],
    modificadoresDeVelocidade: [],
    eventos: criarEventos(),
    aleatorio: criarAleatorio(semente),
    tempoDeSala: 0,
    avisos: [],
    adicionarEntidade(entidade) {
      mundo.entidades.push(entidade);
      return entidade;
    },
    removerEntidade(entidade) {
      const i = mundo.entidades.indexOf(entidade);
      if (i >= 0) mundo.entidades.splice(i, 1);
    },
    contarEntidades(etiqueta) {
      return mundo.entidades.filter((e) => e.etiqueta === etiqueta).length;
    },
    solidos() {
      return [...sala.paredes, ...mundo.entidades.filter((e) => e.solida)];
    },
    mostrarAviso(texto, duracao = 2) {
      mundo.avisos.push({ texto, restante: duracao });
    },
    atualizar(dt, teclado) {
      mundo.tempoDeSala += dt;
      mundo.jogador.atualizar(dt, teclado, mundo);
      for (const entidade of [...mundo.entidades]) entidade.atualizar?.(dt, mundo);
      for (const camada of [...mundo.camadasHud]) camada.atualizar?.(dt, mundo);
      for (const aviso of mundo.avisos) aviso.restante -= dt;
      mundo.avisos = mundo.avisos.filter((a) => a.restante > 0);
    },
  };
  return mundo;
}
