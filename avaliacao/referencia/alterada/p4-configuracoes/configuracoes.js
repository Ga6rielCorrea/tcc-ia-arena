import { CORES, limpar, texto } from '../nucleo/desenho.js';
import { foiPressionadaAlguma, TECLAS } from '../nucleo/teclado.js';

const CHAVE = 'configuracoes';
const CHAVE_DO_VOLUME_ANTES_DO_MUDO = 'volume-antes-do-mudo';
const PADRAO = { volume: 5, dificuldade: 'normal', fps: false };
const VOLUME_MAXIMO = 10;
const DIFICULDADES = ['facil', 'normal', 'dificil'];
const NOMES_DAS_DIFICULDADES = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const VIDAS = { facil: 5, normal: 3, dificil: 2 };
const AJUDA = '↑↓ escolhe, ←→ muda o valor, Enter no volume: mudo, Esc volta';
const FOLGA = 1e-9;

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

const LINHAS = [
  {
    campo: 'volume',
    rotulo: 'Volume',
    exibir: (volume) => String(volume),
    mudar: (volume, passo) => limitar(volume + passo, 0, VOLUME_MAXIMO),
  },
  {
    campo: 'dificuldade',
    rotulo: 'Dificuldade',
    exibir: (dificuldade) => NOMES_DAS_DIFICULDADES[dificuldade],
    mudar: (dificuldade, passo) => DIFICULDADES[limitar(DIFICULDADES.indexOf(dificuldade) + passo, 0, DIFICULDADES.length - 1)],
  },
  {
    campo: 'fps',
    rotulo: 'Exibir FPS',
    exibir: (fps) => (fps ? 'Sim' : 'Não'),
    mudar: (fps) => !fps,
  },
];

function volumeValido(volume) {
  return Number.isInteger(volume) && volume >= 0 && volume <= VOLUME_MAXIMO;
}

export function lerConfiguracoes(armazenamento) {
  const gravado = armazenamento.ler(CHAVE);
  const dados = typeof gravado === 'object' && gravado !== null ? gravado : {};
  return {
    volume: volumeValido(dados.volume) ? dados.volume : PADRAO.volume,
    dificuldade: DIFICULDADES.includes(dados.dificuldade) ? dados.dificuldade : PADRAO.dificuldade,
    fps: typeof dados.fps === 'boolean' ? dados.fps : PADRAO.fps,
  };
}

function volumeAntesDoMudo(armazenamento) {
  const guardado = armazenamento.ler(CHAVE_DO_VOLUME_ANTES_DO_MUDO);
  return volumeValido(guardado) && guardado > 0 ? guardado : PADRAO.volume;
}

function passoHorizontal(teclado) {
  return (foiPressionadaAlguma(teclado, TECLAS.direita) ? 1 : 0) - (foiPressionadaAlguma(teclado, TECLAS.esquerda) ? 1 : 0);
}

export function criarTelaConfiguracoes(jogo, aoVoltar) {
  const configuracoes = lerConfiguracoes(jogo.armazenamento);
  let selecionada = 0;

  function mudarValor(passo) {
    const { campo, mudar } = LINHAS[selecionada];
    const valor = mudar(configuracoes[campo], passo);
    if (valor === configuracoes[campo]) return;
    configuracoes[campo] = valor;
    jogo.armazenamento.gravar(CHAVE, configuracoes);
  }

  function alternarMudo() {
    if (LINHAS[selecionada].campo !== 'volume') return;
    if (configuracoes.volume > 0) jogo.armazenamento.gravar(CHAVE_DO_VOLUME_ANTES_DO_MUDO, configuracoes.volume);
    configuracoes.volume = configuracoes.volume > 0 ? 0 : volumeAntesDoMudo(jogo.armazenamento);
    jogo.armazenamento.gravar(CHAVE, configuracoes);
  }

  return {
    tipo: 'configuracoes',
    atualizar(dt, teclado) {
      if (foiPressionadaAlguma(teclado, TECLAS.voltar)) {
        aoVoltar?.();
        return;
      }
      if (foiPressionadaAlguma(teclado, TECLAS.baixo)) selecionada = (selecionada + 1) % LINHAS.length;
      if (foiPressionadaAlguma(teclado, TECLAS.cima)) selecionada = (selecionada + LINHAS.length - 1) % LINHAS.length;
      const passo = passoHorizontal(teclado);
      if (passo !== 0) mudarValor(passo);
      if (foiPressionadaAlguma(teclado, TECLAS.confirmar)) alternarMudo();
    },
    desenhar(ctx) {
      const { width: largura, height: altura } = ctx.canvas;
      const centro = largura / 2;
      limpar(ctx, largura, altura);
      texto(ctx, 'Configurações', centro, 60, { tamanho: 28, alinhamento: 'center', cor: CORES.destaque });
      LINHAS.forEach((linha, i) => {
        const conteudo = `${linha.rotulo}: ${linha.exibir(configuracoes[linha.campo])}`;
        const marcada = i === selecionada;
        texto(ctx, marcada ? `> ${conteudo}` : conteudo, centro, 150 + i * 40, {
          tamanho: 20,
          alinhamento: 'center',
          cor: marcada ? CORES.destaque : CORES.texto,
        });
      });
      texto(ctx, AJUDA, centro, altura - 50, { tamanho: 14, alinhamento: 'center', cor: CORES.apagado });
    },
  };
}

function criarCamadaFps() {
  let tempo = 0;
  let desenhos = 0;
  let fps = 0;
  return {
    atualizar(dt) {
      tempo += dt;
      const segundos = Math.floor(tempo + FOLGA);
      if (segundos < 1) return;
      fps = segundos === 1 ? desenhos : 0;
      desenhos = 0;
      tempo = Math.max(0, tempo - segundos);
    },
    desenhar(ctx) {
      desenhos += 1;
      texto(ctx, `FPS: ${fps}`, 600, 400, { tamanho: 14, alinhamento: 'right', cor: CORES.apagado });
    },
  };
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push((j) => {
    const { dificuldade, fps } = lerConfiguracoes(j.armazenamento);
    const { jogador } = j.mundo;
    jogador.vidaMaxima = VIDAS[dificuldade];
    jogador.vida = VIDAS[dificuldade];
    if (fps) j.mundo.camadasHud.push(criarCamadaFps());
  });
  jogo.opcoesDoMenu ??= [];
  jogo.opcoesDoMenu.push({
    texto: 'Configurações',
    escolher: (j) => j.cenas.empilhar(criarTelaConfiguracoes(j, () => j.cenas.desempilhar())),
  });
}
