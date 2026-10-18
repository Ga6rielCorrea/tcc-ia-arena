import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, sep } from 'node:path';
import { lerItens, rodarTestes } from './avaliar.mjs';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { lerEspecificacao, termosProibidosEm } from './lib/especificacao.mjs';
import { PARES } from './pares.mjs';

const LIMPEZA = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 };

export const NOMES_AUTOMATICOS = ['R1.1', 'R1.2', 'R2.1', 'R2.2', 'R3.1', 'R3.2', 'R4.1', 'R4.2'];
export const EXCECOES_DE_CUIDADOS = { p3: ['C3'] };

const prefixoDoNome = (nome) => String(nome).split(' - ')[0];

function lerJson(arquivo) {
  try {
    return JSON.parse(readFileSync(arquivo, 'utf8'));
  } catch {
    return null;
  }
}

function conferirGemeo(c, id, problemas) {
  const arquivoEspecificacao = join(c.especificacoes, `${id}.md`);
  const arquivoTestes = join(c.bateria, `${id}.test.mjs`);
  const arquivoItens = join(c.bateria, `${id}.itens.json`);
  for (const arquivo of [arquivoEspecificacao, arquivoTestes, arquivoItens]) {
    if (!existsSync(arquivo)) problemas.push(`${id}: falta ${basename(arquivo)}`);
  }
  if (!existsSync(arquivoEspecificacao)) return null;
  const texto = readFileSync(arquivoEspecificacao, 'utf8');
  const especificacao = lerEspecificacao(texto);
  const formaCerta = especificacao.requisitos.map((r) => r.numero).join() === '1,2,3,4'
    && especificacao.visuais.length === 2
    && especificacao.cuidados.length > 0
    && especificacao.funcoes.includes('instalar');
  if (!formaCerta) problemas.push(`${id}: a especificação precisa de 4 requisitos, 2 itens de conferência, cuidados e instalar`);
  const proibidos = termosProibidosEm(texto);
  if (proibidos.length > 0) problemas.push(`${id}: termo proibido na especificação: ${proibidos.join(', ')}`);
  if (!existsSync(arquivoItens)) return especificacao;
  const itens = lerJson(arquivoItens);
  if (!itens || !Array.isArray(itens.automaticos) || !Array.isArray(itens.visuais)) {
    problemas.push(`${id}: ${basename(arquivoItens)} precisa ter as listas automaticos e visuais`);
    return especificacao;
  }
  if (itens.automaticos.map(prefixoDoNome).join() !== NOMES_AUTOMATICOS.join()) {
    problemas.push(`${id}: os itens automáticos precisam ser R1.1 a R4.2, nessa ordem`);
  }
  if (itens.visuais.length !== 2) problemas.push(`${id}: a bateria precisa de 2 itens visuais`);
  especificacao.visuais.forEach((frase, i) => {
    if (itens.visuais[i] !== undefined && itens.visuais[i] !== `V${i + 1} - ${frase}`) {
      problemas.push(`${id}: o item visual V${i + 1} não é igual à frase da especificação`);
    }
  });
  return especificacao;
}

function cuidadosComparaveis(par, especificacao) {
  const excecoes = EXCECOES_DE_CUIDADOS[par] ?? [];
  return especificacao.cuidados.filter((codigo) => !excecoes.includes(codigo)).sort().join();
}

export function conferirEstrutura(c, { pares = PARES, filtro = null } = {}) {
  const problemas = [];
  let gemeos = 0;
  for (const { par, gemeos: doPar } of pares) {
    const lidas = [];
    for (const gemeo of doPar) {
      const id = `${par}-${gemeo}`;
      if (filtro && !filtro.includes(id)) continue;
      gemeos += 1;
      lidas.push(conferirGemeo(c, id, problemas));
    }
    if (lidas.length !== 2 || lidas.some((e) => e === null)) continue;
    const [a, b] = lidas;
    if (a.funcoes.length !== b.funcoes.length) problemas.push(`${par}: os gêmeos têm números diferentes de funções na interface`);
    if (cuidadosComparaveis(par, a) !== cuidadosComparaveis(par, b)) problemas.push(`${par}: os gêmeos têm cuidados de interação diferentes`);
  }
  return { problemas, gemeos };
}

export async function rodarContraPasta(c, { arquivoTestes, pastaModulo, trocas = [] }) {
  const pasta = mkdtempSync(join(tmpdir(), 'tcc-ref-'));
  try {
    const jogo = join(pasta, 'jogo');
    cpSync(c.jogo, jogo, { recursive: true });
    cpSync(pastaModulo, join(jogo, 'modulos'), { recursive: true });
    for (const { arquivo, trocar, por } of trocas) {
      const alvo = join(jogo, 'modulos', arquivo);
      writeFileSync(alvo, readFileSync(alvo, 'utf8').split(trocar).join(por));
    }
    return await rodarTestes(arquivoTestes, jogo);
  } finally {
    rmSync(pasta, LIMPEZA);
  }
}

