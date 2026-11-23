import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, texto } from '../nucleo/desenho.js';
import { TAMANHO_BLOCO } from '../nucleo/sala.js';

const TAMANHO = 12;
const RAIO = TAMANHO / 2;
const COR = '#ffd23f';
const PONTOS = 10;
const MOEDAS_POR_BONUS = 5;
const PONTOS_DO_BONUS = 50;
const DURACAO_DO_AVISO = 2;

const DICA = `Moeda: +${PONTOS} pontos`;
const DURACAO_DA_DICA = 8;
const DURACAO_DO_BRILHO = 0.6;
const ALCANCE_DO_BRILHO = 12;
const SUBIDA_DO_GANHO = 8;
const FUNDO_DO_TEXTO = '#0f1117';
const LARGURA_DA_LETRA = 0.6; // largura de um caractere monospace, em fração do tamanho da fonte
const AFASTAMENTO = 6;

// Estado de cada partida, guardado pelo mundo dela: um mundo novo começa do zero.
const partidas = new WeakMap();

export function criarMoeda(x, y) {
  // Sem outro ponto 'i' para onde ir, a moeda continua embaixo do jogador depois de pega;
  // aí ela só vale de novo quando ele sair de cima, e não a cada quadro.
  let presa = false;
  const moeda = {
    etiqueta: 'moeda',
    coletavel: true,
    x,
    y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const partida = partidaDe(mundo, moeda);
      if (!retangulosSeTocam(moeda, mundo.jogador)) {
        presa = false;
        return;
      }
      if (presa) return;
      coletar(moeda, mundo, partida);
      presa = retangulosSeTocam(moeda, mundo.jogador);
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
    const ponto = mundo.aleatorio.escolher(mundo.sala.pontos('i'));
    if (!ponto) return;
    const { x, y } = noCentroDoBloco(ponto);
    const moeda = mundo.adicionarEntidade(criarMoeda(x, y));
    partidaDe(mundo, moeda); // a dica já aparece no primeiro quadro da partida
  });
}

function coletar(moeda, mundo, partida) {
  const de = centroDe(moeda);
  mundo.jogador.ganharPontos(mundo, PONTOS);
  irParaOutroPonto(moeda, mundo);
  partida.brilhos.push({ de, para: centroDe(moeda), restante: DURACAO_DO_BRILHO });
  partida.pegas += 1;
  if (partida.pegas % MOEDAS_POR_BONUS === 0) {
    mundo.jogador.ganharPontos(mundo, PONTOS_DO_BONUS);
    mundo.mostrarAviso(`Bônus +${PONTOS_DO_BONUS}`, DURACAO_DO_AVISO);
  }
}

function irParaOutroPonto(moeda, mundo) {
  const centro = centroDe(moeda);
  const outros = mundo.sala.pontos('i').filter((ponto) => !blocoContem(ponto, centro));
  const ponto = mundo.aleatorio.escolher(outros);
  if (ponto) Object.assign(moeda, noCentroDoBloco(ponto));
}

function blocoContem(ponto, { x, y }) {
  return x >= ponto.x && x < ponto.x + TAMANHO_BLOCO && y >= ponto.y && y < ponto.y + TAMANHO_BLOCO;
}

function noCentroDoBloco(ponto) {
  const folga = (TAMANHO_BLOCO - TAMANHO) / 2;
  return { x: ponto.x + folga, y: ponto.y + folga };
}

function centroDe(moeda) {
  return { x: moeda.x + RAIO, y: moeda.y + RAIO };
}

function partidaDe(mundo, moeda) {
  let partida = partidas.get(mundo);
  if (!partida) {
    partida = { pegas: 0, dica: { moeda, restante: DURACAO_DA_DICA }, brilhos: [] };
    partidas.set(mundo, partida);
    mundo.camadasHud.push(criarCamadaDeRetorno(partida));
  }
  return partida;
}

