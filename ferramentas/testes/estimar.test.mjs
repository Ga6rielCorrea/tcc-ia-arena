import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diferencaRelativa, esperadoTresPontos, estimar, paresDesequilibrados } from '../estimar.mjs';
import { caminhos } from '../lib/caminhos.mjs';
import { lerCsv } from '../lib/csv.mjs';
import { criarPerguntador } from '../lib/pergunta.mjs';
import { PARES } from '../pares.mjs';

const pastas = [];
function raizTemporaria() {
  const p = mkdtempSync(join(tmpdir(), 'tcc-est-'));
  mkdirSync(join(p, 'dados'));
  pastas.push(p);
  return p;
}
after(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })));

const silencio = { write() {} };
const TODOS = PARES.flatMap((p) => p.gemeos);
const respostasPara = (gemeos, quatro) => gemeos.flatMap(() => quatro);

test('estimativa de três pontos', () => {
  assert.equal(esperadoTresPontos(10, 20, 60), 25);
});

test('regra dos 25%: até 25% passa, acima não', () => {
  assert.equal(diferencaRelativa(30, 40), 0.25);
  const ok = [{ par: 'p1', gemeo: 'patrulheiro', esperado_sem_ia: '30' }, { par: 'p1', gemeo: 'perseguidor', esperado_sem_ia: '40' }];
  assert.deepEqual(paresDesequilibrados(ok), []);
  const ruim = [{ par: 'p1', gemeo: 'patrulheiro', esperado_sem_ia: '30' }, { par: 'p1', gemeo: 'perseguidor', esperado_sem_ia: '41' }];
  assert.equal(paresDesequilibrados(ruim)[0].par, 'p1');
});

test('estimar grava as 14 linhas na ordem dos pares e repete quando otimista > provável', async () => {
  const c = caminhos(raizTemporaria());
  const respostas = ['50', '40', '60', ...respostasPara(TODOS, ['40', '60', '90', '30'])];
  const perguntador = criarPerguntador(respostas);
  const { registros, desequilibrados } = await estimar({ c, perguntador, saida: silencio });
  assert.equal(registros.length, 14);
  assert.equal(perguntador.restantes(), 0);
  const lidos = lerCsv(c.estimativas);
  assert.deepEqual(lidos.map((r) => r.gemeo), TODOS);
  assert.equal(lidos[0].esperado_sem_ia, '61.7');
  assert.deepEqual(desequilibrados, []);
});

test('estimar recusa refazer tudo, mas permite refazer um par antes do sorteio', async () => {
  const c = caminhos(raizTemporaria());
  await estimar({ c, perguntador: criarPerguntador(respostasPara(TODOS, ['40', '60', '90', '30'])), saida: silencio });
  await assert.rejects(estimar({ c, perguntador: criarPerguntador([]), saida: silencio }), /já existem/);
  await estimar({ c, perguntador: criarPerguntador(['10', '20', '30', '10', '10', '20', '30', '10']), somentePar: 'p3', saida: silencio });
  const lidos = lerCsv(c.estimativas);
  assert.equal(lidos.length, 14);
  assert.deepEqual(lidos.filter((r) => r.par === 'p3').map((r) => r.esperado_sem_ia), ['20.0', '20.0']);
});

test('depois do sorteio as estimativas ficam congeladas', async () => {
  const c = caminhos(raizTemporaria());
  writeFileSync(c.sorteio, 'par\n');
  await assert.rejects(estimar({ c, perguntador: criarPerguntador([]), saida: silencio }), /congeladas/);
});
