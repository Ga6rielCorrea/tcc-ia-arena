import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { linhasDaIa, linhasModificadas } from '../lib/analise-git.mjs';
import { AUTOR_IA, criarEtiqueta, git } from '../lib/git.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const repos = [];
after(() => repos.forEach(apagarRepo));
const l = (prefixo, numeros) => numeros.map((n) => `const ${prefixo}${n} = ${n};\n`).join('');
const faixa = (de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => de + i);

function novoRepo() {
  const raiz = criarRepoTemporario();
  repos.push(raiz);
  criarEtiqueta(raiz, 'inicio-p1');
  return raiz;
}

function commitar(raiz, arquivos, { ia = false } = {}) {
  for (const [caminho, conteudo] of Object.entries(arquivos)) {
    const alvo = join(raiz, ...caminho.split('/'));
    if (conteudo === null) {
      rmSync(alvo);
    } else {
      mkdirSync(dirname(alvo), { recursive: true });
      writeFileSync(alvo, conteudo);
    }
  }
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', ia ? 'ia: resposta' : 'manual', ...(ia ? ['--author', AUTOR_IA] : [])]);
}

test('linhas da IA e linhas da IA alteradas à mão, só nos arquivos do módulo', () => {
  const raiz = novoRepo();
  commitar(raiz, {
    'jogo/modulos/escudo.js': l('a', faixa(1, 10)),
    'jogo/modulos/escudo/ajuda.js': l('h', faixa(1, 4)),
    'jogo/testes/escudo.test.js': l('t', faixa(1, 5)),
  }, { ia: true });
  commitar(raiz, { 'jogo/modulos/escudo.js': l('a', [1, 2]) + l('m', [3, 4]) + l('a', faixa(5, 9)) + l('m', [11, 12]) });
  commitar(raiz, {
    'jogo/modulos/escudo.js': l('b', [1]) + l('a', [2]) + l('m', [3, 4]) + l('a', faixa(5, 9)) + l('m', [11, 12]) + l('b', [13, 14, 15]),
    'jogo/modulos/turbo.js': l('x', [1, 2, 3]),
  }, { ia: true });
  commitar(raiz, {
    'jogo/modulos/escudo/ajuda.js': null,
    'jogo/modulos/escudo.js': l('b', [1]) + l('a', [2]) + l('m', [3, 4]) + l('a', faixa(5, 9)) + l('n', [11]) + l('m', [12]) + l('b', [13, 14, 15]),
    'jogo/testes/escudo.test.js': l('t', faixa(2, 5)),
    'jogo/modulos/turbo.js': l('x', [2, 3]),
  });
  assert.deepEqual(linhasDaIa(raiz, { de: 'inicio-p1', ate: 'HEAD', gemeo: 'escudo' }), { lIa: 18, lAlt: 7 });
  criarEtiqueta(raiz, 'fim-p1');
  commitar(raiz, {
    'jogo/modulos/escudo.js': l('b', [1]) + l('a', [2]) + l('m', [3, 4]) + l('a', faixa(5, 9)) + l('n', [11]) + l('m', [12]) + l('b', [13, 14]) + l('c', [16, 17]),
    'jogo/testes/escudo.test.js': l('t', faixa(2, 6)),
  });
  assert.deepEqual(linhasModificadas(raiz, { de: 'fim-p1', ate: 'HEAD', gemeo: 'escudo' }), { adicionadas: 2, removidas: 1 });
});

test('tarefa sem commits da IA', () => {
  const raiz = novoRepo();
  commitar(raiz, { 'jogo/modulos/escudo.js': l('a', [1, 2]) });
  commitar(raiz, { 'jogo/modulos/escudo.js': l('a', [1]) });
  assert.deepEqual(linhasDaIa(raiz, { de: 'inicio-p1', ate: 'HEAD', gemeo: 'escudo' }), { lIa: 0, lAlt: 0 });
});

test('gêmeos com nomes parecidos não se misturam', () => {
  const raiz = novoRepo();
  commitar(raiz, { 'jogo/modulos/menu-pausa.js': l('p', [1, 2, 3]), 'jogo/modulos/menu-principal.js': l('q', [1, 2]) }, { ia: true });
  commitar(raiz, { 'jogo/modulos/menu-principal.js': l('q', [1]) });
  assert.deepEqual(linhasDaIa(raiz, { de: 'inicio-p1', ate: 'HEAD', gemeo: 'menu-pausa' }), { lIa: 3, lAlt: 0 });
  assert.deepEqual(linhasDaIa(raiz, { de: 'inicio-p1', ate: 'HEAD', gemeo: 'menu-principal' }), { lIa: 2, lAlt: 1 });
});

test('a contagem não depende da configuração do git de quem roda', () => {
  const raiz = novoRepo();
  for (const [chave, valor] of [['diff.noprefix', 'true'], ['diff.mnemonicPrefix', 'true'], ['diff.interHunkContext', '3'], ['log.showSignature', 'true'], ['color.ui', 'always'], ['core.quotePath', 'true']]) {
    git(raiz, ['config', chave, valor]);
  }
  commitar(raiz, { 'jogo/modulos/escudo.js': l('x', faixa(1, 6)) }, { ia: true });
  commitar(raiz, { 'jogo/modulos/escudo.js': l('x', [1]) + l('y', [2]) + l('x', [3]) + l('y', [4]) + l('x', [5, 6]) });
  assert.deepEqual(linhasDaIa(raiz, { de: 'inicio-p1', ate: 'HEAD', gemeo: 'escudo' }), { lIa: 6, lAlt: 2 });
  assert.deepEqual(linhasModificadas(raiz, { de: 'HEAD~1', ate: 'HEAD', gemeo: 'escudo' }), { adicionadas: 2, removidas: 2 });
});
