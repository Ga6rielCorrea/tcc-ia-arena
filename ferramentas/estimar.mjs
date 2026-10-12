import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { gravarCsv, lerCsv, numero } from './lib/csv.mjs';
import { criarPerguntador, perguntarNumero } from './lib/pergunta.mjs';
import { PARES } from './pares.mjs';

export const COLUNAS_ESTIMATIVAS = ['par', 'gemeo', 'otimista', 'provavel', 'pessimista', 'esperado_sem_ia', 'esperado_com_ia'];
export const LIMITE_DESEQUILIBRIO = 0.25;

export function esperadoTresPontos(otimista, provavel, pessimista) {
  return (otimista + 4 * provavel + pessimista) / 6;
}

export function diferencaRelativa(a, b) {
  const maior = Math.max(a, b);
  return maior === 0 ? 0 : Math.abs(a - b) / maior;
}

export function paresDesequilibrados(estimativas, limite = LIMITE_DESEQUILIBRIO) {
  const problemas = [];
  for (const { par, gemeos } of PARES) {
    const [a, b] = gemeos.map((g) => estimativas.find((e) => e.par === par && e.gemeo === g));
    if (!a || !b) continue;
    const diferenca = diferencaRelativa(numero(a.esperado_sem_ia), numero(b.esperado_sem_ia));
    if (diferenca > limite) problemas.push({ par, diferenca });
  }
  return problemas;
}

function tituloDaEspecificacao(pasta, par, gemeo) {
  const arquivo = join(pasta, `${par}-${gemeo}.md`);
  if (!existsSync(arquivo)) return '(especificação ainda não escrita)';
  const titulo = readFileSync(arquivo, 'utf8').split(/\r?\n/).find((l) => l.startsWith('# '));
  return titulo ? titulo.slice(2).trim() : '(sem título)';
}

function ordemNaTabela(registro) {
  const indicePar = PARES.findIndex((p) => p.par === registro.par);
  return indicePar * 10 + PARES[indicePar].gemeos.indexOf(registro.gemeo);
}

export async function estimar({ c = caminhos(), perguntador, somentePar = null, saida = process.stdout } = {}) {
  if (existsSync(c.sorteio)) throw new Error('o sorteio já foi feito; as estimativas estão congeladas');
  const atuais = lerCsv(c.estimativas);
  if (!somentePar && atuais.length > 0) throw new Error('as estimativas já existem; para refazer um par use --par <par>');
  const alvo = somentePar ? PARES.filter((p) => p.par === somentePar) : PARES;
  if (alvo.length === 0) throw new Error(`par desconhecido: ${somentePar}`);
  const registros = somentePar ? atuais.filter((e) => e.par !== somentePar) : [];
  for (const { par, gemeos } of alvo) {
    for (const gemeo of gemeos) {
      saida.write(`\n${par.toUpperCase()} — ${gemeo}: ${tituloDaEspecificacao(c.especificacoes, par, gemeo)}\n`);
      saida.write('Tempo para fazer À MÃO, em minutos inteiros:\n');
      let o;
      let m;
      let p;
      for (;;) {
        o = await perguntarNumero(perguntador, '  otimista: ', { minimo: 1, saida });
        m = await perguntarNumero(perguntador, '  mais provável: ', { minimo: 1, saida });
        p = await perguntarNumero(perguntador, '  pessimista: ', { minimo: 1, saida });
        if (o <= m && m <= p) break;
        saida.write('  Precisa valer: otimista <= mais provável <= pessimista. De novo.\n');
      }
      const comIa = await perguntarNumero(perguntador, 'Tempo esperado COM IA, em minutos inteiros: ', { minimo: 1, saida });
      registros.push({ par, gemeo, otimista: o, provavel: m, pessimista: p, esperado_sem_ia: esperadoTresPontos(o, m, p).toFixed(1), esperado_com_ia: comIa });
    }
  }
  registros.sort((a, b) => ordemNaTabela(a) - ordemNaTabela(b));
  gravarCsv(c.estimativas, COLUNAS_ESTIMATIVAS, registros);
  return { registros, desequilibrados: paresDesequilibrados(registros) };
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const i = process.argv.indexOf('--par');
  const perguntador = criarPerguntador();
  try {
    const { desequilibrados } = await estimar({ perguntador, somentePar: i >= 0 ? process.argv[i + 1] : null });
    if (desequilibrados.length === 0) {
      console.log('\nEstimativas gravadas em dados/estimativas.csv. Todos os pares estão dentro da regra dos 25%.');
      return;
    }
    console.log('\nEstimativas gravadas, mas estes pares passam da regra dos 25% e a especificação precisa de ajuste:');
    for (const d of desequilibrados) console.log(`  ${d.par}: diferença de ${(d.diferenca * 100).toFixed(0)}%`);
    console.log('Depois do ajuste, reestime só o par: node ferramentas/estimar.mjs --par <par>');
  } finally {
    perguntador.fechar();
  }
});