// Desenhada por cima do jogador: a dica da primeira moeda da partida e o brilho de cada coleta.
function criarCamadaDeRetorno(partida) {
  return {
    atualizar(dt) {
      partida.dica.restante -= dt;
      for (const brilho of partida.brilhos) brilho.restante -= dt;
      partida.brilhos = partida.brilhos.filter((brilho) => brilho.restante > 0);
    },
    desenhar(ctx, mundo) {
      ctx.save();
      for (const brilho of partida.brilhos) desenharBrilho(ctx, brilho, mundo);
      if (partida.pegas === 0 && partida.dica.restante > 0) desenharDica(ctx, partida.dica.moeda, mundo);
      ctx.restore();
    },
  };
}

function desenharBrilho(ctx, brilho, mundo) {
  const avanco = 1 - brilho.restante / DURACAO_DO_BRILHO;
  ctx.strokeStyle = COR;
  ctx.lineWidth = 2;
  anel(ctx, brilho.de, RAIO + ALCANCE_DO_BRILHO * avanco); // abre onde a moeda estava
  anel(ctx, brilho.para, RAIO + ALCANCE_DO_BRILHO * (1 - avanco)); // fecha onde ela apareceu
  const rotulo = rotuloPerto(brilho.de, `+${PONTOS}`, 14, mundo);
  rotulo.y -= Math.round(SUBIDA_DO_GANHO * avanco);
  desenharRotulo(ctx, rotulo, COR);
}

function desenharDica(ctx, moeda, mundo) {
  const alvo = centroDe(moeda);
  const rotulo = rotuloPerto(alvo, DICA, 12, mundo);
  desenharRotulo(ctx, rotulo, CORES.texto);
  ctx.strokeStyle = COR;
  ctx.lineWidth = 1;
  ctx.strokeRect(rotulo.x + 0.5, rotulo.y + 0.5, rotulo.largura - 1, rotulo.altura - 1);
  // Seta da caixa até a moeda.
  const base = rotulo.acima ? rotulo.y + rotulo.altura : rotulo.y;
  const ponta = rotulo.acima ? alvo.y - RAIO - 1 : alvo.y + RAIO + 1;
  ctx.fillStyle = COR;
  ctx.beginPath();
  ctx.moveTo(alvo.x - 4, base);
  ctx.lineTo(alvo.x + 4, base);
  ctx.lineTo(alvo.x, ponta);
  ctx.closePath();
  ctx.fill();
}

function anel(ctx, centro, raio) {
  ctx.beginPath();
  ctx.arc(centro.x, centro.y, raio, 0, Math.PI * 2);
  ctx.stroke();
}

// Caixa de texto centrada acima do alvo, ou abaixo dele quando acima ela entraria na
// primeira fileira de blocos (a borda da sala, onde fica o painel do alto).
// Posições inteiras, para as bordas saírem nítidas.
function rotuloPerto(alvo, conteudo, tamanho, mundo) {
  const largura = Math.ceil(conteudo.length * tamanho * LARGURA_DA_LETRA) + 8;
  const altura = tamanho + 6;
  const topoAcima = Math.round(alvo.y - RAIO - AFASTAMENTO - altura);
  const acima = topoAcima >= TAMANHO_BLOCO;
  return {
    conteudo,
    tamanho,
    largura,
    altura,
    acima,
    x: Math.round(Math.min(Math.max(alvo.x - largura / 2, 2), mundo.sala.larguraPx - largura - 2)),
    y: acima ? topoAcima : Math.round(alvo.y + RAIO + AFASTAMENTO),
  };
}

// Fundo escuro e opaco: o texto fica legível sobre o chão, as paredes e o jogador.
function desenharRotulo(ctx, rotulo, cor) {
  ctx.fillStyle = FUNDO_DO_TEXTO;
  ctx.fillRect(rotulo.x, rotulo.y, rotulo.largura, rotulo.altura);
  texto(ctx, rotulo.conteudo, rotulo.x + rotulo.largura / 2, rotulo.y + 3, { cor, tamanho: rotulo.tamanho, alinhamento: 'center' });
}
