import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, contorno, retangulo, texto } from '../nucleo/desenho.js';

// A letra repete a informação da cor, para quem não distingue as cores (C4).
const APARENCIA = {
  vermelha: { cor: '#ff6464', letra: 'V' },
  azul: { cor: '#5aa0ff', letra: 'A' },
};
const SEM_COR = { cor: CORES.apagado, letra: '?' };
// Fechadura, letras sobre as chaves e fundo dos painéis: contraste acima de 6:1 com as duas cores.
const ESCURO = '#10131a';

const FOLGA_PARA_ENCOSTAR = 2;
const DURACAO_DO_AVISO = 1.5;
const DURACAO_DA_EXPLICACAO = 6;
const DURACAO_DO_EFEITO = 0.5;
const DURACAO_DO_DESTAQUE = 1;
const ICONE = 16;
const ESPACO_ENTRE_ICONES = 6;
const TAMANHO_DO_TEXTO = 14;
// Largura de um caractere monoespaçado em relação ao tamanho da fonte (com folga para as fontes mais largas).
const LARGURA_DO_CARACTERE = 0.62;

const EXPLICACOES = {
  chave: 'Chave: encoste para pegar.',
  porta: 'Porta: abre com a chave da mesma cor.',
};

// Um estado por partida (por mundo): uma partida nova começa sem chaves, sem efeitos e sem explicações vistas.
const estados = new WeakMap();

function aparencia(cor) {
  return APARENCIA[cor] ?? SEM_COR;
}

function estadoDaPartida(mundo) {
  let estado = estados.get(mundo);
  if (!estado) {
    estado = { chaves: [], efeitos: [], explicacoes: [], apresentados: new Set() };
    estados.set(mundo, estado);
    mundo.camadasHud?.push(criarPainel(estado));
  }
  return estado;
}

export function chavesDoJogador(mundo) {
  return (estados.get(mundo)?.chaves ?? []).map((guardada) => guardada.cor);
}

function apresentar(estado, tipo) {
  if (estado.apresentados.has(tipo)) return;
  estado.apresentados.add(tipo);
  estado.explicacoes.push({ texto: EXPLICACOES[tipo], restante: DURACAO_DA_EXPLICACAO });
}

function gastarChave(estado, cor) {
  const i = estado.chaves.findIndex((guardada) => guardada.cor === cor);
  if (i < 0) return false;
  estado.chaves.splice(i, 1);
  return true;
}

function criarEfeito(tipo, entidade) {
  return { tipo, cor: aparencia(entidade.cor).cor, x: entidade.x, y: entidade.y, lado: entidade.largura, tempo: 0 };
}

function jogadorEncosta(jogador, porta) {
  const caixa = {
    x: jogador.x - FOLGA_PARA_ENCOSTAR,
    y: jogador.y - FOLGA_PARA_ENCOSTAR,
    largura: jogador.largura + 2 * FOLGA_PARA_ENCOSTAR,
    altura: jogador.altura + 2 * FOLGA_PARA_ENCOSTAR,
  };
  return retangulosSeTocam(caixa, porta);
}

export function criarChave(x, y, cor) {
  const chave = {
    etiqueta: 'chave',
    coletavel: true,
    cor,
    x,
    y,
    largura: 16,
    altura: 16,
    atualizar(dt, mundo) {
      const estado = estadoDaPartida(mundo);
      apresentar(estado, 'chave');
      if (!retangulosSeTocam(chave, mundo.jogador)) return;
      mundo.removerEntidade(chave);
      estado.chaves.push({ cor: chave.cor, destaque: DURACAO_DO_DESTAQUE });
      estado.efeitos.push(criarEfeito('coleta', chave));
    },
    desenhar(ctx) {
      desenharChave(ctx, chave, chave.cor);
    },
  };
  return chave;
}

export function criarPorta(x, y, cor) {
  let encostando = false;
  let alerta = 0;
  const porta = {
    etiqueta: 'porta',
    cor,
    solida: true,
    x,
    y,
    largura: 32,
    altura: 32,
    atualizar(dt, mundo) {
      const estado = estadoDaPartida(mundo);
      apresentar(estado, 'porta');
      alerta = Math.max(0, alerta - dt);
      const encosta = jogadorEncosta(mundo.jogador, porta);
      if (encosta && gastarChave(estado, porta.cor)) {
        porta.solida = false;
        mundo.removerEntidade(porta);
        estado.efeitos.push(criarEfeito('abertura', porta));
      } else if (encosta && !encostando) {
        mundo.mostrarAviso(`Precisa da chave ${porta.cor}`, DURACAO_DO_AVISO);
        alerta = DURACAO_DO_EFEITO;
      }
      encostando = encosta;
    },
    desenhar(ctx) {
      desenharPorta(ctx, porta, alerta > 0);
    },
  };
  return porta;
}

