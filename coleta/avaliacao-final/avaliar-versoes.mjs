import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const PLANOS = process.env.TCC_PLANOS ?? join(AQUI, '..');
const SAIDA = process.env.TCC_AVALIACAO_FINAL ?? AQUI;
const ARENA = 'C:\\Users\\gabri\\Documents\\arena';
const PORTA = Number(process.env.PORTA_AVALIACAO ?? 8081);

const importar = (relativo) => import(pathToFileURL(join(ARENA, ...relativo.split('/'))).href);
const { contrastesDoModulo, criteriosDaEspecificacao, servirVersao } = await importar('ferramentas/interacao.mjs');
const { analisarComEslint, arquivosDoModulo, duplicacao, LIMITE_MCCABE, linhasDeCodigo } = await importar('ferramentas/metricas.mjs');
const { lerItens } = await importar('ferramentas/avaliar.mjs');
const { caminhos } = await importar('ferramentas/lib/caminhos.mjs');
const { formatarContraste } = await importar('ferramentas/lib/contraste.mjs');
const { anexarCsv, lerCsv } = await importar('ferramentas/lib/csv.mjs');
const { exportarPasta, git } = await importar('ferramentas/lib/git.mjs');
const { criarPerguntador, perguntarOpcao, perguntarTexto } = await importar('ferramentas/lib/pergunta.mjs');

const c = caminhos(ARENA);
const ARQ = {
  visuais: join(SAIDA, 'visuais_agente.csv'),
  interacao: join(SAIDA, 'interacao.csv'),
  respostas: join(SAIDA, 'interacao_respostas.csv'),
  metricas: join(SAIDA, 'metricas.csv'),
};
const COLUNAS = {
  visuais: ['ts', 'alvo', 'versao', 'commit', 'aprovados', 'total', 'falhas'],
  interacao: ['ts', 'alvo', 'condicao', 'commit', 'atendidos', 'total', 'nao_atendidos'],
  respostas: ['ts', 'alvo', 'condicao', 'commit', 'criterio', 'resultado', 'evidencia'],
  metricas: ['ts', 'alvo', 'condicao', 'commit', 'arquivos', 'sloc', 'funcoes', 'cc_max', 'cc_media', 'cc_acima_10', 'avisos_eslint', 'duplicacao_pct'],
};
const agora = () => new Date().toISOString();
const gemeoDe = (alvo) => alvo.split('-').slice(1).join('-');

function amostra() {
  const texto = readFileSync(join(PLANOS, 'manual', 'sorteio.txt'), 'utf8');
  return texto.slice(texto.indexOf('posicao,par,')).trim().split(/\r?\n/).slice(1)
    .map((linha) => linha.split(','))
    .filter(([posicao]) => Number(posicao) >= 1)
    .map(([, par, , gemeoSemIa]) => `${par}-${gemeoSemIa}`);
}

export function versoes(alvo, { planos = PLANOS, arena = ARENA } = {}) {
  const ia = lerCsv(join(planos, 'ia-autonoma', 'resultados', 'resultados.csv')).filter((l) => l.alvo === alvo && l.situacao !== 'erro').at(-1);
  if (!ia) throw new Error(`a fila da IA ainda não fez ${alvo}`);
  if (existsSync(join(planos, 'manual', 'tarefa-atual.json'))) throw new Error('há uma tarefa manual em andamento; termine-a antes (cronometro fim)');
  const eventos = lerCsv(join(planos, 'manual', 'eventos.csv')).filter((e) => e.alvo === alvo);
  const fim = eventos.find((e) => e.evento === 'fim');
  const informado = lerCsv(join(planos, 'manual', 'tempos_informados.csv')).some((l) => l.alvo === alvo);
  if (!fim && !informado) throw new Error(`${alvo}: avalie só depois de terminar a sua própria tarefa com este módulo`);
  const entregaIa = git(arena, ['log', `ia/${alvo}`, '--format=%H', '-n', '1', '--fixed-strings', '--grep', `ia: resposta 1 ${alvo}`]);
  const entregaManual = eventos.find((e) => e.evento === 'entrega')?.commit;
  return {
    agente: { entrega: entregaIa || ia.commit_final, final: ia.commit_final },
    autor: fim ? { entrega: entregaManual || fim.commit, final: fim.commit } : null,
  };
}

