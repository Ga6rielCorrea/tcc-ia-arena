import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { integrarPar, modulosDaLista, proximoDoSorteio, textoDaLista } from '../integrar.mjs';
import { existeRef, git, ramoAtual } from '../lib/git.mjs';
import { executarTarefa, prepararExperimento } from './apoio/experimento-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
function experimento(opcoes) {
  const e = prepararExperimento(opcoes);
  limpezas.push(e.limpar);
  return e.c;
}

test('o próximo par segue a posição do sorteio e termina em null', () => {
  const c = experimento();
  assert.equal(proximoDoSorteio(c, 'p0'), 'p1');
  assert.equal(proximoDoSorteio(c, 'p1'), 'p4');
  assert.equal(proximoDoSorteio(c, 'p4'), null);
});

test('o piloto integra só o gêmeo com IA e abre o primeiro par sorteado', async () => {
  const c = experimento({ etiquetas: ['inicio-p0'] });
  await executarTarefa(c, { par: 'p0', gemeo: 'moeda', respostas: ['20'] });
  const { proximo } = integrarPar(c, { par: 'p0' });
  assert.equal(proximo, 'p1');
  assert.deepEqual(modulosDaLista(readFileSync(join(c.modulos, 'lista.js'), 'utf8')), ['./modulos/exemplo.js', './modulos/moeda.js']);
  assert.equal(existeRef(c.raiz, 'fim-p0'), true);
  assert.equal(existeRef(c.raiz, 'inicio-p1'), true);
  assert.match(git(c.raiz, ['log', '--format=%s', 'main']), /integra p0-moeda/);
});

test('par que não foi sorteado não é integrado', () => {
  const c = experimento();
  assert.throws(() => integrarPar(c, { par: 'p2' }), /o par p2 não foi sorteado/);
});

test('lista de módulos: ler e escrever', () => {
  const texto = textoDaLista(['./modulos/exemplo.js', './modulos/escudo.js']);
  assert.equal(texto, "export const MODULOS = [\n  './modulos/exemplo.js',\n  './modulos/escudo.js',\n];\n");
  assert.deepEqual(modulosDaLista(texto), ['./modulos/exemplo.js', './modulos/escudo.js']);
});

test('integra os dois gêmeos, atualiza a lista e cria as etiquetas', async () => {
  const c = experimento();
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'] });
  await executarTarefa(c, { gemeo: 'patrulheiro', respostas: ['30', 'perseguidor', '10'], inicio: '2026-10-21T10:00:00.000Z' });
  const { foraDoLugar, proximo } = integrarPar(c, { par: 'p1' });
  assert.deepEqual(foraDoLugar, []);
  assert.equal(proximo, 'p4');
  assert.equal(ramoAtual(c.raiz), 'main');
  assert.equal(existeRef(c.raiz, 'fim-p1'), true);
  assert.equal(existeRef(c.raiz, 'inicio-p4'), true);
  assert.equal(existeRef(c.raiz, 'inicio-p2'), false);
  assert.deepEqual(modulosDaLista(readFileSync(join(c.modulos, 'lista.js'), 'utf8')), ['./modulos/exemplo.js', './modulos/patrulheiro.js', './modulos/perseguidor.js']);
  const mensagens = git(c.raiz, ['log', '--format=%s', 'main']);
  assert.match(mensagens, /integra p1-perseguidor/);
  assert.match(mensagens, /integra p1-patrulheiro/);
  assert.equal(git(c.raiz, ['status', '--porcelain', '--', 'jogo']), '');
});

test('recusa par incompleto e par já integrado', async () => {
  const c = experimento();
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'] });
  assert.throws(() => integrarPar(c, { par: 'p1' }), /patrulheiro ainda não foi encerrada/);
  await executarTarefa(c, { gemeo: 'patrulheiro', respostas: ['30', 'perseguidor', '10'], inicio: '2026-10-21T10:00:00.000Z' });
  integrarPar(c, { par: 'p1' });
  assert.throws(() => integrarPar(c, { par: 'p1' }), /já foi integrado/);
});

test('avisa arquivo alterado fora de jogo/modulos e jogo/testes', async () => {
  const c = experimento();
  mkdirSync(join(c.jogo, 'nucleo'), { recursive: true });
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'] });
  git(c.raiz, ['switch', '-q', 'p1-perseguidor']);
  writeFileSync(join(c.jogo, 'nucleo', 'mexido.js'), 'export const x = 1;\n');
  git(c.raiz, ['add', '-A', '--', 'jogo']);
  git(c.raiz, ['commit', '-q', '-m', 'mexida na base']);
  await executarTarefa(c, { gemeo: 'patrulheiro', respostas: ['30', 'perseguidor', '10'], inicio: '2026-10-21T10:00:00.000Z' });
  const { foraDoLugar } = integrarPar(c, { par: 'p1' });
  assert.deepEqual(foraDoLugar, ['p1-perseguidor: jogo/nucleo/mexido.js']);
});

test('os dois gêmeos mexeram na lista de módulos: a integração junta sem conflito', async () => {
  const c = experimento();
  const registrar = (gemeo) => (cc) => writeFileSync(join(cc.modulos, 'lista.js'), textoDaLista(['./modulos/exemplo.js', `./modulos/${gemeo}.js`]));
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'], antesDaEntrega: registrar('perseguidor') });
  await executarTarefa(c, { gemeo: 'patrulheiro', respostas: ['30', 'perseguidor', '10'], inicio: '2026-10-21T10:00:00.000Z', antesDaEntrega: registrar('patrulheiro') });
  integrarPar(c, { par: 'p1' });
  assert.deepEqual(modulosDaLista(readFileSync(join(c.modulos, 'lista.js'), 'utf8')).sort(), ['./modulos/exemplo.js', './modulos/patrulheiro.js', './modulos/perseguidor.js']);
});
