import { moverComColisao } from './colisao.js';
import { direcao } from './teclado.js';

export const VELOCIDADE_BASE = 160;
export const TEMPO_INVULNERAVEL = 1;
export const TAMANHO_JOGADOR = 24;

const QUASE_ZERO = 1e-9;

export function criarJogador({ x, y, vidaMaxima = 3 }) {
  const jogador = {
    x,
    y,
    largura: TAMANHO_JOGADOR,
    altura: TAMANHO_JOGADOR,
    velocidadeBase: VELOCIDADE_BASE,
    vida: vidaMaxima,
    vidaMaxima,
    pontos: 0,
    invulneravel: 0,
    olhando: { x: 0, y: 1 },
    velocidadeAtual(mundo) {
      return mundo.modificadoresDeVelocidade.reduce((v, modificador) => v * modificador(jogador, mundo), jogador.velocidadeBase);
    },
    atualizar(dt, teclado, mundo) {
      const restante = jogador.invulneravel - dt;
      jogador.invulneravel = restante > QUASE_ZERO ? restante : 0;
      const d = direcao(teclado);
      if (d.x === 0 && d.y === 0) return;
      jogador.olhando = { x: d.x, y: d.y };
      const fator = d.x !== 0 && d.y !== 0 ? Math.SQRT1_2 : 1;
      const passo = jogador.velocidadeAtual(mundo) * dt * fator;
      const caixa = { x: jogador.x, y: jogador.y, largura: jogador.largura, altura: jogador.altura };
      const r = moverComColisao(caixa, d.x * passo, d.y * passo, mundo.solidos());
      jogador.x = r.x;
      jogador.y = r.y;
    },
    receberDano(mundo, quantidade = 1, origem = null) {
      if (jogador.invulneravel > 0 || jogador.vida <= 0) return 0;
      let restante = quantidade;
      for (const filtro of [...mundo.filtrosDeDano]) {
        restante = filtro(restante, mundo, origem);
        if (restante <= 0) break;
      }
      jogador.invulneravel = TEMPO_INVULNERAVEL;
      if (restante <= 0) {
        mundo.eventos.emitir('dano-evitado', { quantidade, origem });
        return 0;
      }
      jogador.vida = Math.max(0, jogador.vida - restante);
      mundo.eventos.emitir('dano', { quantidade: restante, origem, vida: jogador.vida });
      if (jogador.vida === 0) mundo.eventos.emitir('derrota', {});
      return restante;
    },
    curar(mundo, quantidade = 1) {
      const antes = jogador.vida;
      jogador.vida = Math.min(jogador.vidaMaxima, jogador.vida + quantidade);
      const curado = jogador.vida - antes;
      if (curado > 0) mundo.eventos.emitir('cura', { quantidade: curado, vida: jogador.vida });
      return curado;
    },
    ganharPontos(mundo, quantidade) {
      jogador.pontos += quantidade;
      mundo.eventos.emitir('pontos', { quantidade, total: jogador.pontos });
    },
  };
  return jogador;
}