function enderecos(porta, gemeo) {
  console.log(`  http://localhost:${porta}/?modulo=${gemeo}  (com os outros módulos)`);
  console.log(`  http://localhost:${porta}/?sozinho=${gemeo}  (só este módulo)`);
}

export async function visuais(alvo, perguntador) {
  const v = versoes(alvo);
  const gemeo = gemeoDe(alvo);
  const itens = lerItens(join(c.bateria, `${alvo}.itens.json`));
  const grupos = v.agente.entrega === v.agente.final ? [['entrega', 'final']] : [['entrega'], ['final']];
  for (const rotulos of grupos) {
    const commit = v.agente[rotulos[0]];
    const servido = await servirVersao(ARENA, commit, { porta: PORTA });
    try {
      console.log(`\nItens visuais da versão do AGENTE (${rotulos.join(' = ')}, ${commit.slice(0, 7)}). Abra no navegador:`);
      enderecos(servido.porta, gemeo);
      const falhas = [];
      for (const item of itens.visuais) {
        const resposta = await perguntarOpcao(perguntador, `[visual] ${item} — confere no navegador? (s/n): `, ['s', 'n']);
        if (resposta === 'n') falhas.push(item);
      }
      for (const versao of rotulos) {
        anexarCsv(ARQ.visuais, COLUNAS.visuais, { ts: agora(), alvo, versao, commit, aprovados: itens.visuais.length - falhas.length, total: itens.visuais.length, falhas: falhas.join(' | ') });
      }
    } finally {
      await servido.fechar();
    }
  }
}

export async function interacao(alvo, perguntador) {
  const v = versoes(alvo);
  const gemeo = gemeoDe(alvo);
  const criterios = criteriosDaEspecificacao(readFileSync(join(c.especificacoes, `${alvo}.md`), 'utf8'));
  if (criterios.length === 0) throw new Error(`a especificação ${alvo} não tem cuidados de interação`);
  for (const condicao of ['agente', 'autor'].filter((c) => v[c])) {
    const commit = v[condicao].final;
    const servido = await servirVersao(ARENA, commit, { porta: PORTA });
    try {
      console.log(`\nChecklist de interação da versão do ${condicao.toUpperCase()} (${commit.slice(0, 7)}). Abra no navegador:`);
      enderecos(servido.porta, gemeo);
      const ts = agora();
      const respostas = [];
      for (const { criterio, texto } of criterios) {
        console.log(`\n${criterio} — ${texto}`);
        let calculo = '';
        if (criterio === 'C4') {
          const { fundo, cores } = contrastesDoModulo(servido.pastaJogo, gemeo);
          console.log(`  Cores no código do módulo e contraste com o fundo ${fundo} (texto: 4,5:1; gráfico: 3:1):`);
          if (cores.length === 0) console.log('    nenhuma cor encontrada no código do módulo');
          for (const cor of cores) console.log(`    ${cor.origem}: ${formatarContraste(cor.contraste)}`);
          calculo = `; contraste com o fundo ${fundo}: ${cores.map((cor) => `${cor.origem} ${formatarContraste(cor.contraste)}`).join(', ') || 'nenhuma cor no código do módulo'}`;
        }
        const atende = await perguntarOpcao(perguntador, 'Atende? (s/n): ', ['s', 'n']);
        const evidencia = await perguntarTexto(perguntador, 'Evidência (observação curta): ');
        respostas.push({ criterio, resultado: atende === 's' ? 'sim' : 'nao', evidencia: `${evidencia}${calculo}` });
      }
      for (const resposta of respostas) anexarCsv(ARQ.respostas, COLUNAS.respostas, { ts, alvo, condicao, commit, ...resposta });
      const nao = respostas.filter((r) => r.resultado === 'nao').map((r) => r.criterio);
      anexarCsv(ARQ.interacao, COLUNAS.interacao, { ts, alvo, condicao, commit, atendidos: respostas.length - nao.length, total: respostas.length, nao_atendidos: nao.join(' ') });
    } finally {
      await servido.fechar();
    }
  }
}