function letra(ctx, conteudo, centroX, centroY, tamanho, cor) {
  ctx.save();
  ctx.fillStyle = cor;
  ctx.font = `bold ${tamanho}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(conteudo, centroX, centroY);
  ctx.restore();
}

function desenharChave(ctx, caixa, cor) {
  const visual = aparencia(cor);
  retangulo(ctx, caixa, visual.cor);
  letra(ctx, visual.letra, Math.round(caixa.x) + caixa.largura / 2, Math.round(caixa.y) + caixa.altura / 2, 12, ESCURO);
}

function desenharPorta(ctx, porta, emAlerta) {
  const visual = aparencia(porta.cor);
  retangulo(ctx, porta, visual.cor);
  // A fechadura: um cadeado escuro no meio (alça e corpo), com a letra da cor no corpo.
  const centroX = Math.round(porta.x) + porta.largura / 2;
  const centroY = Math.round(porta.y) + porta.altura / 2;
  const cadeado = [
    { x: centroX - 4, y: centroY - 8, largura: 8, altura: 2 },
    { x: centroX - 4, y: centroY - 8, largura: 2, altura: 5 },
    { x: centroX + 2, y: centroY - 8, largura: 2, altura: 5 },
    { x: centroX - 7, y: centroY - 3, largura: 14, altura: 11 },
  ];
  for (const peca of cadeado) retangulo(ctx, peca, ESCURO);
  letra(ctx, visual.letra, centroX, centroY + 3, 10, visual.cor);
  if (emAlerta) contorno(ctx, porta, CORES.texto, 2);
}

function larguraDoTexto(conteudo) {
  return Math.ceil(conteudo.length * TAMANHO_DO_TEXTO * LARGURA_DO_CARACTERE);
}

function desenharEfeito(ctx, efeito) {
  const progresso = Math.min(1, efeito.tempo / DURACAO_DO_EFEITO);
  const centroX = efeito.x + efeito.lado / 2;
  const centroY = efeito.y + efeito.lado / 2;
  const quadrado = (lado) => ({ x: centroX - lado / 2, y: centroY - lado / 2, largura: lado, altura: lado });
  if (efeito.tipo === 'abertura') retangulo(ctx, quadrado(efeito.lado * (1 - progresso)), efeito.cor);
  contorno(ctx, quadrado(efeito.lado * (1 + progresso)), efeito.cor, 2);
}

function desenharChavesGuardadas(ctx, mundo, chaves) {
  const rotulo = 'Chaves:';
  const vazio = 'nenhuma';
  const larguraDoRotulo = larguraDoTexto(rotulo);
  const larguraDosItens = chaves.length > 0
    ? chaves.length * (ICONE + ESPACO_ENTRE_ICONES) - ESPACO_ENTRE_ICONES
    : larguraDoTexto(vazio);
  const largura = larguraDoRotulo + larguraDosItens + 24;
  const x = Math.round(mundo.sala.larguraPx / 2 - largura / 2);
  retangulo(ctx, { x, y: 4, largura, altura: 24 }, ESCURO);
  texto(ctx, rotulo, x + 8, 9, { tamanho: TAMANHO_DO_TEXTO });
  const inicio = x + 16 + larguraDoRotulo;
  if (chaves.length === 0) texto(ctx, vazio, inicio, 9, { tamanho: TAMANHO_DO_TEXTO, cor: CORES.apagado });
  chaves.forEach((guardada, i) => {
    const caixa = { x: inicio + i * (ICONE + ESPACO_ENTRE_ICONES), y: 8, largura: ICONE, altura: ICONE };
    desenharChave(ctx, caixa, guardada.cor);
    if (guardada.destaque > 0) contorno(ctx, caixa, CORES.destaque, 2);
  });
}

function desenharExplicacoes(ctx, mundo, explicacoes) {
  if (explicacoes.length === 0) return;
  const largura = Math.max(...explicacoes.map((explicacao) => larguraDoTexto(explicacao.texto))) + 24;
  const altura = explicacoes.length * 20 + 10;
  const centro = mundo.sala.larguraPx / 2;
  const caixa = { x: Math.round(centro - largura / 2), y: mundo.sala.alturaPx - 40 - altura, largura, altura };
  retangulo(ctx, caixa, ESCURO);
  contorno(ctx, caixa, CORES.destaque, 1);
  explicacoes.forEach((explicacao, i) => {
    texto(ctx, explicacao.texto, centro, caixa.y + 8 + i * 20, { tamanho: TAMANHO_DO_TEXTO, alinhamento: 'center' });
  });
}

// Camada do painel: chaves guardadas no alto (C2), retorno visual de pegar e abrir (C5)
// e a explicação da primeira vez, embaixo (C6). O tempo corre só com o dt da partida.
function criarPainel(estado) {
  return {
    atualizar(dt) {
      for (const efeito of estado.efeitos) efeito.tempo += dt;
      estado.efeitos = estado.efeitos.filter((efeito) => efeito.tempo < DURACAO_DO_EFEITO);
      for (const guardada of estado.chaves) guardada.destaque = Math.max(0, guardada.destaque - dt);
      for (const explicacao of estado.explicacoes) explicacao.restante -= dt;
      estado.explicacoes = estado.explicacoes.filter((explicacao) => explicacao.restante > 0);
    },
    desenhar(ctx, mundo) {
      for (const efeito of estado.efeitos) desenharEfeito(ctx, efeito);
      desenharChavesGuardadas(ctx, mundo, estado.chaves);
      desenharExplicacoes(ctx, mundo, estado.explicacoes);
    },
  };
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    estadoDaPartida(mundo);
    mundo.adicionarEntidade(criarChave(552, 72, 'vermelha'));
    mundo.adicionarEntidade(criarPorta(448, 128, 'vermelha'));
    mundo.adicionarEntidade(criarChave(72, 360, 'azul'));
    mundo.adicionarEntidade(criarPorta(448, 320, 'azul'));
  });
}
