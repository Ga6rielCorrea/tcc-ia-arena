import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';
import { conferirEstrutura } from '../validar-bateria.mjs';

const pastas = [];
after(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })));

const AUTOMATICOS = ['R1.1 - a', 'R1.2 - b', 'R2.1 - c', 'R2.2 - d', 'R3.1 - e', 'R3.2 - f', 'R4.1 - g', 'R4.2 - h'];
const VISUAIS = ['V1 - Aparece na tela.', 'V2 - Some ao encostar.'];

function especificacao(titulo, { funcoes = ['criarCoisa', 'instalar'], cuidados = ['C4', 'C5'], extra = '' } = {}) {
  return [
    `# ${titulo}`, '', `Objetivo. ${extra}`, '', '## Interface', '',
    ...funcoes.map((f) => `- \`${f}(x)\`: faz algo.`), '',
    '## Requisitos', '', '1. **Um.** a', '2. **Dois.** b', '3. **Três.** c', '4. **Quatro.** d', '',
    '## Conferir no navegador', '', '1. Aparece na tela.', '2. Some ao encostar.', '',
    '## Cuidados de interação', '', ...cuidados.map((codigo) => `- **${codigo}** — cuidado.`), '',
  ].join('\n');
}

function prepararMaterial({ par = 'p1', gemeos = ['aa', 'bb'], especificacoes = {} } = {}) {
  const raiz = mkdtempSync(join(tmpdir(), 'tcc-valida-'));
  pastas.push(raiz);
  const anterior = process.env.TCC_AVALIACAO;
  process.env.TCC_AVALIACAO = join(raiz, 'avaliacao');
  const c = caminhos(join(raiz, 'arena'));
  if (anterior === undefined) delete process.env.TCC_AVALIACAO;
  else process.env.TCC_AVALIACAO = anterior;
  mkdirSync(c.especificacoes, { recursive: true });
  mkdirSync(c.bateria, { recursive: true });
  for (const gemeo of gemeos) {
    writeFileSync(join(c.especificacoes, `${par}-${gemeo}.md`), especificacoes[gemeo] ?? especificacao(`Coisa ${gemeo}`));
    writeFileSync(join(c.bateria, `${par}-${gemeo}.test.mjs`), '');
    writeFileSync(join(c.bateria, `${par}-${gemeo}.itens.json`), JSON.stringify({ automaticos: AUTOMATICOS, visuais: VISUAIS }));
  }
  return { c, pares: [{ par, nome: 'Teste', gemeos }] };
}

test('material completo e com a mesma forma nos dois gêmeos não tem problema', () => {
  const { c, pares } = prepararMaterial();
  assert.deepEqual(conferirEstrutura(c, { pares }), { problemas: [], gemeos: 2 });
});

test('arquivo que falta vira problema', () => {
  const { c, pares } = prepararMaterial();
  unlinkSync(join(c.bateria, 'p1-bb.test.mjs'));
  assert.deepEqual(conferirEstrutura(c, { pares }).problemas, ['p1-bb: falta p1-bb.test.mjs']);
});

test('nomes automáticos fora de R1.1 a R4.2 viram problema', () => {
  const { c, pares } = prepararMaterial();
  writeFileSync(join(c.bateria, 'p1-aa.itens.json'), JSON.stringify({ automaticos: [...AUTOMATICOS.slice(0, 7), 'R4.3 - h'], visuais: VISUAIS }));
  assert.deepEqual(conferirEstrutura(c, { pares }).problemas, ['p1-aa: os itens automáticos precisam ser R1.1 a R4.2, nessa ordem']);
});

test('item visual diferente da frase da especificação vira problema', () => {
  const { c, pares } = prepararMaterial();
  writeFileSync(join(c.bateria, 'p1-aa.itens.json'), JSON.stringify({ automaticos: AUTOMATICOS, visuais: ['V1 - Aparece na tela.', 'V2 - Some.'] }));
  assert.deepEqual(conferirEstrutura(c, { pares }).problemas, ['p1-aa: o item visual V2 não é igual à frase da especificação']);
});

test('especificação com termo proibido vira problema', () => {
  const { c, pares } = prepararMaterial({ especificacoes: { aa: especificacao('Coisa aa', { extra: 'Usada no experimento.' }) } });
  assert.deepEqual(conferirEstrutura(c, { pares }).problemas, ['p1-aa: termo proibido na especificação: experimento']);
});

test('gêmeos com forma diferente viram problema', () => {
  const { c, pares } = prepararMaterial({ especificacoes: { bb: especificacao('Coisa bb', { funcoes: ['criarCoisa', 'lerCoisa', 'instalar'], cuidados: ['C4', 'C6'] }) } });
  assert.deepEqual(conferirEstrutura(c, { pares }).problemas, ['p1: os gêmeos têm números diferentes de funções na interface', 'p1: os gêmeos têm cuidados de interação diferentes']);
});

test('no p3 a diferença só no C3 é aceita', () => {
  const { c, pares } = prepararMaterial({ par: 'p3', especificacoes: { aa: especificacao('Coisa aa', { cuidados: ['C3', 'C4', 'C5'] }) } });
  assert.deepEqual(conferirEstrutura(c, { pares }).problemas, []);
});

test('com filtro, só os gêmeos pedidos são conferidos, e o par só quando os dois estão no filtro', () => {
  const { c, pares } = prepararMaterial({ especificacoes: { bb: especificacao('Coisa bb', { cuidados: ['C6'] }) } });
  unlinkSync(join(c.bateria, 'p1-bb.itens.json'));
  assert.deepEqual(conferirEstrutura(c, { pares, filtro: ['p1-aa'] }), { problemas: [], gemeos: 1 });
});
