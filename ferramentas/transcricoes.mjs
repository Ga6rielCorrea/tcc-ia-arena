import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { eventosIaDaTarefa } from './lib/commits.mjs';
import { anexarCsv } from './lib/csv.mjs';

export const COLUNAS_RESUMO_IA = ['par', 'gemeo', 'tipo', 'sessoes', 'prompts', 'respostas', 'interrompidas', 'tokens_entrada', 'tokens_saida', 'tokens_cache_criacao', 'tokens_cache_leitura', 'modelos', 'subagentes'];

const ehDeSubagente = (arquivo) => basename(dirname(arquivo)) === 'subagents';

export function resumirTranscricao(conteudo) {
  const porMensagem = new Map();
  let semId = 0;
  for (const linha of conteudo.split(/\r?\n/)) {
    if (!linha.trim()) continue;
    let registro;
    try {
      registro = JSON.parse(linha);
    } catch {
      continue;
    }
    if (registro?.type !== 'assistant' || !registro.message) continue;
    let id = registro.message.id;
    if (!id) {
      semId += 1;
      id = `sem-id-${semId}`;
    }
    porMensagem.set(id, registro.message);
  }
  const resumo = { mensagens: porMensagem.size, tokensEntrada: 0, tokensSaida: 0, tokensCacheCriacao: 0, tokensCacheLeitura: 0, modelos: [] };
  const modelos = new Set();
  for (const mensagem of porMensagem.values()) {
    if (typeof mensagem.model === 'string') modelos.add(mensagem.model);
    const uso = mensagem.usage ?? {};
    resumo.tokensEntrada += Number(uso.input_tokens) || 0;
    resumo.tokensSaida += Number(uso.output_tokens) || 0;
    resumo.tokensCacheCriacao += Number(uso.cache_creation_input_tokens) || 0;
    resumo.tokensCacheLeitura += Number(uso.cache_read_input_tokens) || 0;
  }
  resumo.modelos = [...modelos].sort();
  return resumo;
}

export function copiarTranscricoes(c, estado) {
  const origens = [...new Set(eventosIaDaTarefa(c, estado).map((e) => e.transcricao).filter(Boolean))];
  const destino = join(c.transcricoes, `${estado.par}-${estado.gemeo}`);
  const copiados = [];
  for (const origem of origens) {
    if (!existsSync(origem)) continue;
    mkdirSync(destino, { recursive: true });
    const alvo = join(destino, basename(origem));
    copyFileSync(origem, alvo);
    copiados.push(alvo);
    const subagentes = join(dirname(origem), basename(origem, '.jsonl'), 'subagents');
    if (!existsSync(subagentes)) continue;
    const destinoSubagentes = join(destino, basename(origem, '.jsonl'), 'subagents');
    mkdirSync(destinoSubagentes, { recursive: true });
    for (const nome of readdirSync(subagentes).sort()) {
      if (!statSync(join(subagentes, nome)).isFile()) continue;
      copyFileSync(join(subagentes, nome), join(destinoSubagentes, nome));
      if (nome.endsWith('.jsonl')) copiados.push(join(destinoSubagentes, nome));
    }
  }
  return copiados;
}

export function registrarResumoIa(c, estado, copiados) {
  const eventos = eventosIaDaTarefa(c, estado);
  const total = { tokensEntrada: 0, tokensSaida: 0, tokensCacheCriacao: 0, tokensCacheLeitura: 0 };
  const modelos = new Set();
  for (const arquivo of copiados) {
    const r = resumirTranscricao(readFileSync(arquivo, 'utf8'));
    for (const chave of Object.keys(total)) total[chave] += r[chave];
    r.modelos.forEach((m) => modelos.add(m));
  }
  const linha = {
    par: estado.par,
    gemeo: estado.gemeo,
    tipo: estado.tipo,
    sessoes: copiados.filter((a) => !ehDeSubagente(a)).length,
    prompts: eventos.filter((e) => e.evento === 'prompt').length,
    respostas: eventos.filter((e) => e.evento === 'resposta').length,
    interrompidas: eventos.filter((e) => e.evento === 'interrompida').length,
    tokens_entrada: total.tokensEntrada,
    tokens_saida: total.tokensSaida,
    tokens_cache_criacao: total.tokensCacheCriacao,
    tokens_cache_leitura: total.tokensCacheLeitura,
    modelos: [...modelos].sort().join(' '),
    subagentes: copiados.filter(ehDeSubagente).length,
  };
  anexarCsv(c.resumoIa, COLUNAS_RESUMO_IA, linha);
  return linha;
}

export function sessoesNoIntervalo(c, inicioIso, fimIso) {
  if (!existsSync(c.transcricoesClaude)) return [];
  const inicio = Date.parse(inicioIso);
  const fim = Date.parse(fimIso);
  return readdirSync(c.transcricoesClaude)
    .filter((nome) => nome.endsWith('.jsonl'))
    .filter((nome) => {
      const info = statSync(join(c.transcricoesClaude, nome));
      const criado = info.birthtimeMs > 0 ? info.birthtimeMs : info.mtimeMs;
      return info.mtimeMs >= inicio && criado <= fim;
    })
    .sort();
}
