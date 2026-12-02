import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, retangulo, texto } from '../nucleo/desenho.js';

const ETIQUETA = 'patrulheiro';
const TAMANHO = 24;
const COR = '#e0503c';
const VELOCIDADE = 80;
const VELOCIDADE_PERTO = 120;
const DISTANCIA_PERTO = 96;
const PAUSA = 0.5;
const ROTAS = [
  [{ x: 100, y: 196 }, { x: 516, y: 196 }],
  [{ x: 324, y: 292 }, { x: 324, y: 420 }, { x: 548, y: 420 }, { x: 548, y: 292 }],
];
const DURACAO_DA_DICA = 4;
const DURACAO_DO_GOLPE = 0.5;
const DICA = 'Cuidado: tira vida!';
const QUASE_ZERO = 1e-9;

const estados = new WeakMap();

export function criarPatrulheiro(rota) {
  const pontos = rota.map(({ x, y }) => ({ x, y }));
  let destino = 1;
  let espera = 0;
  const patrulheiro = {
    etiqueta: ETIQUETA,
    x: pontos[0].x,
    y: pontos[0].y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const estado = estadoDe(mundo);
      if (espera > 0) esperar(dt);
      else andar(dt, mundo.jogador);
      encostarNoJogador(patrulheiro, mundo, estado);
    },
    desenhar(ctx) {
      const x = Math.round(patrulheiro.x);
      const y = Math.round(patrulheiro.y);
      const olhar = direcao(patrulheiro, pontos[destino]);
      retangulo(ctx, patrulheiro, COR);
      desenharRosto(ctx, x, y, olhar);
      if (espera > 0) desenharPausa(ctx, x, y);
      else desenharSeta(ctx, x, y, olhar);
    },
  };

  function esperar(dt) {
    espera -= dt;
    if (espera <= QUASE_ZERO) espera = 0;
  }

  function andar(dt, jogador) {
    const alvo = pontos[destino];
    const dx = alvo.x - patrulheiro.x;
    const dy = alvo.y - patrulheiro.y;
    const distancia = Math.hypot(dx, dy);
    const passo = (pertoDoJogador(patrulheiro, jogador) ? VELOCIDADE_PERTO : VELOCIDADE) * dt;
    if (passo < distancia) {
      patrulheiro.x += (dx / distancia) * passo;
      patrulheiro.y += (dy / distancia) * passo;
      return;
    }
    patrulheiro.x = alvo.x;
    patrulheiro.y = alvo.y;
    destino = (destino + 1) % pontos.length;
    espera = PAUSA;
  }

  return patrulheiro;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDe(mundo);
    for (const rota of ROTAS) mundo.adicionarEntidade(criarPatrulheiro(rota));
  });
}

function estadoDe(mundo) {
  let estado = estados.get(mundo);
  if (!estado) {
    estado = { dica: DURACAO_DA_DICA, golpes: [] };
    estados.set(mundo, estado);
    mundo.camadasHud.push(criarCamada(estado));
  }
  return estado;
}

function encostarNoJogador(patrulheiro, mundo, estado) {
  const { jogador } = mundo;
  if (!retangulosSeTocam(patrulheiro, jogador)) return;
  if (jogador.receberDano(mundo, 1, patrulheiro) > 0) estado.golpes.push({ ...pontoDeContato(patrulheiro, jogador), tempo: 0 });
}

function pontoDeContato(a, b) {
  return {
    x: (Math.max(a.x, b.x) + Math.min(a.x + a.largura, b.x + b.largura)) / 2,
    y: (Math.max(a.y, b.y) + Math.min(a.y + a.altura, b.y + b.altura)) / 2,
  };
}

function pertoDoJogador(patrulheiro, jogador) {
  const dx = jogador.x + jogador.largura / 2 - (patrulheiro.x + TAMANHO / 2);
  const dy = jogador.y + jogador.altura / 2 - (patrulheiro.y + TAMANHO / 2);
  return Math.hypot(dx, dy) <= DISTANCIA_PERTO;
}