export async function validarReferencia(c, id) {
  const { automaticos } = lerItens(join(c.bateria, `${id}.itens.json`));
  const resultados = await rodarContraPasta(c, { arquivoTestes: join(c.bateria, `${id}.test.mjs`), pastaModulo: join(c.referencia, 'original', id) });
  const faltando = automaticos.filter((nome) => !resultados.has(nome));
  const extras = [...resultados.keys()].filter((nome) => !automaticos.includes(nome));
  const falhas = automaticos.filter((nome) => resultados.get(nome) !== true);
  return { listados: automaticos.length, aprovados: automaticos.length - falhas.length, faltando, extras, falhas };
}

function ocorrencias(texto, trecho) {
  return trecho ? texto.split(trecho).length - 1 : 0;
}

function lerJsonSemConteudo(arquivo) {
  try {
    return JSON.parse(readFileSync(arquivo, 'utf8'));
  } catch {
    throw new Error(`JSON inválido em ${basename(arquivo)}`);
  }
}

function lerItensSemConteudo(arquivo) {
  const itens = lerJsonSemConteudo(arquivo);
  if (!Array.isArray(itens?.automaticos) || !Array.isArray(itens?.visuais)) throw new Error(`${basename(arquivo)} precisa ter as listas automaticos e visuais`);
  return itens;
}

export function opcoesDaLinhaDeComando(argumentos, ambiente = process.env) {
  const alteracoes = argumentos.includes('--alteracoes');
  const detalhes = argumentos.includes('--detalhes');
  if (alteracoes && detalhes && ambiente.TCC_LACRADO !== '1') {
    throw new Error('--detalhes com --alteracoes mostra material lacrado: só um subagente lacrado roda isso (com TCC_LACRADO=1)');
  }
  const ids = argumentos.filter((argumento) => !argumento.startsWith('--'));
  return { alteracoes, detalhes, filtro: ids.length > 0 ? ids : null };
}

export async function validarMutantes(c, id) {
  const mutantes = lerJsonSemConteudo(join(c.referencia, 'mutantes', `${id}.json`));
  const pastaModulo = join(c.referencia, 'original', id);
  const arquivoTestes = join(c.bateria, `${id}.test.mjs`);
  let mortos = 0;
  const sobreviventes = [];
  const invalidos = [];
  const cobertosPorVisual = [];
  for (const mutante of mutantes) {
    const alvo = join(pastaModulo, mutante.arquivo ?? '');
    if (!existsSync(alvo) || ocorrencias(readFileSync(alvo, 'utf8'), mutante.trocar) !== 1) {
      invalidos.push(mutante.requisito);
      continue;
    }
    const resultados = await rodarContraPasta(c, { arquivoTestes, pastaModulo, trocas: [mutante] });
    const nomes = [...resultados.keys()].filter((nome) => /^[RA]\d/.test(nome));
    if (nomes.length === 0) {
      invalidos.push(mutante.requisito);
    } else if (nomes.some((nome) => nome.startsWith(`${mutante.requisito}.`) && resultados.get(nome) !== true)) {
      mortos += 1;
    } else if (mutante.visual) {
      cobertosPorVisual.push(`${mutante.requisito} (${mutante.visual})`);
    } else {
      sobreviventes.push(mutante.requisito);
    }
  }
  return { total: mutantes.length, mortos, sobreviventes, invalidos, cobertosPorVisual };
}

