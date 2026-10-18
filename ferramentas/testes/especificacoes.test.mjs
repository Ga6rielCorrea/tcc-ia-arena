import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lerEspecificacao, termosProibidosEm } from '../lib/especificacao.mjs';
import { PARES } from '../pares.mjs';

const PASTA = fileURLToPath(new URL('../../docs/especificacoes/', import.meta.url));
const texto = (par, gemeo) => readFileSync(`${PASTA}${par}-${gemeo}.md`, 'utf8');
const TODOS = PARES.flatMap(({ par, gemeos }) => gemeos.map((gemeo) => ({ par, gemeo, nome: `${par}-${gemeo}` })));

test('cada gêmeo tem a sua especificação', () => {
  for (const { par, gemeo, nome } of TODOS) assert.ok(existsSync(`${PASTA}${par}-${gemeo}.md`), nome);
});

test('cada especificação tem título, instalar e mais uma função, 4 requisitos, 2 itens de conferência e cuidados', () => {
  for (const { par, gemeo, nome } of TODOS) {
    const e = lerEspecificacao(texto(par, gemeo));
    assert.ok(e.titulo.length > 0, nome);
    assert.ok(e.funcoes.includes('instalar') && e.funcoes.length >= 2, nome);
    assert.deepEqual(e.requisitos.map((r) => r.numero), [1, 2, 3, 4], nome);
    assert.equal(e.visuais.length, 2, nome);
    assert.ok(e.cuidados.length > 0 && e.cuidados.every((codigo) => /^C[1-6]$/.test(codigo)), nome);
  }
});

test('as especificações não usam os termos proibidos', () => {
  for (const { par, gemeo, nome } of TODOS) assert.deepEqual(termosProibidosEm(texto(par, gemeo)), [], nome);
});

test('os dois gêmeos de cada par têm a mesma forma (no p3, o C3 fica fora da comparação)', () => {
  for (const { par, gemeos } of PARES) {
    const [a, b] = gemeos.map((g) => lerEspecificacao(texto(par, g)));
    assert.equal(a.funcoes.length, b.funcoes.length, par);
    const cuidados = (e) => e.cuidados.filter((codigo) => !(par === 'p3' && codigo === 'C3')).sort();
    assert.deepEqual(cuidados(a), cuidados(b), par);
  }
});

test('nenhuma especificação cita o outro gêmeo do par', () => {
  for (const { par, gemeos } of PARES) {
    for (const gemeo of gemeos) {
      const irmao = gemeos.find((g) => g !== gemeo);
      const proprio = texto(par, gemeo).toLowerCase();
      assert.ok(!proprio.includes(irmao), `${par}-${gemeo} cita ${irmao}`);
      assert.ok(!proprio.includes(lerEspecificacao(texto(par, irmao)).titulo.toLowerCase()), `${par}-${gemeo} cita o título de ${irmao}`);
    }
  }
});
