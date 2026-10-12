import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempoAtivo } from '../lib/tempo.mjs';

const e = (evento, hora) => ({ evento, ts: `2026-10-20T${hora}:00.000Z` });

test('início, entrega e fim', () => {
  const r = tempoAtivo([e('inicio', '10:00'), e('entrega', '10:40'), e('fim', '10:50')]);
  assert.deepEqual(r, { total: 3000, ateEntrega: 2400, correcao: 600, encerrada: true, pausado: false });
});

test('a pausa não conta', () => {
  const r = tempoAtivo([e('inicio', '10:00'), e('pausa', '10:10'), e('volta', '10:20'), e('entrega', '10:40'), e('fim', '10:50')]);
  assert.equal(r.total, 2400);
  assert.equal(r.ateEntrega, 1800);
  assert.equal(r.correcao, 600);
});

test('tarefa em andamento conta até agora', () => {
  const r = tempoAtivo([e('inicio', '10:00')], '2026-10-20T10:30:00.000Z');
  assert.equal(r.total, 1800);
  assert.equal(r.encerrada, false);
});

test('durante uma pausa, o relógio fica parado', () => {
  const r = tempoAtivo([e('inicio', '10:00'), e('pausa', '10:10')], '2026-10-20T10:30:00.000Z');
  assert.equal(r.total, 600);
  assert.equal(r.pausado, true);
});

test('eventos fora de ordem e eventos que não são de tempo são tratados', () => {
  const r = tempoAtivo([e('fim', '10:50'), e('avaliacao', '10:45'), e('inicio', '10:00'), e('percepcao-tempo', '10:51'), e('entrega', '10:40')]);
  assert.equal(r.total, 3000);
  assert.equal(r.ateEntrega, 2400);
});

test('limite também encerra a contagem', () => {
  const r = tempoAtivo([e('inicio', '10:00'), e('limite', '12:00')], '2026-10-20T13:00:00.000Z');
  assert.equal(r.total, 7200);
  assert.equal(r.encerrada, true);
});
