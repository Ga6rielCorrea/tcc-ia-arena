import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { arquivosAlterados, AUTOR_IA, commitarCaminho, criarEtiqueta, criarRamo, existeRef, exportarPasta, git, ramoAtual, temMudancas, trocarRamo } from '../lib/git.mjs';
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

test('exportarPasta copia a pasta como estava na etiqueta', () => {
  const raiz = novoRepo();
  writeFileSync(join(raiz, 'jogo', 'modulos', 'a.js'), 'v1');
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'a v1']);
  criarEtiqueta(raiz, 'marca');
  writeFileSync(join(raiz, 'jogo', 'modulos', 'a.js'), 'v2');
  writeFileSync(join(raiz, 'jogo', 'modulos', 'b.js'), 'novo');
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'a v2 e b']);
  const destino = mkdtempSync(join(tmpdir(), 'tcc-export-'));
  try {
    assert.equal(exportarPasta(raiz, 'marca', 'jogo', destino), 2);
    assert.equal(readFileSync(join(destino, 'jogo', 'modulos', 'a.js'), 'utf8'), 'v1');
    assert.equal(existsSync(join(destino, 'jogo', 'modulos', 'b.js')), false);
  } finally {
    rmSync(destino, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
