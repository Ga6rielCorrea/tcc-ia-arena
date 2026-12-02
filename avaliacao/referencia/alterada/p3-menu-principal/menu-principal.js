import { CORES, limpar, texto } from '../nucleo/desenho.js';
import { foiPressionadaAlguma, TECLAS } from '../nucleo/teclado.js';

const INSTRUCOES = ['Setas ou WASD: andar', 'Enter ou Espaço: confirmar', 'Esc: voltar ou pausar'];
const AJUDA = '↑↓ escolhe, Enter confirma';
const AJUDA_DA_CONTAGEM = 'Esc cancela';
const DURACAO_DA_CONTAGEM = 3;
const FOLGA = 1e-9;

function telaDeTexto(jogo, titulo, linhas) {
  return jogo.criarTelaTexto({ titulo, linhas, aoVoltar: () => jogo.cenas.desempilhar() });
}

function telaDeRecordes(jogo) {
  if (typeof jogo.criarTelaRecordes === 'function') return jogo.criarTelaRecordes(jogo);
  return telaDeTexto(jogo, 'Recordes', ['Nenhum recorde ainda']);
}

function opcoesExtras(jogo) {
  if (!Array.isArray(jogo.opcoesDoMenu)) return [];
  return jogo.opcoesDoMenu.filter((opcao) => typeof opcao?.escolher === 'function');
}

function montarOpcoes(jogo, comecarContagem) {
  return [
    { texto: 'Jogar', escolher: () => comecarContagem() },
    { texto: 'Instruções', escolher: (j) => j.cenas.empilhar(telaDeTexto(j, 'Instruções', INSTRUCOES)) },
    { texto: 'Recordes', escolher: (j) => j.cenas.empilhar(telaDeRecordes(j)) },
    ...opcoesExtras(jogo),
  ];
}

export function criarMenuPrincipal(jogo) {
  let contagem = null;
  const opcoes = montarOpcoes(jogo, () => {
    contagem = 0;
  });
  let selecionada = 0;

  function atualizarContagem(dt, teclado) {
    if (foiPressionadaAlguma(teclado, TECLAS.voltar)) {
      contagem = null;
      return;
    }
    contagem += dt;
    if (contagem + FOLGA < DURACAO_DA_CONTAGEM) return;
    contagem = null;
    jogo.novaPartida();
  }

  return {
    tipo: 'menu-principal',
    atualizar(dt, teclado) {
      if (contagem !== null) {
        atualizarContagem(dt, teclado);
        return;
      }
      if (foiPressionadaAlguma(teclado, TECLAS.baixo)) selecionada = (selecionada + 1) % opcoes.length;
      if (foiPressionadaAlguma(teclado, TECLAS.cima)) selecionada = (selecionada + opcoes.length - 1) % opcoes.length;
      if (foiPressionadaAlguma(teclado, TECLAS.confirmar)) opcoes[selecionada].escolher(jogo);
    },
    desenhar(ctx) {
      const { width: largura, height: altura } = ctx.canvas;
      const centro = largura / 2;
      limpar(ctx, largura, altura);
      texto(ctx, 'Arena', centro, 80, { tamanho: 32, alinhamento: 'center', cor: CORES.destaque });
      opcoes.forEach((opcao, i) => {
        const marcada = i === selecionada;
        texto(ctx, marcada ? `> ${opcao.texto}` : opcao.texto, centro, 180 + i * 36, {
          tamanho: 20,
          alinhamento: 'center',
          cor: marcada ? CORES.destaque : CORES.texto,
        });
      });
      if (contagem !== null) {
        texto(ctx, `Começa em ${DURACAO_DA_CONTAGEM - Math.floor(contagem + FOLGA)}`, centro, 132, { tamanho: 20, alinhamento: 'center', cor: CORES.destaque });
      }
      texto(ctx, contagem === null ? AJUDA : AJUDA_DA_CONTAGEM, centro, altura - 50, { tamanho: 14, alinhamento: 'center', cor: CORES.apagado });
    },
  };
}

export function instalar(jogo) {
  jogo.criarCenaInicial = (j) => criarMenuPrincipal(j);
}
