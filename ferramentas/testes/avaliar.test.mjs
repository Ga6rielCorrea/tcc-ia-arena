import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avaliar } from '../avaliar.mjs';
import { caminhos } from '../lib/caminhos.mjs';
import { gravarCsv, lerCsv } from '../lib/csv.mjs';
import { lerEstado } from '../lib/estado.mjs';
import { criarEtiqueta, git } from '../lib/git.mjs';
import { criarPerguntador } from '../lib/pergunta.mjs';
import { entregar, iniciarTarefa, pausar } from '../lib/tarefa.mjs';
import { COLUNAS_SORTEIO } from '../sorteio.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const silencio = { write() {} };
const relogio = () => new Date('2026-10-20T11:00:00.000Z');

const SUITE = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const mod = await import(pathToFileURL(join(process.env.JOGO_RAIZ, 'modulos', 'perseguidor.js')).href);
test('R1 - soma', () => { assert.equal(mod.soma(1, 2), 3); });
test('R2 - dobro', () => { assert.equal(mod.dobro(2), 4); });
`;

function preparar() {
  const raiz = criarRepoTemporario();
  const avaliacao = mkdtempSync(join(tmpdir(), 'tcc-aval-'));
  limpezas.push(() => apagarRepo(raiz), () => rmSync(avaliacao, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const anterior = process.env.TCC_AVALIACAO;
  process.env.TCC_AVALIACAO = avaliacao;
  const c = caminhos(raiz);
  if (anterior === undefined) delete process.env.TCC_AVALIACAO;
  else process.env.TCC_AVALIACAO = anterior;
  mkdirSync(c.bateria, { recursive: true });
  writeFileSync(join(c.bateria, 'p1-perseguidor.test.mjs'), SUITE);
  writeFileSync(join(c.bateria, 'p1-perseguidor.itens.json'), JSON.stringify({ automaticos: ['R1 - soma', 'R2 - dobro'], visuais: ['V1 - aparece na tela'] }));
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, [{ par: 'p1', gemeo_ia: 'patrulheiro', gemeo_sem_ia: 'perseguidor', ordem: 'ia-depois', primeiro: 'perseguidor', alteracao_primeiro: 'perseguidor' }]);
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'sorteio']);
  criarEtiqueta(raiz, 'inicio-p1');
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-20T10:00:00.000Z' });
  return c;
}

const escreverModulo = (c, corpo) => writeFileSync(join(c.modulos, 'perseguidor.js'), corpo);

test('tudo certo: 3 de 3, estado e CSV atualizados', async () => {
  const c = preparar();
  escreverModulo(c, 'export const soma = (a, b) => a + b;\nexport const dobro = (x) => x * 2;\nexport function instalar() {}\n');
  entregar(c, { ts: '2026-10-20T10:40:00.000Z' });
  const r = await avaliar({ c, perguntador: criarPerguntador(['s']), relogio, saida: silencio });
  assert.deepEqual({ rodada: r.rodada, aprovados: r.aprovados, total: r.total, ok: r.ok }, { rodada: 1, aprovados: 3, total: 3, ok: true });
  assert.equal(lerEstado(c.estado).ultimaRodadaOk, true);
  const linhas = lerCsv(c.avaliacoes);
  assert.deepEqual(linhas.map((l) => [l.item, l.categoria, l.resultado]), [['R1 - soma', 'auto', 'ok'], ['R2 - dobro', 'auto', 'ok'], ['V1 - aparece na tela', 'visual', 'ok']]);
});

test('falhas contam, e a segunda rodada é numerada e commitada', async () => {
  const c = preparar();
  escreverModulo(c, 'export const soma = (a, b) => a + b;\nexport const dobro = (x) => x * 3;\n');
  entregar(c, { ts: '2026-10-20T10:40:00.000Z' });
  const r1 = await avaliar({ c, perguntador: criarPerguntador(['n']), relogio, saida: silencio });
  assert.equal(r1.aprovados, 1);
  assert.equal(r1.ok, false);
  escreverModulo(c, 'export const soma = (a, b) => a + b;\nexport const dobro = (x) => x * 2;\n');
  const r2 = await avaliar({ c, perguntador: criarPerguntador(['s']), relogio, saida: silencio });
  assert.equal(r2.rodada, 2);
  assert.equal(r2.ok, true);
  assert.notEqual(r1.commit, r2.commit);
  assert.equal(git(c.raiz, ['log', '-1', '--format=%s']), 'avaliacao rodada 2 p1-perseguidor');
});

test('módulo que nem importa: os itens automáticos falham e o avaliador não trava', async () => {
  const c = preparar();
  escreverModulo(c, 'export function soma(a, b) { return a + ; }\n');
  entregar(c, { ts: '2026-10-20T10:40:00.000Z' });
  const r = await avaliar({ c, perguntador: criarPerguntador(['s']), relogio, saida: silencio });
  assert.equal(r.total, 3);
  assert.equal(r.aprovados, 1);
});

test('recusa antes da entrega e com a tarefa pausada', async () => {
  const c = preparar();
  await assert.rejects(avaliar({ c, perguntador: criarPerguntador([]), relogio, saida: silencio }), /entrega/);
  entregar(c, { ts: '2026-10-20T10:40:00.000Z' });
  pausar(c, { ts: '2026-10-20T10:41:00.000Z' });
  await assert.rejects(avaliar({ c, perguntador: criarPerguntador([]), relogio, saida: silencio }), /pausada/);
});
