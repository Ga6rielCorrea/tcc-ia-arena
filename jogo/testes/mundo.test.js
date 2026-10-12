import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';

test('entidades podem ser adicionadas, contadas por etiqueta e removidas', () => {
  const m = criarMundo();
  const a = m.adicionarEntidade({ etiqueta: 'item', x: 0, y: 0, largura: 8, altura: 8 });
  m.adicionarEntidade({ etiqueta: 'item', x: 0, y: 0, largura: 8, altura: 8 });
  m.adicionarEntidade({ etiqueta: 'inimigo', x: 0, y: 0, largura: 8, altura: 8 });
  assert.equal(m.contarEntidades('item'), 2);
  m.removerEntidade(a);
  assert.equal(m.contarEntidades('item'), 1);
  m.removerEntidade(a);
  assert.equal(m.entidades.length, 2);
});

test('sólidos são as paredes mais as entidades marcadas como sólidas', () => {
  const m = criarMundo();
  const paredes = m.sala.paredes.length;
  m.adicionarEntidade({ x: 64, y: 64, largura: 32, altura: 32, solida: true });
  m.adicionarEntidade({ x: 96, y: 64, largura: 32, altura: 32 });
  assert.equal(m.solidos().length, paredes + 1);
});

test('uma entidade sólida bloqueia o jogador', () => {
  const m = criarMundo({ mapa: ['##########', '#J.......#', '##########'] });
  m.adicionarEntidade({ x: 96, y: 32, largura: 32, altura: 32, solida: true });
  const t = criarTeclado();
  t.pressionar('ArrowRight');
  for (let i = 0; i < 120; i += 1) m.atualizar(1 / 60, t);
  assert.equal(m.jogador.x, 96 - 24);
});

test('atualizar avança o tempo da sala e chama entidades e camadas do painel', () => {
  const m = criarMundo();
  const chamadas = [];
  m.adicionarEntidade({ atualizar: (dt, mundo) => chamadas.push(['entidade', dt, mundo === m]) });
  m.camadasHud.push({ atualizar: (dt, mundo) => chamadas.push(['painel', dt, mundo === m]) });
  m.atualizar(0.5, criarTeclado());
  assert.equal(m.tempoDeSala, 0.5);
  assert.deepEqual(chamadas, [['entidade', 0.5, true], ['painel', 0.5, true]]);
});

test('uma entidade pode se remover durante a atualização sem pular as outras', () => {
  const m = criarMundo();
  const vistos = [];
  const a = m.adicionarEntidade({ atualizar: () => { vistos.push('a'); m.removerEntidade(a); } });
  m.adicionarEntidade({ atualizar: () => vistos.push('b') });
  m.atualizar(1 / 60, criarTeclado());
  assert.deepEqual(vistos, ['a', 'b']);
  assert.equal(m.entidades.length, 1);
});

test('avisos somem depois da duração', () => {
  const m = criarMundo();
  m.mostrarAviso('olá', 1);
  m.atualizar(0.5, criarTeclado());
  assert.equal(m.avisos.length, 1);
  m.atualizar(0.6, criarTeclado());
  assert.equal(m.avisos.length, 0);
});

test('a mesma semente dá a mesma sequência aleatória ao mundo', () => {
  assert.equal(criarMundo({ semente: 9 }).aleatorio.proximo(), criarMundo({ semente: 9 }).aleatorio.proximo());
});
