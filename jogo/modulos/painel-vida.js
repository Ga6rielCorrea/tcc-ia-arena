import { CORES, retangulo, texto } from '../nucleo/desenho.js';

const COR_ALERTA = '#ff5c5c';
const DURACAO_DO_GANHO = 1;
const DURACAO_DA_PERDA = 1;
const QUASE_ZERO = 1e-9;

function descontar(restante, dt) {
  const novo = restante - dt;
  return novo > QUASE_ZERO ? novo : 0;
}

export function criarPainelVida() {
  let pontosAntes = null;
  let vidaAntes = null;
  let ganho = 0;
  let restanteDoGanho = 0;
  let perda = 0;
  let restanteDaPerda = 0;
  return {
    atualizar(dt, mundo) {
      const { pontos, vida } = mundo.jogador;
      restanteDoGanho = descontar(restanteDoGanho, dt);
      restanteDaPerda = descontar(restanteDaPerda, dt);
      if (pontosAntes !== null && pontos > pontosAntes) {
        ganho = pontos - pontosAntes;
        restanteDoGanho = DURACAO_DO_GANHO;
      }
      if (vidaAntes !== null && vida < vidaAntes) {
        perda = vidaAntes - vida;
        restanteDaPerda = DURACAO_DA_PERDA;
      }
      pontosAntes = pontos;
      vidaAntes = vida;
    },
    desenhar(ctx, mundo) {
      const { vida, vidaMaxima, pontos } = mundo.jogador;
      retangulo(ctx, { x: 0, y: 0, largura: 640, altura: 28 }, CORES.painel);
      const vidaBaixa = vida === 1;
      const vidaAparece = !vidaBaixa || Math.floor(mundo.tempoDeSala / 0.25) % 2 === 0;
      if (vidaAparece) texto(ctx, `Vida: ${vida}/${vidaMaxima}`, 8, 8, { cor: vidaBaixa ? COR_ALERTA : CORES.texto });
      texto(ctx, `Pontos: ${pontos}`, 632, 8, { alinhamento: 'right' });
      if (restanteDoGanho > 0) texto(ctx, `+${ganho}`, 600, 34, { tamanho: 14, alinhamento: 'right', cor: CORES.destaque });
      if (restanteDaPerda > 0) {
        retangulo(ctx, { x: 0, y: 26, largura: 640, altura: 2 }, COR_ALERTA);
        texto(ctx, `-${perda}`, 8, 34, { tamanho: 14, cor: COR_ALERTA });
      }
    },
  };
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push((j) => {
    j.mundo.camadasHud.push(criarPainelVida());
  });
}