export function blocosDeTeste(texto) {
  const blocos = new Map();
  let nome = null;
  let linhas = [];
  const fechar = () => {
    if (nome !== null) blocos.set(nome, linhas.join('\n').trimEnd());
  };
  for (const linha of texto.split(/\r?\n/)) {
    const inicio = /^test\((['"`])(.*?)\1/.exec(linha);
    if (inicio) {
      fechar();
      nome = inicio[2];
      linhas = [linha];
    } else if (nome !== null) {
      linhas.push(linha);
    }
  }
  fechar();
  return blocos;
}

const PADRAO_DOS_NOMES = /^(A\d|R\d\.\d) - /;

function comecoDoArquivo(texto) {
  const linhas = [];
  for (const linha of texto.split(/\r?\n/)) {
    if (/^test\(/.test(linha)) break;
    if (linha.trim() !== '') linhas.push(linha.trimEnd());
  }
  return linhas.join('\n');
}

function repeteOComecoDaBateria(textoDaBateria, textoDaAlteracao) {
  const daBateria = comecoDoArquivo(textoDaBateria.split('./apoio.mjs').join('../bateria/apoio.mjs'));
  return daBateria === '' || `\n${comecoDoArquivo(textoDaAlteracao)}\n`.includes(`\n${daBateria}\n`);
}

export async function validarAlteracao(c, id) {
  const arquivos = {
    pedido: join(c.alteracoes, `${id}.md`),
    testes: join(c.alteracoes, `${id}.test.mjs`),
    itens: join(c.alteracoes, `${id}.itens.json`),
    alterada: join(c.referencia, 'alterada', id),
    original: join(c.referencia, 'original', id),
  };
  const ausentes = Object.values(arquivos).filter((arquivo) => !existsSync(arquivo));
  if (ausentes.length > 0) {
    const problemas = ausentes.map((arquivo) => `${id}: falta ${relative(c.avaliacao, arquivo).split(sep).join('/')}`);
    return { a: 0, r: 0, visuais: 0, problemas, falhasAlterada: [], aPassamNaOriginal: [], rFalhamNaOriginal: [], rDiferentes: [], rForaDaBateria: [], foraDaLista: [], nomesForaDoPadrao: [] };
  }
  const { automaticos, visuais } = lerItensSemConteudo(arquivos.itens);
  const testesA = automaticos.filter((nome) => nome.startsWith('A'));
  const testesR = automaticos.filter((nome) => nome.startsWith('R'));
  const naAlterada = await rodarContraPasta(c, { arquivoTestes: arquivos.testes, pastaModulo: arquivos.alterada });
  const naOriginal = await rodarContraPasta(c, { arquivoTestes: arquivos.testes, pastaModulo: arquivos.original });
  const nomesDaBateria = lerItens(join(c.bateria, `${id}.itens.json`)).automaticos;
  const textoDaBateria = readFileSync(join(c.bateria, `${id}.test.mjs`), 'utf8');
  const textoDaAlteracao = readFileSync(arquivos.testes, 'utf8');
  const blocosDaBateria = blocosDeTeste(textoDaBateria);
  const blocosDaAlteracao = blocosDeTeste(textoDaAlteracao);
  const falhasAlterada = automaticos.filter((nome) => naAlterada.get(nome) !== true);
  const rForaDaBateria = testesR.filter((nome) => !nomesDaBateria.includes(nome));
  const rDiferentes = testesR.filter((nome) => nomesDaBateria.includes(nome) && blocosDaBateria.get(nome) !== blocosDaAlteracao.get(nome));
  const aPassamNaOriginal = testesA.filter((nome) => naOriginal.get(nome) === true);
  const rFalhamNaOriginal = testesR.filter((nome) => nomesDaBateria.includes(nome) && naOriginal.get(nome) !== true);
  const foraDaLista = [...naAlterada.keys()].filter((nome) => !automaticos.includes(nome));
  const nomesForaDoPadrao = automaticos.filter((nome) => !PADRAO_DOS_NOMES.test(nome));
  const problemas = [];
  if (falhasAlterada.length > 0) problemas.push(`${id}: ${falhasAlterada.length} teste(s) falha(m) na versão alterada`);
  if (rForaDaBateria.length > 0) problemas.push(`${id}: ${rForaDaBateria.length} teste(s) R não existe(m) na bateria`);
  if (rDiferentes.length > 0) problemas.push(`${id}: ${rDiferentes.length} teste(s) R diferente(s) da bateria`);
  if (aPassamNaOriginal.length > 0) problemas.push(`${id}: ${aPassamNaOriginal.length} teste(s) A já passa(m) na versão original`);
  if (rFalhamNaOriginal.length > 0) problemas.push(`${id}: ${rFalhamNaOriginal.length} teste(s) R falha(m) na versão original`);
  if (testesA.length < 2 || testesA.length > 3 || visuais.length !== 1) problemas.push(`${id}: precisa de 2 ou 3 testes A e 1 item visual`);
  if (foraDaLista.length > 0) problemas.push(`${id}: ${foraDaLista.length} teste(s) do arquivo fora da lista de itens`);
  if (nomesForaDoPadrao.length > 0) problemas.push(`${id}: ${nomesForaDoPadrao.length} nome(s) da lista fora do padrão "A<n> - " ou "R<n>.<n> - "`);
  if (!repeteOComecoDaBateria(textoDaBateria, textoDaAlteracao)) problemas.push(`${id}: o começo do arquivo (importações e ajudantes) não repete o da bateria`);
  return { a: testesA.length, r: testesR.length, visuais: visuais.length, problemas, falhasAlterada, aPassamNaOriginal, rFalhamNaOriginal, rDiferentes, rForaDaBateria, foraDaLista, nomesForaDoPadrao };
}

async function linhaNormal(c, id, detalhes) {
  const problemas = [];
  const partes = [];
  if (!existsSync(join(c.referencia, 'original', id))) {
    problemas.push(`${id}: falta a referência`);
  } else {
    const r = await validarReferencia(c, id);
    partes.push(`referência ${r.aprovados}/${r.listados}`);
    if (r.falhas.length > 0) problemas.push(`${id}: ${r.falhas.length} item(ns) da lista não passou(aram)${detalhes ? `: ${r.falhas.join('; ')}` : ''}`);
    if (r.faltando.length > 0) problemas.push(`${id}: item(ns) da lista que não rodou(aram): ${r.faltando.join('; ')}`);
    if (r.extras.length > 0) problemas.push(`${id}: teste(s) fora da lista: ${r.extras.join('; ')}`);
  }
  if (!existsSync(join(c.referencia, 'mutantes', `${id}.json`))) {
    problemas.push(`${id}: faltam os mutantes`);
  } else if (existsSync(join(c.referencia, 'original', id))) {
    const m = await validarMutantes(c, id);
    partes.push(`mutantes ${m.mortos}/${m.total}${m.cobertosPorVisual.length > 0 ? ` (+ ${m.cobertosPorVisual.join(', ')} pelo item visual)` : ''}`);
    for (const requisito of m.sobreviventes) problemas.push(`${id}: mutante de ${requisito} sobreviveu`);
    for (const requisito of m.invalidos) problemas.push(`${id}: mutante de ${requisito} inválido`);
  }
  return { linha: `${id}: ${partes.length > 0 ? partes.join('; ') : 'sem execução'}`, problemas, detalhesExtras: [] };
}

async function linhaDaAlteracao(c, id, detalhes) {
  const r = await validarAlteracao(c, id);
  const detalhesExtras = [];
  if (detalhes) {
    const grupos = [['falham na alterada', r.falhasAlterada], ['R fora da bateria', r.rForaDaBateria], ['R diferentes da bateria', r.rDiferentes], ['A que passam na original', r.aPassamNaOriginal], ['R que falham na original', r.rFalhamNaOriginal], ['fora da lista de itens', r.foraDaLista], ['nomes fora do padrão', r.nomesForaDoPadrao]];
    for (const [rotulo, nomes] of grupos) if (nomes.length > 0) detalhesExtras.push(`${rotulo}: ${nomes.join('; ')}`);
  }
  return { linha: `${id}: alteração A ${r.a}, R ${r.r}, V ${r.visuais}`, problemas: r.problemas, detalhesExtras, contagem: r };
}

export async function validarTudo(c, { alteracoes = false, detalhes = false, filtro = null, pares = PARES, saida = process.stdout } = {}) {
  const escrever = (texto) => saida.write(`${texto}\n`);
  const { problemas: daEstrutura } = conferirEstrutura(c, { pares, filtro });
  let total = daEstrutura.length;
  for (const problema of daEstrutura) escrever(`  - ${problema}`);
  for (const { par, gemeos } of pares) {
    const contagens = [];
    for (const gemeo of gemeos) {
      const id = `${par}-${gemeo}`;
      if (filtro && !filtro.includes(id)) continue;
      let resultado;
      try {
        resultado = alteracoes ? await linhaDaAlteracao(c, id, detalhes) : await linhaNormal(c, id, detalhes);
      } catch (erro) {
        resultado = { linha: `${id}: erro`, problemas: [`${id}: não deu para rodar (${erro.message})`], detalhesExtras: [] };
      }
      if (resultado.contagem) contagens.push(resultado.contagem);
      escrever(resultado.linha);
      for (const problema of resultado.problemas) escrever(`  - ${problema}`);
      for (const extra of resultado.detalhesExtras) escrever(`    ${extra}`);
      total += resultado.problemas.length;
    }
    if (alteracoes && contagens.length === 2) {
      const [a, b] = contagens;
      if (a.a !== b.a || a.r !== b.r || a.visuais !== b.visuais) {
        escrever(`  - ${par}: os pedidos de alteração dos gêmeos têm contagens diferentes`);
        total += 1;
      }
    }
  }
  escrever(total === 0 ? 'Tudo certo.' : `${total} problema(s).`);
  return { ok: total === 0, problemas: total };
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const { ok } = await validarTudo(caminhos(), opcoesDaLinhaDeComando(process.argv.slice(2)));
  if (!ok) process.exitCode = 1;
});