export async function medir(commit, gemeo, { arena = ARENA } = {}) {
  const pasta = mkdtempSync(join(tmpdir(), 'tcc-metricas-'));
  try {
    exportarPasta(arena, commit, 'jogo', pasta);
    const arquivos = arquivosDoModulo({ modulos: join(pasta, 'jogo', 'modulos') }, gemeo);
    if (arquivos.length === 0) throw new Error(`não encontrei o código do módulo ${gemeo} em ${commit.slice(0, 7)}`);
    const sloc = arquivos.reduce((soma, arquivo) => soma + linhasDeCodigo(readFileSync(arquivo, 'utf8')), 0);
    const { complexidades, avisos } = await analisarComEslint(arquivos, pasta);
    const media = complexidades.length ? complexidades.reduce((a, b) => a + b, 0) / complexidades.length : 0;
    return {
      arquivos: arquivos.length, sloc, funcoes: complexidades.length,
      cc_max: complexidades.length ? Math.max(...complexidades) : 0, cc_media: media.toFixed(2),
      cc_acima_10: complexidades.filter((valor) => valor > LIMITE_MCCABE).length, avisos_eslint: avisos,
      duplicacao_pct: duplicacao(arquivos).toFixed(2),
    };
  } finally {
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

export async function metricas(alvo) {
  const v = versoes(alvo);
  const condicoes = ['agente', 'autor'].filter((c) => v[c]);
  for (const condicao of condicoes) {
    const commit = v[condicao].final;
    const linha = { ts: agora(), alvo, condicao, commit, ...(await medir(commit, gemeoDe(alvo))) };
    anexarCsv(ARQ.metricas, COLUNAS.metricas, linha);
  }
  console.log(`Métricas de ${alvo} gravadas (${condicoes.join(' e ')}).`);
}

function status() {
  const visto = (arquivo, alvo) => lerCsv(arquivo).filter((l) => l.alvo === alvo).length > 0;
  for (const alvo of amostra()) {
    const marcas = [['visuais', ARQ.visuais], ['interacao', ARQ.interacao], ['metricas', ARQ.metricas]]
      .map(([nome, arquivo]) => `${nome}: ${visto(arquivo, alvo) ? 'feito' : 'falta'}`);
    console.log(`${alvo} — ${marcas.join(', ')}`);
  }
}

const COMANDOS = {
  async visuais(alvo) {
    const perguntador = criarPerguntador();
    try { await visuais(alvo, perguntador); } finally { perguntador.fechar(); }
  },
  async interacao(alvo) {
    const perguntador = criarPerguntador();
    try { await interacao(alvo, perguntador); } finally { perguntador.fechar(); }
  },
  metricas,
  async tudo(alvo) {
    const perguntador = criarPerguntador();
    try {
      await visuais(alvo, perguntador);
      await interacao(alvo, perguntador);
    } finally {
      perguntador.fechar();
    }
    await metricas(alvo);
    console.log(`\n${alvo}: avaliação final completa.`);
  },
  status,
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [comando, alvo] = process.argv.slice(2);
  const acao = COMANDOS[comando];
  try {
    if (!acao) throw new Error(`uso: node avaliar-versoes.mjs <${Object.keys(COMANDOS).join('|')}> [alvo]`);
    if (comando !== 'status' && !amostra().includes(alvo)) throw new Error(`use um módulo da amostra: ${amostra().join(', ')}`);
    await acao(alvo);
  } catch (erro) {
    console.error(`Erro: ${erro.message}`);
    process.exitCode = 1;
  }
}
