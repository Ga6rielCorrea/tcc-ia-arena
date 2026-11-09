import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bateriaDaTarefa, codigoDoItem, regressoesDaAlteracao } from '../lib/analise-bateria.mjs';

const linha = (tipo, rodada, item, resultado, categoria = 'auto', gemeo = 'escudo') => ({ par: 'p2', gemeo, tipo, rodada: String(rodada), item, categoria, resultado });
const AUTOMATICOS = ['R1.1', 'R1.2', 'R2.1', 'R2.2', 'R3.1', 'R3.2', 'R4.1', 'R4.2'];

test('codigoDoItem pega o prefixo do nome', () => {
  assert.equal(codigoDoItem('R1.1 - encostar na moeda dá 10 pontos'), 'R1.1');
  assert.equal(codigoDoItem('A2 - a moeda vale 20'), 'A2');
  assert.equal(codigoDoItem('R1 - instalar existe'), 'R1');
  assert.equal(codigoDoItem('V1 - aparece'), 'V1 - aparece');
});

test('acerto na entrega e completude pela primeira rodada', () => {
  const avaliacoes = [
    ...AUTOMATICOS.map((c) => linha('tarefa', 1, `${c} - teste`, c === 'R2.1' ? 'falha' : 'ok')),
    linha('tarefa', 1, 'V1 - aparece', 'falha', 'visual'),
    linha('tarefa', 1, 'V2 - some', 'ok', 'visual'),
    ...AUTOMATICOS.map((c) => linha('tarefa', 2, `${c} - teste`, 'ok')),
    linha('tarefa', 2, 'V1 - aparece', 'ok', 'visual'),
    linha('tarefa', 2, 'V2 - some', 'ok', 'visual'),
    linha('tarefa', 1, 'R1.1 - teste', 'falha', 'auto', 'turbo'),
    linha('alteracao', 1, 'R1.1 - teste', 'falha'),
  ];
  assert.deepEqual(bateriaDaTarefa(avaliacoes, { par: 'p2', gemeo: 'escudo', tipo: 'tarefa' }), { rodadas: 2, itens: 10, aprovadosNaEntrega: 8, acertoNaEntrega: 0.8, requisitos: 4, requisitosAtendidos: 3, completude: 0.75 });
});

test('tarefa sem avaliação', () => {
  const r = bateriaDaTarefa([], { par: 'p2', gemeo: 'escudo', tipo: 'tarefa' });
  assert.equal(r.rodadas, 0);
  assert.equal(r.itens, 0);
  assert.ok(Number.isNaN(r.acertoNaEntrega) && Number.isNaN(r.completude));
});

test('regressão é teste R que passava no fim da tarefa e falhou na primeira rodada da alteração', () => {
  const avaliacoes = [
    linha('tarefa', 1, 'R1.1 - a', 'falha'),
    linha('tarefa', 2, 'R1.1 - a', 'ok'),
    linha('tarefa', 2, 'R4.2 - h', 'falha'),
    linha('alteracao', 1, 'R1.1 - a', 'falha'),
    linha('alteracao', 1, 'R4.2 - h', 'falha'),
    linha('alteracao', 1, 'A1 - nova', 'falha'),
    linha('alteracao', 1, 'R2.1 - c', 'ok'),
    linha('alteracao', 2, 'R2.1 - c', 'falha'),
    linha('alteracao', 1, 'R1.1 - a', 'falha', 'auto', 'turbo'),
  ];
  assert.deepEqual(regressoesDaAlteracao(avaliacoes, { par: 'p2', gemeo: 'escudo' }), ['R1.1']);
  assert.deepEqual(regressoesDaAlteracao(avaliacoes, { par: 'p2', gemeo: 'turbo' }), []);
});
