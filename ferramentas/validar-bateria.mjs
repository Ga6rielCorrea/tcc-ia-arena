import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { lerEspecificacao, termosProibidosEm } from './lib/especificacao.mjs';
import { PARES } from './pares.mjs';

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
