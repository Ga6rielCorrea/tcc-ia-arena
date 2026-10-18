import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { lerCsv } from './lib/csv.mjs';
import { criarEtiqueta, existeRef, git } from './lib/git.mjs';
import { PARES } from './pares.mjs';
import { calcularSelo } from './selo.mjs';
import { validarEstimativas } from './sorteio.mjs';
import { validarTudo } from './validar-bateria.mjs';

export const PASTAS_SELADAS = ['bateria', 'alteracoes', 'referencia'];

const silencio = { write() {} };

export async function validarMaterial(c) {
  const normal = await validarTudo(c, { saida: silencio });
  const lacrado = await validarTudo(c, { alteracoes: true, saida: silencio });
  return { ok: normal.ok && lacrado.ok, problemas: normal.problemas + lacrado.problemas, normal: normal.problemas, lacrado: lacrado.problemas };
}

const PRE_REGISTRADOS = ['docs/especificacoes', 'dados/estimativas.csv', 'dados/participante.md', 'dados/desvios.md', 'dados/selos.txt'];

function fichaCompleta(texto) {
  const perguntas = texto.split(/\r?\n/).filter((linha) => linha.startsWith('- ') && linha.includes(':'));
  return perguntas.length > 0 && perguntas.every((linha) => linha.slice(linha.indexOf(':') + 1).trim() !== '');
}

export function lerSelos(arquivo) {
  const selos = {};
  for (const linha of readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const achado = /^(bateria|alteracoes|referencia)=([0-9a-f]{64}) arquivos=\d+$/.exec(linha);
    if (achado) selos[achado[1]] = achado[2];
  }
  return selos;
}

function calcularSelos(c) {
  return Object.fromEntries(PASTAS_SELADAS.map((nome) => [nome, calcularSelo(c[nome])]));
}

export async function selar(c, { relogio = () => new Date(), validar = validarMaterial } = {}) {
  if (!existeRef(c.raiz, 'base-v1')) throw new Error('falta a etiqueta base-v1: revise a base antes (roteiro, passo 2)');
  if (existsSync(c.sorteio)) throw new Error('o sorteio já foi feito: o selar vem antes do sorteio');
  validarEstimativas(lerCsv(c.estimativas));
  const ficha = join(c.dados, 'participante.md');
  if (!existsSync(ficha) || !fichaCompleta(readFileSync(ficha, 'utf8'))) throw new Error('a ficha do participante está incompleta (dados/participante.md)');
  for (const { par, gemeos } of PARES) {
    for (const gemeo of gemeos) {
      if (!existsSync(join(c.especificacoes, `${par}-${gemeo}.md`))) throw new Error(`falta a especificação ${par}-${gemeo}`);
    }
  }
  for (const nome of PASTAS_SELADAS) {
    if (!existsSync(c[nome])) throw new Error(`falta a pasta ${nome} em ${c.avaliacao}`);
  }
  const { ok, normal, lacrado } = await validar(c);
  if (!ok) {
    throw new Error(`a validação do material falhou: ${normal} problema(s) no modo normal e ${lacrado} nas alterações. Veja o modo normal com node ferramentas/validar-bateria.mjs; as alterações são lacradas (só contagens: node ferramentas/validar-bateria.mjs --alteracoes)`);
  }
  const selos = calcularSelos(c);
  const linhas = [
    `data=${relogio().toISOString()}`,
    ...PASTAS_SELADAS.map((nome) => `${nome}=${selos[nome].selo} arquivos=${selos[nome].arquivos}`),
    'algoritmo=sha256 de "caminho-relativo\\0sha256-do-arquivo\\n" de cada arquivo, em ordem (ferramentas/selo.mjs)',
  ];
  writeFileSync(join(c.dados, 'selos.txt'), `${linhas.join('\n')}\n`, 'utf8');
  git(c.raiz, ['add', '--', 'docs/especificacoes', 'dados/estimativas.csv', 'dados/selos.txt', 'dados/participante.md', 'dados/desvios.md']);
  git(c.raiz, ['commit', '-q', '-m', 'pre-registro - especificacoes, estimativas e selos']);
  return { selos: Object.fromEntries(PASTAS_SELADAS.map((nome) => [nome, selos[nome].selo])) };
}

export function concluir(c) {
  if (!existsSync(c.sorteio) || !existsSync(c.sorteioSemente)) throw new Error('faça o sorteio antes: node ferramentas/sorteio.mjs');
  const arquivoSelos = join(c.dados, 'selos.txt');
  if (!existsSync(arquivoSelos) || git(c.raiz, ['ls-files', '--', 'dados/selos.txt']) === '') throw new Error('rode antes: node ferramentas/preregistro.mjs selar');
  const gravados = lerSelos(arquivoSelos);
  const atuais = calcularSelos(c);
  for (const nome of PASTAS_SELADAS) {
    if (gravados[nome] !== atuais[nome].selo) throw new Error(`o selo da pasta ${nome} mudou depois do selar`);
  }
  const pendentes = git(c.raiz, ['status', '--porcelain', '--', ...PRE_REGISTRADOS]);
  if (pendentes !== '') {
    const arquivos = pendentes.split('\n').map((linha) => linha.trim().replace(/^\S+\s+/, '')).join(', ');
    throw new Error(`há mudanças sem commit em arquivos do pré-registro: ${arquivos}. Desfaça (git checkout -- <arquivo>) ou registre um desvio e faça o commit antes de concluir`);
  }
  if (existsSync(join(c.raiz, 'docs', 'superpowers')) || existsSync(join(c.raiz, '.superpowers'))) {
    throw new Error('mova docs/superpowers para tcc-ia-jogos-planos e apague .superpowers antes');
  }
  if (existeRef(c.raiz, 'inicio-p0')) throw new Error('a etiqueta inicio-p0 já existe');
  git(c.raiz, ['add', '--', 'dados/sorteio.csv', 'dados/sorteio-semente.txt']);
  git(c.raiz, ['commit', '-q', '-m', 'pre-registro - sorteio']);
  criarEtiqueta(c.raiz, 'inicio-p0');
  return { etiqueta: 'inicio-p0' };
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const [comando] = process.argv.slice(2);
  const c = caminhos();
  if (comando === 'selar') {
    const { selos } = await selar(c);
    console.log('Selos gravados em dados/selos.txt e commit feito:');
    for (const [nome, selo] of Object.entries(selos)) console.log(`  ${nome}: ${selo}`);
    console.log('Agora faça o sorteio: node ferramentas/sorteio.mjs');
  } else if (comando === 'concluir') {
    concluir(c);
    console.log('Sorteio commitado e etiqueta inicio-p0 criada. O pré-registro está pronto para publicar.');
    console.log('Crie o repositório vazio no GitHub pela web e depois rode:');
    console.log('  git remote add origin https://Ga6rielCorrea@github.com/Ga6rielCorrea/<nome-do-repositorio>.git');
    console.log('  git push -u origin main --tags');
  } else {
    throw new Error('uso: node ferramentas/preregistro.mjs selar|concluir');
  }
});
