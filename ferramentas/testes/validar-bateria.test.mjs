import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';
import { conferirEstrutura, opcoesDaLinhaDeComando, validarAlteracao, validarMutantes, validarReferencia, validarTudo } from '../validar-bateria.mjs';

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

const SUITE = (nomes) => [
  "import { test } from 'node:test';",
  "import assert from 'node:assert/strict';",
  "import { join } from 'node:path';",
  "import { pathToFileURL } from 'node:url';",
  "const mod = await import(pathToFileURL(join(process.env.JOGO_RAIZ, 'modulos', 'aa.js')).href);",
  ...nomes.map(([nome, corpo]) => `test(${JSON.stringify(nome)}, () => { ${corpo} });`),
  '',
].join('\n');

const BATERIA = [['R1.1 - soma', 'assert.equal(mod.soma(1, 2), 3);'], ['R2.1 - dobro', 'assert.equal(mod.dobro(2), 4);']];
const ORIGINAL = 'export const soma = (a, b) => a + b;\nexport const dobro = (x) => x * 2;\nexport function instalar() {}\n';
const PAR_DE_TESTE = [{ par: 'p1', nome: 'T', gemeos: ['aa', 'bb'] }];

function prepararExecucao() {
  const { c } = prepararMaterial();
  mkdirSync(join(c.jogo, 'modulos'), { recursive: true });
  writeFileSync(join(c.jogo, 'modulos', 'lista.js'), 'export const MODULOS = [];\n');
  writeFileSync(join(c.bateria, 'p1-aa.test.mjs'), SUITE(BATERIA));
  writeFileSync(join(c.bateria, 'p1-aa.itens.json'), JSON.stringify({ automaticos: BATERIA.map(([n]) => n), visuais: [] }));
  const original = join(c.referencia, 'original', 'p1-aa');
  mkdirSync(original, { recursive: true });
  writeFileSync(join(original, 'aa.js'), ORIGINAL);
  return c;
}

test('a referência que cumpre a bateria passa em todos os itens listados', async () => {
  const c = prepararExecucao();
  assert.deepEqual(await validarReferencia(c, 'p1-aa'), { listados: 2, aprovados: 2, faltando: [], extras: [], falhas: [] });
});

test('item listado que não roda, teste fora da lista e falha aparecem', async () => {
  const c = prepararExecucao();
  writeFileSync(join(c.bateria, 'p1-aa.itens.json'), JSON.stringify({ automaticos: ['R1.1 - soma', 'R9.9 - fantasma'], visuais: [] }));
  writeFileSync(join(c.referencia, 'original', 'p1-aa', 'aa.js'), ORIGINAL.replace('x * 2', 'x * 3'));
  assert.deepEqual(await validarReferencia(c, 'p1-aa'), { listados: 2, aprovados: 1, faltando: ['R9.9 - fantasma'], extras: ['R2.1 - dobro'], falhas: ['R9.9 - fantasma'] });
});

test('mutantes são contados pelo requisito: morto, sobrevivente e inválido', async () => {
  const c = prepararExecucao();
  mkdirSync(join(c.referencia, 'mutantes'), { recursive: true });
  writeFileSync(join(c.referencia, 'mutantes', 'p1-aa.json'), JSON.stringify([
    { requisito: 'R1', arquivo: 'aa.js', trocar: 'a + b', por: 'a - b' },
    { requisito: 'R2', arquivo: 'aa.js', trocar: 'x * 2', por: 'x * 2 + 0' },
    { requisito: 'R3', arquivo: 'aa.js', trocar: 'nada disso', por: 'x' },
  ]));
  assert.deepEqual(await validarMutantes(c, 'p1-aa'), { total: 3, mortos: 1, sobreviventes: ['R2'], invalidos: ['R3'], cobertosPorVisual: [] });
});

