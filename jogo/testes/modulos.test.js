import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modulosParaCarregar } from '../nucleo/modulos.js';

const LISTA = ['./modulos/exemplo.js', './modulos/moeda.js'];
const busca = (texto) => new URLSearchParams(texto);

test('sem parâmetro, carrega os módulos da lista', () => {
  assert.deepEqual(modulosParaCarregar(busca(''), LISTA), LISTA);
});

test('modulo carrega a lista e mais o módulo pedido, no fim', () => {
  assert.deepEqual(modulosParaCarregar(busca('?modulo=escudo'), LISTA), [...LISTA, './modulos/escudo.js']);
});

test('modulo que já está na lista não entra duas vezes', () => {
  assert.deepEqual(modulosParaCarregar(busca('?modulo=moeda'), LISTA), LISTA);
});

test('sozinho carrega só o módulo pedido, mesmo com modulo junto', () => {
  assert.deepEqual(modulosParaCarregar(busca('?sozinho=escudo'), LISTA), ['./modulos/escudo.js']);
  assert.deepEqual(modulosParaCarregar(busca('?modulo=turbo&sozinho=escudo'), LISTA), ['./modulos/escudo.js']);
});

test('nome fora do padrão é recusado', () => {
  for (const texto of ['?modulo=../dados', '?sozinho=Escudo', '?modulo=', '?sozinho=a/b']) {
    assert.throws(() => modulosParaCarregar(busca(texto), LISTA), /nome de módulo inválido/, texto);
  }
});

test('a lista recebida não é alterada', () => {
  const lista = [...LISTA];
  modulosParaCarregar(busca('?modulo=escudo'), lista);
  assert.deepEqual(lista, LISTA);
});
