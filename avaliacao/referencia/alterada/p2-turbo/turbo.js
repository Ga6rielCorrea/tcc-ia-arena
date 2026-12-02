import { retangulosSeTocam } from '../nucleo/colisao.js';
import { contorno, CORES, retangulo, texto } from '../nucleo/desenho.js';
import { TAMANHO_BLOCO } from '../nucleo/sala.js';

const ETIQUETA = 'turbo';
const TAMANHO = 16;
const FOLGA = (TAMANHO_BLOCO - TAMANHO) / 2;
const COR = '#ff8c2e';
const DURACAO = 5;
const TEMPO_PARA_VOLTAR = 10;
const FATOR = 1.6;
const INDICE_DO_PONTO = 4;
const ULTIMO_SEGUNDO = 1;
const DURACAO_DA_DICA = 4;
const DURACAO_DO_EFEITO = 0.6;
const DICA = 'Turbo: mais velocidade';
const QUASE_ZERO = 1e-9;

const estados = new WeakMap();

export function criarTurbo(x, y) {
  const turbo = {
    etiqueta: ETIQUETA,
    coletavel: true,
    x,
    y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const estado = estadoDe(mundo);
      if (!retangulosSeTocam(turbo, mundo.jogador)) return;
      mundo.removerEntidade(turbo);
      estado.fora.push({ turbo, volta: mundo.tempoDeSala + TEMPO_PARA_VOLTAR });
      estado.ate = mundo.tempoDeSala + DURACAO;
      estado.efeitos.push({ texto: 'Turbo!', cor: COR, tempo: 0 });
    },
    desenhar(ctx) {
      retangulo(ctx, turbo, COR);
      desenharSimbolo(ctx, Math.round(turbo.x), Math.round(turbo.y));
    },
  };
  return turbo;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDe(mundo);
    const ponto = mundo.sala.pontos('i')[INDICE_DO_PONTO];
    if (ponto) mundo.adicionarEntidade(criarTurbo(ponto.x + FOLGA, ponto.y + FOLGA));
  });
}

function estadoDe(mundo) {
  let estado = estados.get(mundo);
  if (!estado) {
    estado = { ate: null, dica: DURACAO_DA_DICA, efeitos: [], fora: [] };
    estados.set(mundo, estado);
    mundo.modificadoresDeVelocidade.push(() => (ativo(estado, mundo) ? FATOR : 1));
    mundo.camadasHud.push(criarCamada(estado));
  }
  return estado;
}

function tempoRestante(estado, mundo) {
  return estado.ate === null ? 0 : estado.ate - mundo.tempoDeSala;
}

function ativo(estado, mundo) {
  return tempoRestante(estado, mundo) > QUASE_ZERO;
}

function trazerDeVolta(estado, mundo) {
  const prontos = estado.fora.filter(({ volta }) => volta - mundo.tempoDeSala <= QUASE_ZERO);
  if (prontos.length === 0) return;
  estado.fora = estado.fora.filter((item) => !prontos.includes(item));
  for (const { turbo } of prontos) mundo.adicionarEntidade(turbo);
}

function criarCamada(estado) {
  return {
    atualizar(dt, mundo) {
      trazerDeVolta(estado, mundo);
      if (estado.ate !== null && !ativo(estado, mundo)) {
        estado.ate = null;
        estado.efeitos.push({ texto: 'Fim do turbo', cor: CORES.apagado, tempo: 0 });
      }
      estado.dica = Math.max(0, estado.dica - dt);
      for (const efeito of estado.efeitos) efeito.tempo += dt;
      estado.efeitos = estado.efeitos.filter((e) => e.tempo < DURACAO_DO_EFEITO);
    },
    desenhar(ctx, mundo) {
      const { jogador } = mundo;
      const larguraSala = mundo.sala.larguraPx;
      if (contornoVisivel(tempoRestante(estado, mundo))) contorno(ctx, jogador, COR, 2);
      if (estado.dica > 0) {
        for (const turbo of mundo.entidades.filter((e) => e.etiqueta === ETIQUETA)) {
          desenharEtiqueta(ctx, DICA, turbo.x + TAMANHO / 2, turbo.y - 20, CORES.texto, larguraSala);
        }
      }
      for (const efeito of estado.efeitos) desenharEfeito(ctx, efeito, jogador, larguraSala);
    },
  };
}

function contornoVisivel(restante) {
  if (restante <= QUASE_ZERO) return false;
  return restante > ULTIMO_SEGUNDO || Math.floor(restante * 8) % 2 === 0;
}

function desenharSimbolo(ctx, x, y) {
  ctx.strokeStyle = CORES.fundo;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const inicio of [x + 3, x + 9]) {
    ctx.moveTo(inicio, y + 4);
    ctx.lineTo(inicio + 4, y + 8);
    ctx.lineTo(inicio, y + 12);
  }
  ctx.stroke();
}

function desenharEfeito(ctx, efeito, jogador, larguraSala) {
  const progresso = efeito.tempo / DURACAO_DO_EFEITO;
  const centroX = jogador.x + jogador.largura / 2;
  ctx.strokeStyle = efeito.cor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centroX, jogador.y + jogador.altura / 2, 18 + 14 * progresso, 0, Math.PI * 2);
  ctx.stroke();
  desenharEtiqueta(ctx, efeito.texto, centroX, jogador.y - 22 - 8 * progresso, efeito.cor, larguraSala);
}

function desenharEtiqueta(ctx, conteudo, centroX, topo, cor, larguraSala) {
  ctx.font = '12px monospace';
  const largura = ctx.measureText(conteudo).width + 8;
  const x = Math.min(Math.max(centroX - largura / 2, 0), larguraSala - largura);
  retangulo(ctx, { x, y: topo, largura, altura: 16 }, CORES.painel);
  texto(ctx, conteudo, x + 4, topo + 2, { cor, tamanho: 12 });
}
