import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, retangulo, texto } from '../nucleo/desenho.js';
import { TAMANHO_BLOCO } from '../nucleo/sala.js';

const ETIQUETA = 'moeda';
const TAMANHO = 12;
const RAIO = TAMANHO / 2;
const FOLGA = (TAMANHO_BLOCO - TAMANHO) / 2;
const COR = '#ffd23f';
const PONTOS_POR_MOEDA = 10;
const MOEDAS_POR_BONUS = 5;
const PONTOS_DO_BONUS = 50;
const ESPERA_MAXIMA_NA_SEQUENCIA = 4;
const DURACAO_DA_DICA = 4;
const DURACAO_DO_BRILHO = 0.5;
const DICA = `Moeda: +${PONTOS_POR_MOEDA} pontos`;

const estados = new WeakMap();

export function criarMoeda(x, y) {
  const moeda = {
    etiqueta: ETIQUETA,
    coletavel: true,
    x,
    y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const estado = estadoDe(mundo);
      if (retangulosSeTocam(moeda, mundo.jogador)) pegar(moeda, mundo, estado);
    },
    desenhar(ctx) {
      ctx.fillStyle = COR;
      ctx.beginPath();
      ctx.arc(moeda.x + RAIO, moeda.y + RAIO, RAIO, 0, Math.PI * 2);
      ctx.fill();
    },
  };
  return moeda;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDe(mundo);
    const ponto = mundo.aleatorio.escolher(mundo.sala.pontos('i'));
    if (ponto) mundo.adicionarEntidade(criarMoeda(ponto.x + FOLGA, ponto.y + FOLGA));
  });
}

function estadoDe(mundo) {
  let estado = estados.get(mundo);
  if (!estado) {
    estado = { pegas: 0, ultimaPega: null, dica: DURACAO_DA_DICA, brilhos: [] };
    estados.set(mundo, estado);
    mundo.camadasHud.push(criarCamada(estado));
  }
  return estado;
}

function pegar(moeda, mundo, estado) {
  mundo.jogador.ganharPontos(mundo, PONTOS_POR_MOEDA);
  estado.brilhos.push({ x: moeda.x + RAIO, y: moeda.y + RAIO, tempo: 0 });
  estado.dica = 0;
  mudarDeLugar(moeda, mundo);
  if (estado.ultimaPega !== null && mundo.tempoDeSala - estado.ultimaPega > ESPERA_MAXIMA_NA_SEQUENCIA) estado.pegas = 0;
  estado.ultimaPega = mundo.tempoDeSala;
  estado.pegas += 1;
  if (estado.pegas % MOEDAS_POR_BONUS === 0) {
    mundo.jogador.ganharPontos(mundo, PONTOS_DO_BONUS);
    mundo.mostrarAviso(`Bônus +${PONTOS_DO_BONUS}`, 2);
  }
}

function mudarDeLugar(moeda, mundo) {
  const coluna = Math.floor((moeda.x + RAIO) / TAMANHO_BLOCO);
  const linha = Math.floor((moeda.y + RAIO) / TAMANHO_BLOCO);
  const outros = mundo.sala.pontos('i').filter((p) => p.coluna !== coluna || p.linha !== linha);
  const ponto = mundo.aleatorio.escolher(outros);
  if (!ponto) return;
  moeda.x = ponto.x + FOLGA;
  moeda.y = ponto.y + FOLGA;
}

function criarCamada(estado) {
  return {
    atualizar(dt) {
      estado.dica = Math.max(0, estado.dica - dt);
      for (const brilho of estado.brilhos) brilho.tempo += dt;
      estado.brilhos = estado.brilhos.filter((b) => b.tempo < DURACAO_DO_BRILHO);
    },
    desenhar(ctx, mundo) {
      const larguraSala = mundo.sala.larguraPx;
      if (estado.dica > 0) {
        for (const moeda of mundo.entidades.filter((e) => e.etiqueta === ETIQUETA)) {
          desenharEtiqueta(ctx, DICA, moeda.x + RAIO, moeda.y - 20, CORES.texto, larguraSala);
        }
      }
      for (const brilho of estado.brilhos) desenharBrilho(ctx, brilho, larguraSala);
    },
  };
}

function desenharBrilho(ctx, brilho, larguraSala) {
  const progresso = brilho.tempo / DURACAO_DO_BRILHO;
  ctx.strokeStyle = COR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(brilho.x, brilho.y, RAIO + 10 * progresso, 0, Math.PI * 2);
  ctx.stroke();
  desenharEtiqueta(ctx, `+${PONTOS_POR_MOEDA}`, brilho.x, brilho.y - 26 - 8 * progresso, COR, larguraSala);
}

function desenharEtiqueta(ctx, conteudo, centroX, topo, cor, larguraSala) {
  ctx.font = '12px monospace';
  const largura = ctx.measureText(conteudo).width + 8;
  const x = Math.min(Math.max(centroX - largura / 2, 0), larguraSala - largura);
  retangulo(ctx, { x, y: topo, largura, altura: 16 }, CORES.painel);
  texto(ctx, conteudo, x + 4, topo + 2, { cor, tamanho: 12 });
}