test('mutante que sobrevive mas está marcado como coberto por um item visual não conta como sobrevivente', async () => {
  const c = prepararExecucao();
  mkdirSync(join(c.referencia, 'mutantes'), { recursive: true });
  writeFileSync(join(c.referencia, 'mutantes', 'p1-aa.json'), JSON.stringify([
    { requisito: 'R1', arquivo: 'aa.js', trocar: 'a + b', por: 'a - b', visual: 'V1' },
    { requisito: 'R2', arquivo: 'aa.js', trocar: 'x * 2', por: 'x * 2 + 0', visual: 'V2' },
  ]));
  assert.deepEqual(await validarMutantes(c, 'p1-aa'), { total: 2, mortos: 1, sobreviventes: [], invalidos: [], cobertosPorVisual: ['R2 (V2)'] });
});

test('mutante que impede o módulo de carregar é inválido, não morto', async () => {
  const c = prepararExecucao();
  mkdirSync(join(c.referencia, 'mutantes'), { recursive: true });
  writeFileSync(join(c.referencia, 'mutantes', 'p1-aa.json'), JSON.stringify([{ requisito: 'R1', arquivo: 'aa.js', trocar: 'a + b', por: 'a + ' }]));
  assert.deepEqual(await validarMutantes(c, 'p1-aa'), { total: 1, mortos: 0, sobreviventes: [], invalidos: ['R1'], cobertosPorVisual: [] });
});

test('a validação não deixa rastro no jogo de verdade', async () => {
  const c = prepararExecucao();
  await validarReferencia(c, 'p1-aa');
  assert.deepEqual(readdirSync(join(c.jogo, 'modulos')), ['lista.js']);
});

function prepararAlteracao(testes, alterada = `${ORIGINAL}export const triplo = (x) => x * 3;\n`) {
  const c = prepararExecucao();
  mkdirSync(c.alteracoes, { recursive: true });
  writeFileSync(join(c.alteracoes, 'p1-aa.test.mjs'), SUITE(testes));
  writeFileSync(join(c.alteracoes, 'p1-aa.itens.json'), JSON.stringify({ automaticos: testes.map(([n]) => n), visuais: ['V1 - aparece'] }));
  writeFileSync(join(c.alteracoes, 'p1-aa.md'), '# Mudança\n');
  mkdirSync(join(c.referencia, 'alterada', 'p1-aa'), { recursive: true });
  writeFileSync(join(c.referencia, 'alterada', 'p1-aa', 'aa.js'), alterada);
  return c;
}

test('alteração válida: a alterada passa em tudo, a original falha só nos A', async () => {
  const c = prepararAlteracao([['R1.1 - soma', 'assert.equal(mod.soma(1, 2), 3);'], ['A1 - triplo', 'assert.equal(mod.triplo(2), 6);'], ['A2 - triplo de zero', 'assert.equal(mod.triplo(0), 0);']]);
  const r = await validarAlteracao(c, 'p1-aa');
  assert.deepEqual({ a: r.a, r: r.r, visuais: r.visuais, problemas: r.problemas }, { a: 2, r: 1, visuais: 1, problemas: [] });
});

test('A que já passa na original e R fora da bateria viram problemas sem citar nomes', async () => {
  const c = prepararAlteracao([['R7.1 - inventado', 'assert.ok(true);'], ['A1 - soma de novo', 'assert.equal(mod.soma(2, 2), 4);'], ['A2 - triplo', 'assert.equal(mod.triplo(2), 6);']]);
  const r = await validarAlteracao(c, 'p1-aa');
  assert.deepEqual(r.problemas, ['p1-aa: 1 teste(s) R não existe(m) na bateria', 'p1-aa: 1 teste(s) A já passa(m) na versão original']);
  assert.ok(r.problemas.every((p) => !p.includes('inventado') && !p.includes('soma de novo')));
});

test('teste R mantido com corpo diferente do da bateria vira problema sem citar o nome', async () => {
  const c = prepararAlteracao([['R1.1 - soma', 'assert.equal(mod.soma(2, 1), 3);'], ['A1 - triplo', 'assert.equal(mod.triplo(2), 6);'], ['A2 - triplo de zero', 'assert.equal(mod.triplo(0), 0);']]);
  assert.deepEqual((await validarAlteracao(c, 'p1-aa')).problemas, ['p1-aa: 1 teste(s) R diferente(s) da bateria']);
});

