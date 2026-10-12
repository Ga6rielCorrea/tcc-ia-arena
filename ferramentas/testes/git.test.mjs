import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { arquivosAlterados, AUTOR_IA, commitarCaminho, criarEtiqueta, criarRamo, existeRef, git, ramoAtual, temMudancas, trocarRamo } from '../lib/git.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const repos = [];
function novoRepo() {
  const raiz = criarRepoTemporario();
  repos.push(raiz);
  return raiz;
}
after(() => repos.forEach(apagarRepo));

test('commitarCaminho devolve null quando não há mudança', () => {
  assert.equal(commitarCaminho(novoRepo(), 'jogo', 'nada'), null);
});

test('commitarCaminho só leva o caminho pedido, inclusive arquivos novos', () => {
  const raiz = novoRepo();
  writeFileSync(join(raiz, 'jogo', 'modulos', 'novo.js'), 'export const a = 1;\n');
  writeFileSync(join(raiz, 'dados', 'diario.csv'), 'ts\n');
  const hash = commitarCaminho(raiz, 'jogo', 'entrega teste');
  assert.match(hash, /^[0-9a-f]{40}$/);
  assert.equal(git(raiz, ['show', '--name-only', '--format=', 'HEAD']), 'jogo/modulos/novo.js');
  assert.equal(temMudancas(raiz, 'dados'), true);
  assert.equal(temMudancas(raiz, 'jogo'), false);
});

test('commit com o autor da IA mantém a identidade local como quem assina', () => {
  const raiz = novoRepo();
  writeFileSync(join(raiz, 'jogo', 'modulos', 'ia.js'), 'export const b = 2;\n');
  commitarCaminho(raiz, 'jogo', 'ia: resposta 1 p1-x', { autor: AUTOR_IA });
  assert.equal(git(raiz, ['log', '-1', '--format=%an|%ae|%cn']), 'claude-code|claude-code@experimento.invalid|Teste');
});

test('ramos, etiquetas e arquivos alterados', () => {
  const raiz = novoRepo();
  criarEtiqueta(raiz, 'inicio-p1');
  assert.equal(existeRef(raiz, 'inicio-p1'), true);
  assert.equal(existeRef(raiz, 'nao-existe'), false);
  criarRamo(raiz, 'p1-escudo', 'inicio-p1');
  assert.equal(ramoAtual(raiz), 'p1-escudo');
  writeFileSync(join(raiz, 'jogo', 'modulos', 'escudo.js'), 'export const c = 3;\n');
  commitarCaminho(raiz, 'jogo', 'fim p1-escudo');
  assert.deepEqual(arquivosAlterados(raiz, 'inicio-p1', 'p1-escudo'), ['jogo/modulos/escudo.js']);
  trocarRamo(raiz, 'main');
  assert.equal(ramoAtual(raiz), 'main');
});
