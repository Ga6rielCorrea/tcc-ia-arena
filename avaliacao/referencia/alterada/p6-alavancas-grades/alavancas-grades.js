import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, contorno, retangulo, texto } from '../nucleo/desenho.js';

const COR_DESLIGADA = '#9aa3b5';
const COR_LIGADA = '#7fd1ae';
const COR_DAS_BARRAS = '#c0c8d8';
const COR_ESCURA = CORES.fundo;
const POSICOES_DAS_BARRAS = [4, 11, 18, 25];
const DURACAO_DO_BRILHO = 0.4;
const DURACAO_DA_DICA = 5;
const DICA = 'Encoste na alavanca para abrir e fechar grades';
const LIMITE_DE_TROCAS = 3;
const DURACAO_DO_AVISO = 1.5;
const AVISO_DE_EMPERRADA = 'Alavanca emperrada';

function alavancaDoGrupoLigada(mundo, grupo) {
  return mundo.entidades.some((entidade) => entidade.etiqueta === 'alavanca' && entidade.grupo === grupo && entidade.ligada);
}

function gradesDoGrupo(mundo, grupo) {
  return mundo.entidades.filter((entidade) => entidade.etiqueta === 'grade' && entidade.grupo === grupo);
}

function desenharNumeroDoGrupo(ctx, entidade) {
  texto(ctx, String(entidade.grupo), entidade.x + entidade.largura / 2, entidade.y - 14, { tamanho: 12, alinhamento: 'center' });
}

export function criarAlavanca(x, y, grupo) {
  let tocando = false;
  let brilho = 0;
  let trocas = 0;
  const alavanca = {
    etiqueta: 'alavanca',
    grupo,
    x,
    y,
    largura: 16,
    altura: 16,
    ligada: false,
    atualizar(dt, mundo) {
      brilho = Math.max(0, brilho - dt);
      const agora = retangulosSeTocam(alavanca, mundo.jogador);
      if (agora && !tocando && trocas >= LIMITE_DE_TROCAS) {
        mundo.mostrarAviso(AVISO_DE_EMPERRADA, DURACAO_DO_AVISO);
      } else if (agora && !tocando) {
        alavanca.ligada = !alavanca.ligada;
        trocas += 1;
        brilho = DURACAO_DO_BRILHO;
        for (const grade of gradesDoGrupo(mundo, alavanca.grupo)) grade.seguirAlavanca(mundo);
      }
      tocando = agora;
    },
    desenhar(ctx) {
      retangulo(ctx, alavanca, alavanca.ligada ? COR_LIGADA : COR_DESLIGADA);
      retangulo(ctx, { x: alavanca.x + (alavanca.ligada ? 9 : 2), y: alavanca.y + 4, largura: 5, altura: 8 }, COR_ESCURA);
      desenharNumeroDoGrupo(ctx, alavanca);
      if (brilho > 0) contorno(ctx, alavanca, CORES.destaque);
    },
  };
  return alavanca;
}

export function criarGrade(x, y, grupo) {
  let brilho = 0;
  const grade = {
    etiqueta: 'grade',
    grupo,
    solida: true,
    x,
    y,
    largura: 32,
    altura: 32,
    seguirAlavanca(mundo) {
      const ligada = alavancaDoGrupoLigada(mundo, grade.grupo);
      const seguradaPeloJogador = !grade.solida && retangulosSeTocam(grade, mundo.jogador);
      const solida = !ligada && !seguradaPeloJogador;
      if (solida === grade.solida) return;
      grade.solida = solida;
      brilho = DURACAO_DO_BRILHO;
    },
    atualizar(dt, mundo) {
      brilho = Math.max(0, brilho - dt);
      grade.seguirAlavanca(mundo);
    },
    desenhar(ctx) {
      if (grade.solida) {
        for (const deslocamento of POSICOES_DAS_BARRAS) {
          retangulo(ctx, { x: grade.x + deslocamento, y: grade.y, largura: 3, altura: grade.altura }, COR_DAS_BARRAS);
        }
      }
      contorno(ctx, { x: grade.x + 2, y: grade.y + 2, largura: grade.largura - 4, altura: grade.altura - 4 }, COR_DAS_BARRAS);
      desenharNumeroDoGrupo(ctx, grade);
      if (brilho > 0) contorno(ctx, grade, CORES.destaque);
    },
  };
  return grade;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push(({ mundo }) => {
    mundo.adicionarEntidade(criarAlavanca(104, 168, 1));
    mundo.adicionarEntidade(criarGrade(288, 96, 1));
    mundo.adicionarEntidade(criarGrade(320, 96, 1));
    mundo.adicionarEntidade(criarAlavanca(72, 296, 2));
    mundo.adicionarEntidade(criarGrade(288, 384, 2));
    mundo.adicionarEntidade(criarGrade(320, 384, 2));
    mundo.mostrarAviso(DICA, DURACAO_DA_DICA);
  });
}