test('o modo das alterações só imprime nomes com --detalhes', async () => {
  const c = prepararAlteracao([['R1.1 - soma', 'assert.equal(mod.soma(1, 2), 3);'], ['A1 - triplo secreto', 'assert.equal(mod.triplo(2), 7);']]);
  const textos = [];
  const saida = { write: (t) => textos.push(t) };
  const r1 = await validarTudo(c, { alteracoes: true, filtro: ['p1-aa'], pares: PAR_DE_TESTE, saida });
  assert.equal(r1.ok, false);
  assert.ok(!textos.join('').includes('secreto'));
  textos.length = 0;
  await validarTudo(c, { alteracoes: true, detalhes: true, filtro: ['p1-aa'], pares: PAR_DE_TESTE, saida });
  assert.ok(textos.join('').includes('A1 - triplo secreto'));
});

test('no modo normal, a linha do gêmeo traz a referência e os mutantes, e tudo certo fecha com ok', async () => {
  const c = prepararExecucao();
  writeFileSync(join(c.bateria, 'p1-aa.itens.json'), JSON.stringify({ automaticos: BATERIA.map(([n]) => n), visuais: [] }));
  mkdirSync(join(c.referencia, 'mutantes'), { recursive: true });
  writeFileSync(join(c.referencia, 'mutantes', 'p1-aa.json'), JSON.stringify([{ requisito: 'R1', arquivo: 'aa.js', trocar: 'a + b', por: 'a - b' }]));
  const textos = [];
  const r = await validarTudo(c, { filtro: ['p1-aa'], pares: PAR_DE_TESTE, saida: { write: (t) => textos.push(t) } });
  const texto = textos.join('');
  assert.match(texto, /p1-aa: referência 2\/2; mutantes 1\/1/);
  assert.equal(r.ok, false);
  assert.match(texto, /itens automáticos precisam ser R1\.1 a R4\.2/);
});

test('JSON lacrado malformado vira problema com o caminho do arquivo, sem nenhum trecho do conteúdo', async () => {
  const c = prepararAlteracao([['R1.1 - soma', 'assert.equal(mod.soma(1, 2), 3);'], ['A1 - triplo', 'assert.equal(mod.triplo(2), 6);'], ['A2 - triplo de zero', 'assert.equal(mod.triplo(0), 0);']]);
  writeFileSync(join(c.alteracoes, 'p1-aa.itens.json'), '{"automaticos": [segredo das alteracoes]}');
  mkdirSync(join(c.referencia, 'mutantes'), { recursive: true });
  writeFileSync(join(c.referencia, 'mutantes', 'p1-aa.json'), '[{"trocar": segredo dos mutantes}]');
  const textos = [];
  const saida = { write: (t) => textos.push(t) };
  const lacrado = await validarTudo(c, { alteracoes: true, filtro: ['p1-aa'], pares: PAR_DE_TESTE, saida });
  const normal = await validarTudo(c, { filtro: ['p1-aa'], pares: PAR_DE_TESTE, saida });
  const texto = textos.join('');
  assert.equal(lacrado.ok, false);
  assert.equal(normal.ok, false);
  assert.ok(!texto.includes('segredo'), texto);
  assert.match(texto, /p1-aa\.itens\.json/);
  assert.match(texto, /p1-aa\.json/);
});

test('a linha de comando só aceita --alteracoes com --detalhes dentro de um subagente lacrado (TCC_LACRADO=1)', () => {
  assert.throws(() => opcoesDaLinhaDeComando(['--alteracoes', '--detalhes'], {}), /lacrad/);
  assert.deepEqual(opcoesDaLinhaDeComando(['--alteracoes', '--detalhes', 'p1-aa'], { TCC_LACRADO: '1' }), { alteracoes: true, detalhes: true, filtro: ['p1-aa'] });
  assert.deepEqual(opcoesDaLinhaDeComando(['--detalhes'], {}), { alteracoes: false, detalhes: true, filtro: null });
  assert.deepEqual(opcoesDaLinhaDeComando(['--alteracoes', 'p1-aa', 'p1-bb'], {}), { alteracoes: true, detalhes: false, filtro: ['p1-aa', 'p1-bb'] });
});

