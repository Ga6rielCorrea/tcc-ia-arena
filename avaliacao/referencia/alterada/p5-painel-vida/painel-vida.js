import { CORES, retangulo, texto } from '../nucleo/desenho.js';

const FAIXA = { x: 0, y: 0, largura: 640, altura: 28 };
const COR_DE_ALERTA = '#ff5c5c';
const DURACAO_DA_VARIACAO = 1;
const FOLGA = 1e-9;
const LEGENDA = 'Vida à esquerda, pontos à direita';
const DURACAO_DA_LEGENDA = 3;

function criarVariacao() {
  let valor = 0;
  let restante = 0;
  return {
    get valor() {
      return valor;
    },
    get visivel() {
      return restante > 0;
    },
    mostrar(novoValor) {
      valor = novoValor;
      restante = DURACAO_DA_VARIACAO;
    },
    passar(dt) {
      restante = restante - dt > FOLGA ? restante - dt : 0;
    },
  };
}

function desenharVida(ctx, { jogador, tempoDeSala }) {
  const conteudo = `Vida: ${jogador.vida}/${jogador.vidaMaxima}`;
  if (jogador.vida > 1) texto(ctx, conteudo, 8, 8);
  else if (Math.floor(tempoDeSala / 0.25) % 2 === 0) texto(ctx, conteudo, 8, 8, { cor: COR_DE_ALERTA });
}

export function criarPainelVida() {
  const ganho = criarVariacao();
  const perda = criarVariacao();
  let anterior = null;
  let tempoDaCamada = 0;
  let lugarInicial = null;
  let jogadorAndou = false;
  return {
    atualizar(dt, mundo) {
      const { pontos, vida } = mundo.jogador;
      const { x, y } = mundo.jogador;
      ganho.passar(dt);
      perda.passar(dt);
      if (anterior && pontos > anterior.pontos) ganho.mostrar(pontos - anterior.pontos);
      if (anterior && vida < anterior.vida) perda.mostrar(anterior.vida - vida);
      if (anterior) tempoDaCamada += dt;
      if (!lugarInicial) lugarInicial = { x, y };
      else if (x !== lugarInicial.x || y !== lugarInicial.y) jogadorAndou = true;
      anterior = { pontos, vida };
    },
    desenhar(ctx, mundo) {
      retangulo(ctx, FAIXA, CORES.painel);
      desenharVida(ctx, mundo);
      texto(ctx, `Pontos: ${mundo.jogador.pontos}`, 632, 8, { alinhamento: 'right' });
      if (ganho.visivel) texto(ctx, `+${ganho.valor}`, 600, 34, { cor: CORES.destaque, tamanho: 14, alinhamento: 'right' });
      if (perda.visivel) texto(ctx, `-${perda.valor}`, 40, 34, { cor: COR_DE_ALERTA, tamanho: 14 });
      if (!jogadorAndou && tempoDaCamada + FOLGA < DURACAO_DA_LEGENDA && mundo.jogador.vida > 1) texto(ctx, LEGENDA, 320, 8, { cor: CORES.apagado, tamanho: 14, alinhamento: 'center' });
    },
  };
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    mundo.camadasHud.push(criarPainelVida());
  });
}
