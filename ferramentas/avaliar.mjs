import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from 'node:test';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { commitarPendencias } from './lib/commits.mjs';
import { anexarCsv } from './lib/csv.mjs';
import { gravarEstado } from './lib/estado.mjs';
import { commitAtual } from './lib/git.mjs';
import { criarPerguntador, perguntarOpcao } from './lib/pergunta.mjs';
import { exigirEstado, registrarEvento } from './lib/tarefa.mjs';

export const COLUNAS_AVALIACOES = ['ts', 'par', 'gemeo', 'tipo', 'condicao', 'rodada', 'item', 'categoria', 'resultado', 'commit'];

export function arquivosDaBateria(c, estado) {
  const pasta = estado.tipo === 'alteracao' ? c.alteracoes : c.bateria;
  const base = join(pasta, `${estado.par}-${estado.gemeo}`);
  return { testes: `${base}.test.mjs`, itens: `${base}.itens.json` };
}

export function lerItens(arquivo) {
  if (!existsSync(arquivo)) throw new Error(`não encontrei ${arquivo}`);
  const itens = JSON.parse(readFileSync(arquivo, 'utf8'));
  if (!Array.isArray(itens.automaticos) || !Array.isArray(itens.visuais)) throw new Error(`${arquivo} precisa ter as listas "automaticos" e "visuais"`);
  return itens;
}

export async function rodarTestes(arquivoTestes, raizJogo) {
  if (!existsSync(arquivoTestes)) throw new Error(`não encontrei ${arquivoTestes}`);
  const resultados = new Map();
  const salvo = { JOGO_RAIZ: process.env.JOGO_RAIZ, NODE_TEST_CONTEXT: process.env.NODE_TEST_CONTEXT };
  process.env.JOGO_RAIZ = raizJogo;
  delete process.env.NODE_TEST_CONTEXT;
  try {
    for await (const evento of run({ files: [arquivoTestes], concurrency: 1, timeout: 60_000 })) {
      if (evento.type !== 'test:pass' && evento.type !== 'test:fail') continue;
      if (evento.data.details?.type === 'suite') continue;
      const ok = evento.type === 'test:pass' && !evento.data.skip && !evento.data.todo;
      const nome = evento.data.name;
      resultados.set(nome, resultados.has(nome) ? resultados.get(nome) && ok : ok);
    }
  } finally {
    for (const [chave, valor] of Object.entries(salvo)) {
      if (valor === undefined) delete process.env[chave];
      else process.env[chave] = valor;
    }
  }
  return resultados;
}

export async function avaliar({ c = caminhos(), perguntador, relogio = () => new Date(), saida = process.stdout } = {}) {
  const estado = exigirEstado(c);
  if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: node ferramentas/registro.mjs volta');
  if (!estado.entregue) throw new Error('registre a entrega antes: node ferramentas/registro.mjs entrega');
  const { testes, itens: arquivoItens } = arquivosDaBateria(c, estado);
  const itens = lerItens(arquivoItens);
  const rodada = estado.rodadas + 1;
  const ts = relogio().toISOString();
  const { commit: novo } = commitarPendencias(c, estado, `avaliacao rodada ${rodada}`, { ts });
  const commit = novo ?? commitAtual(c.raiz);
  const resultados = await rodarTestes(testes, c.jogo);
  const linhas = itens.automaticos.map((item) => ({ item, categoria: 'auto', ok: resultados.get(item) === true }));
  for (const item of itens.visuais) {
    const resposta = await perguntarOpcao(perguntador, `[visual] ${item} — confere no navegador? (s/n): `, ['s', 'n'], { saida });
    linhas.push({ item, categoria: 'visual', ok: resposta === 's' });
  }
  for (const l of linhas) {
    anexarCsv(c.avaliacoes, COLUNAS_AVALIACOES, { ts, par: estado.par, gemeo: estado.gemeo, tipo: estado.tipo, condicao: estado.condicao, rodada, item: l.item, categoria: l.categoria, resultado: l.ok ? 'ok' : 'falha', commit });
  }
  const aprovados = linhas.filter((l) => l.ok).length;
  estado.rodadas = rodada;
  estado.ultimaRodadaOk = aprovados === linhas.length;
  estado.ultimaRodadaCommit = commit;
  gravarEstado(c.estado, estado);
  registrarEvento(c, estado, 'avaliacao', { ts, valor: `${aprovados}/${linhas.length}`, commit });
  saida.write(`\nRodada ${rodada}: ${aprovados} de ${linhas.length} itens aprovados.\n`);
  for (const l of linhas.filter((x) => !x.ok)) saida.write(`  FALHOU: ${l.item}\n`);
  const extras = [...resultados.keys()].filter((nome) => !itens.automaticos.includes(nome));
  if (extras.length > 0) saida.write(`  (aviso: resultados fora da lista da bateria: ${extras.join('; ')})\n`);
  saida.write(estado.ultimaRodadaOk ? 'Tudo aprovado. Encerre com: node ferramentas/registro.mjs fim\n' : 'Corrija e rode a avaliação de novo.\n');
  return { rodada, aprovados, total: linhas.length, ok: estado.ultimaRodadaOk, commit };
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const perguntador = criarPerguntador();
  try {
    await avaliar({ perguntador });
  } finally {
    perguntador.fechar();
  }
});