test('teste do arquivo fora da lista de itens e nome da lista fora do padrão viram problemas sem citar nomes', async () => {
  const c = prepararAlteracao([['R1.1 - soma', 'assert.equal(mod.soma(1, 2), 3);'], ['A1 - triplo', 'assert.equal(mod.triplo(2), 6);'], ['A2 - triplo de zero', 'assert.equal(mod.triplo(0), 0);'], ['A3 - escondido', 'assert.equal(mod.triplo(1), 3);'], ['Triplo de dois', 'assert.equal(mod.triplo(2), 6);']]);
  writeFileSync(join(c.alteracoes, 'p1-aa.itens.json'), JSON.stringify({ automaticos: ['R1.1 - soma', 'A1 - triplo', 'A2 - triplo de zero', 'Triplo de dois'], visuais: ['V1 - aparece'] }));
  const r = await validarAlteracao(c, 'p1-aa');
  assert.deepEqual(r.problemas, ['p1-aa: 1 teste(s) do arquivo fora da lista de itens', 'p1-aa: 1 nome(s) da lista fora do padrão "A<n> - " ou "R<n>.<n> - "']);
  assert.ok(r.problemas.every((p) => !p.includes('escondido') && !p.includes('Triplo de dois')));
});

test('ajudante do começo do arquivo de alteração diferente do da bateria vira problema sem citar o conteúdo', async () => {
  const r21 = ['R2.1 - dobro', 'assert.equal(mod.dobro(ENTRADA), ENTRADA * 2);'];
  const testes = [r21, ['A1 - triplo', 'assert.equal(mod.triplo(2), 6);'], ['A2 - triplo de zero', 'assert.equal(mod.triplo(0), 0);']];
  const c = prepararAlteracao(testes);
  const comAjudante = (texto, valor) => texto.replace('const mod =', `const ENTRADA = ${valor};\nconst mod =`);
  writeFileSync(join(c.bateria, 'p1-aa.test.mjs'), comAjudante(SUITE([BATERIA[0], r21]), 2));
  writeFileSync(join(c.alteracoes, 'p1-aa.test.mjs'), comAjudante(SUITE(testes), 0));
  const r = await validarAlteracao(c, 'p1-aa');
  assert.deepEqual(r.problemas, ['p1-aa: o começo do arquivo (importações e ajudantes) não repete o da bateria']);
  assert.ok(!r.problemas.join().includes('ENTRADA'));
});

test('começo da bateria repetido em bloco, com o apoio pelo caminho da bateria e ajudantes novos depois, não é problema', async () => {
  const testes = [['R1.1 - soma', 'assert.equal(mod.soma(UM, 2), 3);'], ['A1 - triplo', 'assert.equal(mod.triplo(DOIS), 6);'], ['A2 - triplo de zero', 'assert.equal(mod.triplo(0), 0);']];
  const c = prepararAlteracao(testes);
  writeFileSync(join(c.bateria, 'apoio.mjs'), 'export const UM = 1;\n');
  writeFileSync(join(c.bateria, 'p1-aa.test.mjs'), SUITE([testes[0], BATERIA[1]]).replace('const mod =', "import { UM } from './apoio.mjs';\n\nconst mod ="));
  writeFileSync(join(c.alteracoes, 'p1-aa.test.mjs'), SUITE(testes).replace('const mod =', "import { UM } from '../bateria/apoio.mjs';\nconst mod =").replace('\ntest(', '\nconst DOIS = 2;\n\ntest('));
  assert.deepEqual((await validarAlteracao(c, 'p1-aa')).problemas, []);
});
