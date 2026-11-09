import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { esperaDaIa, horariosDaIa, tempoDaTarefa } from '../lib/analise-tempos.mjs';
import { intervalosAtivos, tempoAtivo } from '../lib/tempo.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const hora = (h) => `2026-10-20T${h}:00.000Z`;
const ms = (h) => Date.parse(hora(h));
const e = (evento, h) => ({ evento, ts: hora(h) });
const DIARIO = [e('inicio', '10:00'), e('entrega', '10:30'), e('fim', '10:40')];
const COM_PAUSA = [e('inicio', '10:00'), e('pausa', '10:10'), e('volta', '10:20'), e('entrega', '10:30'), e('fim', '10:40')];

test('intervalosAtivos tira as pausas e soma o mesmo que tempoAtivo', () => {
  const intervalos = intervalosAtivos(COM_PAUSA);
  assert.deepEqual(intervalos, [[ms('10:00'), ms('10:10')], [ms('10:20'), ms('10:40')]]);
  assert.equal(intervalos.reduce((soma, [a, b]) => soma + (b - a), 0), tempoAtivo(COM_PAUSA).total * 1000);
});

test('tempoDaTarefa em minutos, com fim', () => {
  assert.deepEqual(tempoDaTarefa(COM_PAUSA, 120), { te: 20, tc: 10, t: 30, encerramento: 'fim', minimo: false });
});

test('tarefa encerrada pelo limite vale o limite e é marcada como mínima', () => {
  assert.deepEqual(tempoDaTarefa([e('inicio', '10:00'), e('entrega', '11:50'), e('avaliacao', '11:51'), e('limite', '12:01')], 120), { te: 110, tc: 10, t: 120, encerramento: 'limite', minimo: true });
  assert.deepEqual(tempoDaTarefa([e('inicio', '10:00'), e('entrega', '12:01'), e('limite', '12:02')], 120), { te: 120, tc: 0, t: 120, encerramento: 'limite', minimo: true });
});

test('tarefa aberta não tem tempo', () => {
  const r = tempoDaTarefa([e('inicio', '10:00'), e('entrega', '10:30')], 120);
  assert.equal(r.encerramento, 'aberta');
  assert.ok(Number.isNaN(r.t) && Number.isNaN(r.te) && Number.isNaN(r.tc));
  assert.equal(r.minimo, false);
});

test('espera da IA: resposta normal, interrompida com Esc e correção', () => {
  const ia = [e('prompt', '10:01'), e('resposta', '10:05'), e('prompt', '10:10'), e('prompt', '10:20'), e('interrompida', '10:20'), e('resposta', '10:25'), e('prompt', '10:32'), e('resposta', '10:34')];
  const horarios = ['10:02', '10:12', '10:13', '10:22', '10:33'].map(ms);
  assert.deepEqual(esperaDaIa(ia, DIARIO, horarios), { espera: 14, esperaAteEntrega: 12, esperaNaCorrecao: 2, semMensagem: 0 });
});

test('a espera só conta tempo ativo', () => {
  const diario = [e('inicio', '10:00'), e('pausa', '10:02'), e('volta', '10:04'), e('entrega', '10:30'), e('fim', '10:40')];
  assert.equal(esperaDaIa([e('prompt', '10:01'), e('resposta', '10:05')], diario, []).espera, 2);
});

test('resposta interrompida sem mensagem da IA conta zero', () => {
  assert.deepEqual(esperaDaIa([e('prompt', '10:01'), e('interrompida', '10:03')], DIARIO, []), { espera: 0, esperaAteEntrega: 0, esperaNaCorrecao: 0, semMensagem: 1 });
});

test('prompt pendente no fim da tarefa usa a última mensagem da IA', () => {
  assert.deepEqual(esperaDaIa([e('prompt', '10:35')], DIARIO, [ms('10:37')]), { espera: 2, esperaAteEntrega: 0, esperaNaCorrecao: 2, semMensagem: 0 });
});

test('horariosDaIa lê só as mensagens da IA nos .jsonl da própria pasta', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'tcc-transcricoes-'));
  limpezas.push(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  writeFileSync(join(pasta, 'a.jsonl'), [JSON.stringify({ type: 'user', timestamp: hora('10:01') }), JSON.stringify({ type: 'assistant', timestamp: hora('10:02') }), 'lixo', JSON.stringify({ type: 'assistant' }), ''].join('\n'));
  mkdirSync(join(pasta, 'a', 'subagents'), { recursive: true });
  writeFileSync(join(pasta, 'a', 'subagents', 's.jsonl'), JSON.stringify({ type: 'assistant', timestamp: hora('10:03') }));
  writeFileSync(join(pasta, 'b.txt'), JSON.stringify({ type: 'assistant', timestamp: hora('10:04') }));
  assert.deepEqual(horariosDaIa(pasta), [ms('10:02')]);
  assert.deepEqual(horariosDaIa(join(pasta, 'nao-existe')), []);
});

test('na tarefa encerrada pelo limite, a espera para no limite', () => {
  const diario = [e('inicio', '10:00'), e('entrega', '11:50'), e('limite', '12:10')];
  const ia = [e('prompt', '11:55'), e('resposta', '12:08')];
  assert.deepEqual(esperaDaIa(ia, diario, [], { limiteMin: 120 }), { espera: 5, esperaAteEntrega: 0, esperaNaCorrecao: 5, semMensagem: 0 });
  assert.equal(esperaDaIa(ia, diario, []).espera, 13);
});

test('horariosDaIa conta também o resultado de ferramenta, que marca o Esc no meio de uma ferramenta', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'tcc-transcricoes-'));
  limpezas.push(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  writeFileSync(join(pasta, 's.jsonl'), [
    JSON.stringify({ type: 'assistant', timestamp: hora('10:11') }),
    JSON.stringify({ type: 'user', timestamp: hora('10:14'), message: { content: [{ type: 'tool_result', content: 'interrompido' }] } }),
    JSON.stringify({ type: 'user', timestamp: hora('10:20'), message: { content: [{ type: 'text', text: 'próximo pedido' }] } }),
    JSON.stringify({ type: 'user', timestamp: hora('10:21'), message: { content: 'outro pedido' } }),
  ].join('\n'));
  const horarios = horariosDaIa(pasta);
  assert.deepEqual(horarios, [ms('10:11'), ms('10:14')]);
  assert.equal(esperaDaIa([e('prompt', '10:10'), e('interrompida', '10:20')], DIARIO, horarios).espera, 4);
});
