import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, contorno, retangulo, texto } from '../nucleo/desenho.js';

const APARENCIA = {
  vermelha: { cor: '#ff6464', letra: 'V' },
  azul: { cor: '#5aa0ff', letra: 'A' },
};
const COR_ESCURA = CORES.fundo;
const ALCANCE_DA_PORTA = 2;
const DURACAO_DO_AVISO = 1.5;
const DURACAO_DA_DICA = 5;
const DURACAO_DO_BRILHO = 0.5;
const DICA = 'Pegue a chave e encoste na porta da mesma cor';
const AVISO_DE_CHAVE_NA_MAO = 'Você já tem uma chave';

const chavesPorJogador = new WeakMap();

function chavesDoJogador(mundo) {
  if (!chavesPorJogador.has(mundo.jogador)) chavesPorJogador.set(mundo.jogador, []);
  return chavesPorJogador.get(mundo.jogador);
}

function gastarChave(mundo, cor) {
  const chaves = chavesDoJogador(mundo);
  const indice = chaves.findIndex((chave) => chave.cor === cor);
  return indice < 0 ? null : chaves.splice(indice, 1)[0];
}

function encostaNaPorta(jogador, porta) {
  const caixa = {
    x: jogador.x - ALCANCE_DA_PORTA,
    y: jogador.y - ALCANCE_DA_PORTA,
    largura: jogador.largura + 2 * ALCANCE_DA_PORTA,
    altura: jogador.altura + 2 * ALCANCE_DA_PORTA,
  };
  return retangulosSeTocam(caixa, porta);
}

function desenharChave(ctx, x, y, cor) {
  const aparencia = APARENCIA[cor];
  retangulo(ctx, { x, y, largura: 16, altura: 16 }, aparencia.cor);
  texto(ctx, aparencia.letra, x + 8, y + 2, { cor: COR_ESCURA, tamanho: 12, alinhamento: 'center' });
}

function desenharPorta(ctx, porta) {
  const aparencia = APARENCIA[porta.cor];
  retangulo(ctx, porta, aparencia.cor);
  retangulo(ctx, { x: porta.x + 9, y: porta.y + 9, largura: 14, altura: 14 }, COR_ESCURA);
  texto(ctx, aparencia.letra, porta.x + 16, porta.y + 10, { cor: aparencia.cor, tamanho: 12, alinhamento: 'center' });
}

function desenharBrilho(ctx, brilho) {
  const folga = 10 * (1 - brilho.restante / DURACAO_DO_BRILHO);
  contorno(ctx, {
    x: brilho.x - folga,
    y: brilho.y - folga,
    largura: brilho.largura + 2 * folga,
    altura: brilho.altura + 2 * folga,
  }, CORES.texto);
}

function desenharChavesGuardadas(ctx, chaves) {
  const x = 272;
  const y = 452;
  retangulo(ctx, { x, y, largura: 78 + chaves.length * 22, altura: 28 }, CORES.painel);
  texto(ctx, 'Chaves:', x + 8, y + 7, { tamanho: 14 });
  chaves.forEach((chave, i) => desenharChave(ctx, x + 76 + i * 22, y + 6, chave.cor));
}

function criarPainelDeChaves(mundo) {
  let brilhos = [];
  const brilhar = ({ x, y, largura, altura }) => brilhos.push({ x, y, largura, altura, restante: DURACAO_DO_BRILHO });
  mundo.eventos.ouvir('chave-coletada', ({ chave }) => brilhar(chave));
  mundo.eventos.ouvir('porta-aberta', ({ porta }) => brilhar(porta));
  return {
    atualizar(dt) {
      for (const brilho of brilhos) brilho.restante -= dt;
      brilhos = brilhos.filter((brilho) => brilho.restante > 0);
    },
    desenhar(ctx) {
      for (const brilho of brilhos) desenharBrilho(ctx, brilho);
      desenharChavesGuardadas(ctx, chavesDoJogador(mundo));
    },
  };
}

export function criarChave(x, y, cor) {
  let encostada = false;
  const chave = {
    etiqueta: 'chave',
    coletavel: true,
    cor,
    x,
    y,
    largura: 16,
    altura: 16,
    atualizar(dt, mundo) {
      const comecouAEncostar = !encostada;
      encostada = retangulosSeTocam(chave, mundo.jogador);
      if (!encostada) return;
      if (chavesDoJogador(mundo).length > 0) {
        if (comecouAEncostar) mundo.mostrarAviso(AVISO_DE_CHAVE_NA_MAO, DURACAO_DO_AVISO);
        return;
      }
      mundo.removerEntidade(chave);
      chavesDoJogador(mundo).push(chave);
      mundo.eventos.emitir('chave-coletada', { chave });
    },
    desenhar(ctx) {
      desenharChave(ctx, chave.x, chave.y, chave.cor);
    },
  };
  return chave;
}

export function criarPorta(x, y, cor) {
  let encostada = false;
  const porta = {
    etiqueta: 'porta',
    cor,
    solida: true,
    x,
    y,
    largura: 32,
    altura: 32,
    atualizar(dt, mundo) {
      const comecouAEncostar = !encostada;
      encostada = encostaNaPorta(mundo.jogador, porta);
      if (!encostada) return;
      const chave = gastarChave(mundo, porta.cor);
      if (chave) {
        mundo.removerEntidade(porta);
        mundo.eventos.emitir('porta-aberta', { porta, chave });
      } else if (comecouAEncostar) {
        mundo.mostrarAviso(`Precisa da chave ${porta.cor}`, DURACAO_DO_AVISO);
      }
    },
    desenhar(ctx) {
      desenharPorta(ctx, porta);
    },
  };
  return porta;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    mundo.adicionarEntidade(criarChave(552, 72, 'vermelha'));
    mundo.adicionarEntidade(criarPorta(448, 128, 'vermelha'));
    mundo.adicionarEntidade(criarChave(72, 360, 'azul'));
    mundo.adicionarEntidade(criarPorta(448, 320, 'azul'));
    mundo.camadasHud.push(criarPainelDeChaves(mundo));
    mundo.mostrarAviso(DICA, DURACAO_DA_DICA);
  });
}
