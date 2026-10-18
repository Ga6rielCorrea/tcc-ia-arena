import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerEspecificacao, termosProibidosEm } from '../lib/especificacao.mjs';

const EXEMPLO = [
  '# Lanterna',
  '',
  'Uma lanterna que acende.',
  '',
  '## Interface',
  '',
  '- `criarLanterna(x, y)`: devolve a entidade.',
  '- `instalar(jogo)`: coloca a lanterna em cada partida nova.',
  '',
  '## Requisitos',
  '',
  '1. **Acender.** Ao encostar, acende.',
  '2. **Apagar.** Depois de 3 s, apaga.',
  '',
  '## Aparência',
  '',
  '- Quadrado amarelo.',
  '',
  '## Conferir no navegador',
  '',
  '1. A lanterna aparece como um quadrado.',
  '2. Ao encostar, ela acende.',
  '',
  '## Cuidados de interação',
  '',
  '- **C4** — Contraste de 3:1.',
  '- **C6** — Um texto curto explica.',
  '',
].join('\n');

test('lê o título, as funções, os requisitos, os itens de conferência e os cuidados', () => {
  assert.deepEqual(lerEspecificacao(EXEMPLO), {
    titulo: 'Lanterna',
    funcoes: ['criarLanterna', 'instalar'],
    requisitos: [{ numero: 1, titulo: 'Acender' }, { numero: 2, titulo: 'Apagar' }],
    visuais: ['A lanterna aparece como um quadrado.', 'Ao encostar, ela acende.'],
    cuidados: ['C4', 'C6'],
  });
});

test('aceita fim de linha do Windows', () => {
  assert.deepEqual(lerEspecificacao(EXEMPLO.replace(/\n/g, '\r\n')), lerEspecificacao(EXEMPLO));
});

test('seção que falta vira lista vazia', () => {
  assert.deepEqual(lerEspecificacao('# Só título\n'), { titulo: 'Só título', funcoes: [], requisitos: [], visuais: [], cuidados: [] });
});

test('termos proibidos são achados sem diferenciar maiúsculas, e "ia" só como palavra', () => {
  assert.deepEqual(termosProibidosEm('A Bateria e o TCC'), ['bateria', 'tcc']);
  assert.deepEqual(termosProibidosEm('feito com IA.'), ['ia']);
  assert.deepEqual(termosProibidosEm('a média do dia, sorteado'), []);
  assert.deepEqual(termosProibidosEm('o gêmeo, a avaliação, a alteração'), ['avaliação', 'gêmeo', 'alteração']);
});