function direcao(de, para) {
  const dx = para.x - de.x;
  const dy = para.y - de.y;
  const distancia = Math.hypot(dx, dy);
  return distancia === 0 ? { x: 0, y: 0 } : { x: dx / distancia, y: dy / distancia };
}

function criarCamada(estado) {
  return {
    atualizar(dt) {
      estado.dica = Math.max(0, estado.dica - dt);
      for (const golpe of estado.golpes) golpe.tempo += dt;
      estado.golpes = estado.golpes.filter((g) => g.tempo < DURACAO_DO_GOLPE);
    },
    desenhar(ctx, mundo) {
      const larguraSala = mundo.sala.larguraPx;
      if (estado.dica > 0) {
        for (const patrulheiro of mundo.entidades.filter((e) => e.etiqueta === ETIQUETA)) {
          desenharEtiqueta(ctx, DICA, patrulheiro.x + TAMANHO / 2, patrulheiro.y - 38, CORES.texto, larguraSala);
        }
      }
      for (const golpe of estado.golpes) desenharGolpe(ctx, golpe, larguraSala);
    },
  };
}

function desenharRosto(ctx, x, y, olhar) {
  ctx.strokeStyle = CORES.fundo;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 4);
  ctx.lineTo(x + 10, y + 7);
  ctx.moveTo(x + 22, y + 4);
  ctx.lineTo(x + 14, y + 7);
  ctx.stroke();
  for (const olhoX of [x + 3, x + 14]) {
    retangulo(ctx, { x: olhoX, y: y + 9, largura: 7, altura: 7 }, '#ffffff');
    retangulo(ctx, { x: olhoX + 2 + 2 * olhar.x, y: y + 11 + 2 * olhar.y, largura: 3, altura: 3 }, CORES.fundo);
  }
}

function desenharPausa(ctx, x, y) {
  retangulo(ctx, { x: x + 8, y: y - 10, largura: 3, altura: 7 }, CORES.texto);
  retangulo(ctx, { x: x + 13, y: y - 10, largura: 3, altura: 7 }, CORES.texto);
}

function desenharSeta(ctx, x, y, sentido) {
  if (sentido.x === 0 && sentido.y === 0) return;
  const centroX = x + TAMANHO / 2;
  const centroY = y + TAMANHO / 2;
  const baseX = centroX + sentido.x * 16;
  const baseY = centroY + sentido.y * 16;
  ctx.fillStyle = CORES.texto;
  ctx.beginPath();
  ctx.moveTo(centroX + sentido.x * 22, centroY + sentido.y * 22);
  ctx.lineTo(baseX - sentido.y * 5, baseY + sentido.x * 5);
  ctx.lineTo(baseX + sentido.y * 5, baseY - sentido.x * 5);
  ctx.closePath();
  ctx.fill();
}

function desenharGolpe(ctx, golpe, larguraSala) {
  const progresso = golpe.tempo / DURACAO_DO_GOLPE;
  const raio = 10 + 16 * progresso;
  ctx.strokeStyle = COR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angulo = (i * Math.PI) / 4;
    ctx.moveTo(golpe.x + (Math.cos(angulo) * raio) / 2, golpe.y + (Math.sin(angulo) * raio) / 2);
    ctx.lineTo(golpe.x + Math.cos(angulo) * raio, golpe.y + Math.sin(angulo) * raio);
  }
  ctx.stroke();
  desenharEtiqueta(ctx, '-1', golpe.x, golpe.y - 30 - 8 * progresso, CORES.texto, larguraSala);
}

function desenharEtiqueta(ctx, conteudo, centroX, topo, cor, larguraSala) {
  ctx.font = '12px monospace';
  const largura = ctx.measureText(conteudo).width + 8;
  const x = Math.min(Math.max(centroX - largura / 2, 0), larguraSala - largura);
  retangulo(ctx, { x, y: topo, largura, altura: 16 }, CORES.painel);
  texto(ctx, conteudo, x + 4, topo + 2, { cor, tamanho: 12 });
}
