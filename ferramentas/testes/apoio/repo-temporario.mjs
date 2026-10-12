import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from '../../lib/git.mjs';

const ATRIBUTOS_DO_REPOSITORIO = fileURLToPath(new URL('../../../.gitattributes', import.meta.url));

export function criarRepoTemporario() {
  const raiz = mkdtempSync(join(tmpdir(), 'tcc-repo-'));
  git(raiz, ['init', '-q', '-b', 'main']);
  git(raiz, ['config', 'user.name', 'Teste']);
  git(raiz, ['config', 'user.email', 'teste@exemplo.invalid']);
  git(raiz, ['config', 'core.autocrlf', 'false']);
  git(raiz, ['config', 'commit.gpgsign', 'false']);
  mkdirSync(join(raiz, 'jogo', 'modulos'), { recursive: true });
  mkdirSync(join(raiz, 'dados'), { recursive: true });
  writeFileSync(join(raiz, 'package.json'), '{"type":"module"}\n');
  writeFileSync(join(raiz, 'jogo', 'modulos', 'lista.js'), "export const MODULOS = [\n  './modulos/exemplo.js',\n];\n");
  writeFileSync(join(raiz, 'dados', 'desvios.md'), '# Desvios\n');
  writeFileSync(join(raiz, '.gitignore'), 'dados/.tarefa-atual.json\n');
  copyFileSync(ATRIBUTOS_DO_REPOSITORIO, join(raiz, '.gitattributes'));
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'inicio']);
  return raiz;
}

export function apagarRepo(raiz) {
  rmSync(raiz, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
