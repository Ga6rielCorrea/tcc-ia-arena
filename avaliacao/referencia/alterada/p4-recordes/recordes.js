import { CORES, limpar, texto } from '../nucleo/desenho.js';
import { foiPressionadaAlguma, TECLAS } from '../nucleo/teclado.js';

const CHAVE = 'recordes';
const CHAVE_DAS_ULTIMAS_INICIAIS = 'ultimas-iniciais';
const INICIAIS_PADRAO = 'AAA';
const MAXIMO = 5;
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LINHA = { tamanho: 20, alinhamento: 'center' };

function pontuacaoValida(pontos) {
  return Number.isInteger(pontos) && pontos > 0;
}

function iniciaisValidas(iniciais) {
  return typeof iniciais === 'string' && /^[A-Z]{3}$/.test(iniciais);
}

function recordeValido(item) {
  return iniciaisValidas(item?.iniciais) && pontuacaoValida(item.pontos);
}

function ultimasIniciais(armazenamento) {
  const gravadas = armazenamento.ler(CHAVE_DAS_ULTIMAS_INICIAIS);
  return iniciaisValidas(gravadas) ? gravadas : INICIAIS_PADRAO;
}

function melhores(recordes) {
  return [...recordes].sort((a, b) => b.pontos - a.pontos).slice(0, MAXIMO);
}

export function lerRecordes(armazenamento) {
  const gravado = armazenamento.ler(CHAVE);
  if (!Array.isArray(gravado)) return [];
  return melhores(gravado.filter(recordeValido).map(({ iniciais, pontos }) => ({ iniciais, pontos })));
}

function gravarRecorde(armazenamento, recorde) {
  armazenamento.gravar(CHAVE, melhores([...lerRecordes(armazenamento), recorde]));
}

function entraNosRecordes(armazenamento, pontos) {
  const recordes = lerRecordes(armazenamento);
  return pontuacaoValida(pontos) && (recordes.length < MAXIMO || pontos > recordes[MAXIMO - 1].pontos);
}

function desenharTela(ctx, titulo, ajuda) {
  const { width: largura, height: altura } = ctx.canvas;
  const centro = largura / 2;
  limpar(ctx, largura, altura);
  texto(ctx, titulo, centro, 60, { tamanho: 28, alinhamento: 'center', cor: CORES.destaque });
  texto(ctx, ajuda, centro, altura - 50, { tamanho: 14, alinhamento: 'center', cor: CORES.apagado });
  return centro;
}

export function criarTelaRecordes(jogo, aoVoltar) {
  return {
    tipo: 'recordes',
    atualizar(dt, teclado) {
      if (foiPressionadaAlguma(teclado, [...TECLAS.confirmar, ...TECLAS.voltar])) aoVoltar?.();
    },
    desenhar(ctx) {
      const centro = desenharTela(ctx, 'Recordes', 'Enter ou Esc para voltar');
      const recordes = lerRecordes(jogo.armazenamento);
      const linhas = recordes.length > 0
        ? recordes.map((recorde, i) => `${i + 1}. ${recorde.iniciais} ${recorde.pontos}`)
        : ['Nenhum recorde ainda'];
      linhas.forEach((linha, i) => texto(ctx, linha, centro, 130 + i * 34, LINHA));
    },
  };
}

function criarTelaIniciais(jogo, pontos) {
  const letras = [...ultimasIniciais(jogo.armazenamento)].map((letra) => LETRAS.indexOf(letra));
  let atual = 0;
  const iniciais = () => letras.map((letra) => LETRAS[letra]).join('');

  function confirmarLetra() {
    atual += 1;
    if (atual < letras.length) return;
    gravarRecorde(jogo.armazenamento, { iniciais: iniciais(), pontos });
    jogo.armazenamento.gravar(CHAVE_DAS_ULTIMAS_INICIAIS, iniciais());
    jogo.cenas.trocar(criarTelaRecordes(jogo, () => jogo.voltarAoInicio()));
  }

  return {
    tipo: 'iniciais',
    atualizar(dt, teclado) {
      if (atual >= letras.length) return;
      if (foiPressionadaAlguma(teclado, TECLAS.cima)) letras[atual] = (letras[atual] + 1) % LETRAS.length;
      if (foiPressionadaAlguma(teclado, TECLAS.baixo)) letras[atual] = (letras[atual] + LETRAS.length - 1) % LETRAS.length;
      if (foiPressionadaAlguma(teclado, TECLAS.confirmar)) confirmarLetra();
    },
    desenhar(ctx) {
      const centro = desenharTela(ctx, 'Novo recorde!', '↑↓ muda a letra, Enter confirma');
      texto(ctx, `Pontos: ${pontos}`, centro, 140, LINHA);
      const conteudo = [...iniciais()].map((letra, i) => (i === atual ? `[${letra}]` : letra)).join('');
      texto(ctx, conteudo, centro, 200, LINHA);
      if (atual >= letras.length) return;
      const inicio = centro - ctx.measureText(conteudo).width / 2;
      const x = inicio + ctx.measureText(conteudo.slice(0, atual + 1)).width;
      texto(ctx, LETRAS[letras[atual]], x, 200, { tamanho: 20, cor: CORES.destaque });
    },
  };
}

export function instalar(jogo) {
  jogo.aoFimDePartida.push((j, resultado) => {
    if (resultado !== 'derrota') return null;
    const pontos = j.mundo?.jogador.pontos ?? 0;
    return entraNosRecordes(j.armazenamento, pontos) ? criarTelaIniciais(j, pontos) : null;
  });
  jogo.criarTelaRecordes = (j) => criarTelaRecordes(j, () => j.cenas.desempilhar());
}
