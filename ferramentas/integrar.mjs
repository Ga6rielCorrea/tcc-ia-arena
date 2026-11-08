import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { lerCsv } from './lib/csv.mjs';
import { lerEstado } from './lib/estado.mjs';
import { arquivosAlterados, commitarCaminho, criarEtiqueta, existeRef, git, temMudancas, trocarRamo } from './lib/git.mjs';
import { linhaDoSorteio, tarefaConcluida } from './lib/tarefa.mjs';
import { buscarPar } from './pares.mjs';

export function textoDaLista(modulos) {
  return `export const MODULOS = [\n${modulos.map((m) => `  '${m}',`).join('\n')}\n];\n`;
}

export function modulosDaLista(texto) {
  return [...texto.matchAll(/'(\.\/modulos\/[a-z0-9-]+\.js)'/g)].map((m) => m[1]);
}

export function proximoDoSorteio(c, par) {
  const tabela = lerCsv(c.sorteio);
  const atual = tabela.find((l) => l.par === par);
  if (!atual) return null;
  return tabela.find((l) => Number(l.posicao) === Number(atual.posicao) + 1)?.par ?? null;
}

export function integrarPar(c, { par, alteracoes = false }) {
  const { gemeos, piloto } = buscarPar(par);
  const sorteio = linhaDoSorteio(c, par);
  const feitos = piloto ? [sorteio.gemeo_ia] : gemeos;
  const proximo = alteracoes ? null : proximoDoSorteio(c, par);
  if (lerEstado(c.estado)) throw new Error('há uma tarefa em andamento; encerre antes de integrar');
  const tipo = alteracoes ? 'alteracao' : 'tarefa';
  for (const gemeo of feitos) {
    if (!tarefaConcluida(c, par, gemeo, tipo)) throw new Error(`a ${alteracoes ? 'alteração' : 'tarefa'} ${par} ${gemeo} ainda não foi encerrada`);
  }
  if (temMudancas(c.raiz, 'jogo')) throw new Error('há mudanças não commitadas em jogo/');
  if (!alteracoes && existeRef(c.raiz, `fim-${par}`)) throw new Error(`o par ${par} já foi integrado`);
  trocarRamo(c.raiz, 'main');
  const foraDoLugar = [];
  for (const gemeo of feitos) {
    const ramo = alteracoes ? `${par}-${gemeo}-alteracao` : `${par}-${gemeo}`;
    const base = git(c.raiz, ['merge-base', 'main', ramo]);
    for (const arquivo of arquivosAlterados(c.raiz, base, ramo)) {
      if (!arquivo.startsWith('jogo/modulos/') && !arquivo.startsWith('jogo/testes/')) foraDoLugar.push(`${ramo}: ${arquivo}`);
    }
    git(c.raiz, ['merge', '--no-ff', '-q', '-m', `integra ${ramo}`, ramo]);
  }
  if (!alteracoes) {
    const arquivoLista = join(c.modulos, 'lista.js');
    const atuais = modulosDaLista(readFileSync(arquivoLista, 'utf8'));
    const novos = feitos.map((g) => `./modulos/${g}.js`).filter((m) => !atuais.includes(m)).sort();
    writeFileSync(arquivoLista, textoDaLista([...atuais, ...novos]), 'utf8');
    commitarCaminho(c.raiz, 'jogo/modulos/lista.js', `integra ${par} na lista de modulos`);
    criarEtiqueta(c.raiz, `fim-${par}`);
    if (proximo) criarEtiqueta(c.raiz, `inicio-${proximo}`);
  }
  return { foraDoLugar, proximo };
}

if (ehPrincipal(import.meta.url)) executarCli(() => {
  const [par] = process.argv.slice(2);
  if (!par) throw new Error('uso: node ferramentas/integrar.mjs <par> [--alteracoes]');
  const alteracoes = process.argv.includes('--alteracoes');
  const { foraDoLugar, proximo } = integrarPar(caminhos(), { par, alteracoes });
  console.log(`Par ${par} integrado${alteracoes ? ' (alterações)' : ''}.`);
  if (!alteracoes) console.log(`Etiquetas criadas: fim-${par}${proximo ? ` e inicio-${proximo} (próximo par sorteado)` : ' (era o último par sorteado)'}.`);
  if (foraDoLugar.length > 0) {
    console.log('ATENÇÃO: arquivos alterados fora de jogo/modulos e jogo/testes (registre um desvio):');
    for (const item of foraDoLugar) console.log(`  ${item}`);
  }
});
