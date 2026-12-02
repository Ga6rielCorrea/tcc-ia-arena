import { CORES, retangulo, texto } from '../nucleo/desenho.js';

const FAIXA = { x: 0, y: 452, largura: 640, altura: 28 };
const COR_DE_ALERTA = '#ff5c5c';
const INICIO_DO_ALERTA = 60;
const DURACAO_DA_VARIACAO = 1;
const FOLGA = 1e-9;
const LEGENDA = 'Tempo à esquerda, itens à direita';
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

function doisDigitos(numero) {
  return String(numero).padStart(2, '0');
}

function comSinal(numero) {
  return numero > 0 ? `+${numero}` : String(numero);
}

function contarItens(mundo) {
  return mundo.entidades.filter((entidade) => entidade.coletavel === true).length;
}

function desenharTempo(ctx, tempoDeSala) {
  const segundos = Math.floor(tempoDeSala + FOLGA);
  const conteudo = `Tempo: ${doisDigitos(Math.floor(segundos / 60))}:${doisDigitos(segundos % 60)}`;
  if (segundos < INICIO_DO_ALERTA) texto(ctx, conteudo, 8, 458);
  else if (Math.floor(tempoDeSala / 0.25) % 2 === 0) texto(ctx, conteudo, 8, 458, { cor: COR_DE_ALERTA });
}

export function criarPainelTempo() {
  const mudanca = criarVariacao();
  let itensAnteriores = null;
  let tempoDaCamada = 0;
  let lugarInicial = null;
  let jogadorAndou = false;
  return {
    atualizar(dt, mundo) {
      const itens = contarItens(mundo);
      const { x, y } = mundo.jogador;
      mudanca.passar(dt);
      if (itensAnteriores !== null && itens !== itensAnteriores) mudanca.mostrar(itens - itensAnteriores);
      if (itensAnteriores !== null) tempoDaCamada += dt;
      if (!lugarInicial) lugarInicial = { x, y };
      else if (x !== lugarInicial.x || y !== lugarInicial.y) jogadorAndou = true;
      itensAnteriores = itens;
    },
    desenhar(ctx, mundo) {
      retangulo(ctx, FAIXA, CORES.painel);
      desenharTempo(ctx, mundo.tempoDeSala);
      texto(ctx, `Itens: ${contarItens(mundo)}`, 632, 458, { alinhamento: 'right' });
      if (mudanca.visivel) texto(ctx, comSinal(mudanca.valor), 600, 432, { cor: CORES.destaque, tamanho: 14, alinhamento: 'right' });
      if (!jogadorAndou && tempoDaCamada + FOLGA < DURACAO_DA_LEGENDA && Math.floor(mundo.tempoDeSala + FOLGA) < INICIO_DO_ALERTA) texto(ctx, LEGENDA, 320, 432, { cor: CORES.apagado, tamanho: 14, alinhamento: 'center' });
    },
  };
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    mundo.camadasHud.push(criarPainelTempo());
  });
}
