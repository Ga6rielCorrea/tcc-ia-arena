import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COLUNAS_ESTIMATIVAS } from '../estimar.mjs';
import { caminhos } from '../lib/caminhos.mjs';
import { gravarCsv } from '../lib/csv.mjs';
import { criarEtiqueta, existeRef, git } from '../lib/git.mjs';
import { PARES } from '../pares.mjs';
import { concluir, selar } from '../preregistro.mjs';
import { COLUNAS_SORTEIO, sortear } from '../sorteio.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const relogio = () => new Date('2026-10-21T12:00:00.000Z');
const validacaoOk = async () => ({ ok: true, problemas: 0 });
const FICHA = '# Ficha\n\n- Data do preenchimento: 21/10/2026\n- Anos de experiência: 5\n';

function preparar({ ficha = FICHA, comBase = true } = {}) {
  const raiz = criarRepoTemporario();
  const extra = mkdtempSync(join(tmpdir(), 'tcc-prereg-'));
  limpezas.push(() => apagarRepo(raiz), () => rmSync(extra, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const anterior = process.env.TCC_AVALIACAO;
  process.env.TCC_AVALIACAO = extra;
  const c = caminhos(raiz);
  if (anterior === undefined) delete process.env.TCC_AVALIACAO;
  else process.env.TCC_AVALIACAO = anterior;
  for (const pasta of [c.bateria, c.alteracoes, c.referencia]) {
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, 'x.txt'), pasta);
  }
  mkdirSync(c.especificacoes, { recursive: true });
  for (const { par, gemeos } of PARES) for (const g of gemeos) writeFileSync(join(c.especificacoes, `${par}-${g}.md`), `# ${g}\n`);
  gravarCsv(c.estimativas, COLUNAS_ESTIMATIVAS, PARES.flatMap(({ par, gemeos }) => gemeos.map((gemeo) => ({ par, gemeo, otimista: 40, provavel: 60, pessimista: 90, esperado_sem_ia: '61.7', esperado_com_ia: 30 }))));
  writeFileSync(join(c.dados, 'participante.md'), ficha);
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'material']);
  if (comBase) criarEtiqueta(raiz, 'base-v1');
  return c;
}

function sortearDeVerdade(c) {
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, sortear(1));
  writeFileSync(c.sorteioSemente, 'semente=1\n');
}

test('selar recusa sem a etiqueta base-v1', async () => {
  const c = preparar({ comBase: false });
  await assert.rejects(selar(c, { relogio, validar: validacaoOk }), /base-v1/);
});

test('selar recusa com a ficha do participante incompleta', async () => {
  const c = preparar({ ficha: '# Ficha\n\n- Data do preenchimento:\n' });
  await assert.rejects(selar(c, { relogio, validar: validacaoOk }), /ficha do participante/);
});

test('selar recusa quando a validação do material falha e diz em qual modo, sem mandar usar --detalhes nas alterações', async () => {
  const c = preparar();
  await assert.rejects(
    selar(c, { relogio, validar: async () => ({ ok: false, problemas: 3, normal: 1, lacrado: 2 }) }),
    (erro) => /1 problema\(s\) no modo normal e 2 nas alterações/.test(erro.message) && !erro.message.includes('--detalhes'),
  );
});

test('selar recusa depois do sorteio', async () => {
  const c = preparar();
  sortearDeVerdade(c);
  await assert.rejects(selar(c, { relogio, validar: validacaoOk }), /sorteio/);
});

test('selar grava os três selos e faz o commit com estimativas, selos, ficha e desvios', async () => {
  const c = preparar();
  const { selos } = await selar(c, { relogio, validar: validacaoOk });
  const texto = readFileSync(join(c.dados, 'selos.txt'), 'utf8');
  for (const nome of ['bateria', 'alteracoes', 'referencia']) {
    assert.match(selos[nome], /^[0-9a-f]{64}$/);
    assert.match(texto, new RegExp(`^${nome}=${selos[nome]} arquivos=1$`, 'm'));
  }
  assert.match(texto, /^data=2026-10-21T12:00:00.000Z$/m);
  assert.equal(git(c.raiz, ['log', '-1', '--format=%s']), 'pre-registro - especificacoes, estimativas e selos');
  assert.equal(git(c.raiz, ['status', '--porcelain', '--', 'dados/selos.txt']), '');
});

test('concluir recusa sem sorteio', async () => {
  const c = preparar();
  await selar(c, { relogio, validar: validacaoOk });
  assert.throws(() => concluir(c), /sorteio/);
});

test('concluir recusa se uma pasta selada mudou depois do selar', async () => {
  const c = preparar();
  await selar(c, { relogio, validar: validacaoOk });
  sortearDeVerdade(c);
  writeFileSync(join(c.bateria, 'x.txt~'), 'cópia do editor');
  assert.throws(() => concluir(c), /bateria.*mudou/);
});

test('concluir recusa com as anotações do preparo dentro do repositório', async () => {
  const c = preparar();
  await selar(c, { relogio, validar: validacaoOk });
  sortearDeVerdade(c);
  mkdirSync(join(c.raiz, 'docs', 'superpowers'), { recursive: true });
  assert.throws(() => concluir(c), /docs.superpowers/);
});

test('concluir faz o commit do sorteio e cria inicio-p0', async () => {
  const c = preparar();
  await selar(c, { relogio, validar: validacaoOk });
  sortearDeVerdade(c);
  assert.deepEqual(concluir(c), { etiqueta: 'inicio-p0' });
  assert.ok(existeRef(c.raiz, 'inicio-p0'));
  assert.equal(git(c.raiz, ['log', '-1', '--format=%s']), 'pre-registro - sorteio');
  assert.equal(git(c.raiz, ['status', '--porcelain', '--', 'dados']), '');
});

test('concluir recusa com mudança sem commit numa especificação ou num arquivo pré-registrado', async () => {
  const c = preparar();
  await selar(c, { relogio, validar: validacaoOk });
  sortearDeVerdade(c);
  writeFileSync(join(c.especificacoes, 'p1-patrulheiro.md'), '# patrulheiro mudado\n');
  assert.throws(() => concluir(c), /sem commit.*docs\/especificacoes\/p1-patrulheiro\.md/s);
  assert.equal(existeRef(c.raiz, 'inicio-p0'), false);
});
