import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, retangulo, texto } from '../nucleo/desenho.js';

const VELOCIDADE = 80;
const PAUSA = 0.5;
const TAMANHO = 24;
const FOLGA = 1e-9;

const ROTAS_DA_PARTIDA = [
  [{ x: 100, y: 196 }, { x: 516, y: 196 }],
  [{ x: 324, y: 292 }, { x: 324, y: 420 }, { x: 548, y: 420 }, { x: 548, y: 292 }],
];

const AVISO = 'Cuidado: encostar no patrulheiro tira vida';
const DURACAO_DO_AVISO = 3;

const VERMELHO = '#e0503c';
const VERMELHO_CLARO = '#ffb4a8';
const COR_CLARA = CORES.texto;
const COR_ESCURA = CORES.fundo;
const COR_DO_RASTRO = CORES.apagado;

// Desenho em blocos [x, y, largura, altura] relativos ao canto do patrulheiro.
// O rosto bravo marca o perigo sem depender da cor; as pupilas olham para o próximo ponto.
const SOBRANCELHAS = [[3, 4, 3, 2], [6, 5, 2, 2], [8, 6, 3, 2], [13, 6, 3, 2], [16, 5, 2, 2], [18, 4, 3, 2]];
const OLHOS = [[3, 8, 7, 7], [14, 8, 7, 7]];
const PUPILAS = [[5, 10, 3, 3], [16, 10, 3, 3]];
const BOCA = [[6, 17, 12, 4]];
const DENTES = [[7, 17, 2, 2], [11, 17, 2, 2], [15, 17, 2, 2], [9, 19, 2, 2], [13, 19, 2, 2]];
// Seta (à frente) e rastro (atrás) de quem vai para a direita; giram conforme o sentido.
const SETA = [[26, 7, 1, 10], [27, 8, 1, 8], [28, 9, 1, 6], [29, 10, 1, 4], [30, 11, 1, 2]];
const RASTRO = [[-7, 5, 5, 2], [-10, 11, 8, 2], [-7, 17, 5, 2]];

const GIROS = {
  direita: ([x, y, l, a]) => [x, y, l, a],
  esquerda: ([x, y, l, a]) => [TAMANHO - x - l, y, l, a],
  baixo: ([x, y, l, a]) => [y, x, a, l],
  cima: ([x, y, l, a]) => [y, TAMANHO - x - l, a, l],
};

const DURACAO_DAS_FAISCAS = 0.3;
const DURACAO_DO_NUMERO = 0.8;
const FAISCAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]];

const partidas = new WeakMap();

function estadoDaPartida(mundo) {
  if (!partidas.has(mundo)) partidas.set(mundo, { avisou: false, toques: [], camada: null });
  return partidas.get(mundo);
}

function avisarNaPrimeiraVez(mundo) {
  const estado = estadoDaPartida(mundo);
  if (estado.avisou) return;
  estado.avisou = true;
  mundo.mostrarAviso(AVISO, DURACAO_DO_AVISO);
}

function pintar(ctx, x, y, blocos, cor) {
  ctx.fillStyle = cor;
  for (const [bx, by, largura, altura] of blocos) ctx.fillRect(x + bx, y + by, largura, altura);
}

function sentido({ x, y }) {
  if (Math.abs(x) >= Math.abs(y)) return x >= 0 ? 'direita' : 'esquerda';
  return y >= 0 ? 'baixo' : 'cima';
}

// Andando: seta inteira à frente e rastro atrás. Parado: sem rastro, e a seta cresce
// apontando o próximo ponto até a hora de sair.
function desenharPatrulheiro(ctx, patrulheiro, direcao, espera) {
  const x = Math.round(patrulheiro.x);
  const y = Math.round(patrulheiro.y);
  retangulo(ctx, patrulheiro, VERMELHO);
  pintar(ctx, x, y, SOBRANCELHAS, COR_ESCURA);
  pintar(ctx, x, y, OLHOS, COR_CLARA);
  pintar(ctx, x + Math.round(direcao.x * 2), y + Math.round(direcao.y * 2), PUPILAS, COR_ESCURA);
  pintar(ctx, x, y, BOCA, COR_ESCURA);
  pintar(ctx, x, y, DENTES, COR_CLARA);
  const girar = GIROS[sentido(direcao)];
  const colunas = espera > 0 ? Math.max(1, Math.ceil(SETA.length * (1 - espera / PAUSA))) : SETA.length;
  pintar(ctx, x, y, SETA.slice(0, colunas).map(girar), VERMELHO_CLARO);
  if (espera === 0) pintar(ctx, x, y, RASTRO.map(girar), COR_DO_RASTRO);
}

