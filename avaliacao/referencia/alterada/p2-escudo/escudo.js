import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, retangulo, texto } from '../nucleo/desenho.js';
import { TAMANHO_BLOCO } from '../nucleo/sala.js';

const ETIQUETA = 'escudo';
const TAMANHO = 16;
const FOLGA = (TAMANHO_BLOCO - TAMANHO) / 2;
const COR = '#4aa8ff';
const DURACAO = 5;
const TEMPO_PARA_VOLTAR = 10;
const INDICE_DO_PONTO = 3;
const ULTIMO_SEGUNDO = 1;
const RAIO_DA_BOLHA = 18;
const DURACAO_DA_DICA = 4;
const DURACAO_DO_EFEITO = 0.6;
const DICA = 'Escudo: bloqueia 1 dano';
const QUASE_ZERO = 1e-9;

const estados = new WeakMap();

export function criarEscudo(x, y) {
  const escudo = {
    etiqueta: ETIQUETA,
    coletavel: true,
    x,
    y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const estado = estadoDe(mundo);
      if (!retangulosSeTocam(escudo, mundo.jogador)) return;
      mundo.removerEntidade(escudo);
      estado.fora.push({ escudo, volta: mundo.tempoDeSala + TEMPO_PARA_VOLTAR });
      estado.ate = mundo.tempoDeSala + DURACAO;
      estado.efeitos.push({ texto: 'Escudo!', cor: COR, tempo: 0 });
    },
    desenhar(ctx) {
      retangulo(ctx, escudo, COR);
      desenharSimbolo(ctx, Math.round(escudo.x), Math.round(escudo.y));
    },
  };
  return escudo;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDe(mundo);
    const ponto = mundo.sala.pontos('i')[INDICE_DO_PONTO];
    if (ponto) mundo.adicionarEntidade(criarEscudo(ponto.x + FOLGA, ponto.y + FOLGA));
  });
}

function estadoDe(mundo) {
  let estado = estados.get(mundo);
  if (!estado) {
    estado = { ate: null, dica: DURACAO_DA_DICA, efeitos: [], fora: [] };
    estados.set(mundo, estado);
    mundo.filtrosDeDano.push((quantidade) => anularDano(estado, quantidade, mundo));
    mundo.camadasHud.push(criarCamada(estado));
  }
  return estado;
}

function tempoRestante(estado, mundo) {
  return estado.ate === null ? 0 : estado.ate - mundo.tempoDeSala;
}

function protegido(estado, mundo) {
  return tempoRestante(estado, mundo) > QUASE_ZERO;
}

function anularDano(estado, quantidade, mundo) {
  if (quantidade <= 0 || !protegido(estado, mundo)) return quantidade;
  estado.ate = null;
  estado.efeitos.push({ texto: 'Bloqueado!', cor: CORES.texto, tempo: 0 });
  return 0;
}

function trazerDeVolta(estado, mundo) {
  const prontos = estado.fora.filter(({ volta }) => volta - mundo.tempoDeSala <= QUASE_ZERO);
  if (prontos.length === 0) return;
  estado.fora = estado.fora.filter((item) => !prontos.includes(item));
  for (const { escudo } of prontos) mundo.adicionarEntidade(escudo);
}

function criarCamada(estado) {
  return {
    atualizar(dt, mundo) {
      trazerDeVolta(estado, mundo);
      if (estado.ate !== null && !protegido(estado, mundo)) estado.ate = null;
      estado.dica = Math.max(0, estado.dica - dt);
      for (const efeito of estado.efeitos) efeito.tempo += dt;
      estado.efeitos = estado.efeitos.filter((e) => e.tempo < DURACAO_DO_EFEITO);
    },
    desenhar(ctx, mundo) {
      const { jogador } = mundo;
      const larguraSala = mundo.sala.larguraPx;
      if (bolhaVisivel(tempoRestante(estado, mundo))) desenharAnel(ctx, jogador, RAIO_DA_BOLHA, COR);
      if (estado.dica > 0) {
        for (const escudo of mundo.entidades.filter((e) => e.etiqueta === ETIQUETA)) {
          desenharEtiqueta(ctx, DICA, escudo.x + TAMANHO / 2, escudo.y - 20, CORES.texto, larguraSala);
        }
      }
      for (const efeito of estado.efeitos) desenharEfeito(ctx, efeito, jogador, larguraSala);
    },
  };
}

function bolhaVisivel(restante) {
  if (restante <= QUASE_ZERO) return false;
  return restante > ULTIMO_SEGUNDO || Math.floor(restante * 8) % 2 === 0;
}

function desenharSimbolo(ctx, x, y) {
  ctx.strokeStyle = CORES.fundo;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 3);
  ctx.lineTo(x + 12, y + 3);
  ctx.lineTo(x + 12, y + 8);
  ctx.lineTo(x + 8, y + 13);
  ctx.lineTo(x + 4, y + 8);
  ctx.closePath();
  ctx.stroke();
}

function desenharAnel(ctx, jogador, raio, cor) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(jogador.x + jogador.largura / 2, jogador.y + jogador.altura / 2, raio, 0, Math.PI * 2);
  ctx.stroke();
}

function desenharEfeito(ctx, efeito, jogador, larguraSala) {
  const progresso = efeito.tempo / DURACAO_DO_EFEITO;
  desenharAnel(ctx, jogador, RAIO_DA_BOLHA + 14 * progresso, efeito.cor);
  desenharEtiqueta(ctx, efeito.texto, jogador.x + jogador.largura / 2, jogador.y - 22 - 8 * progresso, efeito.cor, larguraSala);
}

function desenharEtiqueta(ctx, conteudo, centroX, topo, cor, larguraSala) {
  ctx.font = '12px monospace';
  const largura = ctx.measureText(conteudo).width + 8;
  const x = Math.min(Math.max(centroX - largura / 2, 0), larguraSala - largura);
  retangulo(ctx, { x, y: topo, largura, altura: 16 }, CORES.painel);
  texto(ctx, conteudo, x + 4, topo + 2, { cor, tamanho: 12 });
}
