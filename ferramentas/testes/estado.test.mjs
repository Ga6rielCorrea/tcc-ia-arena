import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apagarEstado, gravarEstado, lerEstado } from '../lib/estado.mjs';

const pasta = mkdtempSync(join(tmpdir(), 'tcc-estado-'));
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

test('grava, lê e apaga o estado da tarefa', () => {
  const arquivo = join(pasta, 'sub', '.tarefa-atual.json');
  assert.equal(lerEstado(arquivo), null);
  gravarEstado(arquivo, { par: 'p1', rodadas: 0 });
  assert.deepEqual(lerEstado(arquivo), { par: 'p1', rodadas: 0 });
  apagarEstado(arquivo);
  assert.equal(lerEstado(arquivo), null);
  assert.doesNotThrow(() => apagarEstado(arquivo));
});
