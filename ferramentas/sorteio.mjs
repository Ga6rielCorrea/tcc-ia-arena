import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { criarAleatorio } from '../jogo/nucleo/aleatorio.js';
import { paresDesequilibrados } from './estimar.mjs';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { gravarCsv, lerCsv, numero } from './lib/csv.mjs';
import { PARES } from './pares.mjs';

export const COLUNAS_SORTEIO = ['posicao', 'par', 'gemeo_ia', 'gemeo_sem_ia', 'ordem', 'primeiro', 'alteracao_primeiro'];
export const PARES_SORTEADOS = 3;

export function sementeDasEstimativas(conteudo) {
  return Number.parseInt(createHash('sha256').update(conteudo).digest('hex').slice(0, 8), 16);
}

function embaralhar(lista, aleatorio) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(aleatorio.proximo() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function sortear(semente, pares = PARES, quantidade = PARES_SORTEADOS) {
  const aleatorio = criarAleatorio(semente);
  const escolhidos = embaralhar(pares.filter((p) => !p.piloto), aleatorio).slice(0, quantidade);
  const nomes = escolhidos.map((p) => p.par);
  const metade = () => (aleatorio.proximo() < 0.5 ? Math.floor(nomes.length / 2) : Math.ceil(nomes.length / 2));
  const comecamPelaIa = new Set(embaralhar(nomes, aleatorio).slice(0, metade()));
  const alteracaoComecaPelaIa = new Set(embaralhar(nomes, aleatorio).slice(0, metade()));
  return [...pares.filter((p) => p.piloto), ...escolhidos].map(({ par, gemeos, piloto }, posicao) => {
    const gemeoIa = aleatorio.escolher(gemeos);
    const gemeoSemIa = gemeos.find((g) => g !== gemeoIa);
    if (piloto) {
      return { posicao, par, gemeo_ia: gemeoIa, gemeo_sem_ia: gemeoSemIa, ordem: 'so-ia', primeiro: gemeoIa, alteracao_primeiro: '' };
    }
    const comecaIa = comecamPelaIa.has(par);
    const alteraIa = alteracaoComecaPelaIa.has(par);
    return {
      posicao,
      par,
      gemeo_ia: gemeoIa,
      gemeo_sem_ia: gemeoSemIa,
      ordem: comecaIa ? 'ia-primeiro' : 'ia-depois',
      primeiro: comecaIa ? gemeoIa : gemeoSemIa,
      alteracao_primeiro: alteraIa ? gemeoIa : gemeoSemIa,
    };
  });
}

export function validarEstimativas(estimativas) {
  for (const { par, gemeos } of PARES) {
    for (const gemeo of gemeos) {
      const e = estimativas.find((x) => x.par === par && x.gemeo === gemeo);
      if (!e) throw new Error(`falta a estimativa de ${par} ${gemeo}`);
      if (!(numero(e.esperado_sem_ia) > 0)) throw new Error(`estimativa inválida em ${par} ${gemeo}`);
    }
  }
  const problemas = paresDesequilibrados(estimativas);
  if (problemas.length > 0) throw new Error(`pares fora da regra dos 25%: ${problemas.map((p) => p.par).join(', ')}`);
}

export function executarSorteio({ c = caminhos(), relogio = () => new Date() } = {}) {
  if (existsSync(c.sorteio)) throw new Error('o sorteio já existe e não pode ser refeito (se for indispensável, registre um desvio)');
  if (!existsSync(c.estimativas)) throw new Error('faltam as estimativas: rode antes node ferramentas/estimar.mjs');
  const conteudo = readFileSync(c.estimativas);
  validarEstimativas(lerCsv(c.estimativas));
  const semente = sementeDasEstimativas(conteudo);
  const tabela = sortear(semente);
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, tabela);
  const impressao = createHash('sha256').update(conteudo).digest('hex');
  const linhas = [
    `semente=${semente}`,
    `sha256_estimativas=${impressao}`,
    `data=${relogio().toISOString()}`,
    'algoritmo=mulberry32 (jogo/nucleo/aleatorio.js); semente = 8 primeiros hexadecimais do sha256 de dados/estimativas.csv; sorteia 3 dos pares P1 a P6 e a ordem deles (ferramentas/sorteio.mjs)',
  ];
  writeFileSync(c.sorteioSemente, `${linhas.join('\n')}\n`, 'utf8');
  return { semente, tabela };
}

if (ehPrincipal(import.meta.url)) executarCli(() => {
  const { semente, tabela } = executarSorteio();
  console.log(`Sorteio feito com a semente ${semente}. Ordem do experimento:`);
  for (const l of tabela) {
    if (l.ordem === 'so-ia') console.log(`  piloto ${l.par}: só o gêmeo com IA (${l.gemeo_ia}), sem alteração`);
    else console.log(`  ${l.posicao}º par, ${l.par}: com IA = ${l.gemeo_ia}; começa por ${l.primeiro}; alterações começam por ${l.alteracao_primeiro}`);
  }
  console.log('Os outros pares não entram no experimento. Tabela gravada em dados/sorteio.csv. Agora rode: node ferramentas/preregistro.mjs concluir');
});
