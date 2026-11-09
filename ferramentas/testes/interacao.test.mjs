import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { integrarPar } from '../integrar.mjs';
import { avaliarInteracao, concordancia, contrastesDoModulo, criteriosDaEspecificacao, prepararAvaliacao, servirVersao, ultimaAvaliacao } from '../interacao.mjs';
import { contraste, formatarContraste } from '../lib/contraste.mjs';
import { lerCsv } from '../lib/csv.mjs';
import { criarEtiqueta, exportarPasta, git } from '../lib/git.mjs';
import { criarPerguntador, perguntarTexto } from '../lib/pergunta.mjs';
import { avaliar } from '../avaliar.mjs';
import { encerrarTarefa, entregar, iniciarAlteracao } from '../lib/tarefa.mjs';
import { escreverModulo, executarTarefa, prepararExperimento } from './apoio/experimento-temporario.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const silencio = { write() {} };
const apagar = (pasta) => () => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
async function executarAlteracao(c, gemeo, inicio) {
  const em = (minutos) => new Date(Date.parse(inicio) + minutos * 60_000).toISOString();
  iniciarAlteracao(c, { par: 'p1', gemeo, ts: em(0) });
  escreverModulo(c, gemeo, 'export function instalar() {}\nexport const alterado = true;\n');
  entregar(c, { ts: em(20) });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date(em(21)), saida: silencio });
  await encerrarTarefa(c, { ts: em(25), perguntador: criarPerguntador([]), medir: async () => {}, saida: silencio });
}
const especificacaoReal = (nome) => readFileSync(fileURLToPath(new URL(`../../docs/especificacoes/${nome}.md`, import.meta.url)), 'utf8');
const ESPECIFICACAO = [
  '# Patrulheiro',
  '',
  '## Requisitos',
  '',
  '1. **Rota.** Anda pela rota.',
  '',
  '## Cuidados de interação',
  '',
  'O módulo só está pronto quando também atende a estes cuidados:',
  '',
  '- **C2** — O estado do inimigo aparece nele.',
  '- **C4** — Não depende só da cor, com contraste de pelo menos 3:1.',
  '- **C5** — Encostar no jogador tem retorno visual.',
  '',
  '## Limites',
  '',
  '- **C1** — linha fora da seção.',
  '',
].join('\n');

test('critérios das especificações, também com CRLF e só dentro da seção', () => {
  const nomes = (texto) => criteriosDaEspecificacao(texto).map((c) => c.criterio);
  assert.deepEqual(nomes(especificacaoReal('p2-escudo')), ['C2', 'C4', 'C5', 'C6']);
  assert.deepEqual(nomes(especificacaoReal('p3-menu-pausa')), ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']);
  assert.deepEqual(nomes(especificacaoReal('p5-painel-vida')), ['C4', 'C5']);
  assert.match(criteriosDaEspecificacao(especificacaoReal('p2-escudo'))[0].texto, /^Enquanto a proteção vale/);
  const lf = criteriosDaEspecificacao(ESPECIFICACAO);
  assert.deepEqual(lf.map((c) => c.criterio), ['C2', 'C4', 'C5']);
  assert.equal(lf[0].texto, 'O estado do inimigo aparece nele.');
  assert.deepEqual(criteriosDaEspecificacao(ESPECIFICACAO.replace(/\n/g, '\r\n')), lf);
  assert.deepEqual(criteriosDaEspecificacao('# Sem cuidados\n'), []);
});

test('perguntarTexto repete até ter resposta', async () => {
  const escritos = [];
  const resposta = await perguntarTexto(criarPerguntador(['', '', 'captura1.png']), 'Evidência: ', { saida: { write: (t) => escritos.push(t) } });
  assert.equal(resposta, 'captura1.png');
  assert.equal(escritos.filter((t) => t === '  Resposta vazia, tente de novo.\n').length, 2);
});

test('servirVersao serve a versão pedida e apaga a cópia ao fechar', async () => {
  const raiz = criarRepoTemporario();
  limpezas.push(() => apagarRepo(raiz));
  writeFileSync(join(raiz, 'jogo', 'index.html'), 'v1');
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'v1']);
  criarEtiqueta(raiz, 'fim-p1');
  writeFileSync(join(raiz, 'jogo', 'index.html'), 'v2');
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'v2']);
  const servido = await servirVersao(raiz, 'fim-p1', { porta: 0 });
  try {
    const resposta = await fetch(`http://localhost:${servido.porta}/`);
    assert.equal(await resposta.text(), 'v1');
  } finally {
    await servido.fechar();
  }
  assert.equal(existsSync(servido.pastaJogo), false);
});

