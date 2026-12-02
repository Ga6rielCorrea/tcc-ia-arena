import { moverComColisao, retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, retangulo, texto } from '../nucleo/desenho.js';

const ETIQUETA = 'perseguidor';
const TAMANHO = 24;
const COR = '#b46cf0';
const VELOCIDADE = 70;
const ALCANCE = 160;
const LIMITE_DA_ORIGEM = 200;
const ORIGENS = [{ x: 516, y: 132 }, { x: 100, y: 420 }];
const SINAIS = { perseguindo: '!', voltando: '?' };
const DURACAO_DA_DICA = 4;
const DURACAO_DO_GOLPE = 0.5;
const DICA = 'Persegue e tira vida!';

const estados = new WeakMap();

export function criarPerseguidor(x, y) {
  const origem = { x, y };
  let modo = 'parado';
  let olhar = { x: 0, y: 0 };
  const perseguidor = {
    etiqueta: ETIQUETA,
    x,
    y,
    largura: TAMANHO,
    altura: TAMANHO,
    atualizar(dt, mundo) {
      const estado = estadoDe(mundo);
      const { jogador } = mundo;
      const passo = VELOCIDADE * dt;
      const alvoNoJogador = {
        x: jogador.x + jogador.largura / 2 - TAMANHO / 2,
        y: jogador.y + jogador.altura / 2 - TAMANHO / 2,
      };
      if (distancia(perseguidor, alvoNoJogador) <= ALCANCE) {
        modo = 'perseguindo';
        olhar = direcao(perseguidor, alvoNoJogador);
        andarAte(perseguidor, alvoNoJogador, passo, mundo.sala.paredes, origem);
      } else {
        olhar = direcao(perseguidor, origem);
        andarAte(perseguidor, origem, passo, mundo.sala.paredes);
        modo = perseguidor.x === origem.x && perseguidor.y === origem.y ? 'parado' : 'voltando';
      }
      encostarNoJogador(perseguidor, mundo, estado);
    },
    desenhar(ctx) {
      const x = Math.round(perseguidor.x);
      const y = Math.round(perseguidor.y);
      retangulo(ctx, perseguidor, COR);
      desenharRosto(ctx, x, y, olhar, modo === 'perseguindo');
      const sinal = SINAIS[modo];
      if (sinal) texto(ctx, sinal, x + TAMANHO / 2, y - 16, { tamanho: 14, alinhamento: 'center' });
    },
  };
  return perseguidor;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDe(mundo);
    for (const origem of ORIGENS) mundo.adicionarEntidade(criarPerseguidor(origem.x, origem.y));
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

function distancia(de, para) {
  return Math.hypot(para.x - de.x, para.y - de.y);
}

function direcao(de, para) {
  const total = distancia(de, para);
  return total === 0 ? { x: 0, y: 0 } : { x: (para.x - de.x) / total, y: (para.y - de.y) / total };
}

function andarAte(entidade, alvo, passo, paredes, origem = null) {
  const total = distancia(entidade, alvo);
  if (total === 0) return;
  const chega = passo >= total;
  const fracao = chega ? 1 : passo / total;
  const r = moverComColisao(entidade, (alvo.x - entidade.x) * fracao, (alvo.y - entidade.y) * fracao, paredes);
  const livre = !r.bateuX && !r.bateuY;
  const x = chega && livre ? alvo.x : r.x;
  const y = chega && livre ? alvo.y : r.y;
  if (origem && distancia({ x, y }, origem) > LIMITE_DA_ORIGEM) return;
  entidade.x = x;
  entidade.y = y;
}

function encostarNoJogador(perseguidor, mundo, estado) {
  const { jogador } = mundo;
  if (!retangulosSeTocam(perseguidor, jogador)) return;
  if (jogador.receberDano(mundo, 1, perseguidor) > 0) estado.golpes.push({ ...pontoDeContato(perseguidor, jogador), tempo: 0 });
}

function pontoDeContato(a, b) {
  return {
    x: (Math.max(a.x, b.x) + Math.min(a.x + a.largura, b.x + b.largura)) / 2,
    y: (Math.max(a.y, b.y) + Math.min(a.y + a.altura, b.y + b.altura)) / 2,
  };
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
        for (const perseguidor of mundo.entidades.filter((e) => e.etiqueta === ETIQUETA)) {
          desenharEtiqueta(ctx, DICA, perseguidor.x + TAMANHO / 2, perseguidor.y - 38, CORES.texto, larguraSala);
        }
      }
      for (const golpe of estado.golpes) desenharGolpe(ctx, golpe, larguraSala);
    },
  };
}

function desenharRosto(ctx, x, y, olhar, bravo) {
  for (const olhoX of [x + 3, x + 14]) {
    retangulo(ctx, { x: olhoX, y: y + 6, largura: 7, altura: 7 }, '#ffffff');
    retangulo(ctx, { x: olhoX + 2 + 2 * olhar.x, y: y + 8 + 2 * olhar.y, largura: 3, altura: 3 }, CORES.fundo);
  }
  ctx.strokeStyle = CORES.fundo;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 17);
  for (let i = 1; i <= 4; i += 1) ctx.lineTo(x + 4 + 4 * i, y + (i % 2 === 1 ? 20 : 17));
  if (bravo) {
    ctx.moveTo(x + 2, y + 2);
    ctx.lineTo(x + 10, y + 5);
    ctx.moveTo(x + 22, y + 2);
    ctx.lineTo(x + 14, y + 5);
  }
  ctx.stroke();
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
