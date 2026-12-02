import { contorno, CORES, retangulo, texto } from '../nucleo/desenho.js';
import { foiPressionadaAlguma, TECLAS } from '../nucleo/teclado.js';

const OPCOES = [
  { texto: 'Continuar', executar: (jogo) => jogo.cenas.desempilhar() },
  { texto: 'Reiniciar sala', executar: (jogo) => jogo.novaPartida(), pedeConfirmacao: true },
  { texto: 'Sair para o menu', executar: (jogo) => jogo.voltarAoInicio(), pedeConfirmacao: true },
];
const RESPOSTAS = ['Não', 'Sim'];
const SIM = 1;
const AJUDA = '↑↓ escolhe, Enter confirma, Esc volta';
const LARGURA_CAIXA = 400;
const ALTURA_CAIXA = 280;

function mover(indice, total, teclado) {
  if (foiPressionadaAlguma(teclado, TECLAS.baixo)) return (indice + 1) % total;
  if (foiPressionadaAlguma(teclado, TECLAS.cima)) return (indice + total - 1) % total;
  return indice;
}

function desenharLista(ctx, textos, selecionado, x, y) {
  textos.forEach((conteudo, i) => {
    const marcado = i === selecionado;
    texto(ctx, marcado ? `> ${conteudo}` : conteudo, x, y + i * 36, {
      tamanho: 20,
      alinhamento: 'center',
      cor: marcado ? CORES.destaque : CORES.texto,
    });
  });
}

export function criarMenuPausa(jogo) {
  let selecionada = 0;
  let confirmando = false;
  let resposta = 0;

  function atualizarOpcoes(teclado) {
    if (foiPressionadaAlguma(teclado, TECLAS.voltar)) {
      jogo.cenas.desempilhar();
      return;
    }
    selecionada = mover(selecionada, OPCOES.length, teclado);
    if (!foiPressionadaAlguma(teclado, TECLAS.confirmar)) return;
    const opcao = OPCOES[selecionada];
    if (!opcao.pedeConfirmacao) {
      opcao.executar(jogo);
      return;
    }
    confirmando = true;
    resposta = 0;
  }

  function atualizarConfirmacao(teclado) {
    if (foiPressionadaAlguma(teclado, TECLAS.voltar)) {
      confirmando = false;
      return;
    }
    resposta = mover(resposta, RESPOSTAS.length, teclado);
    if (!foiPressionadaAlguma(teclado, TECLAS.confirmar)) return;
    if (resposta === SIM) OPCOES[selecionada].executar(jogo);
    else confirmando = false;
  }

  return {
    tipo: 'menu-pausa',
    atualizar(dt, teclado) {
      if (confirmando) atualizarConfirmacao(teclado);
      else atualizarOpcoes(teclado);
    },
    desenhar(ctx) {
      const { width: largura, height: altura } = ctx.canvas;
      const caixa = { x: (largura - LARGURA_CAIXA) / 2, y: (altura - ALTURA_CAIXA) / 2, largura: LARGURA_CAIXA, altura: ALTURA_CAIXA };
      const centro = largura / 2;
      retangulo(ctx, { x: 0, y: 0, largura, altura }, CORES.painel);
      retangulo(ctx, caixa, CORES.fundo);
      contorno(ctx, caixa, CORES.apagado);
      texto(ctx, 'Pausa', centro, caixa.y + 24, { tamanho: 32, alinhamento: 'center', cor: CORES.destaque });
      if (confirmando) {
        texto(ctx, 'Tem certeza?', centro, caixa.y + 84, { tamanho: 20, alinhamento: 'center' });
        desenharLista(ctx, RESPOSTAS, resposta, centro, caixa.y + 128);
      } else {
        desenharLista(ctx, OPCOES.map((opcao) => opcao.texto), selecionada, centro, caixa.y + 84);
      }
      texto(ctx, AJUDA, centro, caixa.y + ALTURA_CAIXA - 40, { tamanho: 14, alinhamento: 'center', cor: CORES.apagado });
    },
  };
}

export function instalar(jogo) {
  jogo.aoPedirPausa = (j) => j.cenas.empilhar(criarMenuPausa(j));
}