test('contrastesDoModulo exige a cor de fundo da base', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'tcc-sem-base-'));
  limpezas.push(apagar(pasta));
  mkdirSync(join(pasta, 'modulos'), { recursive: true });
  writeFileSync(join(pasta, 'modulos', 'escudo.js'), "export const cor = '#4aa8ff';\n");
  assert.throws(() => contrastesDoModulo(pasta, 'escudo'), /cor de fundo da base/);
  mkdirSync(join(pasta, 'nucleo'));
  writeFileSync(join(pasta, 'nucleo', 'desenho.js'), "export const CORES = {\n  fundo: '#1b1f2a',\n};\n");
  assert.deepEqual(contrastesDoModulo(pasta, 'escudo'), { fundo: '#1b1f2a', cores: [{ origem: '#4aa8ff', contraste: contraste('#4aa8ff', '#1b1f2a') }] });
});

test('prepararAvaliacao recusa o que não pode e avaliarInteracao grava uma linha por critério', async () => {
  const { c, limpar } = prepararExperimento();
  limpezas.push(limpar);
  mkdirSync(join(c.jogo, 'nucleo'), { recursive: true });
  writeFileSync(join(c.jogo, 'nucleo', 'desenho.js'), "export const CORES = {\n  fundo: '#1b1f2a',\n  texto: '#f5f5f5',\n};\n");
  git(c.raiz, ['add', '-A']);
  git(c.raiz, ['commit', '-q', '-m', 'base com cores']);
  mkdirSync(c.especificacoes, { recursive: true });
  for (const gemeo of ['patrulheiro', 'perseguidor']) writeFileSync(join(c.especificacoes, `p1-${gemeo}.md`), ESPECIFICACAO);
  assert.throws(() => prepararAvaliacao(c, { par: 'p2', gemeo: 'escudo' }), /não foi sorteado/);
  assert.throws(() => prepararAvaliacao(c, { par: 'p1', gemeo: 'patrulheiro' }), /ainda não foi encerrada/);
  assert.throws(() => prepararAvaliacao(c, { par: 'p0', gemeo: 'coracao' }), /ainda não foi encerrada/);
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['40'] });
  await executarTarefa(c, {
    gemeo: 'patrulheiro',
    respostas: ['30', 'patrulheiro', '10'],
    inicio: '2026-10-21T10:00:00.000Z',
    antesDaEntrega: (cc) => writeFileSync(join(cc.modulos, 'patrulheiro.js'), "export function instalar() {}\nexport const cor = '#4aa8ff';\n"),
  });
  assert.throws(() => prepararAvaliacao(c, { par: 'p1', gemeo: 'patrulheiro' }), /fim-p1/);
  integrarPar(c, { par: 'p1' });
  assert.throws(() => prepararAvaliacao(c, { par: 'p1', gemeo: 'patrulheiro' }), /depois das duas alterações do par p1 \(falta: patrulheiro, perseguidor\)/);
  await executarAlteracao(c, 'perseguidor', '2026-10-27T10:00:00.000Z');
  assert.throws(() => prepararAvaliacao(c, { par: 'p1', gemeo: 'patrulheiro' }), /falta: patrulheiro\)/);
  await executarAlteracao(c, 'patrulheiro', '2026-10-28T10:00:00.000Z');
  const copia = mkdtempSync(join(tmpdir(), 'tcc-interacao-teste-'));
  limpezas.push(apagar(copia));
  exportarPasta(c.raiz, 'fim-p1', 'jogo', copia);
  const ts = '2026-11-25T10:00:00.000Z';
  const resultado = await avaliarInteracao(c, { par: 'p1', gemeo: 'patrulheiro', perguntador: criarPerguntador(['s', 'contorno', 'n', 'texto cinza', 's', 'pisca']), ts, pastaJogo: join(copia, 'jogo'), saida: silencio });
  const linhas = lerCsv(c.interacao);
  assert.deepEqual(linhas.map((l) => [l.criterio, l.resultado]), [['C2', 'sim'], ['C4', 'nao'], ['C5', 'sim']]);
  assert.ok(linhas.every((l) => l.condicao === 'ia' && l.avaliador === 'autor' && l.ts === ts && l.par === 'p1' && l.gemeo === 'patrulheiro'));
  assert.equal(linhas[0].versao, git(c.raiz, ['rev-parse', 'fim-p1^{commit}']));
  assert.equal(resultado.versao, linhas[0].versao);
  assert.equal(linhas[1].evidencia, `texto cinza; contraste com o fundo #1b1f2a: #4aa8ff ${formatarContraste(contraste('#4aa8ff', '#1b1f2a'))}`);
  assert.equal(linhas[2].evidencia, 'pisca');
  await assert.rejects(avaliarInteracao(c, { par: 'p1', gemeo: 'patrulheiro', perguntador: criarPerguntador([]), saida: silencio }), /já foi avaliado por autor/);
  await avaliarInteracao(c, { par: 'p1', gemeo: 'patrulheiro', refazer: true, perguntador: criarPerguntador(['s', 'a', 's', 'b', 's', 'c']), ts: '2026-11-26T10:00:00.000Z', saida: silencio });
  await avaliarInteracao(c, { par: 'p1', gemeo: 'patrulheiro', avaliador: 'segundo', perguntador: criarPerguntador(['s', 'a', 'n', 'b', 's', 'c']), ts: '2026-11-27T10:00:00.000Z', saida: silencio });
  assert.equal(lerCsv(c.interacao).length, 9);
});