function desenharToque(ctx, toque) {
  if (toque.tempo < DURACAO_DAS_FAISCAS) {
    const raio = 8 + 18 * (toque.tempo / DURACAO_DAS_FAISCAS);
    const centros = FAISCAS.map(([dx, dy]) => [Math.round(toque.x + dx * raio), Math.round(toque.y + dy * raio)]);
    pintar(ctx, 0, 0, centros.map(([x, y]) => [x - 2, y - 2, 5, 5]), COR_ESCURA);
    pintar(ctx, 0, 0, centros.map(([x, y]) => [x - 1, y - 1, 3, 3]), COR_CLARA);
  }
  if (toque.numero) {
    const x = Math.round(toque.x);
    const y = Math.max(2, Math.round(toque.topo - 22 - 14 * (toque.tempo / DURACAO_DO_NUMERO)));
    pintar(ctx, x, y, [[-13, -2, 26, 18]], COR_ESCURA);
    texto(ctx, toque.numero, x, y, { cor: VERMELHO_CLARO, tamanho: 14, alinhamento: 'center' });
  }
}

function criarCamadaDosToques(estado) {
  return {
    atualizar(dt) {
      for (const toque of estado.toques) toque.tempo += dt;
      estado.toques = estado.toques.filter((t) => t.tempo < (t.numero ? DURACAO_DO_NUMERO : DURACAO_DAS_FAISCAS));
    },
    desenhar(ctx) {
      for (const toque of estado.toques) desenharToque(ctx, toque);
    },
  };
}

function mostrarToque(mundo, patrulheiro, jogador, tirou) {
  const estado = estadoDaPartida(mundo);
  if (!estado.camada) {
    estado.camada = criarCamadaDosToques(estado);
    mundo.camadasHud.push(estado.camada);
  }
  const esquerda = Math.max(patrulheiro.x, jogador.x);
  const direita = Math.min(patrulheiro.x + patrulheiro.largura, jogador.x + jogador.largura);
  const cima = Math.max(patrulheiro.y, jogador.y);
  const baixo = Math.min(patrulheiro.y + patrulheiro.altura, jogador.y + jogador.altura);
  estado.toques.push({
    x: (esquerda + direita) / 2,
    y: (cima + baixo) / 2,
    topo: Math.min(patrulheiro.y, jogador.y),
    numero: tirou > 0 ? `-${tirou}` : null,
    tempo: 0,
  });
}

export function criarPatrulheiro(rota) {
  if (!Array.isArray(rota) || rota.length < 2) throw new Error('a rota do patrulheiro precisa de 2 ou mais pontos');
  const pontos = rota.map(({ x, y }) => ({ x, y }));
  let proximo = 1;
  let espera = 0;
  let direcao = { x: 1, y: 0 };

  const patrulheiro = {
    etiqueta: 'patrulheiro',
    x: pontos[0].x,
    y: pontos[0].y,
    largura: TAMANHO,
    altura: TAMANHO,
    get parado() {
      return espera > 0;
    },
    atualizar(dt, mundo) {
      if (dt > 0) andar(dt);
      if (!mundo) return;
      avisarNaPrimeiraVez(mundo);
      encostarNoJogador(mundo);
    },
    desenhar(ctx) {
      olharParaOProximo();
      desenharPatrulheiro(ctx, patrulheiro, direcao, espera);
    },
  };

  function olharParaOProximo() {
    const alvo = pontos[proximo];
    const dx = alvo.x - patrulheiro.x;
    const dy = alvo.y - patrulheiro.y;
    const distancia = Math.hypot(dx, dy);
    if (distancia > FOLGA) direcao = { x: dx / distancia, y: dy / distancia };
    return distancia;
  }

  // A pausa conta o tempo do jogo; o que sobra dela na mesma atualização já vira caminhada.
  // O passo que alcançaria ou passaria do ponto termina exatamente nele e começa a pausa.
  function andar(dt) {
    let tempo = dt;
    if (espera > 0) {
      if (tempo < espera - FOLGA) {
        espera -= tempo;
        return;
      }
      tempo -= espera;
      espera = 0;
      if (tempo <= FOLGA) return;
    }
    const distancia = olharParaOProximo();
    const passo = VELOCIDADE * tempo;
    if (passo < distancia - FOLGA) {
      patrulheiro.x += direcao.x * passo;
      patrulheiro.y += direcao.y * passo;
      return;
    }
    const alvo = pontos[proximo];
    patrulheiro.x = alvo.x;
    patrulheiro.y = alvo.y;
    proximo = (proximo + 1) % pontos.length;
    espera = PAUSA;
    olharParaOProximo();
  }

  function encostarNoJogador(mundo) {
    const { jogador } = mundo;
    if (!jogador || !retangulosSeTocam(patrulheiro, jogador)) return;
    const podiaPerderVida = !(jogador.invulneravel > 0) && jogador.vida > 0;
    const tirou = jogador.receberDano(mundo, 1, patrulheiro);
    if (tirou > 0 || podiaPerderVida) mostrarToque(mundo, patrulheiro, jogador, tirou);
  }

  olharParaOProximo();
  return patrulheiro;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    for (const rota of ROTAS_DA_PARTIDA) mundo.adicionarEntidade(criarPatrulheiro(rota));
    avisarNaPrimeiraVez(mundo);
  });
}
