import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, retangulo, texto } from '../nucleo/desenho.js';
import { TAMANHO_BLOCO } from '../nucleo/sala.js';

const ETIQUETA = 'coracao';
const TAMANHO = 12;
const FOLGA = (TAMANHO_BLOCO - TAMANHO) / 2;
const COR = '#ff5c8a';
const TEMPO_PARA_VOLTAR = 8;
const PONTOS_COM_VIDA_CHEIA = 5;
const VEZES_COM_PONTOS = 3;
const INDICES_DOS_PONTOS = [2, 5];
const DURACAO_DA_DICA = 4;
const DURACAO_DO_BRILHO = 0.5;
const DICA = 'Coração: +1 vida';
const QUASE_ZERO = 1e-9;

const estados = new WeakMap();

export function criarCoracao(x, y) {
  let encostado = false;
  let vezesComPontos = 0;
  const coracao = {
    etiqueta: ETIQUETA,
    coletavel: true,
    x,
    y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const estado = estadoDe(mundo);
      const { jogador } = mundo;
      const encostando = retangulosSeTocam(coracao, jogador);
      const comecouAEncostar = encostando && !encostado;
      encostado = encostando;
      if (!encostando) return;
      if (jogador.vida < jogador.vidaMaxima) {
        encostado = false;
        pegar(coracao, mundo, estado);
      } else if (comecouAEncostar) {
        mundo.mostrarAviso('Vida cheia', 1);
        if (vezesComPontos < VEZES_COM_PONTOS) {
          vezesComPontos += 1;
          mundo.jogador.ganharPontos(mundo, PONTOS_COM_VIDA_CHEIA);
          mundo.mostrarAviso(`+${PONTOS_COM_VIDA_CHEIA} pontos`, 1);
        }
      }
    },
    desenhar(ctx) {
      retangulo(ctx, coracao, COR);
      desenharCruz(ctx, Math.round(coracao.x), Math.round(coracao.y));
    },
  };
  return coracao;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDe(mundo);
    const pontos = mundo.sala.pontos('i');
    for (const ponto of INDICES_DOS_PONTOS.map((i) => pontos[i]).filter(Boolean)) {
      mundo.adicionarEntidade(criarCoracao(ponto.x + FOLGA, ponto.y + FOLGA));
    }
  });
}

function estadoDe(mundo) {
  let estado = estados.get(mundo);
  if (!estado) {
    estado = { dica: DURACAO_DA_DICA, fora: [], brilhos: [] };
    estados.set(mundo, estado);
    mundo.camadasHud.push(criarCamada(estado));
  }
  return estado;
}

function pegar(coracao, mundo, estado) {
  mundo.jogador.curar(mundo, 1);
  mundo.removerEntidade(coracao);
  estado.fora.push({ coracao, volta: mundo.tempoDeSala + TEMPO_PARA_VOLTAR });
  estado.brilhos.push({ x: coracao.x + TAMANHO / 2, y: coracao.y + TAMANHO / 2, tempo: 0 });
}

function trazerDeVolta(estado, mundo) {
  const prontos = estado.fora.filter(({ volta }) => volta - mundo.tempoDeSala <= QUASE_ZERO);
  if (prontos.length === 0) return;
  estado.fora = estado.fora.filter((item) => !prontos.includes(item));
  for (const { coracao } of prontos) mundo.adicionarEntidade(coracao);
}

function criarCamada(estado) {
  return {
    atualizar(dt, mundo) {
      trazerDeVolta(estado, mundo);
      estado.dica = Math.max(0, estado.dica - dt);
      for (const brilho of estado.brilhos) brilho.tempo += dt;
      estado.brilhos = estado.brilhos.filter((b) => b.tempo < DURACAO_DO_BRILHO);
    },
    desenhar(ctx, mundo) {
      const larguraSala = mundo.sala.larguraPx;
      if (estado.dica > 0) {
        for (const coracao of mundo.entidades.filter((e) => e.etiqueta === ETIQUETA)) {
          desenharEtiqueta(ctx, DICA, coracao.x + TAMANHO / 2, coracao.y - 20, CORES.texto, larguraSala);
        }
      }
      for (const brilho of estado.brilhos) desenharBrilho(ctx, brilho, larguraSala);
    },
  };
}

function desenharCruz(ctx, x, y) {
  const meio = TAMANHO / 2;
  ctx.strokeStyle = CORES.fundo;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + meio);
  ctx.lineTo(x + TAMANHO - 2, y + meio);
  ctx.moveTo(x + meio, y + 2);
  ctx.lineTo(x + meio, y + TAMANHO - 2);
  ctx.stroke();
}

function desenharBrilho(ctx, brilho, larguraSala) {
  const progresso = brilho.tempo / DURACAO_DO_BRILHO;
  ctx.strokeStyle = COR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(brilho.x, brilho.y, TAMANHO / 2 + 10 * progresso, 0, Math.PI * 2);
  ctx.stroke();
  desenharEtiqueta(ctx, '+1', brilho.x, brilho.y - 26 - 8 * progresso, COR, larguraSala);
}

function desenharEtiqueta(ctx, conteudo, centroX, topo, cor, larguraSala) {
  ctx.font = '12px monospace';
  const largura = ctx.measureText(conteudo).width + 8;
  const x = Math.min(Math.max(centroX - largura / 2, 0), larguraSala - largura);
  retangulo(ctx, { x, y: topo, largura, altura: 16 }, CORES.painel);
  texto(ctx, conteudo, x + 4, topo + 2, { cor, tamanho: 12 });
}