test('ultimaAvaliacao usa a mais recente e concordancia compara com o segundo avaliador', () => {
  const linha = (ts, avaliador, criterio, resultado) => ({ ts, avaliador, par: 'p1', gemeo: 'escudo', criterio, resultado });
  const linhas = [
    linha('2026-11-25T10:00:00.000Z', 'autor', 'C2', 'nao'),
    linha('2026-11-25T10:00:00.000Z', 'autor', 'C4', 'nao'),
    linha('2026-11-26T10:00:00.000Z', 'autor', 'C2', 'sim'),
    linha('2026-11-26T10:00:00.000Z', 'autor', 'C4', 'sim'),
    linha('2026-11-26T10:00:00.000Z', 'autor', 'C5', 'nao'),
    linha('2026-11-27T10:00:00.000Z', 'segundo', 'C2', 'sim'),
    linha('2026-11-27T10:00:00.000Z', 'segundo', 'C4', 'nao'),
    linha('2026-11-27T10:00:00.000Z', 'segundo', 'C5', 'nao'),
  ];
  const ultima = ultimaAvaliacao(linhas, { avaliador: 'autor', par: 'p1', gemeo: 'escudo' });
  assert.deepEqual(ultima.map((l) => [l.criterio, l.resultado]), [['C2', 'sim'], ['C4', 'sim'], ['C5', 'nao']]);
  assert.deepEqual(ultimaAvaliacao(linhas, { avaliador: 'autor', par: 'p1', gemeo: 'turbo' }), []);
  assert.deepEqual(concordancia(linhas), { comparados: 3, iguais: 2, proporcao: 2 / 3 });
  assert.equal(concordancia(linhas.filter((l) => l.avaliador === 'autor')), null);
});
